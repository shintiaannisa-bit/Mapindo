<?php
/**
 * Automated verification for all 12 Authentication, Lockout, and Password Reset scenarios.
 * Executes the exact handlers from backend/auth_handlers.php against an in-memory SQLite
 * database via a mysqli-compatible adapter (so no external MySQL daemon is required to run CI tests).
 */

declare(strict_types=1);

// Stub sendSmtpEmail so tests capture the reset link without sending real network emails
$GLOBALS['captured_emails'] = [];
function sendSmtpEmail(string $toEmail, string $toName, string $subject, string $htmlBody, string $textBody): array {
    $GLOBALS['captured_emails'][] = [
        'to' => $toEmail,
        'subject' => $subject,
        'text' => $textBody,
        'html' => $htmlBody,
    ];
    return ['sent' => true, 'error' => null];
}
$GLOBALS['demo_mode_flag'] = 'false';
function envValue(string $key, string $default = ''): string {
    if ($key === 'APP_URL') return 'http://localhost:5173';
    if ($key === 'DEMO_MODE') return $GLOBALS['demo_mode_flag'];
    if ($key === 'DEMO_ACCOUNTS') return 'raisha@mapindo.id,admin@mapindo.id';
    return $default;
}

require_once __DIR__ . '/../auth_handlers.php';

class SqliteResult {
    public int $num_rows;
    private array $rows;
    private int $idx = 0;

    public function __construct(array $rows) {
        $this->rows = $rows;
        $this->num_rows = count($rows);
    }

    public function fetch_assoc(): ?array {
        if ($this->idx >= $this->num_rows) return null;
        return $this->rows[$this->idx++];
    }
}

class SqliteStmt {
    private PDO $pdo;
    private string $sql;
    private array $params = [];
    private ?SqliteResult $result = null;

    public function __construct(PDO $pdo, string $sql) {
        $this->pdo = $pdo;
        // Translate MySQL UNIX_TIMESTAMP(col) to SQLite strftime('%s', col)
        $this->sql = preg_replace(
            '/UNIX_TIMESTAMP\(([^)]+)\)/i',
            "CAST(strftime('%s', $1) AS INTEGER)",
            $sql
        );
    }

    public function bind_param(string $types, mixed &...$vars): bool {
        $this->params = $vars;
        return true;
    }

    public function execute(): bool {
        $stmt = $this->pdo->prepare($this->sql);
        $ok = $stmt->execute($this->params);
        if (str_starts_with(strtoupper(ltrim($this->sql)), 'SELECT')) {
            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
            $this->result = new SqliteResult($rows);
        }
        return $ok;
    }

    public function get_result(): SqliteResult {
        return $this->result ?? new SqliteResult([]);
    }
}

class SqliteMysqli extends mysqli {
    public PDO $pdo;

    public function __construct() {
        // Intentionally do not call parent::__construct() to avoid TCP connection
        $this->pdo = new PDO('sqlite::memory:');
        $this->pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    }

    public function prepare(string $query): SqliteStmt|false {
        return new SqliteStmt($this->pdo, $query);
    }

    public function begin_transaction(int $flags = 0, ?string $name = null): bool {
        return $this->pdo->beginTransaction();
    }

    public function commit(int $flags = 0, ?string $name = null): bool {
        return $this->pdo->commit();
    }

    public function rollback(int $flags = 0, ?string $name = null): bool {
        return $this->pdo->rollBack();
    }
}

function callHandler(callable $fn, SqliteMysqli $conn, array $input): array {
    http_response_code(200);
    ob_start();
    $fn($conn, $input);
    $raw = ob_get_clean();
    $code = http_response_code();
    return ['status' => $code, 'body' => json_decode($raw ?: '{}', true)];
}

function assertTrue(bool $cond, string $label): void {
    if (!$cond) {
        fwrite(STDERR, "FAIL: {$label}\n");
        exit(1);
    }
    echo "PASS: {$label}\n";
}

// Setup schema in SQLite
$conn = new SqliteMysqli();
$conn->pdo->exec("
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL,
  avatar_url TEXT NULL,
  saved_payment_methods TEXT NULL,
  points INTEGER NOT NULL DEFAULT 0,
  total_earned_points INTEGER NOT NULL DEFAULT 0,
  failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  is_locked INTEGER NOT NULL DEFAULT 0,
  locked_at TEXT NULL
);
CREATE TABLE password_reset_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE user_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE auth_rate_limits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rate_key TEXT NOT NULL UNIQUE,
  attempts INTEGER NOT NULL DEFAULT 1,
  window_start TEXT NOT NULL
);
");

// Seed two accounts (customer + admin)
$custHash = password_hash('Password123!', PASSWORD_BCRYPT);
$adminHash = password_hash('AdminPass123!', PASSWORD_BCRYPT);
$conn->pdo->exec("INSERT INTO users (id, name, email, phone, password, role) VALUES
  ('user-1', 'Raisha Aindy', 'raisha@mapindo.id', '+6281298765432', '{$custHash}', 'customer'),
  ('user-2', 'Workshop Admin', 'admin@mapindo.id', '+6281122334455', '{$adminHash}', 'admin')
");

// 1. Successful login with valid credentials
$res = callHandler('handleAuthLogin', $conn, ['identifier' => 'raisha@mapindo.id', 'password' => 'Password123!']);
assertTrue($res['status'] === 200 && !empty($res['body']['sessionToken']), '1. Successful login with valid credentials');
$initialSessionToken = $res['body']['sessionToken'];

// 2. First incorrect password
$res = callHandler('handleAuthLogin', $conn, ['identifier' => 'raisha@mapindo.id', 'password' => 'wrong1']);
$u1 = $conn->pdo->query("SELECT failed_login_attempts, is_locked FROM users WHERE id='user-1'")->fetch(PDO::FETCH_ASSOC);
assertTrue($res['status'] === 401 && (int)$u1['failed_login_attempts'] === 1 && (int)$u1['is_locked'] === 0, '2. First incorrect password increments counter to 1');

// 6. Successful login before third failure resets the counter
$res = callHandler('handleAuthLogin', $conn, ['identifier' => 'raisha@mapindo.id', 'password' => 'Password123!']);
$u1 = $conn->pdo->query("SELECT failed_login_attempts, is_locked FROM users WHERE id='user-1'")->fetch(PDO::FETCH_ASSOC);
assertTrue($res['status'] === 200 && (int)$u1['failed_login_attempts'] === 0, '6. Successful login before 3rd failure resets counter to 0');

// 3 & 4. Second and third incorrect password trigger lockout
callHandler('handleAuthLogin', $conn, ['identifier' => 'raisha@mapindo.id', 'password' => 'wrong1']);
$res2 = callHandler('handleAuthLogin', $conn, ['identifier' => 'raisha@mapindo.id', 'password' => 'wrong2']);
$u1 = $conn->pdo->query("SELECT failed_login_attempts, is_locked FROM users WHERE id='user-1'")->fetch(PDO::FETCH_ASSOC);
assertTrue($res2['status'] === 401 && (int)$u1['failed_login_attempts'] === 2 && (int)$u1['is_locked'] === 0, '3. Second incorrect password increments counter to 2');

$res3 = callHandler('handleAuthLogin', $conn, ['identifier' => 'raisha@mapindo.id', 'password' => 'wrong3']);
$u1 = $conn->pdo->query("SELECT failed_login_attempts, is_locked FROM users WHERE id='user-1'")->fetch(PDO::FETCH_ASSOC);
assertTrue($res3['status'] === 401 && (int)$u1['failed_login_attempts'] === 3 && (int)$u1['is_locked'] === 1, '4. Third incorrect password triggers account lockout');

// 5. Correct password cannot bypass locked account
$resLocked = callHandler('handleAuthLogin', $conn, ['identifier' => 'raisha@mapindo.id', 'password' => 'Password123!']);
assertTrue($resLocked['status'] === 401 && str_contains($resLocked['body']['error'], 'Forgot Password'), '5. Correct password cannot bypass locked account');

// 12. Failed login attempts on one account do not affect another account
$resAdmin = callHandler('handleAuthLogin', $conn, ['identifier' => 'admin@mapindo.id', 'password' => 'AdminPass123!']);
assertTrue($resAdmin['status'] === 200, '12. Failed attempts on user-1 do not affect admin account');

// 7. Forgot Password works for locked account & returns generic confirmation for unknown email
$resUnknown = callHandler('handleAuthForgotPassword', $conn, ['email' => 'nobody@example.com']);
$resLockedForgot = callHandler('handleAuthForgotPassword', $conn, ['email' => 'raisha@mapindo.id']);
assertTrue(
    $resUnknown['status'] === 200 &&
    $resLockedForgot['status'] === 200 &&
    $resUnknown['body']['message'] === $resLockedForgot['body']['message'] &&
    count($GLOBALS['captured_emails']) === 1,
    '7. Forgot Password works for locked account & gives generic confirmation'
);

preg_match('/token=([a-f0-9]+)/', $GLOBALS['captured_emails'][0]['text'], $m);
$rawToken = $m[1] ?? '';
assertTrue(strlen($rawToken) === 64, '7b. Secure 64-char hex reset token generated and emailed');

// Verify raw token is NOT stored in DB (only SHA-256 hash)
$dbTokenHash = $conn->pdo->query("SELECT token_hash FROM password_reset_tokens WHERE user_id='user-1' ORDER BY id DESC LIMIT 1")->fetchColumn();
assertTrue($dbTokenHash === hash('sha256', $rawToken) && $dbTokenHash !== $rawToken, '7c. Only SHA-256 hash of token is stored in DB');

// 8a. Expired token is rejected
$expiredRaw = bin2hex(random_bytes(32));
$expiredHash = hash('sha256', $expiredRaw);
$past = date('Y-m-d H:i:s', time() - 60);
$conn->pdo->exec("INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ('user-1', '{$expiredHash}', '{$past}')");
$resExp = callHandler('handleAuthValidateResetToken', $conn, ['token' => $expiredRaw]);
assertTrue($resExp['status'] === 400 && $resExp['body']['valid'] === false, '8a. Expired reset link is rejected');

// 9. Successful password reset unlocks account, resets counter, invalidates sessions & tokens
$resReset = callHandler('handleAuthResetPassword', $conn, [
    'token' => $rawToken,
    'newPassword' => 'NewSecurePass456!',
    'confirmPassword' => 'NewSecurePass456!',
]);
$u1After = $conn->pdo->query("SELECT failed_login_attempts, is_locked FROM users WHERE id='user-1'")->fetch(PDO::FETCH_ASSOC);
$sessCheck = callHandler('handleAuthSession', $conn, ['sessionToken' => $initialSessionToken]);
assertTrue(
    $resReset['status'] === 200 &&
    (int)$u1After['is_locked'] === 0 &&
    (int)$u1After['failed_login_attempts'] === 0 &&
    $sessCheck['status'] === 401,
    '9. Password reset unlocks account, resets counter, and invalidates active sessions'
);

// 8b. Previously used reset link is rejected
$resReuse = callHandler('handleAuthResetPassword', $conn, [
    'token' => $rawToken,
    'newPassword' => 'AnotherPass789!',
    'confirmPassword' => 'AnotherPass789!',
]);
assertTrue($resReuse['status'] === 400, '8b. Previously used reset link is rejected');

// 10. Login with new password works
$resNewLogin = callHandler('handleAuthLogin', $conn, ['identifier' => 'raisha@mapindo.id', 'password' => 'NewSecurePass456!']);
assertTrue($resNewLogin['status'] === 200, '10. Login with new password works');

// 11. Old password no longer works
$resOldLogin = callHandler('handleAuthLogin', $conn, ['identifier' => 'raisha@mapindo.id', 'password' => 'Password123!']);
assertTrue($resOldLogin['status'] === 401, '11. Old password no longer works');

// 13. DEMO_MODE=true returns simulatedEmail only for designated demo accounts
$GLOBALS['demo_mode_flag'] = 'true';
$nonDemoHash = password_hash('NonDemo123!', PASSWORD_BCRYPT);
$conn->pdo->exec("INSERT INTO users (id, name, email, phone, password, role) VALUES ('user-3', 'Other User', 'other@example.com', '+6281999888777', '{$nonDemoHash}', 'customer')");
$resDemo = callHandler('handleAuthForgotPassword', $conn, ['email' => 'raisha@mapindo.id']);
$resNonDemo = callHandler('handleAuthForgotPassword', $conn, ['email' => 'other@example.com']);
assertTrue(
    $resDemo['status'] === 200 &&
    !empty($resDemo['body']['demoMode']) &&
    str_starts_with($resDemo['body']['simulatedEmail']['resetPath'], '/reset-password?token=') &&
    $resNonDemo['status'] === 200 &&
    empty($resNonDemo['body']['simulatedEmail']),
    '13. DEMO_MODE returns simulatedEmail only for designated demo accounts'
);

echo "\nALL 13 AUTHENTICATION, LOCKOUT, DEMO_MODE & PASSWORD RESET SCENARIOS PASSED!\n";
