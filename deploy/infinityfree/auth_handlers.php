<?php
/**
 * Authentication, Account Lockout, Rate Limiting, and Password Reset Handlers.
 * Works with mysqli ($conn) and uses prepared statements throughout.
 */

const MAX_FAILED_LOGIN_ATTEMPTS = 3;
const RESET_TOKEN_TTL_MINUTES = 15;
const SESSION_TTL_DAYS = 7;

function isDemoModeEnabled(): bool {
    $val = strtolower(trim(envValue('DEMO_MODE', 'false')));
    return $val === 'true' || $val === '1';
}

function isDesignatedDemoAccount(string $email): bool {
    $raw = envValue('DEMO_ACCOUNTS', 'raisha@mapindo.id,admin@mapindo.id');
    $allowed = array_filter(array_map(fn($e) => strtolower(trim($e)), explode(',', $raw)));
    return in_array(strtolower(trim($email)), $allowed, true);
}

const GENERIC_LOGIN_ERROR =
    'Invalid credentials or your account is locked. Please try again or use Forgot Password to reset your password.';

const GENERIC_FORGOT_PASSWORD_MSG =
    'If an account with that email address exists, we have sent a password reset link. Please check your inbox.';

function getClientIp(): string {
    if (!empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
        $parts = explode(',', (string)$_SERVER['HTTP_X_FORWARDED_FOR']);
        return trim($parts[0]);
    }
    return (string)($_SERVER['REMOTE_ADDR'] ?? '127.0.0.1');
}

/**
 * Simple sliding-window rate limiter backed by `auth_rate_limits` table.
 * Uses PHP timestamps via TIMESTAMPDIFF so MySQL/PHP timezone differences never break expiry.
 * Returns true if allowed, false if rate limit exceeded.
 */
function checkRateLimit(mysqli $conn, string $action, string $identifier, int $maxAttempts, int $windowSeconds): bool {
    $key = hash('sha256', $action . '|' . $identifier);
    $nowStr = date('Y-m-d H:i:s');

    $stmt = $conn->prepare(
        'SELECT attempts, TIMESTAMPDIFF(SECOND, window_start, ?) AS elapsed_seconds FROM auth_rate_limits WHERE rate_key = ? LIMIT 1'
    );
    $stmt->bind_param('ss', $nowStr, $key);
    $stmt->execute();
    $res = $stmt->get_result();
    $row = $res ? $res->fetch_assoc() : null;

    if (!$row) {
        $ins = $conn->prepare('INSERT INTO auth_rate_limits (rate_key, attempts, window_start) VALUES (?, 1, ?)');
        $ins->bind_param('ss', $key, $nowStr);
        $ins->execute();
        return true;
    }

    $elapsed = (int)$row['elapsed_seconds'];
    if ($elapsed >= $windowSeconds || $elapsed < 0) {
        $upd = $conn->prepare('UPDATE auth_rate_limits SET attempts = 1, window_start = ? WHERE rate_key = ?');
        $upd->bind_param('ss', $nowStr, $key);
        $upd->execute();
        return true;
    }

    if ((int)$row['attempts'] >= $maxAttempts) {
        return false;
    }

    $inc = $conn->prepare('UPDATE auth_rate_limits SET attempts = attempts + 1 WHERE rate_key = ?');
    $inc->bind_param('s', $key);
    $inc->execute();
    return true;
}

function clearRateLimit(mysqli $conn, string $action, string $identifier): void {
    $key = hash('sha256', $action . '|' . $identifier);
    $stmt = $conn->prepare('DELETE FROM auth_rate_limits WHERE rate_key = ?');
    $stmt->bind_param('s', $key);
    $stmt->execute();
}

function sanitizeUserForResponse(array $r): array {
    return [
        'id' => $r['id'],
        'name' => $r['name'],
        'email' => $r['email'],
        'phone' => $r['phone'],
        'role' => $r['role'],
        'avatarUrl' => $r['avatar_url'] ?? null,
        'savedPaymentMethods' => !empty($r['saved_payment_methods'])
            ? json_decode((string)$r['saved_payment_methods'], true)
            : [],
        'points' => (int)($r['points'] ?? 0),
        'totalEarnedPoints' => (int)($r['total_earned_points'] ?? 0),
    ];
}

function createUserSession(mysqli $conn, string $userId): string {
    $rawToken = bin2hex(random_bytes(32));
    $tokenHash = hash('sha256', $rawToken);
    $sessionId = 'sess-' . bin2hex(random_bytes(12));
    $expiresAt = date('Y-m-d H:i:s', time() + (SESSION_TTL_DAYS * 86400));

    $stmt = $conn->prepare(
        'INSERT INTO user_sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)'
    );
    $stmt->bind_param('ssss', $sessionId, $userId, $tokenHash, $expiresAt);
    $stmt->execute();

    return $rawToken;
}

/**
 * Verifies password against bcrypt hash (or legacy plaintext, upgrading it on match).
 */
function verifyUserPassword(mysqli $conn, array $userRow, string $plainPassword): bool {
    $stored = (string)($userRow['password'] ?? '');
    if ($stored === '') {
        return false;
    }

    // Standard bcrypt / password_hash format
    if (str_starts_with($stored, '$2y$') || str_starts_with($stored, '$2a$') || str_starts_with($stored, '$argon2')) {
        return password_verify($plainPassword, $stored);
    }

    // Legacy plaintext account migration: verify constant-time, then upgrade to bcrypt
    if (hash_equals($stored, $plainPassword)) {
        $newHash = password_hash($plainPassword, PASSWORD_BCRYPT);
        $upd = $conn->prepare('UPDATE users SET password = ? WHERE id = ?');
        $upd->bind_param('ss', $newHash, $userRow['id']);
        $upd->execute();
        return true;
    }

    return false;
}

function handleAuthLogin(mysqli $conn, array $input): void {
    $ip = getClientIp();
    $identifier = trim((string)($input['identifier'] ?? ''));
    $password = (string)($input['password'] ?? '');

    if ($identifier === '' || $password === '') {
        http_response_code(400);
        echo json_encode(['error' => 'Email/phone and password are required.']);
        return;
    }

    $normalizedEmail = strtolower($identifier);
    $normalizedPhone = preg_replace('/\s+/', '', $identifier);

    $stmt = $conn->prepare(
        "SELECT * FROM users WHERE LOWER(email) = ? OR REPLACE(phone, ' ', '') = ? LIMIT 1"
    );
    $stmt->bind_param('ss', $normalizedEmail, $normalizedPhone);
    $stmt->execute();
    $res = $stmt->get_result();
    $user = $res ? $res->fetch_assoc() : null;

    // Valid, unlocked credentials are never blocked by failed-attempt rate limits
    if ($user && (int)($user['is_locked'] ?? 0) === 0 && verifyUserPassword($conn, $user, $password)) {
        $resetStmt = $conn->prepare(
            'UPDATE users SET failed_login_attempts = 0, is_locked = 0, locked_at = NULL WHERE id = ?'
        );
        $resetStmt->bind_param('s', $user['id']);
        $resetStmt->execute();

        clearRateLimit($conn, 'login', $ip);
        clearRateLimit($conn, 'login_failed', $ip);
        clearRateLimit($conn, 'login_failed', $ip . '|' . $normalizedEmail);
        if (!empty($user['email'])) {
            clearRateLimit($conn, 'login_failed', $ip . '|' . strtolower((string)$user['email']));
        }

        // Remove stale expired or revoked sessions for this user so returning after long inactivity stays clean
        $nowStr = date('Y-m-d H:i:s');
        $cleanStmt = $conn->prepare(
            'DELETE FROM user_sessions WHERE user_id = ? AND (expires_at <= ? OR revoked_at IS NOT NULL)'
        );
        $cleanStmt->bind_param('ss', $user['id'], $nowStr);
        $cleanStmt->execute();

        $sessionToken = createUserSession($conn, $user['id']);
        echo json_encode([
            'user' => sanitizeUserForResponse($user),
            'sessionToken' => $sessionToken,
        ]);
        return;
    }

    // Track failed attempts per account+IP and per IP (never triggered by normal login/logout)
    if ($user && (int)($user['is_locked'] ?? 0) === 0) {
        $attempts = (int)($user['failed_login_attempts'] ?? 0) + 1;
        $shouldLock = $attempts >= MAX_FAILED_LOGIN_ATTEMPTS ? 1 : 0;
        $lockedAt = $shouldLock ? date('Y-m-d H:i:s') : null;

        $upd = $conn->prepare(
            'UPDATE users SET failed_login_attempts = ?, is_locked = ?, locked_at = ? WHERE id = ?'
        );
        $upd->bind_param('iiss', $attempts, $shouldLock, $lockedAt, $user['id']);
        $upd->execute();
    }

    $acctAllowed = checkRateLimit($conn, 'login_failed', $ip . '|' . $normalizedEmail, 5, 300);
    $ipAllowed = checkRateLimit($conn, 'login_failed', $ip, 20, 300);
    if (!$acctAllowed || !$ipAllowed) {
        http_response_code(429);
        echo json_encode(['error' => 'Too many login attempts. Please wait a few minutes and try again.']);
        return;
    }

    http_response_code(401);
    echo json_encode(['error' => GENERIC_LOGIN_ERROR]);
}

function handleAuthRegister(mysqli $conn, array $input): void {
    $name = trim((string)($input['name'] ?? ''));
    $email = strtolower(trim((string)($input['email'] ?? '')));
    $phone = trim((string)($input['phone'] ?? ''));
    $password = (string)($input['password'] ?? '');

    if ($name === '' || $email === '' || $phone === '' || strlen($password) < 6) {
        http_response_code(400);
        echo json_encode(['error' => 'All fields are required and password must be at least 6 characters.']);
        return;
    }

    $chk = $conn->prepare('SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1');
    $chk->bind_param('s', $email);
    $chk->execute();
    if ($chk->get_result()->num_rows > 0) {
        http_response_code(409);
        echo json_encode(['error' => 'An account with this email already exists.']);
        return;
    }

    $id = 'user-' . round(microtime(true) * 1000);
    $hash = password_hash($password, PASSWORD_BCRYPT);
    $role = 'customer';
    $pm = '[]';
    $pts = 0;

    $ins = $conn->prepare(
        'INSERT INTO users (id, name, email, phone, password, role, saved_payment_methods, points, total_earned_points, failed_login_attempts, is_locked)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)'
    );
    $ins->bind_param('sssssssii', $id, $name, $email, $phone, $hash, $role, $pm, $pts, $pts);
    $ins->execute();

    $uStmt = $conn->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
    $uStmt->bind_param('s', $id);
    $uStmt->execute();
    $user = $uStmt->get_result()->fetch_assoc();

    $sessionToken = createUserSession($conn, $id);
    echo json_encode([
        'user' => sanitizeUserForResponse($user),
        'sessionToken' => $sessionToken,
    ]);
}

function handleAuthSession(mysqli $conn, array $input): void {
    $token = trim((string)($input['sessionToken'] ?? ''));
    if ($token === '') {
        http_response_code(401);
        echo json_encode(['error' => 'No active session.']);
        return;
    }

    $tokenHash = hash('sha256', $token);
    $now = date('Y-m-d H:i:s');

    $stmt = $conn->prepare(
        'SELECT u.* FROM user_sessions s
         INNER JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ? AND u.is_locked = 0
         LIMIT 1'
    );
    $stmt->bind_param('ss', $tokenHash, $now);
    $stmt->execute();
    $res = $stmt->get_result();
    $user = $res ? $res->fetch_assoc() : null;

    if (!$user) {
        http_response_code(401);
        echo json_encode(['error' => 'Session expired or invalidated.']);
        return;
    }

    echo json_encode(['user' => sanitizeUserForResponse($user)]);
}

function handleAuthLogout(mysqli $conn, array $input): void {
    $token = trim((string)($input['sessionToken'] ?? ''));
    if ($token !== '') {
        $tokenHash = hash('sha256', $token);
        $now = date('Y-m-d H:i:s');
        $stmt = $conn->prepare('UPDATE user_sessions SET revoked_at = ? WHERE token_hash = ?');
        $stmt->bind_param('ss', $now, $tokenHash);
        $stmt->execute();
    }
    echo json_encode(['success' => true]);
}

function handleAuthForgotPassword(mysqli $conn, array $input): void {
    $ip = getClientIp();
    $email = strtolower(trim((string)($input['email'] ?? '')));

    if (!checkRateLimit($conn, 'forgot_password', $ip . '|' . $email, 5, 900)) {
        http_response_code(429);
        echo json_encode(['error' => 'Too many password reset requests. Please try again later.']);
        return;
    }

    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['error' => 'Please enter a valid email address.']);
        return;
    }

    $stmt = $conn->prepare('SELECT id, name, email FROM users WHERE LOWER(email) = ? LIMIT 1');
    $stmt->bind_param('s', $email);
    $stmt->execute();
    $res = $stmt->get_result();
    $user = $res ? $res->fetch_assoc() : null;

    $simulatedEmail = null;

    if ($user) {
        $now = date('Y-m-d H:i:s');
        // Invalidate any prior unused reset tokens for this account
        $inv = $conn->prepare('UPDATE password_reset_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL');
        $inv->bind_param('ss', $now, $user['id']);
        $inv->execute();

        // Generate 32-byte cryptographically secure token; store ONLY SHA-256 hash
        $rawToken = bin2hex(random_bytes(32));
        $tokenHash = hash('sha256', $rawToken);
        $expiresAt = date('Y-m-d H:i:s', time() + (RESET_TOKEN_TTL_MINUTES * 60));

        $ins = $conn->prepare(
            'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)'
        );
        $ins->bind_param('sss', $user['id'], $tokenHash, $expiresAt);
        $ins->execute();

        $appUrl = rtrim(envValue('APP_URL', 'http://localhost:5173'), '/');
        $resetLink = "{$appUrl}/reset-password?token={$rawToken}";

        // In DEMO_MODE, simulate delivery only for designated demo accounts (no SMTP required)
        if (isDemoModeEnabled() && isDesignatedDemoAccount($user['email'])) {
            $simulatedEmail = [
                'to' => $user['email'],
                'toName' => $user['name'],
                'subject' => 'Reset Your Mapindo Auto Repair Password',
                'resetPath' => "/reset-password?token={$rawToken}",
                'expiresInMinutes' => RESET_TOKEN_TTL_MINUTES,
                'sentAt' => date('c'),
            ];
        } else {
            $safeName = htmlspecialchars($user['name'], ENT_QUOTES, 'UTF-8');
            $htmlBody = "
                <div style=\"font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#F3F6FA;\">
                  <div style=\"background:#0B2545;color:#fff;padding:20px;border-radius:12px 12px 0 0;text-align:center;\">
                    <h2 style=\"margin:0;letter-spacing:1px;\">MAPINDO AUTO REPAIR</h2>
                    <p style=\"margin:4px 0 0;font-size:12px;color:#4A90C8;\">Professional Finishing &amp; Bodywork</p>
                  </div>
                  <div style=\"background:#fff;padding:24px;border-radius:0 0 12px 12px;border:1px solid #E2E8F0;\">
                    <p style=\"color:#1F2A37;font-size:14px;\">Hello {$safeName},</p>
                    <p style=\"color:#1F2A37;font-size:14px;line-height:1.5;\">
                      We received a request to reset your Mapindo Auto Repair account password.
                      Click the button below to choose a new password. This link expires in <strong>15 minutes</strong>.
                    </p>
                    <p style=\"text-align:center;margin:24px 0;\">
                      <a href=\"{$resetLink}\" style=\"display:inline-block;background:#F26B21;color:#fff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:8px;\">
                        Reset Password
                      </a>
                    </p>
                    <p style=\"color:#64748B;font-size:12px;\">
                      If you did not request this, you can safely ignore this email. Your password will remain unchanged.
                    </p>
                  </div>
                </div>";

            $textBody = "Hello {$user['name']},\n\n"
                . "Reset your Mapindo Auto Repair password using this link (expires in 15 minutes):\n"
                . "{$resetLink}\n\n"
                . "If you did not request this, ignore this email.\n";

            $mailResult = sendSmtpEmail(
                $user['email'],
                $user['name'],
                'Reset Your Mapindo Auto Repair Password',
                $htmlBody,
                $textBody
            );

            if (!$mailResult['sent']) {
                error_log('[Mapindo Mailer] ' . ($mailResult['error'] ?? 'Unknown SMTP error'));
            }
        }
    }

    // Always return generic confirmation regardless of whether email exists
    $response = [
        'success' => true,
        'message' => GENERIC_FORGOT_PASSWORD_MSG,
    ];
    if ($simulatedEmail !== null) {
        $response['demoMode'] = true;
        $response['simulatedEmail'] = $simulatedEmail;
    }
    echo json_encode($response);
}

function handleAuthValidateResetToken(mysqli $conn, array $input): void {
    $rawToken = trim((string)($input['token'] ?? ''));
    if ($rawToken === '') {
        http_response_code(400);
        echo json_encode(['valid' => false, 'error' => 'Invalid or missing reset token.']);
        return;
    }

    $tokenHash = hash('sha256', $rawToken);
    $now = date('Y-m-d H:i:s');

    $stmt = $conn->prepare(
        'SELECT id FROM password_reset_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > ? LIMIT 1'
    );
    $stmt->bind_param('ss', $tokenHash, $now);
    $stmt->execute();

    if ($stmt->get_result()->num_rows === 0) {
        http_response_code(400);
        echo json_encode(['valid' => false, 'error' => 'This password reset link is invalid or has expired.']);
        return;
    }

    echo json_encode(['valid' => true]);
}

function handleAuthResetPassword(mysqli $conn, array $input): void {
    $rawToken = trim((string)($input['token'] ?? ''));
    $newPassword = (string)($input['newPassword'] ?? '');
    $confirmPassword = (string)($input['confirmPassword'] ?? '');

    if ($rawToken === '') {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid or missing reset token.']);
        return;
    }

    if (strlen($newPassword) < 6) {
        http_response_code(400);
        echo json_encode(['error' => 'Password must be at least 6 characters.']);
        return;
    }

    if (!hash_equals($newPassword, $confirmPassword)) {
        http_response_code(400);
        echo json_encode(['error' => 'Passwords do not match.']);
        return;
    }

    $tokenHash = hash('sha256', $rawToken);
    $now = date('Y-m-d H:i:s');

    $stmt = $conn->prepare(
        'SELECT id, user_id FROM password_reset_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > ? LIMIT 1'
    );
    $stmt->bind_param('ss', $tokenHash, $now);
    $stmt->execute();
    $res = $stmt->get_result();
    $tokenRow = $res ? $res->fetch_assoc() : null;

    if (!$tokenRow) {
        http_response_code(400);
        echo json_encode(['error' => 'This password reset link is invalid or has expired.']);
        return;
    }

    $userId = $tokenRow['user_id'];
    $newHash = password_hash($newPassword, PASSWORD_BCRYPT);

    $conn->begin_transaction();
    try {
        // 1. Update password, unlock account, reset failed login counter
        $uUpd = $conn->prepare(
            'UPDATE users SET password = ?, failed_login_attempts = 0, is_locked = 0, locked_at = NULL WHERE id = ?'
        );
        $uUpd->bind_param('ss', $newHash, $userId);
        $uUpd->execute();

        // 2. Invalidate ALL reset tokens for this user
        $tUpd = $conn->prepare('UPDATE password_reset_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL');
        $tUpd->bind_param('ss', $now, $userId);
        $tUpd->execute();

        // 3. Invalidate ALL active sessions for this user
        $sUpd = $conn->prepare('UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL');
        $sUpd->bind_param('ss', $now, $userId);
        $sUpd->execute();

        $conn->commit();
    } catch (Throwable $e) {
        $conn->rollback();
        http_response_code(500);
        echo json_encode(['error' => 'Failed to reset password. Please try again.']);
        return;
    }

    echo json_encode([
        'success' => true,
        'message' => 'Your password has been reset successfully. You can now log in with your new password.',
    ]);
}
