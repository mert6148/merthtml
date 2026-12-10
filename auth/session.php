<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

header('Content-Type: application/json; charset=utf-8');
echo json_encode([
    'authenticated' => !empty($_SESSION['loggedin']),
    'user' => $_SESSION['loggedin'] ? $_SESSION['user'] : null,
    'csrf_token' => csrf_token(),
], JSON_UNESCAPED_UNICODE);
