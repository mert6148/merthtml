<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

header('Content-Type: application/json; charset=utf-8');

if (empty($_SESSION['loggedin']) || ($_SESSION['user']['role'] ?? '') !== 'admin') {
    http_response_code(403);
    echo json_encode(['error' => 'Bu işlem için yetkiniz yok']);
    exit;
}

$action = $_GET['action'] ?? '';

if ($action === 'users' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $pdo->query('SELECT id, fullname, email, role, is_active, created_at, last_login FROM users ORDER BY created_at DESC');
    echo json_encode(['users' => $stmt->fetchAll()], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'stats' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $total = (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
    $active = (int) $pdo->query('SELECT COUNT(*) FROM users WHERE is_active = 1')->fetchColumn();
    $newThisMonth = (int) $pdo->query('SELECT COUNT(*) FROM users WHERE created_at >= DATE_FORMAT(CURRENT_DATE, "%Y-%m-01")')->fetchColumn();
    echo json_encode(['total' => $total, 'active' => $active, 'new_this_month' => $newThisMonth], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'toggle' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf()) {
        http_response_code(419);
        echo json_encode(['error' => 'Geçersiz oturum anahtarı']);
        exit;
    }

    if ($action === 'create' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        if (!verify_csrf()) {
            http_response_code(419);
            echo json_encode(['error' => 'Geçersiz oturum anahtarı']);
            exit;
        }
        $input = json_decode((string) file_get_contents('php://input'), true) ?: [];
        $fullname = trim((string) ($input['fullname'] ?? ''));
        $email = mb_strtolower(trim((string) ($input['email'] ?? '')));
        $role = in_array($input['role'] ?? 'user', ['user', 'editor', 'admin'], true) ? $input['role'] : 'user';
        $password = (string) ($input['password'] ?? 'Nexa1234');
        if (strlen($fullname) < 3 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            http_response_code(422);
            echo json_encode(['error' => 'Ad soyad veya e-posta biçimi geçersiz']);
            exit;
        }
        $check = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
        $check->execute(['email' => $email]);
        if ($check->fetch()) {
            http_response_code(409);
            echo json_encode(['error' => 'Bu e-posta adresi zaten kullanılıyor']);
            exit;
        }
        $insert = $pdo->prepare('INSERT INTO users (fullname, email, password, role, is_active) VALUES (:fullname, :email, :password, :role, 1)');
        $insert->execute([
            'fullname' => $fullname,
            'email' => $email,
            'password' => password_hash($password, PASSWORD_DEFAULT),
            'role' => $role,
        ]);
        echo json_encode(['success' => true, 'id' => (int) $pdo->lastInsertId()]);
        exit;
    }
    $input = json_decode((string) file_get_contents('php://input'), true) ?: [];
    $id = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT);
    if (!$id) {
        http_response_code(422);
        echo json_encode(['error' => 'Geçersiz kullanıcı']);
        exit;
    }
    $stmt = $pdo->prepare('UPDATE users SET is_active = NOT is_active WHERE id = :id');
    $stmt->execute(['id' => $id]);
    echo json_encode(['success' => true]);
    exit;
}

http_response_code(404);
echo json_encode(['error' => 'İşlem bulunamadı']);
