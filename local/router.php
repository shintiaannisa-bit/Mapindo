<?php
if (PHP_SAPI !== 'cli-server') exit;
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if ($path === '/api.php') {
    require __DIR__.'/../backend/api.php';
    return true;
}
if (preg_match('~^/assets/[A-Za-z0-9_-]+\.(js|css|jpg)$~D',$path)) return false;
header('Content-Type: text/html; charset=utf-8');
readfile(__DIR__.'/../dist/index.html');
