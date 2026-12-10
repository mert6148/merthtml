<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$jsonRequest = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') || str_contains($_SERVER['CONTENT_TYPE'] ?? '', 'application/json');
$input = $jsonRequest ? json_request_data() : $_POST;

function respondRegister(array $payload, int $status): void
{
    header('Content-Type: application/json; charset=utf-8');
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit('Geçersiz istek yöntemi.');
}
if (!verify_csrf()) {
    $jsonRequest ? respondRegister(['error' => 'Geçersiz oturum anahtarı'], 419) : exit('Geçersiz oturum anahtarı.');
}

$fullname = trim((string) ($input['fullname'] ?? ''));
$email = mb_strtolower(trim((string) ($input['email'] ?? '')));
$password = (string) ($input['password'] ?? '');
$confirm = (string) ($input['confirm_password'] ?? $input['confirmPassword'] ?? '');

if (strlen($fullname) < 3 || strlen($fullname) > 100) {
    $jsonRequest ? respondRegister(['error' => 'Ad soyad 3-100 karakter olmalıdır'], 422) : exit('Geçersiz ad soyad.');
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $jsonRequest ? respondRegister(['error' => 'Geçerli bir e-posta girin'], 422) : exit('Geçersiz e-posta.');
}
if (!preg_match('/[A-Z]/', $password) || !preg_match('/[a-z]/', $password) || !preg_match('/\d/', $password) || strlen($password) < 8) {
    $jsonRequest ? respondRegister(['error' => 'Şifre en az 8 karakter ve büyük/küçük harf ile rakam içermelidir'], 422) : exit('Zayıf şifre.');
}
if (!hash_equals($password, $confirm)) {
    $jsonRequest ? respondRegister(['error' => 'Şifreler eşleşmiyor'], 422) : exit('Şifreler eşleşmiyor.');
}

$check = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
$check->execute(['email' => $email]);
if ($check->fetch()) {
    $jsonRequest ? respondRegister(['error' => 'Bu e-posta adresi zaten kullanılıyor'], 409) : exit('E-posta zaten kullanılıyor.');
}

$hash = password_hash($password, PASSWORD_DEFAULT);
$insert = $pdo->prepare('INSERT INTO users (fullname, email, password, role, is_active) VALUES (:fullname, :email, :password, :role, 1)');
$insert->execute(['fullname' => $fullname, 'email' => $email, 'password' => $hash, 'role' => 'user']);

if ($jsonRequest) {
    respondRegister(['success' => true, 'redirect' => '../../public/auth/login.html'], 201);
}

header('Location: ../public/auth/login.html');
exit;