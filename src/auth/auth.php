<?php
declare(strict_types=1);

namespace App\Auth;

use DomainException;
use InvalidArgumentException;
use LogicException;
use PDO;
use PDOException;
use RuntimeException;

final class AuthService
{
    public function __construct(private PDO $pdo)
    {
    }

    /**
     * Authenticate a user and store the public user data in the active session.
     *
     * @return array{id: int, fullname: string, email: string, role: string}|null
     */
    public function login(array $credentials): ?array
    {
        $this->requireActiveSession();

        $email = $this->normalizeEmail($credentials['email'] ?? null);
        $password = $credentials['password'] ?? null;

        if ($email === '' || !is_string($password) || $password === '') {
            return null;
        }

        $statement = $this->pdo->prepare(
            'SELECT id, fullname, email, password, role, is_active
             FROM users
             WHERE email = :email
             LIMIT 1'
        );
        $statement->execute(['email' => $email]);
        $record = $statement->fetch();

        if (
            !is_array($record)
            || !(bool) $record['is_active']
            || !password_verify($password, (string) $record['password'])
        ) {
            return null;
        }

        if (password_needs_rehash((string) $record['password'], PASSWORD_DEFAULT)) {
            $rehash = $this->pdo->prepare('UPDATE users SET password = :password WHERE id = :id');
            $rehash->execute([
                'password' => password_hash($password, PASSWORD_DEFAULT),
                'id' => (int) $record['id'],
            ]);
        }

        $lastLogin = $this->pdo->prepare(
            'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = :id'
        );
        $lastLogin->execute(['id' => (int) $record['id']]);

        $user = $this->publicUser($record);
        $this->startAuthenticatedSession($user);

        return $user;
    }

    public function logout(): void
    {
        $this->requireActiveSession();
        $_SESSION = [];

        if (ini_get('session.use_cookies')) {
            $cookie = session_get_cookie_params();
            if (!setcookie(session_name(), '', [
                'expires' => time() - 42000,
                'path' => $cookie['path'],
                'domain' => $cookie['domain'],
                'secure' => $cookie['secure'],
                'httponly' => $cookie['httponly'],
                'samesite' => $cookie['samesite'] ?? 'Lax',
            ])) {
                throw new RuntimeException('Oturum çerezi silinemedi.');
            }
        }

        if (!session_destroy()) {
            throw new RuntimeException('Oturum kapatılamadı.');
        }
    }

    /**
     * Create a regular user and sign them in.
     *
     * @return array{id: int, fullname: string, email: string, role: string}
     */
    public function register(array $data): array
    {
        $this->requireActiveSession();

        $fullname = $data['fullname'] ?? null;
        $email = $this->normalizeEmail($data['email'] ?? null);
        $password = $data['password'] ?? null;
        $confirmation = $data['confirm_password'] ?? $data['confirmPassword'] ?? null;

        if (!is_string($fullname)) {
            throw new InvalidArgumentException('Ad soyad 3-100 karakter olmalıdır.');
        }

        $fullname = trim($fullname);
        $nameLength = mb_strlen($fullname, 'UTF-8');
        if ($nameLength < 3 || $nameLength > 100) {
            throw new InvalidArgumentException('Ad soyad 3-100 karakter olmalıdır.');
        }

        if ($email === '') {
            throw new InvalidArgumentException('Geçerli bir e-posta girin.');
        }

        if (
            !is_string($password)
            || strlen($password) < 8
            || strlen($password) > 72
            || !preg_match('/[A-Z]/', $password)
            || !preg_match('/[a-z]/', $password)
            || !preg_match('/\d/', $password)
        ) {
            throw new InvalidArgumentException(
                'Şifre 8-72 bayt olmalı, büyük/küçük harf ve rakam içermelidir.'
            );
        }

        if (!is_string($confirmation) || !hash_equals($password, $confirmation)) {
            throw new InvalidArgumentException('Şifreler eşleşmiyor.');
        }

        $existingUser = $this->pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
        $existingUser->execute(['email' => $email]);
        if ($existingUser->fetch()) {
            throw new DomainException('Bu e-posta adresi zaten kullanılıyor.');
        }

        $statement = $this->pdo->prepare(
            'INSERT INTO users (fullname, email, password, role, is_active)
             VALUES (:fullname, :email, :password, :role, 1)'
        );

        try {
            $statement->execute([
                'fullname' => $fullname,
                'email' => $email,
                'password' => password_hash($password, PASSWORD_DEFAULT),
                'role' => 'user',
            ]);
        } catch (PDOException $exception) {
            if ((int) ($exception->errorInfo[1] ?? 0) === 1062) {
                throw new DomainException(
                    'Bu e-posta adresi zaten kullanılıyor.',
                    0,
                    $exception
                );
            }

            throw $exception;
        }

        $user = [
            'id' => (int) $this->pdo->lastInsertId(),
            'fullname' => $fullname,
            'email' => $email,
            'role' => 'user',
        ];
        $this->startAuthenticatedSession($user);

        return $user;
    }

    private function normalizeEmail(mixed $email): string
    {
        if (!is_string($email)) {
            return '';
        }

        $email = mb_strtolower(trim($email), 'UTF-8');
        if (strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return '';
        }

        return $email;
    }

    /**
     * @param array<string, mixed> $record
     * @return array{id: int, fullname: string, email: string, role: string}
     */
    private function publicUser(array $record): array
    {
        return [
            'id' => (int) $record['id'],
            'fullname' => (string) $record['fullname'],
            'email' => (string) $record['email'],
            'role' => (string) $record['role'],
        ];
    }

    /**
     * @param array{id: int, fullname: string, email: string, role: string} $user
     */
    private function startAuthenticatedSession(array $user): void
    {
        if (!session_regenerate_id(true)) {
            throw new RuntimeException('Güvenli oturum başlatılamadı.');
        }

        $_SESSION['loggedin'] = true;
        $_SESSION['user'] = $user;
    }

    private function requireActiveSession(): void
    {
        if (session_status() !== PHP_SESSION_ACTIVE) {
            throw new LogicException('AuthService kullanılmadan önce PHP oturumu başlatılmalıdır.');
        }
    }
}
