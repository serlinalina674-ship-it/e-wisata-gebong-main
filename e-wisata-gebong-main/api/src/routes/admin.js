import { Router } from 'express';
import bcrypt from 'bcryptjs';
import pool from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { isIsoDate } from '../validation.js';

const router = Router();
router.use(requireAuth, requireRole('ADMIN'));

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

export default router;
