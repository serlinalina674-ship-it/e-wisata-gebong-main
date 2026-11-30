import { Router } from 'express';
import pool from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { isIsoDate } from '../validation.js';
import { findBookingService, listBookingServices } from '../booking-services.js';

const router = Router();

function bookingStatusLabelServer(status) {
  return ({
    PENDING: 'Menunggu konfirmasi',
    CONFIRMED: 'Dikonfirmasi',
    COMPLETED: 'Selesai',
    CANCELLED: 'Dibatalkan'
  })[status] || status;
}

router.post('/marketplace', requireAuth, requireRole('USER'), async (req, res, next) => {
  let service;
  try {
    service = await findBookingService(pool, req.body.serviceSlug);
  } catch (error) {
    return next(error);
  }
  const visitDate = req.body.visitDate;
  const groupSize = Number(req.body.groupSize);
  const nights = Number(req.body.nights || 1);
  const customerName = String(req.body.customerName || '').trim();
  const rawWhatsapp = String(req.body.customerWhatsapp || '').trim();
  const whatsapp = rawWhatsapp.replace(/\D/g, '');
  const notes = String(req.body.notes || '').trim();
  const paymentMethod = service?.price == null ? null : req.body.paymentMethod;

  if (!service) return res.status(404).json({ message: 'Layanan tidak ditemukan.' });
  if (!isIsoDate(visitDate) || visitDate < new Date().toISOString().slice(0, 10)) {
    return res.status(400).json({ message: 'Pilih tanggal yang valid dan tidak lampau.' });
  }
  if (!Number.isInteger(groupSize) || groupSize < 1 || groupSize > 30) {
    return res.status(400).json({ message: 'Jumlah orang harus antara 1 dan 30.' });
  }
  if (customerName.length < 2 || customerName.length > 120 || !/^\d{8,15}$/.test(whatsapp)) {
    return res.status(400).json({ message: 'Nama pemesan dan nomor WhatsApp yang valid wajib diisi.' });
  }
  if (notes.length > 1000) return res.status(400).json({ message: 'Catatan maksimal 1.000 karakter.' });
  if (req.body.agreed !== true) return res.status(400).json({ message: 'Setujui aturan berkunjung sebelum melanjutkan.' });
  if (service.nights && (!Number.isInteger(nights) || nights < 1 || nights > 30)) {
    return res.status(400).json({ message: 'Jumlah malam harus antara 1 dan 30.' });
  }
  if (!service.nights && nights !== 1) return res.status(400).json({ message: 'Jumlah malam hanya berlaku untuk layanan menginap.' });
  if (service.fixedDate && visitDate !== service.fixedDate) {
    return res.status(400).json({ message: 'Paket Lom Pedalaman berlangsung pada 12-13 Desember 2026.' });
  }
  if (service.price != null && !['BANK_TRANSFER', 'ONSITE'].includes(paymentMethod)) {
    return res.status(400).json({ message: 'Pilih metode pembayaran yang tersedia.' });
  }

  const totalAmount = service.price == null
    ? null
    : service.price * groupSize * (service.nights ? nights : 1);
  let connection;
  let lodgingLock = false;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    if (service.nights) {
      const [[lock]] = await connection.query("SELECT GET_LOCK('gebong_lodging_booking', 10) AS acquired");
      if (Number(lock.acquired) !== 1) {
        await connection.rollback();
        return res.status(503).json({ message: 'Ketersediaan penginapan sedang diperiksa. Coba kembali sebentar lagi.' });
      }
      lodgingLock = true;
      for (let night = 0; night < nights; night += 1) {
        const occupiedDate = new Date(`${visitDate}T00:00:00Z`);
        occupiedDate.setUTCDate(occupiedDate.getUTCDate() + night);
        const date = occupiedDate.toISOString().slice(0, 10);
        const [[occupied]] = await connection.execute(
          `SELECT COUNT(*) AS count FROM bookings
           WHERE service_slug = ? AND booking_status <> 'CANCELLED' AND payment_status <> 'CANCELLED'
             AND visit_date <= ? AND DATE_ADD(visit_date, INTERVAL lodging_nights DAY) > ?
           FOR UPDATE`,
          [service.slug, date, date]
        );
        const [[blocked]] = await connection.execute(
          'SELECT blocked_rooms FROM lodging_date_blocks WHERE blocked_date = ?',
          [date]
        );
        if (Number(occupied.count) + Number(blocked?.blocked_rooms || 0) >= service.capacityPerNight) {
          await connection.rollback();
          return res.status(409).json({ message: `Penginapan penuh pada ${date}. Silakan pilih tanggal lain atau hubungi pengelola.` });
        }
      }
    }

    const [result] = await connection.execute(
      `INSERT INTO bookings
       (user_id, booking_type, visit_date, group_size, lodging_nights, notes, total_amount,
        payment_status, payment_method, service_slug, customer_whatsapp, booking_status)
       VALUES (?, 'SERVICE', ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, 'PENDING')`,
      [req.user.userId, visitDate, groupSize, service.nights ? nights : 1, notes || null,
        totalAmount, paymentMethod, service.slug, whatsapp]
    );
    const bookingCode = `GM-${new Date().getFullYear()}-${String(result.insertId).padStart(4, '0')}`;
    await connection.execute('UPDATE bookings SET booking_code = ? WHERE booking_id = ?', [bookingCode, result.insertId]);
    await connection.commit();
    return res.status(201).json({
      bookingId: result.insertId,
      bookingCode,
      serviceSlug: service.slug,
      visitDate,
      groupSize,
      nights: service.nights ? nights : null,
      totalAmount,
      paymentMethod,
      bookingStatus: 'PENDING'
    });
  } catch (error) {
    if (connection) await connection.rollback();
    return next(error);
  } finally {
    if (connection && lodgingLock) {
      await connection.query("SELECT RELEASE_LOCK('gebong_lodging_booking')");
    }
    if (connection) connection.release();
  }
});

router.post('/', requireAuth, requireRole('USER'), async (req, res, next) => {
  const { bookingType, visitDate, groupSize, attractionId, guideId, packageId, eventId, notes = '' } = req.body;
  const size = Number(groupSize);
  if (!['VISIT', 'GUIDE', 'PACKAGE', 'EVENT'].includes(bookingType)
    || !isIsoDate(visitDate)
    || visitDate < new Date().toISOString().slice(0, 10)
    || !Number.isInteger(size) || size < 1 || size > 30) {
    return res.status(400).json({ message: 'Jenis pemesanan, tanggal, atau jumlah peserta tidak valid.' });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    let price = null;
    let relatedId = null;
    if (bookingType === 'VISIT') {
      relatedId = Number(attractionId);
      const [rows] = await connection.execute(
        `SELECT a.attraction_id, s.entry_fee FROM attractions a
         JOIN site_settings s ON s.settings_id = 1
         WHERE a.attraction_id = ? AND a.is_published = 1`,
        [relatedId]
      );
      if (!rows[0]) {
        await connection.rollback();
        return res.status(404).json({ message: 'Tempat wisata tidak ditemukan.' });
      }
      price = Number(rows[0].entry_fee) * size;
    } else if (bookingType === 'GUIDE') {
      relatedId = Number(guideId);
      const [rows] = await connection.execute(
        `SELECT g.daily_rate, g.status, ga.is_available
         FROM guides g
         LEFT JOIN guide_availability ga ON ga.guide_id = g.guide_id AND ga.available_date = ?
         WHERE g.guide_id = ?`,
        [visitDate, relatedId]
      );
      if (!rows[0] || rows[0].status !== 'AVAILABLE' || rows[0].is_available === 0) {
        await connection.rollback();
        return res.status(409).json({ message: 'Pemandu tidak tersedia pada tanggal tersebut.' });
      }
      const [conflicts] = await connection.execute(
        `SELECT booking_id FROM bookings
         WHERE guide_id = ? AND visit_date = ? AND payment_status <> 'CANCELLED' FOR UPDATE`,
        [relatedId, visitDate]
      );
      if (conflicts.length) {
        await connection.rollback();
        return res.status(409).json({ message: 'Pemandu sudah memiliki pemesanan pada tanggal tersebut.' });
      }
    } else if (bookingType === 'PACKAGE') {
      relatedId = Number(packageId);
      const [rows] = await connection.execute(
        `SELECT p.max_people, p.price, p.price_per_person, e.start_date, e.end_date
         FROM tour_packages p
         LEFT JOIN cultural_events e ON e.event_name = p.package_name AND e.is_published = 1
         WHERE p.package_id = ? AND p.is_published = 1
         ORDER BY e.start_date LIMIT 1`,
        [relatedId]
      );
      if (!rows[0]) {
        await connection.rollback();
        return res.status(404).json({ message: 'Paket wisata tidak ditemukan.' });
      }
      if (rows[0].max_people && size > rows[0].max_people) {
        await connection.rollback();
        return res.status(400).json({ message: 'Jumlah peserta melebihi kapasitas paket.' });
      }
      if (rows[0].start_date && (visitDate < String(rows[0].start_date).slice(0, 10)
        || visitDate > String(rows[0].end_date).slice(0, 10))) {
        await connection.rollback();
        return res.status(400).json({ message: 'Tanggal paket Lom Pedalaman adalah 12–13 Desember 2026.' });
      }
      if (rows[0].price != null) {
        price = Number(rows[0].price) * (rows[0].price_per_person ? size : 1);
      }
    } else {
      relatedId = Number(eventId);
      const [rows] = await connection.execute(
        `SELECT event_id, ticket_price FROM cultural_events
         WHERE event_id = ? AND is_published = 1 AND start_date <= ? AND end_date >= ?`,
        [relatedId, visitDate, visitDate]
      );
      if (!rows[0]) {
        await connection.rollback();
        return res.status(400).json({ message: 'Event tidak tersedia pada tanggal yang dipilih.' });
      }
      if (rows[0].ticket_price != null) price = Number(rows[0].ticket_price) * size;
    }

    const guideBookingId = bookingType === 'GUIDE' ? relatedId : null;
    const visitAttractionId = bookingType === 'VISIT' ? relatedId : null;
    const visitPackageId = bookingType === 'PACKAGE' ? relatedId : null;
    const visitEventId = bookingType === 'EVENT' ? relatedId : null;
    const [result] = await connection.execute(
      `INSERT INTO bookings
       (user_id, guide_id, booking_type, attraction_id, package_id, event_id, visit_date, group_size, notes, total_amount)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.userId, guideBookingId, bookingType, visitAttractionId, visitPackageId, visitEventId, visitDate, size, String(notes).trim().slice(0, 1000), price]
    );
    await connection.commit();
    res.status(201).json({ bookingId: result.insertId, totalAmount: price, paymentStatus: 'PENDING' });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally {
    if (connection) connection.release();
  }
});

router.get('/mine', requireAuth, requireRole('USER'), async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT b.booking_id AS id, b.booking_type AS bookingType, b.visit_date AS visitDate,
              b.group_size AS groupSize,
              CASE
                WHEN b.service_slug IS NOT NULL THEN b.total_amount
                WHEN b.booking_type = 'VISIT' AND b.guide_id IS NULL THEN COALESCE(ss.entry_fee, 10000) * b.group_size
                WHEN b.booking_type IN ('PACKAGE', 'EVENT') THEN b.total_amount
                ELSE NULL
              END AS totalAmount,
              b.payment_status AS paymentStatus, b.booking_status AS bookingStatus,
              b.payment_method AS paymentMethod, b.notes, b.booking_code AS bookingCode,
              b.service_slug AS serviceSlug, b.lodging_nights AS lodgingNights,
              b.customer_whatsapp AS customerWhatsapp,
              a.attraction_name AS attractionName, p.package_name AS packageName,
              e.event_name AS eventName, gu.full_name AS guideName
       FROM bookings b
       LEFT JOIN attractions a ON a.attraction_id = b.attraction_id
       LEFT JOIN tour_packages p ON p.package_id = b.package_id
       LEFT JOIN cultural_events e ON e.event_id = b.event_id
       LEFT JOIN guides g ON g.guide_id = b.guide_id
       LEFT JOIN users gu ON gu.user_id = g.user_id
       LEFT JOIN site_settings ss ON ss.settings_id = 1
       WHERE b.user_id = ? ORDER BY b.visit_date DESC, b.booking_id DESC`,
      [req.user.userId]
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.patch('/marketplace/:code/cancel', requireAuth, requireRole('USER'), async (req, res, next) => {
  try {
    const [result] = await pool.execute(
      `UPDATE bookings SET booking_status = 'CANCELLED', payment_status = 'CANCELLED'
       WHERE booking_code = ? AND user_id = ? AND service_slug IS NOT NULL AND booking_status = 'PENDING'`,
      [req.params.code, req.user.userId]
    );
    if (!result.affectedRows) {
      return res.status(409).json({ message: 'Pesanan tidak ditemukan atau sudah dikonfirmasi sehingga tidak dapat dibatalkan.' });
    }
    return res.json({ message: 'Pesanan berhasil dibatalkan.', bookingStatus: 'CANCELLED' });
  } catch (error) {
    return next(error);
  }
});

router.patch('/admin/:id/status', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const bookingStatus = String(req.body.bookingStatus || '').trim();
    if (!['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'].includes(bookingStatus)) {
      return res.status(400).json({ message: 'Status pemesanan tidak valid.' });
    }
    const [existing] = await pool.execute(
      'SELECT booking_id, booking_status AS bookingStatus FROM bookings WHERE booking_id = ?',
      [req.params.id]
    );
    if (!existing.length) return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
    const currentStatus = existing[0].bookingStatus;
    const allowed = {
      PENDING: ['CONFIRMED', 'CANCELLED'],
      CONFIRMED: ['COMPLETED', 'CANCELLED'],
      COMPLETED: [],
      CANCELLED: []
    };
    if (!allowed[currentStatus]?.includes(bookingStatus)) {
      return res.status(409).json({
        message: `Status pesanan tidak dapat diubah dari ${bookingStatusLabelServer(currentStatus)} menjadi ${bookingStatusLabelServer(bookingStatus)}.`
      });
    }
    await pool.execute(
      `UPDATE bookings SET booking_status = ?, updated_by = ?,
       payment_status = IF(? = 'CANCELLED', 'CANCELLED', payment_status)
       WHERE booking_id = ?`,
      [bookingStatus, req.user.userId, bookingStatus, req.params.id]
    );
    return res.json({ message: 'Status pesanan diperbarui.', bookingStatus });
  } catch (error) {
    return next(error);
  }
});

router.get('/admin', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.booking_id AS id, b.booking_type AS bookingType, b.visit_date AS visitDate,
              b.group_size AS groupSize,
              CASE
                WHEN b.service_slug IS NOT NULL THEN b.total_amount
                WHEN b.booking_type = 'VISIT' AND b.guide_id IS NULL THEN COALESCE(ss.entry_fee, 10000) * b.group_size
                WHEN b.booking_type IN ('PACKAGE', 'EVENT') THEN b.total_amount
                ELSE NULL
              END AS totalAmount,
              b.payment_status AS paymentStatus, b.booking_status AS bookingStatus,
              b.payment_method AS paymentMethod, b.payment_reference AS paymentReference,
              b.paid_at AS paidAt, b.notes, b.booking_code AS bookingCode, b.service_slug AS serviceSlug,
              b.user_id AS userId, b.customer_whatsapp AS customerWhatsapp,
              b.lodging_nights AS lodgingNights, b.updated_by AS updatedBy, b.updated_at AS updatedAt,
              u.full_name AS customerName, u.email AS customerEmail,
              a.attraction_name AS attractionName, p.package_name AS packageName,
              e.event_name AS eventName, gu.full_name AS guideName
       FROM bookings b JOIN users u ON u.user_id = b.user_id
       LEFT JOIN attractions a ON a.attraction_id = b.attraction_id
       LEFT JOIN tour_packages p ON p.package_id = b.package_id
       LEFT JOIN cultural_events e ON e.event_id = b.event_id
       LEFT JOIN guides g ON g.guide_id = b.guide_id
       LEFT JOIN users gu ON gu.user_id = g.user_id
       LEFT JOIN site_settings ss ON ss.settings_id = 1
       ORDER BY b.created_at DESC, b.booking_id DESC`
    );
    const services = await listBookingServices(pool, { includeInactive: true });
    const serviceNames = new Map(services.map((service) => [service.slug, service.name]));
    res.json(rows.map((row) => ({
      ...row,
      serviceName: serviceNames.get(row.serviceSlug) || null
    })));
  } catch (error) {
    next(error);
  }
});

router.patch('/admin/:id/payment', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const { paymentStatus, paymentMethod = null, paymentReference = null } = req.body;
    if (!['PENDING', 'PAID', 'CANCELLED'].includes(paymentStatus)) {
      return res.status(400).json({ message: 'Status pembayaran tidak valid.' });
    }
    if (paymentMethod && !['CASH', 'BANK_TRANSFER', 'ONSITE'].includes(paymentMethod)) {
      return res.status(400).json({ message: 'Metode pembayaran tidak valid.' });
    }
    const [result] = await pool.execute(
      `UPDATE bookings SET payment_status = ?, payment_method = ?, payment_reference = ?,
       paid_at = IF(? = 'PAID', COALESCE(paid_at, CURRENT_TIMESTAMP), NULL)
       WHERE booking_id = ?`,
      [paymentStatus, paymentMethod, paymentReference, paymentStatus, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Pemesanan tidak ditemukan.' });
    res.json({ message: 'Status pembayaran diperbarui.' });
  } catch (error) {
    next(error);
  }
});

export default router;
