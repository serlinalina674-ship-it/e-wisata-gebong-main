-- Idempotent role migration and admin base setup.
SET @admin_role_ddl = IF(
  EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'users' AND column_name = 'role'),
  'ALTER TABLE users MODIFY role ENUM(''USER'',''ADMIN'',''GUIDE'',''VISITOR'') NOT NULL DEFAULT ''USER''',
  'ALTER TABLE users ADD COLUMN role ENUM(''USER'',''ADMIN'',''GUIDE'',''VISITOR'') NOT NULL DEFAULT ''USER'' AFTER password_hash'
);
PREPARE admin_role_stmt FROM @admin_role_ddl;
EXECUTE admin_role_stmt;
DEALLOCATE PREPARE admin_role_stmt;

UPDATE users SET role = 'USER' WHERE role = 'VISITOR';

SET @updated_by_ddl = IF(
  EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'updated_by'),
  'SELECT 1',
  'ALTER TABLE bookings ADD COLUMN updated_by INT NULL AFTER created_at'
);
PREPARE updated_by_stmt FROM @updated_by_ddl;
EXECUTE updated_by_stmt;
DEALLOCATE PREPARE updated_by_stmt;

SET @updated_at_ddl = IF(
  EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'updated_at'),
  'SELECT 1',
  'ALTER TABLE bookings ADD COLUMN updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER updated_by'
);
PREPARE updated_at_stmt FROM @updated_at_ddl;
EXECUTE updated_at_stmt;
DEALLOCATE PREPARE updated_at_stmt;

CREATE TABLE IF NOT EXISTS booking_services (
  service_slug VARCHAR(100) NOT NULL,
  service_name VARCHAR(150) NOT NULL,
  category VARCHAR(50) NOT NULL,
  price DECIMAL(10,2) NULL,
  price_unit VARCHAR(80) NULL,
  badge VARCHAR(120) NOT NULL DEFAULT '',
  description TEXT NULL,
  image_url VARCHAR(500) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  updated_by INT NULL,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (service_slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO booking_services
  (service_slug, service_name, category, price, price_unit, badge, description, image_url)
VALUES
  ('tiket-masuk-kampung-adat', 'Tiket Masuk Kampung Adat', 'Tiket', 10000, 'orang', 'Buka 07.00 - 20.00', 'Tiket masuk Kampung Adat Gebong Memarong. Buka setiap hari pukul 07.00 - 20.00 WIB.', '/images/hero-rumah-adat.jpg'),
  ('menginap-rumah-adat', 'Menginap di Rumah Adat', 'Menginap', 50000, 'orang / malam', '4 rumah tersedia', 'Menginap di rumah Bubung Tujuh dari kayu ibul dan beratap nipah. Satu rumah untuk satu keluarga.', '/images/pengalaman-menginap.jpg'),
  ('paket-lom-pedalaman', 'Paket Lom Pedalaman (12-13 Des 2026)', 'Paket', 325000, 'orang', 'Menginap + makan 3x', 'Paket Lom Pedalaman pada 12-13 Desember 2026.', '/images/pengalaman-jelajah-alam.jpg'),
  ('makan-bedulang', 'Makan Bedulang', 'Kegiatan', NULL, NULL, 'Perlu reservasi', 'Makan bedulang adalah tradisi makan bersama. Reservasi melalui pengelola.', '/images/pengalaman-kuliner.jpg'),
  ('belajar-menganyam-dan-membatik', 'Belajar Menganyam dan Membatik', 'Kegiatan', NULL, NULL, 'Hubungi pengelola', 'Belajar menganyam dan membatik ecoprint bersama pengelola.', '/images/pengalaman-kerajinan.jpg'),
  ('pertunjukan-tari-silat-musik', 'Pertunjukan Tari/Silat/Musik', 'Kegiatan', NULL, NULL, 'Jadwal menyesuaikan', 'Pertunjukan Tari Campak, Campak Darat, Mak Inang, Silat Mapur, dan musik Buluh Perindu.', '/images/agenda-tari.jpg'),
  ('tracking-hutan-adat', 'Tracking Hutan Adat', 'Kegiatan', NULL, NULL, 'Hubungi pengelola', 'Kegiatan tracking di hutan adat dengan reservasi melalui pengelola.', '/images/pengalaman-jelajah-alam.jpg')
ON DUPLICATE KEY UPDATE service_slug = VALUES(service_slug);

CREATE TABLE IF NOT EXISTS lodging_date_blocks (
  blocked_date DATE NOT NULL,
  blocked_rooms TINYINT UNSIGNED NOT NULL,
  note VARCHAR(255) NULL,
  updated_by INT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (blocked_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_content (
  content_id INT NOT NULL AUTO_INCREMENT,
  content_key VARCHAR(100) NULL,
  content_type ENUM('EXPERIENCE') NOT NULL DEFAULT 'EXPERIENCE',
  title VARCHAR(150) NOT NULL,
  description TEXT NULL,
  category VARCHAR(100) NOT NULL,
  image_url VARCHAR(500) NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  display_order SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (content_id),
  UNIQUE KEY uq_site_content_type_title (content_type, title),
  UNIQUE KEY uq_site_content_key (content_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @site_content_key_ddl = IF(
  EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'site_content' AND column_name = 'content_key'),
  'SELECT 1',
  'ALTER TABLE site_content ADD COLUMN content_key VARCHAR(100) NULL AFTER content_id'
);
PREPARE site_content_key_stmt FROM @site_content_key_ddl;
EXECUTE site_content_key_stmt;
DEALLOCATE PREPARE site_content_key_stmt;

SET @site_content_key_index_ddl = IF(
  EXISTS(SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'site_content' AND index_name = 'uq_site_content_key'),
  'SELECT 1',
  'ALTER TABLE site_content ADD UNIQUE KEY uq_site_content_key (content_key)'
);
PREPARE site_content_key_index_stmt FROM @site_content_key_index_ddl;
EXECUTE site_content_key_index_stmt;
DEALLOCATE PREPARE site_content_key_index_stmt;

UPDATE site_content SET content_key = 'initial-experience-culture'
WHERE content_type = 'EXPERIENCE' AND title = 'Seni dan budaya' AND content_key IS NULL;
UPDATE site_content SET content_key = 'initial-experience-craft'
WHERE content_type = 'EXPERIENCE' AND title = 'Belajar kriya' AND content_key IS NULL;
UPDATE site_content SET content_key = 'initial-experience-food'
WHERE content_type = 'EXPERIENCE' AND title = 'Kuliner Mapur' AND content_key IS NULL;
UPDATE site_content SET content_key = 'initial-experience-nature'
WHERE content_type = 'EXPERIENCE' AND title = 'Alam dan kebun' AND content_key IS NULL;

INSERT INTO site_content (content_key, content_type, title, description, category, image_url, display_order)
VALUES
  ('initial-experience-culture', 'EXPERIENCE', 'Seni dan budaya', 'Kenali Tari Campak, Campak Darat, Mak Inang, Silat Mapur, musik Buluh Perindu, dan permainan tradisional Mapur.', 'Budaya', '/images/agenda-tari.jpg', 1),
  ('initial-experience-craft', 'EXPERIENCE', 'Belajar kriya', 'Belajar menganyam dan membatik ecoprint, serta berbelanja kerajinan di galeri warga.', 'Kriya', '/images/pengalaman-kerajinan.jpg', 2),
  ('initial-experience-food', 'EXPERIENCE', 'Kuliner Mapur', 'Makan bedulang, tradisi makan bersama.', 'Kuliner', '/images/pengalaman-kuliner.jpg', 3),
  ('initial-experience-nature', 'EXPERIENCE', 'Alam dan kebun', 'Berkebun lada, menanam padi, dan tracking hutan adat.', 'Alam', '/images/pengalaman-jelajah-alam.jpg', 4)
ON DUPLICATE KEY UPDATE content_id = content_id;

CREATE TABLE IF NOT EXISTS site_settings (
  settings_id TINYINT UNSIGNED NOT NULL,
  whatsapp_number VARCHAR(20) NOT NULL,
  instagram_handle VARCHAR(50) NOT NULL,
  opening_hours VARCHAR(120) NOT NULL,
  entry_fee DECIMAL(10,2) NOT NULL DEFAULT 10000,
  bank_name VARCHAR(100) NOT NULL DEFAULT '',
  bank_account_number VARCHAR(80) NOT NULL DEFAULT '',
  bank_account_holder VARCHAR(120) NOT NULL DEFAULT '',
  updated_by INT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (settings_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO site_settings
  (settings_id, whatsapp_number, instagram_handle, opening_hours, entry_fee, bank_name, bank_account_number, bank_account_holder)
VALUES
  (1, '6283827476848', 'gebongmemarong', 'Setiap hari, 07.00 - 20.00 WIB', 10000, '', '', '')
ON DUPLICATE KEY UPDATE settings_id = settings_id;
