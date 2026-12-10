<?php
declare(strict_types=1);

session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_start();

header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');

$host = getenv('DB_HOST') ?: 'localhost';
$name = getenv('DB_NAME') ?: 'website_db';
$user = getenv('DB_USER') ?: 'root';
$password = getenv('DB_PASSWORD') ?: '';

$dsn = "mysql:host={$host};dbname={$name};charset=utf8mb4";
$options = [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
];

try {
    $pdo = new PDO($dsn, $user, $password, $options);
} catch (PDOException $exception) {
    http_response_code(503);
    exit('Servis geçici olarak kullanılamıyor.');
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verify_csrf(): bool
{
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!$token && !empty($_POST['csrf_token'])) {
        $token = (string) $_POST['csrf_token'];
    }
    if (!$token && str_contains($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) {
        $body = json_request_data();
        $token = (string) ($body['csrf_token'] ?? '');
    }
    return is_string($token) && isset($_SESSION['csrf_token']) && hash_equals($_SESSION['csrf_token'], $token);
}

function json_request_data(): array
{
    if (!array_key_exists('_json_request_data', $GLOBALS)) {
        $GLOBALS['_json_request_data'] = json_decode((string) file_get_contents('php://input'), true);
        if (!is_array($GLOBALS['_json_request_data'])) {
            $GLOBALS['_json_request_data'] = [];
        }
    }
    return $GLOBALS['_json_request_data'];
}