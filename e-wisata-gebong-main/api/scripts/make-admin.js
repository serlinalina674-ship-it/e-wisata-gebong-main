import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool from '../src/db.js';

const email = String(process.argv[2] || '').trim().toLowerCase();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Gunakan: npm run make-admin -- email@example.com');
  process.exitCode = 1;
} else {
  try {
    const [rows] = await pool.execute(
      'SELECT user_id, full_name FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    if (rows[0]) {
      await pool.execute('UPDATE users SET role = ? WHERE user_id = ?', ['ADMIN', rows[0].user_id]);
      console.log(`Akun ${email} sekarang berperan sebagai admin.`);
    } else {
      const password = process.env.ADMIN_PASSWORD || `GM-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
      if (password.length < 8) throw new Error('ADMIN_PASSWORD minimal 8 karakter.');
      const passwordHash = await bcrypt.hash(password, 12);
      const [result] = await pool.execute(
        'INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)',
        ['Admin Pengelola', email, passwordHash, 'ADMIN']
      );
      console.log(`Admin ${email} berhasil dibuat (user_id ${result.insertId}).`);
      if (!process.env.ADMIN_PASSWORD) console.log(`Sandi awal: ${password}`);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
