import { Router } from 'express';
import pool from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { isIsoDate } from '../validation.js';
import { VISIT_TICKET_PRICE } from '../site-info.js';

const router = Router();

router.post('/', requireAuth, requireRole('VISITOR'), async (req, res, next) => {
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
        'SELECT attraction_id FROM attractions WHERE attraction_id = ? AND is_published = 1',
        [relatedId]
      );
      if (!rows[0]) {
        await connection.rollback();
        return res.status(404).json({ message: 'Tempat wisata tidak ditemukan.' });
      }
      price = VISIT_TICKET_PRICE * size;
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
        'SELECT max_people FROM tour_packages WHERE package_id = ? AND is_published = 1',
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
    } else {
      relatedId = Number(eventId);
      const [rows] = await connection.execute(
        `SELECT event_id FROM cultural_events
         WHERE event_id = ? AND is_published = 1 AND start_date <= ? AND end_date >= ?`,
        [relatedId, visitDate, visitDate]
      );
      if (!rows[0]) {
        await connection.rollback();
        return res.status(400).json({ message: 'Event tidak tersedia pada tanggal yang dipilih.' });
      }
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

router.get('/mine', requireAuth, requireRole('VISITOR'), async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT b.booking_id AS id, b.booking_type AS bookingType, b.visit_date AS visitDate,
              b.group_size AS groupSize,
              CASE WHEN b.booking_type = 'VISIT' AND b.guide_id IS NULL THEN ${VISIT_TICKET_PRICE} * b.group_size ELSE NULL END AS totalAmount,
              b.payment_status AS paymentStatus,
              b.payment_method AS paymentMethod, b.notes,
              a.attraction_name AS attractionName, p.package_name AS packageName,
              e.event_name AS eventName, gu.full_name AS guideName
       FROM bookings b
       LEFT JOIN attractions a ON a.attraction_id = b.attraction_id
       LEFT JOIN tour_packages p ON p.package_id = b.package_id
       LEFT JOIN cultural_events e ON e.event_id = b.event_id
       LEFT JOIN guides g ON g.guide_id = b.guide_id
       LEFT JOIN users gu ON gu.user_id = g.user_id
       WHERE b.user_id = ? ORDER BY b.visit_date DESC, b.booking_id DESC`,
      [req.user.userId]
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.get('/admin', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.booking_id AS id, b.booking_type AS bookingType, b.visit_date AS visitDate,
              b.group_size AS groupSize,
              CASE WHEN b.booking_type = 'VISIT' AND b.guide_id IS NULL THEN ${VISIT_TICKET_PRICE} * b.group_size ELSE NULL END AS totalAmount,
              b.payment_status AS paymentStatus,
              b.payment_method AS paymentMethod, b.payment_reference AS paymentReference,
              b.paid_at AS paidAt, b.notes, u.full_name AS customerName, u.email AS customerEmail,
              a.attraction_name AS attractionName, p.package_name AS packageName,
              e.event_name AS eventName, gu.full_name AS guideName
       FROM bookings b JOIN users u ON u.user_id = b.user_id
       LEFT JOIN attractions a ON a.attraction_id = b.attraction_id
       LEFT JOIN tour_packages p ON p.package_id = b.package_id
       LEFT JOIN cultural_events e ON e.event_id = b.event_id
       LEFT JOIN guides g ON g.guide_id = b.guide_id
       LEFT JOIN users gu ON gu.user_id = g.user_id
       ORDER BY b.created_at DESC, b.booking_id DESC`
    );
    res.json(rows);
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
