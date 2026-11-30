-- Idempotent schema upgrade. Safe to run again after a partial or complete upgrade.
-- The setup script imports this after initial.sql has been imported or verified.

SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'users' AND column_name = 'email'), 'SELECT 1', 'ALTER TABLE users ADD COLUMN email VARCHAR(190) NULL AFTER phone_number');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'users' AND column_name = 'password_hash'), 'SELECT 1', 'ALTER TABLE users ADD COLUMN password_hash VARCHAR(255) NULL AFTER email');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'users' AND index_name = 'uq_users_email'), 'SELECT 1', 'ALTER TABLE users ADD UNIQUE KEY uq_users_email (email)');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;

SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'attractions' AND column_name = 'description'), 'SELECT 1', 'ALTER TABLE attractions ADD COLUMN description TEXT NULL AFTER attraction_name');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'attractions' AND column_name = 'address'), 'SELECT 1', 'ALTER TABLE attractions ADD COLUMN address VARCHAR(255) NULL AFTER description');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'attractions' AND column_name = 'image_url'), 'SELECT 1', 'ALTER TABLE attractions ADD COLUMN image_url VARCHAR(500) NULL AFTER address');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'attractions' AND column_name = 'opening_hours'), 'SELECT 1', 'ALTER TABLE attractions ADD COLUMN opening_hours VARCHAR(120) NULL AFTER image_url');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'attractions' AND column_name = 'is_published'), 'SELECT 1', 'ALTER TABLE attractions ADD COLUMN is_published TINYINT(1) NOT NULL DEFAULT 1 AFTER opening_hours');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;

CREATE TABLE IF NOT EXISTS tour_packages (
  package_id INT NOT NULL AUTO_INCREMENT,
  package_name VARCHAR(150) NOT NULL,
  description TEXT NULL,
  duration_days SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  price DECIMAL(10,2) NULL DEFAULT NULL,
  price_per_person TINYINT(1) NOT NULL DEFAULT 1,
  max_people SMALLINT UNSIGNED NULL,
  image_url VARCHAR(500) NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (package_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS package_attractions (
  package_id INT NOT NULL,
  attraction_id INT NOT NULL,
  display_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (package_id, attraction_id),
  CONSTRAINT fk_package_attractions_package FOREIGN KEY (package_id)
    REFERENCES tour_packages (package_id) ON DELETE CASCADE,
  CONSTRAINT fk_package_attractions_attraction FOREIGN KEY (attraction_id)
    REFERENCES attractions (attraction_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cultural_events (
  event_id INT NOT NULL AUTO_INCREMENT,
  event_name VARCHAR(150) NOT NULL,
  description TEXT NULL,
  venue VARCHAR(255) NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  ticket_price DECIMAL(10,2) NULL DEFAULT NULL,
  image_url VARCHAR(500) NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (event_id),
  KEY idx_cultural_events_dates (start_date, end_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'cultural_events' AND column_name = 'category'), 'SELECT 1', 'ALTER TABLE cultural_events ADD COLUMN category VARCHAR(100) NOT NULL DEFAULT ''Agenda budaya'' AFTER event_name');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;

CREATE TABLE IF NOT EXISTS guide_availability (
  availability_id INT NOT NULL AUTO_INCREMENT,
  guide_id INT NOT NULL,
  available_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (availability_id),
  UNIQUE KEY uq_guide_availability_date (guide_id, available_date),
  CONSTRAINT fk_guide_availability_guide FOREIGN KEY (guide_id)
    REFERENCES guides (guide_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE tour_packages MODIFY price DECIMAL(10,2) NULL DEFAULT NULL;
ALTER TABLE cultural_events MODIFY ticket_price DECIMAL(10,2) NULL DEFAULT NULL;

SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'booking_type'), 'SELECT 1', 'ALTER TABLE bookings ADD COLUMN booking_type ENUM(''VISIT'',''GUIDE'',''PACKAGE'',''EVENT'') NOT NULL DEFAULT ''VISIT'' AFTER guide_id');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'attraction_id'), 'SELECT 1', 'ALTER TABLE bookings ADD COLUMN attraction_id INT NULL AFTER booking_type');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'package_id'), 'SELECT 1', 'ALTER TABLE bookings ADD COLUMN package_id INT NULL AFTER attraction_id');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'event_id'), 'SELECT 1', 'ALTER TABLE bookings ADD COLUMN event_id INT NULL AFTER package_id');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'notes'), 'SELECT 1', 'ALTER TABLE bookings ADD COLUMN notes VARCHAR(1000) NULL AFTER group_size');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'payment_method'), 'SELECT 1', 'ALTER TABLE bookings ADD COLUMN payment_method ENUM(''CASH'',''BANK_TRANSFER'',''ONSITE'') NULL AFTER payment_status');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'payment_reference'), 'SELECT 1', 'ALTER TABLE bookings ADD COLUMN payment_reference VARCHAR(120) NULL AFTER payment_method');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'paid_at'), 'SELECT 1', 'ALTER TABLE bookings ADD COLUMN paid_at TIMESTAMP NULL AFTER payment_reference');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'created_at'), 'SELECT 1', 'ALTER TABLE bookings ADD COLUMN created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP AFTER paid_at');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'active_guide_date'), 'SELECT 1', 'ALTER TABLE bookings ADD COLUMN active_guide_date DATE GENERATED ALWAYS AS (CASE WHEN guide_id IS NOT NULL AND payment_status <> ''CANCELLED'' THEN visit_date ELSE NULL END) STORED AFTER created_at');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;

SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'bookings' AND index_name = 'idx_bookings_date_status'), 'SELECT 1', 'ALTER TABLE bookings ADD KEY idx_bookings_date_status (visit_date, payment_status)');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'bookings' AND index_name = 'uq_bookings_guide_date'), 'SELECT 1', 'ALTER TABLE bookings ADD UNIQUE KEY uq_bookings_guide_date (guide_id, active_guide_date)');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema = DATABASE() AND table_name = 'bookings' AND constraint_name = 'fk_bookings_attraction'), 'SELECT 1', 'ALTER TABLE bookings ADD CONSTRAINT fk_bookings_attraction FOREIGN KEY (attraction_id) REFERENCES attractions (attraction_id)');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema = DATABASE() AND table_name = 'bookings' AND constraint_name = 'fk_bookings_package'), 'SELECT 1', 'ALTER TABLE bookings ADD CONSTRAINT fk_bookings_package FOREIGN KEY (package_id) REFERENCES tour_packages (package_id)');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema = DATABASE() AND table_name = 'bookings' AND constraint_name = 'fk_bookings_event'), 'SELECT 1', 'ALTER TABLE bookings ADD CONSTRAINT fk_bookings_event FOREIGN KEY (event_id) REFERENCES cultural_events (event_id)');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;

ALTER TABLE guide_availability MODIFY start_time TIME NOT NULL, MODIFY end_time TIME NOT NULL;

SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'booking_type' AND column_type LIKE '%SERVICE%'), 'SELECT 1', 'ALTER TABLE bookings MODIFY booking_type ENUM(''VISIT'',''GUIDE'',''PACKAGE'',''EVENT'',''SERVICE'') NOT NULL DEFAULT ''VISIT''');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'service_slug'), 'SELECT 1', 'ALTER TABLE bookings ADD COLUMN service_slug VARCHAR(100) NULL AFTER event_id');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'booking_code'), 'SELECT 1', 'ALTER TABLE bookings ADD COLUMN booking_code VARCHAR(24) NULL AFTER service_slug');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'customer_whatsapp'), 'SELECT 1', 'ALTER TABLE bookings ADD COLUMN customer_whatsapp VARCHAR(20) NULL AFTER booking_code');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'lodging_nights'), 'SELECT 1', 'ALTER TABLE bookings ADD COLUMN lodging_nights SMALLINT UNSIGNED NOT NULL DEFAULT 1 AFTER group_size');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'bookings' AND column_name = 'booking_status'), 'SELECT 1', 'ALTER TABLE bookings ADD COLUMN booking_status ENUM(''PENDING'',''CONFIRMED'',''COMPLETED'',''CANCELLED'') NOT NULL DEFAULT ''PENDING'' AFTER payment_status');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'bookings' AND index_name = 'uq_bookings_booking_code'), 'SELECT 1', 'ALTER TABLE bookings ADD UNIQUE KEY uq_bookings_booking_code (booking_code)');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
SET @upgrade_ddl = IF(EXISTS(SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'bookings' AND index_name = 'idx_bookings_service_dates'), 'SELECT 1', 'ALTER TABLE bookings ADD KEY idx_bookings_service_dates (service_slug, visit_date, booking_status)');
PREPARE upgrade_stmt FROM @upgrade_ddl; EXECUTE upgrade_stmt; DEALLOCATE PREPARE upgrade_stmt;
