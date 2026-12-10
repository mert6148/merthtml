<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$jsonRequest = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') || str_contains($_SERVER['CONTENT_TYPE'] ?? '', 'application/json');
$input = $jsonRequest ? json_request_data() : $_POST;

function jsonResponse(array $payload, int $status = 200): void
{
    header('Content-Type: application/json; charset=utf-8');
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    $jsonRequest ? jsonResponse(['error' => 'Geçersiz istek yöntemi'], 405) : header('Location: ../public/auth/login.html');
    exit;
}

if (!verify_csrf()) {
    $jsonRequest ? jsonResponse(['error' => 'Geçersiz oturum anahtarı'], 419) : (http_response_code(419));
    exit;
}

$email = mb_strtolower(trim((string) ($input['email'] ?? '')));
$password = (string) ($input['password'] ?? '');
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$attemptKey = 'login_attempts_' . hash('sha256', $ip);
$attempts = $_SESSION[$attemptKey] ?? ['count' => 0, 'until' => 0];

if (time() < (int) $attempts['until']) {
    $remaining = (int) $attempts['until'] - time();
    $jsonRequest ? jsonResponse(['error' => "Çok fazla deneme. {$remaining} saniye sonra tekrar deneyin."], 429) : exit('Çok fazla deneme.');
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 6) {
    $jsonRequest ? jsonResponse(['error' => 'E-posta veya şifre biçimi geçersiz'], 422) : exit('Geçersiz giriş.');
}

$stmt = $pdo->prepare('SELECT id, fullname, email, password, role, is_active FROM users WHERE email = :email LIMIT 1');
$stmt->execute(['email' => $email]);
$user = $stmt->fetch();

if (!$user || !(int) $user['is_active'] || !password_verify($password, $user['password'])) {
    $attempts['count'] = (int) $attempts['count'] + 1;
    if ($attempts['count'] >= 5) {
        $attempts['until'] = time() + 300;
    }
    $_SESSION[$attemptKey] = $attempts;
    $jsonRequest ? jsonResponse(['error' => 'Geçersiz e-posta veya şifre'], 401) : exit('Geçersiz e-posta veya şifre.');
}

$_SESSION[$attemptKey] = ['count' => 0, 'until' => 0];
session_regenerate_id(true);
$_SESSION['loggedin'] = true;
$_SESSION['user'] = [
    'id' => (int) $user['id'],
    'fullname' => $user['fullname'],
    'email' => $user['email'],
    'role' => $user['role'],
];

$update = $pdo->prepare('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = :id');
$update->execute(['id' => $user['id']]);

if ($jsonRequest) {
    jsonResponse([
        'success' => true,
        'redirect' => $user['role'] === 'admin' ? '../../public/admin/index.html' : '../../public/index.html',
        'user' => $_SESSION['user'],
    ]);
}

$redirect = $user['role'] === 'admin' ? '../public/admin/index.html' : '../public/index.html';
header('Location: ' . $redirect);
exit;