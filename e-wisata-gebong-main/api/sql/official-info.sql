-- Idempotent official visitor information and catalog seeds.
-- Existing users, accounts, bookings, and visits are intentionally not modified.

UPDATE attractions
SET ticket_price = 10000,
    address = 'Kampung Adat Gebong Memarong, Dusun Air Abik, Desa Gunung Muda, Kecamatan Belinyu, Kabupaten Bangka, Indonesia',
    location = ST_GeomFromText('POINT(105.8869851918791 -1.6663836637506522)', 4326, 'axis-order=long-lat'),
    opening_hours = 'Setiap hari, 07.00 - 20.00 WIB'
WHERE is_published = 1;

UPDATE attractions
SET description = 'Terdapat 7 rumah adat: 4 untuk penginapan, 2 untuk museum dan galeri kriya, dan 1 balai adat. Rumah adat Suku Lum (Lom), masyarakat adat Mapur, dibangun PT Timah Tbk bersama Lembaga Adat Mapur. Arsitektur Bubung Tujuh berupa rumah panggung kayu ibul, atap nipah, dinding kulit kayu, dan ikatan rotan tanpa paku.',
    image_url = '/images/hero-rumah-adat.jpg'
WHERE attraction_name = 'Rumah Adat Gebong Memarong';

UPDATE guides g
JOIN users u ON u.user_id = g.user_id
SET g.status = 'BUSY'
WHERE u.full_name IN ('Pemandu Contoh 1', 'Pemandu Contoh 2');

INSERT INTO attractions
  (attraction_name, category, ticket_price, location, description, address, image_url, opening_hours, is_published)
SELECT 'Museum dan Galeri Kriya', 'BUDAYA', 10000,
       ST_GeomFromText('POINT(105.8869851918791 -1.6663836637506522)', 4326, 'axis-order=long-lat'),
       'Dua rumah adat digunakan untuk museum dan galeri kriya. Pengunjung dapat mengenal koleksi dan kerajinan warga; hubungi pengelola untuk informasi kunjungan.',
       'Kampung Adat Gebong Memarong, Dusun Air Abik, Desa Gunung Muda, Kecamatan Belinyu, Kabupaten Bangka, Indonesia',
       '/images/pengalaman-kerajinan.jpg', 'Setiap hari, 07.00 - 20.00 WIB', 1
WHERE NOT EXISTS (SELECT 1 FROM attractions WHERE attraction_name = 'Museum dan Galeri Kriya');

INSERT INTO attractions
  (attraction_name, category, ticket_price, location, description, address, image_url, opening_hours, is_published)
SELECT 'Balai Adat', 'FASILITAS', 10000,
       ST_GeomFromText('POINT(105.8869851918791 -1.6663836637506522)', 4326, 'axis-order=long-lat'),
       'Satu rumah adat digunakan sebagai balai adat.',
       'Kampung Adat Gebong Memarong, Dusun Air Abik, Desa Gunung Muda, Kecamatan Belinyu, Kabupaten Bangka, Indonesia',
       '/images/hero-rumah-adat.jpg', 'Setiap hari, 07.00 - 20.00 WIB', 1
WHERE NOT EXISTS (SELECT 1 FROM attractions WHERE attraction_name = 'Balai Adat');

INSERT INTO attractions
  (attraction_name, category, ticket_price, location, description, address, image_url, opening_hours, is_published)
SELECT 'Tracking Hutan Adat', 'BUDAYA', 10000,
       ST_GeomFromText('POINT(105.8869851918791 -1.6663836637506522)', 4326, 'axis-order=long-lat'),
       'Tracking hutan adat merupakan salah satu kegiatan pengunjung. Reservasi dan tanyakan ketersediaan kepada pengelola.',
       'Kampung Adat Gebong Memarong, Dusun Air Abik, Desa Gunung Muda, Kecamatan Belinyu, Kabupaten Bangka, Indonesia',
       '/images/pengalaman-jelajah-alam.jpg', 'Setiap hari, 07.00 - 20.00 WIB', 1
WHERE NOT EXISTS (SELECT 1 FROM attractions WHERE attraction_name = 'Tracking Hutan Adat');

UPDATE guides SET daily_rate = NULL;
UPDATE tour_packages SET price = NULL WHERE package_name <> 'Lom Pedalaman';

INSERT INTO tour_packages
  (package_name, description, duration_days, price, price_per_person, image_url, is_published)
SELECT 'Lom Pedalaman',
       'Paket 12–13 Desember 2026, termasuk menginap, makan 3 kali, transportasi ke hutan Lom, dan kegiatan malam Terang Bulan.',
       2, 325000, 1, '/images/petualangan-wisata.jpg', 1
WHERE NOT EXISTS (SELECT 1 FROM tour_packages WHERE package_name = 'Lom Pedalaman');

UPDATE tour_packages
SET description = 'Paket 12–13 Desember 2026, termasuk menginap, makan 3 kali, transportasi ke hutan Lom, dan kegiatan malam Terang Bulan.',
    duration_days = 2,
    price = 325000,
    price_per_person = 1,
    image_url = '/images/petualangan-wisata.jpg',
    is_published = 1
WHERE package_name = 'Lom Pedalaman';

INSERT INTO package_attractions (package_id, attraction_id, display_order)
SELECT p.package_id, a.attraction_id, 0
FROM tour_packages p
JOIN attractions a ON a.attraction_name = 'Tracking Hutan Adat'
WHERE p.package_name = 'Lom Pedalaman'
  AND NOT EXISTS (
    SELECT 1 FROM package_attractions pa
    WHERE pa.package_id = p.package_id AND pa.attraction_id = a.attraction_id
  );

UPDATE cultural_events SET ticket_price = NULL WHERE event_name <> 'Lom Pedalaman';

INSERT INTO cultural_events
  (event_name, description, venue, start_date, end_date, ticket_price, image_url, is_published)
SELECT 'Lom Pedalaman',
       'Paket 12–13 Desember 2026, termasuk menginap, makan 3 kali, transportasi ke hutan Lom, dan kegiatan malam Terang Bulan.',
       'Kampung Adat Gebong Memarong, Dusun Air Abik, Desa Gunung Muda, Kecamatan Belinyu, Kabupaten Bangka, Indonesia',
       '2026-12-12', '2026-12-13', 325000, '/images/petualangan-wisata.jpg', 1
WHERE NOT EXISTS (
  SELECT 1 FROM cultural_events
  WHERE event_name = 'Lom Pedalaman' AND start_date = '2026-12-12' AND end_date = '2026-12-13'
);

UPDATE cultural_events
SET description = 'Paket 12–13 Desember 2026, termasuk menginap, makan 3 kali, transportasi ke hutan Lom, dan kegiatan malam Terang Bulan.',
    venue = 'Kampung Adat Gebong Memarong, Dusun Air Abik, Desa Gunung Muda, Kecamatan Belinyu, Kabupaten Bangka, Indonesia',
    ticket_price = 325000,
    image_url = '/images/petualangan-wisata.jpg',
    is_published = 1
WHERE event_name = 'Lom Pedalaman'
  AND start_date = '2026-12-12' AND end_date = '2026-12-13';
