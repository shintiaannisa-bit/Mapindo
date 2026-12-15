<?php
if (!defined('MAPINDO_API')) {
    http_response_code(404);
    exit;
}
return [
    'DB_HOST' => 'localhost',
    'DB_USER' => 'CHANGE_ME',
    'DB_NAME' => 'mapindo',
    'DB_PASS' => 'ISI_PASSWORD_MYSQL',
    'APP_URL' => 'http://localhost:8080',
    'DEMO_MODE' => 'false',
    'DEMO_ACCOUNTS' => '',
];
