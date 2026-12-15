<?php
/**
 * Lightweight .env loader and SMTP mailer (no external Composer dependencies required).
 */

function loadEnvFile(string $path): void {
    if (!file_exists($path)) {
        return;
    }
    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lines === false) {
        return;
    }
    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || str_starts_with($trimmed, '#')) {
            continue;
        }
        $parts = explode('=', $trimmed, 2);
        if (count($parts) !== 2) {
            continue;
        }
        $key = trim($parts[0]);
        $value = trim($parts[1]);
        // Strip surrounding quotes if present
        if (
            (str_starts_with($value, '"') && str_ends_with($value, '"')) ||
            (str_starts_with($value, "'") && str_ends_with($value, "'"))
        ) {
            $value = substr($value, 1, -1);
        }
        if (getenv($key) === false) {
            putenv("$key=$value");
            $_ENV[$key] = $value;
        }
    }
}

function envValue(string $key, string $default = ''): string {
    if (isset($GLOBALS['settings'][$key])) {
        return (string) $GLOBALS['settings'][$key];
    }
    $val = function_exists('getenv') ? getenv($key) : false;
    return ($val !== false && $val !== '') ? $val : $default;
}

/**
 * Sends an HTML + plain-text email over authenticated SMTP (STARTTLS or SSL).
 * Returns ['sent' => bool, 'error' => ?string].
 */
function sendSmtpEmail(string $toEmail, string $toName, string $subject, string $htmlBody, string $textBody): array {
    $host = envValue('SMTP_HOST');
    $port = (int)envValue('SMTP_PORT', '587');
    $secure = strtolower(envValue('SMTP_SECURE', 'tls'));
    $user = envValue('SMTP_USER');
    $pass = envValue('SMTP_PASS');
    $fromEmail = envValue('SMTP_FROM_EMAIL', $user);
    $fromName = envValue('SMTP_FROM_NAME', 'Mapindo Auto Repair');

    if ($host === '' || $user === '' || $pass === '' || $fromEmail === '') {
        return ['sent' => false, 'error' => 'SMTP environment variables are not configured.'];
    }

    $remote = ($secure === 'ssl' ? "ssl://{$host}:{$port}" : "tcp://{$host}:{$port}");
    $errno = 0;
    $errstr = '';
    $socket = @stream_socket_client($remote, $errno, $errstr, 15);
    if (!$socket) {
        return ['sent' => false, 'error' => "SMTP connection failed: {$errstr} ({$errno})"];
    }

    stream_set_timeout($socket, 15);

    $readResponse = function () use ($socket): string {
        $data = '';
        while ($line = fgets($socket, 515)) {
            $data .= $line;
            if (isset($line[3]) && $line[3] === ' ') {
                break;
            }
        }
        return $data;
    };

    $sendCmd = function (string $cmd, string $expectedPrefix) use ($socket, $readResponse): ?string {
        fwrite($socket, $cmd . "\r\n");
        $resp = $readResponse();
        if (!str_starts_with($resp, $expectedPrefix)) {
            return $resp;
        }
        return null;
    };

    $greeting = $readResponse();
    if (!str_starts_with($greeting, '220')) {
        fclose($socket);
        return ['sent' => false, 'error' => "Invalid SMTP greeting: {$greeting}"];
    }

    $serverName = $_SERVER['SERVER_NAME'] ?? 'localhost';
    if ($err = $sendCmd("EHLO {$serverName}", '250')) {
        fclose($socket);
        return ['sent' => false, 'error' => "EHLO failed: {$err}"];
    }

    if ($secure === 'tls') {
        if ($err = $sendCmd('STARTTLS', '220')) {
            fclose($socket);
            return ['sent' => false, 'error' => "STARTTLS failed: {$err}"];
        }
        if (!stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
            fclose($socket);
            return ['sent' => false, 'error' => 'Failed to enable TLS encryption.'];
        }
        if ($err = $sendCmd("EHLO {$serverName}", '250')) {
            fclose($socket);
            return ['sent' => false, 'error' => "EHLO after TLS failed: {$err}"];
        }
    }

    if ($err = $sendCmd('AUTH LOGIN', '334')) {
        fclose($socket);
        return ['sent' => false, 'error' => "AUTH LOGIN failed: {$err}"];
    }
    if ($err = $sendCmd(base64_encode($user), '334')) {
        fclose($socket);
        return ['sent' => false, 'error' => "SMTP username rejected: {$err}"];
    }
    if ($err = $sendCmd(base64_encode($pass), '235')) {
        fclose($socket);
        return ['sent' => false, 'error' => "SMTP authentication failed: {$err}"];
    }

    if ($err = $sendCmd("MAIL FROM:<{$fromEmail}>", '250')) {
        fclose($socket);
        return ['sent' => false, 'error' => "MAIL FROM failed: {$err}"];
    }
    if ($err = $sendCmd("RCPT TO:<{$toEmail}>", '250')) {
        fclose($socket);
        return ['sent' => false, 'error' => "RCPT TO failed: {$err}"];
    }
    if ($err = $sendCmd('DATA', '354')) {
        fclose($socket);
        return ['sent' => false, 'error' => "DATA failed: {$err}"];
    }

    $boundary = 'mapindo_' . bin2hex(random_bytes(8));
    $headers = [
        "From: \"{$fromName}\" <{$fromEmail}>",
        "To: \"{$toName}\" <{$toEmail}>",
        "Subject: =?UTF-8?B?" . base64_encode($subject) . "?=",
        'MIME-Version: 1.0',
        "Content-Type: multipart/alternative; boundary=\"{$boundary}\"",
    ];

    $message = implode("\r\n", $headers) . "\r\n\r\n"
        . "--{$boundary}\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: 8bit\r\n\r\n"
        . $textBody . "\r\n\r\n"
        . "--{$boundary}\r\n"
        . "Content-Type: text/html; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: 8bit\r\n\r\n"
        . $htmlBody . "\r\n\r\n"
        . "--{$boundary}--\r\n.";

    if ($err = $sendCmd($message, '250')) {
        fclose($socket);
        return ['sent' => false, 'error' => "Message body rejected: {$err}"];
    }

    $sendCmd('QUIT', '221');
    fclose($socket);
    return ['sent' => true, 'error' => null];
}
