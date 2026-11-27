import { Router } from 'express';
import pool from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { isIsoDate } from '../validation.js';

const router = Router();
router.use(requireAuth, requireRole('GUIDE'));

async function findGuideId(userId) {
  const [rows] = await pool.execute('SELECT guide_id FROM guides WHERE user_id = ?', [userId]);
  return rows[0]?.guide_id;
}

router.get('/me', async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT guide_id AS id, specialization, NULL AS dailyRate, status
       FROM guides WHERE user_id = ?`,
      [req.user.userId]
    );
    if (!rows[0]) return res.status(404).json({ message: 'Profil pemandu tidak ditemukan.' });
    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

router.put('/me', async (req, res, next) => {
  try {
    const specialization = String(req.body.specialization || '').trim().slice(0, 100);
    if (!specialization) {
      return res.status(400).json({ message: 'Spesialisasi wajib diisi.' });
    }
    const [result] = await pool.execute(
      'UPDATE guides SET specialization = ?, daily_rate = NULL WHERE user_id = ?',
      [specialization, req.user.userId]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Profil pemandu tidak ditemukan.' });
    res.json({ message: 'Profil pemandu diperbarui.' });
  } catch (error) {
    next(error);
  }
});

router.get('/availability', async (req, res, next) => {
  try {
    const guideId = await findGuideId(req.user.userId);
    if (!guideId) return res.status(404).json({ message: 'Profil pemandu tidak ditemukan.' });
    const [rows] = await pool.execute(
      `SELECT availability_id AS id, available_date AS availableDate, start_time AS startTime,
              end_time AS endTime, is_available AS isAvailable
       FROM guide_availability WHERE guide_id = ? AND available_date >= CURDATE()
       ORDER BY available_date LIMIT 60`,
      [guideId]
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.put('/availability', async (req, res, next) => {
  try {
    const { date, startTime, endTime, isAvailable = true } = req.body;
    if (!isIsoDate(date)
      || typeof startTime !== 'string'
      || !/^\d{2}:\d{2}$/.test(startTime)
      || typeof endTime !== 'string'
      || !/^\d{2}:\d{2}$/.test(endTime)
      || endTime <= startTime
      || date < new Date().toISOString().slice(0, 10)) {
      return res.status(400).json({ message: 'Tanggal atau rentang waktu ketersediaan tidak valid.' });
    }
    const guideId = await findGuideId(req.user.userId);
    if (!guideId) return res.status(404).json({ message: 'Profil pemandu tidak ditemukan.' });
    await pool.execute(
      `INSERT INTO guide_availability (guide_id, available_date, start_time, end_time, is_available)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE start_time = VALUES(start_time), end_time = VALUES(end_time),
         is_available = VALUES(is_available)`,
      [guideId, date, startTime, endTime, Boolean(isAvailable)]
    );
    res.json({ message: 'Ketersediaan diperbarui.' });
  } catch (error) {
    next(error);
  }
});

router.get('/bookings', async (req, res, next) => {
  try {
    const guideId = await findGuideId(req.user.userId);
    if (!guideId) return res.status(404).json({ message: 'Profil pemandu tidak ditemukan.' });
    const [rows] = await pool.execute(
      `SELECT b.booking_id AS id, b.visit_date AS visitDate, b.group_size AS groupSize,
              NULL AS totalAmount, b.payment_status AS paymentStatus, b.notes,
              u.full_name AS customerName, u.phone_number AS customerPhone
       FROM bookings b JOIN users u ON u.user_id = b.user_id
       WHERE b.guide_id = ? AND b.payment_status <> 'CANCELLED'
       ORDER BY b.visit_date`,
      [guideId]
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

export default router;
