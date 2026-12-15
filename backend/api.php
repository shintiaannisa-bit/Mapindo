<?php
error_reporting(0);
ini_set('display_errors', 0);

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Mapindo-Session");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/mailer.php';
require_once __DIR__ . '/auth_handlers.php';

define('MAPINDO_API', true);
set_exception_handler(static function (Throwable $e): void {
    http_response_code(500);
    echo json_encode(['error' => 'Server error. Check database and configuration.']);
});

$configPath = __DIR__ . '/mapindo-config.php';
if (file_exists($configPath)) {
    $settings = require $configPath;
    if (empty($settings['DB_PASS']) || $settings['DB_PASS'] === 'ISI_PASSWORD_MYSQL') {
        http_response_code(503);
        echo json_encode(['error' => 'Database configuration incomplete.']);
        exit;
    }
    mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
    $conn = new mysqli($settings['DB_HOST'], $settings['DB_USER'], $settings['DB_PASS'], $settings['DB_NAME']);
    $conn->set_charset('utf8mb4');
    unset($settings['DB_PASS']);
} else {
    loadEnvFile(__DIR__ . '/.env');
    $dbHost = envValue('DB_HOST', 'localhost');
    $dbUser = envValue('DB_USER', 'root');
    $dbPass = envValue('DB_PASS', '');
    $dbName = envValue('DB_NAME', 'mapindo');
    mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
    $conn = new mysqli($dbHost, $dbUser, $dbPass, $dbName);
    $conn->set_charset('utf8mb4');
}

$resource = $_GET['resource'] ?? 'bookings';
$method   = $_SERVER['REQUEST_METHOD'];
$action   = $_GET['action'] ?? '';
$rawBody  = file_get_contents("php://input");
$input    = [];
if ($method === 'POST' || $method === 'PUT') {
    $contentLength = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($contentLength > 0 && ($rawBody === false || $rawBody === '')) {
        http_response_code(413);
        echo json_encode(['error' => 'Request payload too large.']);
        exit();
    }
    if ($rawBody !== false && trim($rawBody) !== '') {
        $decoded = json_decode($rawBody, true);
        if (json_last_error() !== JSON_ERROR_NONE || !is_array($decoded)) {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid JSON request body.']);
            exit();
        }
        $input = $decoded;
    }
}

// Resolve ownership exclusively from the active server session.
function denyRepairRequest(int $status): void {
    http_response_code($status);
    echo json_encode(['error' => 'Repair data unavailable.']);
    exit;
}
if ($resource === 'bookings') {
    header('Cache-Control: private, no-store');
    $token = trim($_SERVER['HTTP_X_MAPINDO_SESSION'] ?? '');
    if ($token === '') denyRepairRequest(401);
    $hash = hash('sha256', $token);
    $now = date('Y-m-d H:i:s');
    $session = $conn->prepare('SELECT u.id, u.role FROM user_sessions s
        JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?
        AND s.revoked_at IS NULL AND s.expires_at > ? AND u.is_locked = 0 LIMIT 1');
    $session->bind_param('ss', $hash, $now);
    $session->execute();
    $actor = $session->get_result()->fetch_assoc();
    if (!$actor) denyRepairRequest(401);
    $actorId = (string)$actor['id'];
    $admin = $actor['role'] === 'admin';
    if ($method === 'GET') {
        $sql = "SELECT * FROM bookings";
        if (!$admin) $sql .= ' WHERE user_id = ?';
        $read = $conn->prepare($sql . ' ORDER BY created_at DESC');
        if (!$admin) $read->bind_param('s', $actorId);
        $read->execute();
        $repairRows = $read->get_result();
    }
}

// ===================== 0. AUTHENTICATION, LOCKOUT & PASSWORD RESET =====================
if ($resource === 'auth_login' && $method === 'POST') {
    handleAuthLogin($conn, $input);
} elseif ($resource === 'auth_register' && $method === 'POST') {
    handleAuthRegister($conn, $input);
} elseif ($resource === 'auth_session' && $method === 'POST') {
    handleAuthSession($conn, $input);
} elseif ($resource === 'auth_logout' && $method === 'POST') {
    handleAuthLogout($conn, $input);
} elseif ($resource === 'auth_forgot_password' && $method === 'POST') {
    handleAuthForgotPassword($conn, $input);
} elseif ($resource === 'auth_validate_reset_token' && $method === 'POST') {
    handleAuthValidateResetToken($conn, $input);
} elseif ($resource === 'auth_reset_password' && $method === 'POST') {
    handleAuthResetPassword($conn, $input);
}

// ===================== 1. BOOKINGS + AUTO POINTS =====================
elseif ($resource === 'bookings') {
    if ($method === 'GET') {
        $res = $repairRows;
        $list = [];
        if ($res) {
            while ($r = $res->fetch_assoc()) {
                $list[] = [
                    "id" => $r['id'],
                    "bookingCode" => $r['booking_code'],
                    "userId" => $r['user_id'],
                    "customerName" => $r['customer_name'],
                    "vehicle" => json_decode($r['vehicle_json'], true),
                    "serviceIds" => json_decode($r['service_ids_json'], true),
                    "serviceLabel" => $r['service_label'],
                    "scheduledDate" => $r['scheduled_date'],
                    "scheduledTime" => $r['scheduled_time'],
                    "damageItems" => json_decode($r['damage_items_json'], true),
                    "additionalPhotosRequested" => (bool)$r['additional_photos_requested'],
                    "additionalPhotosReason" => $r['additional_photos_reason'],
                    "accuracyConfirmed" => (bool)$r['accuracy_confirmed'],
                    "status" => $r['status'],
                    "quote" => $r['quote_json'] ? json_decode($r['quote_json'], true) : null,
                    "lockedQuote" => $r['locked_quote_json'] ? json_decode($r['locked_quote_json'], true) : null,
                    "timeline" => json_decode($r['timeline_json'], true),
                    "inspectionResult" => $r['inspection_result_json'] ? json_decode($r['inspection_result_json'], true) : null,
                    "qcResult" => $r['qc_result_json'] ? json_decode($r['qc_result_json'], true) : null,
                    "payment" => $r['payment_json'] ? json_decode($r['payment_json'], true) : null,
                    "review" => $r['review_json'] ? json_decode($r['review_json'], true) : null,
                    "pointsAwarded" => (int)($r['points_awarded'] ?? 0),
                    "createdAt" => $r['created_at']
                ];
            }
        }
        echo json_encode($list);
    } elseif ($method === 'POST') {
        $items = (isset($input['items']) && is_array($input['items'])) ? $input['items'] : (isset($input['id']) ? [$input] : []);
        $conn->begin_transaction();
        $update = $conn->prepare("UPDATE bookings SET booking_code = ?, user_id = ?, customer_name = ?, vehicle_json = ?, service_ids_json = ?, service_label = ?, scheduled_date = ?, scheduled_time = ?, damage_items_json = ?, additional_photos_requested = ?, additional_photos_reason = ?, accuracy_confirmed = ?, status = ?, quote_json = ?, locked_quote_json = ?, timeline_json = ?, inspection_result_json = ?, qc_result_json = ?, payment_json = ?, review_json = ?, points_awarded = ?, created_at = ? WHERE id = ? AND user_id = ?");
        $insert = $conn->prepare("INSERT INTO bookings (
            id, booking_code, user_id, customer_name, vehicle_json, service_ids_json,
            service_label, scheduled_date, scheduled_time, damage_items_json,
            additional_photos_requested, additional_photos_reason, accuracy_confirmed,
            status, quote_json, locked_quote_json, timeline_json,
            inspection_result_json, qc_result_json, payment_json, review_json, points_awarded, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $prevStmt = $conn->prepare("SELECT user_id, points_awarded FROM bookings WHERE id = ? LIMIT 1 FOR UPDATE");
        $savedCount = 0;

        foreach ($items as $item) {
            if (!is_array($item) || empty($item['id'])) continue;
            $id    = (string)$item['id'];
            $code  = (string)($item['bookingCode'] ?? '');
            $uid   = (string)($item['userId'] ?? '');
            $cname = (string)($item['customerName'] ?? '');
            $veh   = json_encode($item['vehicle'] ?? []);
            $sids  = json_encode($item['serviceIds'] ?? []);
            $slabel= (string)($item['serviceLabel'] ?? '');
            $sdate = (string)($item['scheduledDate'] ?? '');
            $stime = (string)($item['scheduledTime'] ?? '');
            $dmg   = json_encode($item['damageItems'] ?? []);
            $addPh = !empty($item['additionalPhotosRequested']) ? 1 : 0;
            $addRs = $item['additionalPhotosReason'] ?? null;
            $acc   = !empty($item['accuracyConfirmed']) ? 1 : 0;
            $stat  = (string)($item['status'] ?? 'Submitted');
            $quote = isset($item['quote']) ? json_encode($item['quote']) : null;
            $lquot = isset($item['lockedQuote']) ? json_encode($item['lockedQuote']) : null;
            $time  = json_encode($item['timeline'] ?? []);
            $insp  = isset($item['inspectionResult']) ? json_encode($item['inspectionResult']) : null;
            $qc    = isset($item['qcResult']) ? json_encode($item['qcResult']) : null;
            $pay   = isset($item['payment']) ? json_encode($item['payment']) : null;
            $rev   = isset($item['review']) ? json_encode($item['review']) : null;
            $cat   = (string)($item['createdAt'] ?? date('c'));

            $prevStmt->bind_param("s", $id);
            $prevStmt->execute();
            $prevRes = $prevStmt->get_result();
            $row = $prevRes->fetch_assoc();
            if ((!$admin && $uid !== $actorId) || ($row && (string)$row['user_id'] !== $uid)) {
                $conn->rollback();
                denyRepairRequest(403);
            }
            $awardedMask = (int)($row['points_awarded'] ?? 0);

            $bonusPoints = 0;
            if (($awardedMask & 1) === 0 && !empty($uid)) {
                $bonusPoints += 20;
                $awardedMask |= 1;
            }
            if (strtolower($stat) === 'completed' && ($awardedMask & 2) === 0 && !empty($uid)) {
                $bonusPoints += 100;
                $awardedMask |= 2;
            }
            if (!empty($item['review']) && ($awardedMask & 4) === 0 && !empty($uid)) {
                $bonusPoints += 30;
                $awardedMask |= 4;
            }

            if ($bonusPoints > 0 && !empty($uid)) {
                $uStmt = $conn->prepare("UPDATE users SET points = points + ?, total_earned_points = total_earned_points + ? WHERE id = ?");
                $uStmt->bind_param("iis", $bonusPoints, $bonusPoints, $uid);
                $uStmt->execute();
            }

            if ($row) {
                $update->bind_param(
                    "sssssssssisissssssssisss",
                    $code, $uid, $cname, $veh, $sids, $slabel, $sdate, $stime,
                    $dmg, $addPh, $addRs, $acc, $stat, $quote, $lquot, $time, $insp, $qc, $pay, $rev, $awardedMask, $cat, $id, $uid
                );
                $update->execute();
            } else {
                $insert->bind_param(
                    "ssssssssssisissssssssis",
                    $id, $code, $uid, $cname, $veh, $sids, $slabel, $sdate, $stime,
                    $dmg, $addPh, $addRs, $acc, $stat, $quote, $lquot, $time, $insp, $qc, $pay, $rev, $awardedMask, $cat
                );
                $insert->execute();
            }
            $savedCount++;
        }
        $conn->commit();
        echo json_encode(["success" => true, "savedCount" => $savedCount]);
    }
}

// ===================== 2. VEHICLES =====================
elseif ($resource === 'vehicles') {
    if ($method === 'GET') {
        $res = $conn->query("SELECT * FROM vehicles");
        $list = [];
        if ($res) {
            while ($r = $res->fetch_assoc()) {
                $list[] = [
                    "id" => $r['id'],
                    "userId" => $r['user_id'],
                    "brand" => $r['brand'],
                    "model" => $r['model'],
                    "year" => (int)$r['year'],
                    "plateNumber" => $r['plate_number'],
                    "color" => $r['color'],
                    "bodyClass" => $r['body_class'],
                    "paintType" => $r['paint_type']
                ];
            }
        }
        echo json_encode($list);
    } elseif ($method === 'DELETE' || ($method === 'POST' && $action === 'delete')) {
        $delId = (string)($_GET['id'] ?? $input['id'] ?? '');
        if ($delId === '') {
            http_response_code(400);
            echo json_encode(["error" => "Vehicle ID is required."]);
            exit();
        }
        $delStmt = $conn->prepare("DELETE FROM vehicles WHERE id = ?");
        $delStmt->bind_param("s", $delId);
        $delStmt->execute();
        echo json_encode(["success" => true]);
    } elseif ($method === 'POST') {
        $items = (isset($input['items']) && is_array($input['items'])) ? $input['items'] : (isset($input['id']) ? [$input] : []);
        $stmt = $conn->prepare("REPLACE INTO vehicles (id, user_id, brand, model, year, plate_number, color, body_class, paint_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
        foreach ($items as $item) {
            if (!is_array($item) || empty($item['id'])) continue;
            $id    = (string)$item['id'];
            $uid   = (string)($item['userId'] ?? '');
            $brand = (string)($item['brand'] ?? '');
            $model = (string)($item['model'] ?? '');
            $year  = (string)($item['year'] ?? '2020');
            $plate = (string)($item['plateNumber'] ?? '');
            $color = (string)($item['color'] ?? '');
            $body  = (string)($item['bodyClass'] ?? '');
            $paint = (string)($item['paintType'] ?? '');

            $stmt->bind_param("sssssssss", $id, $uid, $brand, $model, $year, $plate, $color, $body, $paint);
            $stmt->execute();
        }
        echo json_encode(["success" => true]);
    }
}

// ===================== 3. USERS (PROFILE FIELDS ONLY, NO PASSWORD EXPOSURE) =====================
elseif ($resource === 'users') {
    if ($method === 'GET') {
        $res = $conn->query("SELECT id, name, email, phone, role, avatar_url, saved_payment_methods, points, total_earned_points FROM users");
        $list = [];
        if ($res) {
            while ($r = $res->fetch_assoc()) {
                $list[] = sanitizeUserForResponse($r);
            }
        }
        echo json_encode($list);
    } elseif ($method === 'POST') {
        $items = (isset($input['items']) && is_array($input['items'])) ? $input['items'] : [$input];
        $stmt = $conn->prepare(
            "UPDATE users SET name = ?, email = ?, phone = ?, avatar_url = ?, saved_payment_methods = ? WHERE id = ?"
        );
        foreach ($items as $item) {
            if (empty($item['id'])) continue;
            $id    = (string)$item['id'];
            $name  = (string)($item['name'] ?? '');
            $email = (string)($item['email'] ?? '');
            $phone = (string)($item['phone'] ?? '');
            $ava   = $item['avatarUrl'] ?? null;
            $pm    = json_encode($item['savedPaymentMethods'] ?? []);

            $stmt->bind_param("ssssss", $name, $email, $phone, $ava, $pm, $id);
            $stmt->execute();
        }
        echo json_encode(["success" => true]);
    }
}

// ===================== 4. NOTIFICATIONS =====================
elseif ($resource === 'notifications') {
    if ($method === 'GET') {
        $res = $conn->query("SELECT * FROM notifications ORDER BY created_at DESC");
        $list = [];
        if ($res) {
            while ($r = $res->fetch_assoc()) {
                $list[] = [
                    "id" => $r['id'],
                    "userId" => $r['user_id'],
                    "title" => $r['title'],
                    "message" => $r['message'],
                    "type" => $r['type'],
                    "bookingId" => $r['booking_id'],
                    "read" => (bool)$r['is_read'],
                    "createdAt" => $r['created_at']
                ];
            }
        }
        echo json_encode($list);
    } elseif ($method === 'POST') {
        $items = (isset($input['items']) && is_array($input['items'])) ? $input['items'] : [$input];
        $stmt = $conn->prepare("REPLACE INTO notifications (id, user_id, title, message, type, booking_id, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
        foreach ($items as $item) {
            if (empty($item['id'])) continue;
            $id    = (string)$item['id'];
            $uid   = (string)($item['userId'] ?? '');
            $title = (string)($item['title'] ?? '');
            $msg   = (string)($item['message'] ?? '');
            $type  = (string)($item['type'] ?? 'system');
            $bid   = $item['bookingId'] ?? null;
            $read  = !empty($item['read']) ? 1 : 0;
            $cat   = (string)($item['createdAt'] ?? date('c'));

            $stmt->bind_param("ssssssis", $id, $uid, $title, $msg, $type, $bid, $read, $cat);
            $stmt->execute();
        }
        echo json_encode(["success" => true]);
    }
}

// ===================== 5. GAMIFICATION: REWARDS & VOUCHERS =====================
elseif ($resource === 'rewards') {
    if ($method === 'GET') {
        $rewards = [];
        $rRes = $conn->query("SELECT * FROM rewards WHERE is_active = 1 ORDER BY points_required ASC");
        if ($rRes) {
            while ($r = $rRes->fetch_assoc()) {
                $rewards[] = [
                    "id" => (int)$r['id'],
                    "title" => $r['title'],
                    "description" => $r['description'],
                    "pointsRequired" => (int)$r['points_required'],
                    "discountValue" => (int)$r['discount_value']
                ];
            }
        }

        $userRewards = [];
        $urRes = $conn->query("SELECT * FROM user_rewards ORDER BY redeemed_at DESC");
        if ($urRes) {
            while ($ur = $urRes->fetch_assoc()) {
                $userRewards[] = [
                    "id" => (int)$ur['id'],
                    "userId" => $ur['user_id'],
                    "rewardId" => (int)$ur['reward_id'],
                    "rewardTitle" => $ur['reward_title'],
                    "voucherCode" => $ur['voucher_code'],
                    "status" => $ur['status'],
                    "redeemedAt" => $ur['redeemed_at']
                ];
            }
        }
        echo json_encode(["rewards" => $rewards, "userRewards" => $userRewards]);
    }
}

elseif ($resource === 'redeem') {
    if ($method === 'POST') {
        $uid = (string)($input['userId'] ?? '');
        $rid = (int)($input['rewardId'] ?? 0);

        $uRes = $conn->query("SELECT points FROM users WHERE id = '" . $conn->real_escape_string($uid) . "' LIMIT 1");
        $rRes = $conn->query("SELECT * FROM rewards WHERE id = $rid AND is_active = 1 LIMIT 1");

        if (!$uRes || !$rRes || $uRes->num_rows === 0 || $rRes->num_rows === 0) {
            http_response_code(400);
            echo json_encode(["error" => "User atau reward tidak ditemukan"]);
            exit();
        }

        $user = $uRes->fetch_assoc();
        $reward = $rRes->fetch_assoc();
        $cost = (int)$reward['points_required'];

        if ((int)$user['points'] < $cost) {
            http_response_code(400);
            echo json_encode(["error" => "Poin tidak mencukupi"]);
            exit();
        }

        $uStmt = $conn->prepare("UPDATE users SET points = points - ? WHERE id = ?");
        $uStmt->bind_param("is", $cost, $uid);
        $uStmt->execute();

        $code = "MAP-" . strtoupper(substr(md5(uniqid()), 0, 6));
        $rTitle = $reward['title'];
        $insStmt = $conn->prepare("INSERT INTO user_rewards (user_id, reward_id, reward_title, voucher_code, status) VALUES (?, ?, ?, ?, 'available')");
        $insStmt->bind_param("siss", $uid, $rid, $rTitle, $code);
        $insStmt->execute();

        echo json_encode([
            "success" => true,
            "voucherCode" => $code,
            "remainingPoints" => (int)$user['points'] - $cost
        ]);
    }
}

$conn->close();
?>
