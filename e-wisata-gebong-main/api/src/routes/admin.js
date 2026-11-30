import { Router } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { isIsoDate } from '../validation.js';
import { bookingServices } from '../booking-config.js';
import { listBookingServices } from '../booking-services.js';
import { getSiteSettings } from '../site-settings.js';

const router = Router();
router.use(requireAuth, requireRole('ADMIN'));
const uploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      return callback(new Error('Unggahan hanya menerima gambar JPG, PNG, atau WebP.'));
    }
    callback(null, true);
  }
});

router.get('/summary', async (req, res, next) => {
  try {
    const [[summary]] = await pool.query(
      `SELECT
         SUM(CASE WHEN booking_status = 'PENDING' THEN 1 ELSE 0 END) AS pendingConfirmations,
         SUM(CASE WHEN visit_date = CURDATE() AND booking_status <> 'CANCELLED' THEN 1 ELSE 0 END) AS visitsToday,
         SUM(CASE WHEN created_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
                      AND created_at < DATE_ADD(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 1 MONTH)
                      AND booking_status <> 'CANCELLED'
                 THEN 1 ELSE 0 END) AS ordersThisMonth
       FROM bookings`
    );
    res.json({
      pendingConfirmations: Number(summary.pendingConfirmations || 0),
      visitsToday: Number(summary.visitsToday || 0),
      ordersThisMonth: Number(summary.ordersThisMonth || 0)
    });
  } catch (error) {
    next(error);
  }
});

    router.get('/services', async (req, res, next) => {
      try {
        const services = await listBookingServices(pool, { includeInactive: true });
        res.json(services.map((service) => ({
          slug: service.slug,
          name: service.name,
          category: service.category,
          description: service.description,
          price: service.price,
          priceUnit: service.priceUnit,
          badge: service.badge,
          imageUrl: service.images[0],
          available: service.available
        })));
      } catch (error) {
        next(error);
      }
    });

    router.put('/services/:slug', async (req, res, next) => {
      const service = bookingServices.find((item) => item.slug === req.params.slug);
      const { name, description, price, priceUnit, badge, imageUrl, available } = req.body;
      const cleanName = String(name || '').trim();
      const cleanDescription = String(description || '').trim();
      const cleanBadge = String(badge || '').trim();
      const cleanImage = String(imageUrl || '').trim();
      const cleanUnit = String(priceUnit || '').trim();
      const numericPrice = price === '' || price == null ? null : Number(price);
      if (!service) return res.status(404).json({ message: 'Layanan tidak ditemukan.' });
      if (cleanName.length < 2 || cleanName.length > 150
        || cleanDescription.length > 2000 || cleanBadge.length > 120
        || cleanImage.length > 500 || (cleanImage && !/^(\/images\/|https:\/\/)/.test(cleanImage))
        || (numericPrice != null && (!Number.isFinite(numericPrice) || numericPrice < 0))
        || (req.params.slug === 'tiket-masuk-kampung-adat' && numericPrice == null)
        || cleanUnit.length > 80 || typeof available !== 'boolean') {
        return res.status(400).json({ message: 'Periksa nama, deskripsi, harga, badge, foto, dan status layanan.' });
      }
      let connection;
      try {
        connection = await pool.getConnection();
        await connection.beginTransaction();
        await connection.execute(
          `UPDATE booking_services
           SET service_name = ?, description = ?, price = ?, price_unit = ?, badge = ?,
               image_url = ?, is_active = ?, updated_by = ?
           WHERE service_slug = ?`,
          [cleanName, cleanDescription, numericPrice, cleanUnit || null, cleanBadge,
            cleanImage || null, available, req.user.userId, req.params.slug]
        );
        if (req.params.slug === 'tiket-masuk-kampung-adat' && numericPrice != null) {
          await connection.execute('UPDATE site_settings SET entry_fee = ?, updated_by = ? WHERE settings_id = 1', [numericPrice, req.user.userId]);
        }
        await connection.commit();
        res.json({ message: 'Layanan berhasil diperbarui.' });
      } catch (error) {
        if (connection) await connection.rollback();
        next(error);
      } finally {
        if (connection) connection.release();
      }
    });

    router.get('/availability', async (req, res, next) => {
      const month = String(req.query.month || '');
      if (!/^\d{4}-\d{2}$/.test(month) || Number(month.slice(5, 7)) < 1 || Number(month.slice(5, 7)) > 12) {
        return res.status(400).json({ message: 'Bulan kalender tidak valid.' });
      }
      const monthStart = `${month}-01`;
      const [year, monthNumber] = month.split('-').map(Number);
      const nextMonth = new Date(Date.UTC(year, monthNumber, 1)).toISOString().slice(0, 10);
      try {
        const [bookings] = await pool.execute(
          `SELECT b.booking_id AS id, b.booking_code AS bookingCode, b.visit_date AS visitDate,
                  b.lodging_nights AS lodgingNights, b.booking_status AS bookingStatus,
                  b.group_size AS groupSize, u.full_name AS customerName
           FROM bookings b JOIN users u ON u.user_id = b.user_id
           WHERE b.service_slug = 'menginap-rumah-adat'
             AND b.booking_status <> 'CANCELLED' AND b.payment_status <> 'CANCELLED'
             AND b.visit_date < ? AND DATE_ADD(b.visit_date, INTERVAL b.lodging_nights DAY) > ?
           ORDER BY b.visit_date, b.booking_id`,
          [nextMonth, monthStart]
        );
        const [blocks] = await pool.execute(
          'SELECT blocked_date AS blockedDate, blocked_rooms AS blockedRooms, note FROM lodging_date_blocks WHERE blocked_date >= ? AND blocked_date < ?',
          [monthStart, nextMonth]
        );
        const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
        const days = Array.from({ length: daysInMonth }, (_, index) => {
          const date = `${month}-${String(index + 1).padStart(2, '0')}`;
          const nightlyBookings = bookings.filter((booking) => {
            const start = String(booking.visitDate).slice(0, 10);
            const end = new Date(`${start}T00:00:00Z`);
            end.setUTCDate(end.getUTCDate() + Number(booking.lodgingNights || 1));
            return start <= date && end.toISOString().slice(0, 10) > date;
          });
          const block = blocks.find((item) => String(item.blockedDate).slice(0, 10) === date);
          return {
            date,
            bookedRooms: nightlyBookings.length,
            blockedRooms: Number(block?.blockedRooms || 0),
            note: block?.note || '',
            bookings: nightlyBookings.map(({ id, bookingCode, bookingStatus, groupSize, customerName }) => ({
              id, bookingCode, bookingStatus, groupSize, customerName
            }))
          };
        });
        res.json({ month, capacity: 4, days });
      } catch (error) {
        next(error);
      }
    });

    router.post('/availability/blocks', async (req, res, next) => {
      const date = String(req.body.date || '');
      const rooms = Number(req.body.rooms);
      const note = String(req.body.note || '').trim();
      if (!isIsoDate(date) || date < new Date().toISOString().slice(0, 10)
        || !Number.isInteger(rooms) || rooms < 1 || rooms > 4 || note.length > 255) {
        return res.status(400).json({ message: 'Tanggal blokir, jumlah rumah (1–4), atau catatan tidak valid.' });
      }
      let connection;
      let lockAcquired = false;
      try {
        connection = await pool.getConnection();
        await connection.beginTransaction();
        const [[lock]] = await connection.query("SELECT GET_LOCK('gebong_lodging_booking', 10) AS acquired");
        lockAcquired = Number(lock.acquired) === 1;
        if (!lockAcquired) {
          await connection.rollback();
          return res.status(503).json({ message: 'Ketersediaan sedang diperiksa. Coba kembali sebentar lagi.' });
        }
        const [[occupied]] = await connection.execute(
          `SELECT COUNT(*) AS count FROM bookings
           WHERE service_slug = 'menginap-rumah-adat'
             AND booking_status <> 'CANCELLED' AND payment_status <> 'CANCELLED'
             AND visit_date <= ? AND DATE_ADD(visit_date, INTERVAL lodging_nights DAY) > ?`,
          [date, date]
        );
        if (Number(occupied.count) + rooms > 4) {
          await connection.rollback();
          return res.status(409).json({ message: `Tanggal tersebut hanya menyisakan ${Math.max(0, 4 - Number(occupied.count))} rumah yang dapat diblokir.` });
        }
        await connection.execute(
          `INSERT INTO lodging_date_blocks (blocked_date, blocked_rooms, note, updated_by)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE blocked_rooms = VALUES(blocked_rooms), note = VALUES(note), updated_by = VALUES(updated_by)`,
          [date, rooms, note || null, req.user.userId]
        );
        await connection.commit();
        res.json({ message: 'Tanggal berhasil diblokir.', date, blockedRooms: rooms });
      } catch (error) {
        if (connection) await connection.rollback();
        next(error);
      } finally {
        if (connection && lockAcquired) await connection.query("SELECT RELEASE_LOCK('gebong_lodging_booking')");
        if (connection) connection.release();
      }
    });

    router.delete('/availability/blocks/:date', async (req, res, next) => {
      if (!isIsoDate(req.params.date)) return res.status(400).json({ message: 'Tanggal blokir tidak valid.' });
      try {
        const [result] = await pool.execute(
          'DELETE FROM lodging_date_blocks WHERE blocked_date = ?',
          [req.params.date]
        );
        if (!result.affectedRows) return res.status(404).json({ message: 'Blokir tanggal tidak ditemukan.' });
        res.json({ message: 'Blokir tanggal berhasil dihapus.' });
      } catch (error) {
        next(error);
      }
    });

router.get('/guides', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT g.guide_id AS id, u.full_name AS name, u.email, u.phone_number AS phone,
              g.specialization, g.daily_rate AS dailyRate, g.status
       FROM guides g JOIN users u ON u.user_id = g.user_id ORDER BY g.guide_id`
    );
    res.json(rows.map((row) => ({ ...row, dailyRate: null })));
  } catch (error) {
    next(error);
  }
});

router.post('/guides', async (req, res, next) => {
  const { fullName, email, password, phone = null, specialization = '' } = req.body;
  const safeEmail = String(email || '').trim().toLowerCase();
  if (String(fullName || '').trim().length < 2
    || String(fullName || '').trim().length > 100
    || safeEmail.length > 190
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(safeEmail)
    || String(password || '').length < 8 || String(password || '').length > 72
    || !String(specialization).trim()
    || String(specialization).trim().length > 100
    || (phone && String(phone).length > 15)) {
    return res.status(400).json({ message: 'Lengkapi nama, email, kata sandi (8–72 karakter), dan spesialisasi.' });
  }
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const passwordHash = await bcrypt.hash(password, 12);
    const [userResult] = await connection.execute(
      'INSERT INTO users (full_name, phone_number, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [String(fullName).trim(), phone, safeEmail, passwordHash, 'GUIDE']
    );
    const [guideResult] = await connection.execute(
      'INSERT INTO guides (user_id, specialization, daily_rate, status) VALUES (?, ?, ?, ?)',
      [userResult.insertId, String(specialization).trim(), null, 'AVAILABLE']
    );
    await connection.commit();
    res.status(201).json({ id: guideResult.insertId });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Email tersebut sudah digunakan.' });
    }
    next(error);
  } finally {
    if (connection) connection.release();
  }
});

router.patch('/guides/:id/account', async (req, res, next) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (email.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || password.length < 8 || password.length > 72) {
    return res.status(400).json({ message: 'Email harus valid dan kata sandi harus 8–72 karakter.' });
  }
  try {
    const [guides] = await pool.execute(
      'SELECT user_id FROM guides WHERE guide_id = ?',
      [req.params.id]
    );
    if (!guides[0]) return res.status(404).json({ message: 'Pemandu tidak ditemukan.' });
    const passwordHash = await bcrypt.hash(password, 12);
    await pool.execute(
      'UPDATE users SET email = ?, password_hash = ? WHERE user_id = ? AND role = ?',
      [email, passwordHash, guides[0].user_id, 'GUIDE']
    );
    res.json({ message: 'Akun masuk pemandu berhasil diaktifkan.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Email tersebut sudah digunakan.' });
    }
    next(error);
  }
});

router.patch('/guides/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['AVAILABLE', 'BUSY'].includes(status)) {
      return res.status(400).json({ message: 'Status pemandu tidak valid.' });
    }
    const [result] = await pool.execute(
      'UPDATE guides SET status = ? WHERE guide_id = ?',
      [status, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Pemandu tidak ditemukan.' });
    res.json({ message: 'Status pemandu diperbarui.' });
  } catch (error) {
    next(error);
  }
});

router.put('/packages/:id', async (req, res, next) => {
  const { name, description = '', durationDays = 1, pricePerPerson = true, maxPeople = null, imageUrl = '', isPublished = true, attractionIds = [] } = req.body;
  if (!String(name || '').trim()
    || !Number.isInteger(Number(durationDays)) || Number(durationDays) < 1
    || !Array.isArray(attractionIds)) {
    return res.status(400).json({ message: 'Periksa nama, durasi, dan daftar tempat dalam paket.' });
  }
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [result] = await connection.execute(
      `UPDATE tour_packages SET package_name = ?, description = ?, duration_days = ?, price = ?,
       price_per_person = ?, max_people = ?, image_url = ?, is_published = ?
       WHERE package_id = ?`,
      [String(name).trim(), description, Number(durationDays), null, Boolean(pricePerPerson), maxPeople || null, imageUrl, Boolean(isPublished), req.params.id]
    );
    if (!result.affectedRows) {
      await connection.rollback();
      return res.status(404).json({ message: 'Paket wisata tidak ditemukan.' });
    }
    await connection.execute('DELETE FROM package_attractions WHERE package_id = ?', [req.params.id]);
    for (const [index, attractionId] of attractionIds.entries()) {
      await connection.execute(
        'INSERT INTO package_attractions (package_id, attraction_id, display_order) VALUES (?, ?, ?)',
        [req.params.id, Number(attractionId), index]
      );
    }
    await connection.commit();
    res.json({ message: 'Paket wisata diperbarui.' });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally {
    if (connection) connection.release();
  }
});

router.put('/events/:id', async (req, res, next) => {
  try {
    const { name, description = '', venue = '', startDate, endDate, imageUrl = '', isPublished = true } = req.body;
    if (!String(name || '').trim() || !isIsoDate(startDate) || !isIsoDate(endDate)
      || endDate < startDate) {
      return res.status(400).json({ message: 'Nama dan rentang tanggal event harus valid.' });
    }
    const [result] = await pool.execute(
      `UPDATE cultural_events SET event_name = ?, description = ?, venue = ?, start_date = ?,
       end_date = ?, ticket_price = ?, image_url = ?, is_published = ? WHERE event_id = ?`,
      [String(name).trim(), description, venue, startDate, endDate, null, imageUrl, Boolean(isPublished), req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Event tidak ditemukan.' });
    res.json({ message: 'Event diperbarui.' });
  } catch (error) {
    next(error);
  }
});

router.get('/settings', async (req, res, next) => {
  try {
    res.json(await getSiteSettings(pool));
  } catch (error) {
    next(error);
  }
});

router.put('/settings', async (req, res, next) => {
  const whatsappNumber = String(req.body.whatsappNumber || '').trim();
  const instagram = String(req.body.instagram || '').trim().replace(/^@/, '');
  const openingHours = String(req.body.openingHours || '').trim();
  const entryFee = Number(req.body.entryFee);
  const bankName = String(req.body.bankName || '').trim();
  const accountNumber = String(req.body.accountNumber || '').trim();
  const accountHolder = String(req.body.accountHolder || '').trim();
  if (!/^\d{8,15}$/.test(whatsappNumber) || !/^[A-Za-z0-9._]{1,30}$/.test(instagram)
    || openingHours.length < 3 || openingHours.length > 120
    || !Number.isFinite(entryFee) || entryFee < 0 || entryFee > 100000000
    || bankName.length > 100 || accountNumber.length > 80 || accountHolder.length > 120
    || (accountNumber && !/^[A-Za-z0-9 -]+$/.test(accountNumber))) {
    return res.status(400).json({ message: 'Periksa nomor WhatsApp, Instagram, jam buka, harga tiket, dan data rekening.' });
  }
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    await connection.execute(
      `UPDATE site_settings SET whatsapp_number = ?, instagram_handle = ?, opening_hours = ?,
       entry_fee = ?, bank_name = ?, bank_account_number = ?, bank_account_holder = ?, updated_by = ?
       WHERE settings_id = 1`,
      [whatsappNumber, instagram, openingHours, entryFee, bankName, accountNumber, accountHolder, req.user.userId]
    );
    await connection.execute(
      `UPDATE booking_services SET price = ?, updated_by = ?
       WHERE service_slug = 'tiket-masuk-kampung-adat'`,
      [entryFee, req.user.userId]
    );
    await connection.commit();
    res.json({ message: 'Pengaturan situs berhasil disimpan.', settings: await getSiteSettings(pool) });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally {
    if (connection) connection.release();
  }
});

router.get('/users', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT user_id AS id, full_name AS fullName, email, role, created_at AS createdAt
       FROM users ORDER BY created_at DESC, user_id DESC`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.patch('/users/:id/role', async (req, res, next) => {
  const userId = Number(req.params.id);
  const { role } = req.body;
  if (!Number.isSafeInteger(userId) || userId < 1 || !['USER', 'ADMIN'].includes(role)) {
    return res.status(400).json({ message: 'ID pengguna atau peran tidak valid.' });
  }
  if (userId === Number(req.user.userId) && role !== 'ADMIN') {
    return res.status(400).json({ message: 'Peran admin yang sedang digunakan tidak dapat diubah dari akun ini.' });
  }
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    let admins = [];
    if (role !== 'ADMIN') {
      [admins] = await connection.query("SELECT user_id FROM users WHERE role = 'ADMIN' FOR UPDATE");
    }
    const [users] = await connection.execute('SELECT role FROM users WHERE user_id = ? FOR UPDATE', [userId]);
    if (!users[0]) {
      await connection.rollback();
      return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    }
    if (users[0].role === 'ADMIN' && role !== 'ADMIN') {
      if (admins.length <= 1) {
        await connection.rollback();
        return res.status(409).json({ message: 'Peran admin terakhir tidak dapat dicabut.' });
      }
    }
    await connection.execute('UPDATE users SET role = ? WHERE user_id = ?', [role, userId]);
    await connection.commit();
    res.json({ message: 'Peran pengguna berhasil diperbarui.' });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally {
    if (connection) connection.release();
  }
});

router.post('/content/upload', (req, res, next) => {
  imageUpload.single('photo')(req, res, (error) => {
    if (error) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ message: 'Ukuran foto maksimal 3 MB.' });
      }
      if (error.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({ message: 'Pilih satu foto JPG, PNG, atau WebP.' });
      }
      return res.status(400).json({ message: error.message || 'Foto tidak dapat diunggah.' });
    }
    next();
  });
}, async (req, res, next) => {
  if (!req.file) return res.status(400).json({ message: 'Pilih foto yang akan diunggah.' });
  const buffer = req.file.buffer;
  let extension;
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) extension = '.jpg';
  else if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) extension = '.png';
  else if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') extension = '.webp';
  if (!extension) return res.status(400).json({ message: 'Isi file bukan gambar JPG, PNG, atau WebP yang valid.' });
  try {
    await mkdir(uploadDirectory, { recursive: true });
    const filename = `${randomUUID()}${extension}`;
    await writeFile(path.join(uploadDirectory, filename), buffer, { flag: 'wx' });
    res.status(201).json({ imageUrl: `/uploads/${filename}` });
  } catch (error) {
    next(error);
  }
});

const contentTypes = new Set(['PLACE', 'EXPERIENCE', 'AGENDA']);
const validImageUrl = (value) => !value || /^(\/(?:uploads|images)\/[A-Za-z0-9._/-]+|https:\/\/[^\s]+)$/.test(value);

async function listContent(type) {
  if (type === 'PLACE') {
    const [rows] = await pool.query(
      `SELECT attraction_id AS id, attraction_name AS title, category, description,
              image_url AS imageUrl, is_published AS isPublished,
              ST_X(location, 'axis-order=long-lat') AS longitude,
              ST_Y(location, 'axis-order=long-lat') AS latitude
       FROM attractions ORDER BY attraction_id`
    );
    return rows;
  }
  if (type === 'AGENDA') {
    const [rows] = await pool.query(
      `SELECT event_id AS id, event_name AS title, category, description, image_url AS imageUrl,
              start_date AS startDate, end_date AS endDate, is_published AS isPublished
       FROM cultural_events ORDER BY start_date DESC, event_id DESC`
    );
    return rows;
  }
  const [rows] = await pool.query(
    `SELECT content_id AS id, title, category, description, image_url AS imageUrl,
            is_published AS isPublished, display_order AS displayOrder
     FROM site_content WHERE content_type = 'EXPERIENCE' ORDER BY display_order, content_id`
  );
  return rows;
}

router.get('/content', async (req, res, next) => {
  const type = String(req.query.type || '');
  if (!contentTypes.has(type)) return res.status(400).json({ message: 'Jenis konten tidak valid.' });
  try {
    res.json(await listContent(type));
  } catch (error) {
    next(error);
  }
});

function validateContent(body) {
  const title = String(body.title || '').trim();
  const category = String(body.category || '').trim();
  const description = String(body.description || '').trim();
  const imageUrl = String(body.imageUrl || '').trim();
  const isPublished = body.isPublished === undefined ? true : body.isPublished;
  if (!title || title.length > 150 || !category || category.length > 100
    || description.length > 10000 || imageUrl.length > 500 || !validImageUrl(imageUrl)
    || typeof isPublished !== 'boolean') return null;
  if (body.type === 'PLACE' && !['RUMAH_ADAT', 'BUDAYA', 'FASILITAS'].includes(category)) return null;
  if (body.type === 'AGENDA' && (!isIsoDate(body.startDate) || !isIsoDate(body.endDate)
    || body.endDate < body.startDate)) return null;
  const longitude = Number(body.longitude);
  const latitude = Number(body.latitude);
  if (body.type === 'PLACE' && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180
    || !Number.isFinite(latitude) || latitude < -90 || latitude > 90)) return null;
  const displayOrder = body.displayOrder === undefined || body.displayOrder === '' ? 0 : Number(body.displayOrder);
  if (body.type === 'EXPERIENCE' && (!Number.isInteger(displayOrder) || displayOrder < 0 || displayOrder > 999)) return null;
  return { title, category, description, imageUrl, isPublished, longitude, latitude, displayOrder };
}

async function saveContent(type, id, fields) {
  const { title, category, description, imageUrl, isPublished, longitude, latitude, displayOrder } = fields;
  if (type === 'PLACE') {
    const values = [title, category, description || null, imageUrl || null, isPublished];
    if (id) {
      values.push(longitude, latitude, id);
      return pool.execute(
        `UPDATE attractions SET attraction_name = ?, category = ?, description = ?, image_url = ?,
         is_published = ?, location = ST_GeomFromText(?, 4326, 'axis-order=long-lat')
         WHERE attraction_id = ?`,
        [title, category, description || null, imageUrl || null, isPublished, `POINT(${longitude} ${latitude})`, id]
      );
    }
    return pool.execute(
      `INSERT INTO attractions
       (attraction_name, category, ticket_price, location, description, address, image_url, opening_hours, is_published)
       VALUES (?, ?, 10000, ST_GeomFromText(?, 4326, 'axis-order=long-lat'), ?, ?, ?, ?, ?)`,
      [title, category, `POINT(${longitude} ${latitude})`, description || null,
        'Kampung Adat Gebong Memarong, Belinyu, Bangka', imageUrl || null, 'Setiap hari, 07.00 - 20.00 WIB', isPublished]
    );
  }
  if (type === 'AGENDA') {
    const values = [title, category, description || null, imageUrl || null, fields.startDate, fields.endDate, isPublished];
    if (id) return pool.execute(
      `UPDATE cultural_events SET event_name = ?, category = ?, description = ?, image_url = ?,
       start_date = ?, end_date = ?, is_published = ? WHERE event_id = ?`,
      [...values, id]
    );
    return pool.execute(
      `INSERT INTO cultural_events
       (event_name, category, description, image_url, start_date, end_date, ticket_price, is_published)
       VALUES (?, ?, ?, ?, ?, ?, NULL, ?)`,
      values
    );
  }
  if (id) return pool.execute(
    `UPDATE site_content SET title = ?, category = ?, description = ?, image_url = ?,
     is_published = ?, display_order = ? WHERE content_id = ? AND content_type = 'EXPERIENCE'`,
    [title, category, description || null, imageUrl || null, isPublished, displayOrder, id]
  );
  return pool.execute(
    `INSERT INTO site_content (content_type, title, category, description, image_url, is_published, display_order)
     VALUES ('EXPERIENCE', ?, ?, ?, ?, ?, ?)`,
    [title, category, description || null, imageUrl || null, isPublished, displayOrder]
  );
}

router.post('/content', async (req, res, next) => {
  const type = String(req.body.type || '');
  if (!contentTypes.has(type)) return res.status(400).json({ message: 'Jenis konten tidak valid.' });
  const fields = validateContent({ ...req.body, type });
  if (!fields) return res.status(400).json({ message: 'Periksa judul, deskripsi, kategori, foto, dan tanggal konten.' });
  try {
    const [result] = await saveContent(type, null, { ...fields, ...req.body });
    res.status(201).json({ id: result.insertId, message: 'Konten berhasil ditambahkan.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Konten dengan judul tersebut sudah ada.' });
    next(error);
  }
});

router.put('/content/:type/:id', async (req, res, next) => {
  const type = String(req.params.type || '');
  const id = Number(req.params.id);
  if (!contentTypes.has(type) || !Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ message: 'Jenis atau ID konten tidak valid.' });
  }
  const fields = validateContent({ ...req.body, type });
  if (!fields) return res.status(400).json({ message: 'Periksa judul, deskripsi, kategori, foto, dan tanggal konten.' });
  try {
    const [result] = await saveContent(type, id, { ...fields, ...req.body });
    if (!result.affectedRows) return res.status(404).json({ message: 'Konten tidak ditemukan.' });
    res.json({ message: 'Konten berhasil diperbarui.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Konten dengan judul tersebut sudah ada.' });
    next(error);
  }
});

router.delete('/content/:type/:id', async (req, res, next) => {
  const type = String(req.params.type || '');
  const id = Number(req.params.id);
  if (!contentTypes.has(type) || !Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ message: 'Jenis atau ID konten tidak valid.' });
  }
  const table = type === 'PLACE' ? 'attractions' : type === 'AGENDA' ? 'cultural_events' : 'site_content';
  const key = type === 'PLACE' ? 'attraction_id' : type === 'AGENDA' ? 'event_id' : 'content_id';
  const where = type === 'EXPERIENCE' ? " AND content_type = 'EXPERIENCE'" : '';
  try {
    const [result] = await pool.execute(`DELETE FROM ${table} WHERE ${key} = ?${where}`, [id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Konten tidak ditemukan.' });
    res.json({ message: 'Konten berhasil dihapus.' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ message: 'Tempat ini masih digunakan dalam data pemesanan atau paket.' });
    }
    next(error);
  }
});

export default router;
