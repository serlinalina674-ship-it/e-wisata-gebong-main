-- Import the supplied ewisata_gebong_memarong database first, then run this once.
-- Existing tables and rows are retained; new account hashes remain nullable for imported users.

ALTER TABLE users
  ADD COLUMN email VARCHAR(190) NULL UNIQUE AFTER phone_number,
  ADD COLUMN password_hash VARCHAR(255) NULL AFTER email;

ALTER TABLE attractions
  ADD COLUMN description TEXT NULL AFTER attraction_name,
  ADD COLUMN address VARCHAR(255) NULL AFTER description,
  ADD COLUMN image_url VARCHAR(500) NULL AFTER address,
  ADD COLUMN opening_hours VARCHAR(120) NULL AFTER image_url,
  ADD COLUMN is_published TINYINT(1) NOT NULL DEFAULT 1 AFTER opening_hours;

CREATE TABLE tour_packages (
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

CREATE TABLE package_attractions (
  package_id INT NOT NULL,
  attraction_id INT NOT NULL,
  display_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (package_id, attraction_id),
  CONSTRAINT fk_package_attractions_package FOREIGN KEY (package_id)
    REFERENCES tour_packages (package_id) ON DELETE CASCADE,
  CONSTRAINT fk_package_attractions_attraction FOREIGN KEY (attraction_id)
    REFERENCES attractions (attraction_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE cultural_events (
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

CREATE TABLE guide_availability (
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

ALTER TABLE bookings
  ADD COLUMN booking_type ENUM('VISIT','GUIDE','PACKAGE','EVENT') NOT NULL DEFAULT 'VISIT' AFTER guide_id,
  ADD COLUMN attraction_id INT NULL AFTER booking_type,
  ADD COLUMN package_id INT NULL AFTER attraction_id,
  ADD COLUMN event_id INT NULL AFTER package_id,
  ADD COLUMN notes VARCHAR(1000) NULL AFTER group_size,
  ADD COLUMN payment_method ENUM('CASH','BANK_TRANSFER','ONSITE') NULL AFTER payment_status,
  ADD COLUMN payment_reference VARCHAR(120) NULL AFTER payment_method,
  ADD COLUMN paid_at TIMESTAMP NULL AFTER payment_reference,
  ADD COLUMN created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP AFTER paid_at,
  ADD COLUMN active_guide_date DATE GENERATED ALWAYS AS (
    CASE WHEN guide_id IS NOT NULL AND payment_status <> 'CANCELLED' THEN visit_date ELSE NULL END
  ) STORED AFTER created_at,
  ADD KEY idx_bookings_date_status (visit_date, payment_status),
  ADD UNIQUE KEY uq_bookings_guide_date (guide_id, active_guide_date),
  ADD CONSTRAINT fk_bookings_attraction FOREIGN KEY (attraction_id)
    REFERENCES attractions (attraction_id),
  ADD CONSTRAINT fk_bookings_package FOREIGN KEY (package_id)
    REFERENCES tour_packages (package_id),
  ADD CONSTRAINT fk_bookings_event FOREIGN KEY (event_id)
    REFERENCES cultural_events (event_id);
