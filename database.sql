-- =============================================================
-- Merthtml tekli MySQL şema dosyası
-- Bu dosya, proje içindeki ayrı SQL kaynaklarını tek seferde
-- kurmak için birleştirilmiş bir şemadır.
-- =============================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";

-- -------------------------------------------------------------
-- 1) Ana web sitesi veritabanı
-- -------------------------------------------------------------

CREATE DATABASE IF NOT EXISTS website_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
USE website_db;

CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    fullname VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL DEFAULT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    INDEX idx_users_role (role),
    INDEX idx_users_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS posts (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_posts_user_id (user_id),
    CONSTRAINT fk_posts_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS comments (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    post_id INT UNSIGNED NOT NULL,
    user_id INT UNSIGNED NOT NULL,
    comment TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_comments_post_id (post_id),
    INDEX idx_comments_user_id (user_id),
    CONSTRAINT fk_comments_post
        FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
    CONSTRAINT fk_comments_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categories (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS post_categories (
    post_id INT UNSIGNED NOT NULL,
    category_id INT UNSIGNED NOT NULL,
    PRIMARY KEY (post_id, category_id),
    INDEX idx_post_categories_category_id (category_id),
    CONSTRAINT fk_post_categories_post
        FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
    CONSTRAINT fk_post_categories_category
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tags (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS post_tags (
    post_id INT UNSIGNED NOT NULL,
    tag_id INT UNSIGNED NOT NULL,
    PRIMARY KEY (post_id, tag_id),
    INDEX idx_post_tags_tag_id (tag_id),
    CONSTRAINT fk_post_tags_post
        FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
    CONSTRAINT fk_post_tags_tag
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS settings (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    site_name VARCHAR(100) NOT NULL UNIQUE,
    site_description TEXT,
    admin_email VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS media (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(255) NOT NULL UNIQUE,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO users (fullname, email, password, role)
VALUES (
    'Test Kullanıcı',
    'test@test.com',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'admin'
)
ON DUPLICATE KEY UPDATE email = email;

INSERT INTO categories (name)
VALUES ('Genel'), ('Teknoloji'), ('Sağlık'), ('Spor')
ON DUPLICATE KEY UPDATE name = name;

INSERT INTO tags (name)
VALUES ('PHP'), ('MySQL'), ('JavaScript'), ('HTML'), ('CSS')
ON DUPLICATE KEY UPDATE name = name;

INSERT INTO settings (site_name, site_description, admin_email)
VALUES ('My Website', 'Bu benim web sitem.', 'admin@test.com')
ON DUPLICATE KEY UPDATE site_name = site_name;

INSERT INTO media (file_name, file_path)
VALUES ('example.jpg', '/uploads/example.jpg')
ON DUPLICATE KEY UPDATE file_name = file_name;

-- -------------------------------------------------------------
-- 2) Ayrı giriş oturumları veritabanı
-- -------------------------------------------------------------

CREATE DATABASE IF NOT EXISTS login_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
USE login_db;

CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL DEFAULT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    INDEX idx_login_users_username (username),
    INDEX idx_login_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
    session_id VARCHAR(255) PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_activity TIMESTAMP NULL DEFAULT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    CONSTRAINT fk_login_sessions_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS login_attempts (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50),
    ip_address VARCHAR(45),
    attempt_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    success BOOLEAN DEFAULT FALSE,
    INDEX idx_login_attempts_ip (ip_address),
    INDEX idx_login_attempts_time (attempt_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_roles (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    role_name ENUM('admin', 'user', 'moderator') DEFAULT 'user',
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_login_roles_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS password_resets (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    reset_token VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NULL DEFAULT NULL,
    is_used BOOLEAN DEFAULT FALSE,
    CONSTRAINT fk_login_resets_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO users (username, password, email)
VALUES (
    'admin',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'admin@example.com'
)
ON DUPLICATE KEY UPDATE email = email;

INSERT INTO user_roles (user_id, role_name)
SELECT id, 'admin' FROM users WHERE username = 'admin'
ON DUPLICATE KEY UPDATE role_name = role_name;

-- -------------------------------------------------------------
-- 3) Test veritabanı
-- -------------------------------------------------------------

CREATE DATABASE IF NOT EXISTS test_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
USE test_db;

CREATE TABLE IF NOT EXISTS test_table (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS posts (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_test_posts_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO test_table (name)
SELECT 'Test Name 1'
WHERE NOT EXISTS (SELECT 1 FROM test_table WHERE name = 'Test Name 1');

INSERT INTO test_table (name)
SELECT 'Test Name 2'
WHERE NOT EXISTS (SELECT 1 FROM test_table WHERE name = 'Test Name 2');

-- -------------------------------------------------------------
-- 4) CarbonPHP üçüncü taraf veritabanı
-- -------------------------------------------------------------

CREATE DATABASE IF NOT EXISTS carbonphp
    CHARACTER SET latin1
    COLLATE latin1_swedish_ci;
USE carbonphp;

CREATE TABLE IF NOT EXISTS carbon (
    entity_pk BINARY(16) NOT NULL,
    entity_fk BINARY(16) DEFAULT '0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0',
    PRIMARY KEY (entity_pk),
    UNIQUE KEY carbon_entity_pk_uindex (entity_pk),
    KEY carbon_entity_fk (entity_fk),
    CONSTRAINT carbon_entity_fk
        FOREIGN KEY (entity_fk) REFERENCES carbon(entity_pk)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

CREATE TABLE IF NOT EXISTS carbon_reports (
    log_level VARCHAR(20) DEFAULT NULL,
    report TEXT,
    date VARCHAR(22) NOT NULL,
    call_trace TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

CREATE TABLE IF NOT EXISTS carbon_tags (
    tag_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tag_description TEXT NOT NULL,
    tag_name TEXT,
    UNIQUE KEY carbon_tag_id_uindex (tag_id)
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

CREATE TABLE IF NOT EXISTS carbon_tag (
    entity_id BINARY(16) NOT NULL,
    user_id BINARY(16) DEFAULT NULL,
    tag_id INT UNSIGNED NOT NULL,
    creation_date INT UNSIGNED NOT NULL,
    KEY carbon_tag_entity_fk (entity_id),
    KEY carbon_tag_user_fk (user_id),
    KEY carbon_tag_tag_fk (tag_id),
    CONSTRAINT carbon_tag_entity_fk
        FOREIGN KEY (entity_id) REFERENCES carbon(entity_pk)
        ON DELETE CASCADE,
    CONSTRAINT carbon_tag_user_fk
        FOREIGN KEY (user_id) REFERENCES carbon(entity_pk)
        ON DELETE SET NULL,
    CONSTRAINT carbon_tag_tag_fk
        FOREIGN KEY (tag_id) REFERENCES carbon_tags(tag_id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

CREATE TABLE IF NOT EXISTS sessions (
    user_id BINARY(16) NOT NULL,
    user_ip BINARY(16) DEFAULT NULL,
    session_id VARCHAR(255) PRIMARY KEY,
    session_expires DATETIME NOT NULL,
    session_data TEXT,
    user_online_status BOOLEAN DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=latin1;
