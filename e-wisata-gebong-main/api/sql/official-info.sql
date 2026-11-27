-- Run after initial.sql and upgrade.sql to align stored visitor information.

UPDATE attractions
SET ticket_price = 10000,
    address = 'Kampung Adat Gebong Memarong, Dusun Air Abik, Desa Gunung Muda, Kecamatan Belinyu, Kabupaten Bangka, Indonesia',
    location = ST_GeomFromText('POINT(105.8869851918791 -1.6663836637506522)', 4326, 'axis-order=long-lat'),
    opening_hours = 'Setiap hari, 07.00 - 20.00 WIB';

ALTER TABLE tour_packages
  MODIFY price DECIMAL(10,2) NULL DEFAULT NULL;
ALTER TABLE cultural_events
  MODIFY ticket_price DECIMAL(10,2) NULL DEFAULT NULL;

UPDATE guides SET daily_rate = NULL;
UPDATE tour_packages SET price = NULL;
UPDATE cultural_events SET ticket_price = NULL;

ALTER TABLE guide_availability
  MODIFY start_time TIME NOT NULL,
  MODIFY end_time TIME NOT NULL;

UPDATE bookings
SET total_amount = CASE
  WHEN booking_type = 'VISIT' AND guide_id IS NULL THEN 10000 * group_size
  ELSE NULL
END;
