<?php
declare(strict_types=1);

require_once __DIR__ . '/../auth/config.php';

header('Cache-Control: no-store, no-cache, must-revalidate, private');
header('Pragma: no-cache');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');

$authenticated = !empty($_SESSION['loggedin']);
$role = $_SESSION['user']['role'] ?? '';

if (!$authenticated || $role !== 'admin') {
    http_response_code(403);
    header('Location: ../public/auth/login.html', true, 302);
    exit;
}

$dashboard = __DIR__ . '/index.html';
if (!is_readable($dashboard)) {
    http_response_code(503);
    exit('Admin dashboard bulunamadı.');
}

readfile($dashboard);
