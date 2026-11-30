import { bookingServices } from './booking-config.js';

function mergeService(base, row) {
  return {
    ...base,
    name: row.serviceName,
    category: row.category,
    price: row.price == null ? null : Number(row.price),
    priceUnit: row.priceUnit,
    badge: row.badge,
    description: row.description || '',
    images: row.imageUrl ? [row.imageUrl, ...base.images.slice(1)] : base.images,
    available: Boolean(row.isActive)
  };
}

export async function listBookingServices(pool, { includeInactive = false } = {}) {
  const [rows] = await pool.query(
    `SELECT service_slug AS slug, service_name AS serviceName, category, price,
            price_unit AS priceUnit, badge, description, image_url AS imageUrl,
            is_active AS isActive
     FROM booking_services ORDER BY service_slug`
  );
  const rowBySlug = new Map(rows.map((row) => [row.slug, row]));
  return bookingServices
    .map((service) => {
      const row = rowBySlug.get(service.slug);
      return row ? mergeService(service, row) : service;
    })
    .filter((service) => includeInactive || service.available);
}

export async function findBookingService(pool, slug, { includeInactive = false } = {}) {
  const base = bookingServices.find((service) => service.slug === slug);
  if (!base) return null;
  const [rows] = await pool.execute(
    `SELECT service_slug AS slug, service_name AS serviceName, category, price,
            price_unit AS priceUnit, badge, description, image_url AS imageUrl,
            is_active AS isActive
     FROM booking_services WHERE service_slug = ? LIMIT 1`,
    [slug]
  );
  if (!rows[0]) return null;
  const service = mergeService(base, rows[0]);
  return includeInactive || service.available ? service : null;
}
