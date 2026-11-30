export async function getSiteSettings(pool) {
  const [rows] = await pool.query(
    `SELECT whatsapp_number AS whatsappNumber, instagram_handle AS instagram,
            opening_hours AS openingHours, entry_fee AS entryFee,
            bank_name AS bankName, bank_account_number AS accountNumber,
            bank_account_holder AS accountHolder
     FROM site_settings WHERE settings_id = 1`
  );
  if (!rows[0]) throw new Error('Pengaturan situs belum tersedia di database.');
  return { ...rows[0], entryFee: Number(rows[0].entryFee) };
}
