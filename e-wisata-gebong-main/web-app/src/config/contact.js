export let contactConfig = Object.freeze({
  whatsappNumber: '6283827476848',
  instagram: 'gebongmemarong',
  mapsLat: -1.6663836637506522,
  mapsLng: 105.8869851918791,
  mapsUrl: 'https://www.google.com/maps?q=-1.6663836637506522,105.8869851918791'
});

export function updateContactSettings(settings) {
  if (settings.whatsappNumber) {
    contactConfig = Object.freeze({
      ...contactConfig,
      whatsappNumber: settings.whatsappNumber,
      instagram: settings.instagram || contactConfig.instagram
    });
  }
}

export function instagramUrl() {
  return `https://instagram.com/${contactConfig.instagram}`;
}

export function whatsappUrl(message) {
  return `https://wa.me/${contactConfig.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export const mapEmbedUrl = `https://www.google.com/maps?q=${contactConfig.mapsLat},${contactConfig.mapsLng}&output=embed`;
