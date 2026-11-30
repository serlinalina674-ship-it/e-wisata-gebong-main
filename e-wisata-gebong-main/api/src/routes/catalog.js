import { Router } from 'express';
import pool from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { isIsoDate } from '../validation.js';
import { DAILY_OPENING_HOURS, OFFICIAL_ADDRESS, VISIT_TICKET_PRICE } from '../site-info.js';
import { listBookingServices } from '../booking-services.js';
import { getSiteSettings } from '../site-settings.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('ADMIN')];

router.get('/booking-services', async (req, res, next) => {
  try {
    const settings = await getSiteSettings(pool);
    res.json({
      services: await listBookingServices(pool),
      paymentDetails: {
        bankName: settings.bankName,
        accountNumber: settings.accountNumber,
        accountHolder: settings.accountHolder
      }
    });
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

router.get('/attractions', async (req, res, next) => {
  try {
    const settings = await getSiteSettings(pool);
    const [rows] = await pool.query(
      `SELECT attraction_id AS id, attraction_name AS name, category, ticket_price AS ticketPrice,
              description, address, image_url AS imageUrl, opening_hours AS openingHours
       FROM attractions WHERE is_published = 1 ORDER BY attraction_id`
    );
    res.json(rows.map((row) => ({
      ...row,
      ticketPrice: settings.entryFee,
      address: OFFICIAL_ADDRESS,
      openingHours: settings.openingHours
    })));
  } catch (error) {
    next(error);
  }
});

router.get('/packages', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.package_id AS id, p.package_name AS name, p.description, p.duration_days AS durationDays,
              p.price, p.price_per_person AS pricePerPerson, p.max_people AS maxPeople, p.image_url AS imageUrl,
              (SELECT e.start_date FROM cultural_events e WHERE e.event_name = p.package_name
               AND e.is_published = 1 ORDER BY e.start_date LIMIT 1) AS startDate,
              (SELECT e.end_date FROM cultural_events e WHERE e.event_name = p.package_name
               AND e.is_published = 1 ORDER BY e.start_date LIMIT 1) AS endDate,
              (SELECT COALESCE(JSON_ARRAYAGG(JSON_OBJECT('id', a.attraction_id, 'name', a.attraction_name)), JSON_ARRAY())
               FROM package_attractions pa JOIN attractions a ON a.attraction_id = pa.attraction_id
               WHERE pa.package_id = p.package_id) AS attractions
       FROM tour_packages p WHERE p.is_published = 1 ORDER BY p.package_id DESC`
    );
    res.json(rows.map((row) => ({
      ...row,
      attractions: typeof row.attractions === 'string' ? JSON.parse(row.attractions) : row.attractions
    })));
  } catch (error) {
    next(error);
  }
});

router.get('/events', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT event_id AS id, event_name AS name, category, description, venue, start_date AS startDate,
              end_date AS endDate, ticket_price AS ticketPrice, image_url AS imageUrl
       FROM cultural_events WHERE is_published = 1 ORDER BY start_date`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.get('/experiences', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT content_id AS id, title AS name, description, category, image_url AS imageUrl
       FROM site_content WHERE content_type = 'EXPERIENCE' AND is_published = 1
       ORDER BY display_order, content_id`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.get('/guides', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT g.guide_id AS id, u.full_name AS name, g.specialization, g.daily_rate AS dailyRate
       FROM guides g JOIN users u ON u.user_id = g.user_id
       WHERE g.status = 'AVAILABLE' AND u.role = 'GUIDE' ORDER BY g.guide_id`
    );
    res.json(rows.map((row) => ({ ...row, dailyRate: null })));
  } catch (error) {
    next(error);
  }
});

router.get('/admin/attractions', ...adminOnly, async (req, res, next) => {
  try {
    const settings = await getSiteSettings(pool);
    const [rows] = await pool.query(
      `SELECT attraction_id AS id, attraction_name AS name, category, ticket_price AS ticketPrice,
              description, address, image_url AS imageUrl, opening_hours AS openingHours,
              is_published AS isPublished,
              ST_X(location, 'axis-order=long-lat') AS longitude,
              ST_Y(location, 'axis-order=long-lat') AS latitude
       FROM attractions ORDER BY attraction_id`
    );
    res.json(rows.map((row) => ({
      ...row,
      ticketPrice: settings.entryFee,
      address: OFFICIAL_ADDRESS,
      openingHours: settings.openingHours
    })));
  } catch (error) {
    next(error);
  }
});

router.post('/admin/attractions', ...adminOnly, async (req, res, next) => {
  try {
    const { name, category, description = '', imageUrl = '' } = req.body;
    const longitude = Number(req.body.longitude);
    const latitude = Number(req.body.latitude);
    if (!String(name || '').trim() || !['RUMAH_ADAT', 'BUDAYA', 'FASILITAS'].includes(category)
      || !Number.isFinite(longitude) || longitude < -180 || longitude > 180
      || !Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      return res.status(400).json({ message: 'Nama, kategori, dan koordinat tempat wisata harus valid.' });
    }
    const [result] = await pool.execute(
      `INSERT INTO attractions
       (attraction_name, category, ticket_price, location, description, address, image_url, opening_hours)
       VALUES (?, ?, ?, ST_GeomFromText(?, 4326, 'axis-order=long-lat'), ?, ?, ?, ?)`,
      [String(name).trim(), category, VISIT_TICKET_PRICE, `POINT(${longitude} ${latitude})`, description, OFFICIAL_ADDRESS, imageUrl, DAILY_OPENING_HOURS]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    next(error);
  }
});

router.put('/admin/attractions/:id', ...adminOnly, async (req, res, next) => {
  try {
    const { name, category, description = '', imageUrl = '', isPublished = true } = req.body;
    const longitude = Number(req.body.longitude);
    const latitude = Number(req.body.latitude);
    if (!String(name || '').trim() || !['RUMAH_ADAT', 'BUDAYA', 'FASILITAS'].includes(category)
      || !Number.isFinite(longitude) || longitude < -180 || longitude > 180
      || !Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      return res.status(400).json({ message: 'Nama, kategori, dan koordinat tempat wisata harus valid.' });
    }
    const [result] = await pool.execute(
      `UPDATE attractions SET attraction_name = ?, category = ?, ticket_price = ?,
       location = ST_GeomFromText(?, 4326, 'axis-order=long-lat'), description = ?,
       address = ?, image_url = ?, opening_hours = ?, is_published = ? WHERE attraction_id = ?`,
      [String(name).trim(), category, VISIT_TICKET_PRICE, `POINT(${longitude} ${latitude})`, description, OFFICIAL_ADDRESS, imageUrl, DAILY_OPENING_HOURS, Boolean(isPublished), req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Tempat wisata tidak ditemukan.' });
    res.json({ message: 'Tempat wisata diperbarui.' });
  } catch (error) {
    next(error);
  }
});

router.get('/admin/packages', ...adminOnly, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT package_id AS id, package_name AS name, description, duration_days AS durationDays,
              price, price_per_person AS pricePerPerson, max_people AS maxPeople, image_url AS imageUrl,
              is_published AS isPublished,
              (SELECT COALESCE(JSON_ARRAYAGG(pa.attraction_id), JSON_ARRAY())
               FROM package_attractions pa WHERE pa.package_id = tour_packages.package_id) AS attractionIds
       FROM tour_packages ORDER BY package_id DESC`
    );
    res.json(rows.map((row) => ({
      ...row,
      attractionIds: typeof row.attractionIds === 'string' ? JSON.parse(row.attractionIds) : row.attractionIds
    })));
  } catch (error) {
    next(error);
  }
});

router.post('/admin/packages', ...adminOnly, async (req, res, next) => {
  let connection;
  try {
    const { name, description = '', durationDays = 1, pricePerPerson = true, maxPeople = null, imageUrl = '', attractionIds = [] } = req.body;
    if (!String(name || '').trim() || !Number.isInteger(Number(durationDays)) || Number(durationDays) < 1
      || !Array.isArray(attractionIds)) {
      return res.status(400).json({ message: 'Periksa nama, durasi, dan daftar tempat dalam paket.' });
    }
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [result] = await connection.execute(
      `INSERT INTO tour_packages
       (package_name, description, duration_days, price, price_per_person, max_people, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [String(name).trim(), description, Number(durationDays), null, Boolean(pricePerPerson), maxPeople || null, imageUrl]
    );
    for (const [index, attractionId] of attractionIds.entries()) {
      await connection.execute(
        'INSERT INTO package_attractions (package_id, attraction_id, display_order) VALUES (?, ?, ?)',
        [result.insertId, Number(attractionId), index]
      );
    }
    await connection.commit();
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally {
    if (connection) connection.release();
  }
});

router.get('/admin/events', ...adminOnly, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT event_id AS id, event_name AS name, description, venue, start_date AS startDate,
              end_date AS endDate, ticket_price AS ticketPrice, image_url AS imageUrl, is_published AS isPublished
       FROM cultural_events ORDER BY start_date DESC`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.post('/admin/events', ...adminOnly, async (req, res, next) => {
  try {
    const { name, description = '', venue = '', startDate, endDate, imageUrl = '' } = req.body;
    if (!String(name || '').trim() || !isIsoDate(startDate) || !isIsoDate(endDate) || endDate < startDate) {
      return res.status(400).json({ message: 'Nama dan rentang tanggal event harus valid.' });
    }
    const [result] = await pool.execute(
      `INSERT INTO cultural_events (event_name, description, venue, start_date, end_date, ticket_price, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [String(name).trim(), description, venue, startDate, endDate, null, imageUrl]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    next(error);
  }
});

export default router;
