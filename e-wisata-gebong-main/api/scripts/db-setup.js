import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import mysql from 'mysql2/promise';

const database = process.env.DB_NAME || 'ewisata_gebong_memarong';
const baseTables = ['attractions', 'bookings', 'guides', 'users', 'visits'];
const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const sqlDirectory = path.resolve(scriptDirectory, '../sql');

if (!/^[A-Za-z0-9_]+$/.test(database)) {
  throw new Error('DB_NAME hanya boleh berisi huruf, angka, dan garis bawah.');
}

const connectionOptions = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: true
};

async function tableNames(connection) {
  const [rows] = await connection.query(
    'SELECT table_name AS tableName FROM information_schema.tables WHERE table_schema = ? ORDER BY table_name',
    [database]
  );
  return rows.map((row) => row.tableName);
}

async function setup() {
  let bootstrap;
  let connection;
  try {
    bootstrap = await mysql.createConnection(connectionOptions);
    await bootstrap.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await bootstrap.end();
    bootstrap = null;

    connection = await mysql.createConnection({ ...connectionOptions, database });
    let existingTables = await tableNames(connection);
    if (existingTables.length === 0) {
      const initialSql = await readFile(path.join(sqlDirectory, 'initial.sql'), 'utf8');
      await connection.query(initialSql);
      console.log('Imported initial.sql into the empty database.');
      existingTables = await tableNames(connection);
    } else {
      const missingTables = baseTables.filter((table) => !existingTables.includes(table));
      if (missingTables.length) {
        throw new Error(`Database tidak kosong tetapi skema dasar tidak lengkap; tabel hilang: ${missingTables.join(', ')}. Tidak ada data yang dihapus.`);
      }
      console.log('Base tables already exist; initial.sql was not imported again.');
    }

    const upgradeSql = await readFile(path.join(sqlDirectory, 'upgrade.sql'), 'utf8');
    await connection.query(upgradeSql);
    const officialSql = await readFile(path.join(sqlDirectory, 'official-info.sql'), 'utf8');
    await connection.query(officialSql);
    const adminSql = await readFile(path.join(sqlDirectory, 'admin.sql'), 'utf8');
    await connection.query(adminSql);
    console.log('Applied idempotent schema upgrades, official catalog data, and admin role migration.');

    const tables = await tableNames(connection);
    console.log(`Tables in ${database}:`);
    for (const table of tables) {
      const safeTable = table.replace(/`/g, '``');
      const [[row]] = await connection.query(`SELECT COUNT(*) AS count FROM \`${safeTable}\``);
      console.log(`- ${table} (${row.count} rows)`);
    }
  } finally {
    if (connection) await connection.end();
    if (bootstrap) await bootstrap.end();
  }
}

setup().catch((error) => {
  console.error(`Database setup failed: ${error.message}`);
  process.exitCode = 1;
});
