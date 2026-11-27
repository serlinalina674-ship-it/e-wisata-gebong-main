import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool from '../src/db.js';

const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
  throw new Error('Atur ADMIN_NAME, ADMIN_EMAIL, dan ADMIN_PASSWORD (minimal 8 karakter) di api/.env sebelum menjalankan script ini.');
}

try {
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await pool.execute(
    'INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    [ADMIN_NAME.trim(), ADMIN_EMAIL.trim().toLowerCase(), passwordHash, 'ADMIN']
  );
  console.log(`Admin ${ADMIN_EMAIL} berhasil dibuat.`);
} finally {
  await pool.end();
}
