import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

function createToken(user) {
  return jwt.sign(
    { userId: user.user_id, role: user.role, fullName: user.full_name, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

router.post('/register', async (req, res, next) => {
  try {
    const fullName = String(req.body.fullName || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const phone = String(req.body.phone || '').trim() || null;
    if (fullName.length < 2 || fullName.length > 100
      || email.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || password.length < 8 || password.length > 72
      || (phone && phone.length > 15)) {
      return res.status(400).json({ message: 'Nama, email, dan nomor telepon harus valid; kata sandi harus 8–72 karakter.' });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      'INSERT INTO users (full_name, phone_number, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [fullName, phone, email, passwordHash, 'VISITOR']
    );
    const user = { user_id: result.insertId, full_name: fullName, email, role: 'VISITOR' };
    return res.status(201).json({ token: createToken(user), user: { fullName, email, role: user.role } });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Email sudah digunakan. Gunakan email lain atau masuk ke akun.' });
    }
    return next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const [rows] = await pool.execute(
      'SELECT user_id, full_name, email, role, password_hash FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    const user = rows[0];
    if (!user?.password_hash || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ message: 'Email atau kata sandi salah.' });
    }
    return res.json({
      token: createToken(user),
      user: { fullName: user.full_name, email: user.email, role: user.role }
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT full_name, email, phone_number, role FROM users WHERE user_id = ?',
      [req.user.userId]
    );
    if (!rows[0]) return res.status(404).json({ message: 'Akun tidak ditemukan.' });
    return res.json({ user: rows[0] });
  } catch (error) {
    return next(error);
  }
});

export default router;
