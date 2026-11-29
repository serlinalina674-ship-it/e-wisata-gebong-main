export const bookingPaymentDetails = Object.freeze({
  bankName: 'ISI_NAMA_BANK',
  accountNumber: 'ISI_NOMOR_REKENING',
  accountHolder: 'ISI_NAMA_PEMILIK'
});

const lodgingRoomCapacity = 4;

const commonRules = [
  'Reservasi terlebih dahulu untuk menginap, makan bedulang, atau kegiatan budaya.',
  'Berpakaian sopan.',
  'Minta izin sebelum memotret warga atau koleksi museum.',
  'Jangan merusak bangunan, membuang sampah sembarangan, atau menyalakan api di luar tungku.'
];

export const bookingServices = Object.freeze([
  {
    slug: 'tiket-masuk-kampung-adat',
    name: 'Tiket Masuk Kampung Adat',
    category: 'Tiket',
    price: 10000,
    priceUnit: 'orang',
    badge: 'Buka 07.00 - 20.00',
    description: 'Tiket masuk Kampung Adat Gebong Memarong. Buka setiap hari pukul 07.00 - 20.00 WIB.',
    includes: ['Tiket masuk untuk satu orang.'],
    notes: ['Buka setiap hari, 07.00 - 20.00 WIB.'],
    rules: commonRules,
    images: ['/images/hero-rumah-adat.jpg', '/images/tempat-detail-atap.jpeg', '/images/petualangan-wisata.jpg', '/images/bincang-kebudayaan.jpg'],
    available: true
  },
  {
    slug: 'menginap-rumah-adat',
    name: 'Menginap di Rumah Adat',
    category: 'Menginap',
    price: 50000,
    priceUnit: 'orang / malam',
    badge: `${lodgingRoomCapacity} rumah tersedia`,
    description: 'Menginap di rumah Bubung Tujuh dari kayu ibul dan beratap nipah. Satu rumah untuk satu keluarga.',
    includes: ['Kasur, bantal, guling, tikar anyaman, dan bantal herbal.', 'Toilet dan shower di belakang rumah.', 'Dapur dan tungku tradisional.', 'Wi-Fi gratis dan musala.'],
    notes: ['Satu rumah untuk satu keluarga.', 'Reservasi terlebih dahulu.'],
    rules: commonRules,
    images: ['/images/pengalaman-menginap.jpg', '/images/hero-rumah-adat.jpg', '/images/tempat-detail-atap.jpeg', '/images/pengalaman-kerajinan.jpg'],
    available: true,
    nights: true,
    capacityPerNight: lodgingRoomCapacity
  },
  {
    slug: 'paket-lom-pedalaman',
    name: 'Paket Lom Pedalaman (12-13 Des 2026)',
    category: 'Paket',
    price: 325000,
    priceUnit: 'orang',
    badge: 'Menginap + makan 3x',
    description: 'Paket Lom Pedalaman pada 12-13 Desember 2026.',
    includes: ['Menginap.', 'Makan 3 kali.', 'Transportasi ke hutan Lom.', 'Kegiatan malam Terang Bulan.'],
    notes: ['Tanggal paket 12-13 Desember 2026.'],
    rules: commonRules,
    images: ['/images/pengalaman-jelajah-alam.jpg', '/images/petualangan-wisata.jpg', '/images/bincang-kebudayaan.jpg', '/images/hero-rumah-adat.jpg'],
    available: true,
    fixedDate: '2026-12-12'
  },
  {
    slug: 'makan-bedulang',
    name: 'Makan Bedulang',
    category: 'Kegiatan',
    price: null,
    priceUnit: null,
    badge: 'Perlu reservasi',
    description: 'Makan bedulang adalah tradisi makan bersama. Reservasi melalui pengelola.',
    includes: ['Pengalaman tradisi makan bersama.'],
    notes: ['Jadwal dan ketersediaan: hubungi pengelola.'],
    rules: commonRules,
    images: ['/images/pengalaman-kuliner.jpg', '/images/pengalaman-menginap.jpg', '/images/pengalaman-kerajinan.jpg', '/images/bincang-kebudayaan.jpg'],
    available: true
  },
  {
    slug: 'belajar-menganyam-dan-membatik',
    name: 'Belajar Menganyam dan Membatik',
    category: 'Kegiatan',
    price: null,
    priceUnit: null,
    badge: 'Hubungi pengelola',
    description: 'Belajar menganyam dan membatik ecoprint bersama pengelola.',
    includes: ['Kegiatan belajar menganyam dan membatik ecoprint.'],
    notes: ['Jadwal dan ketersediaan: hubungi pengelola.'],
    rules: commonRules,
    images: ['/images/pengalaman-kerajinan.jpg', '/images/pengalaman-kuliner.jpg', '/images/agenda-tari.jpg', '/images/bincang-kebudayaan.jpg'],
    available: true
  },
  {
    slug: 'pertunjukan-tari-silat-musik',
    name: 'Pertunjukan Tari/Silat/Musik',
    category: 'Kegiatan',
    price: null,
    priceUnit: null,
    badge: 'Jadwal menyesuaikan',
    description: 'Pertunjukan Tari Campak, Campak Darat, Mak Inang, Silat Mapur, dan musik Buluh Perindu.',
    includes: ['Pertunjukan budaya sesuai kesepakatan dan ketersediaan.'],
    notes: ['Jadwal dan ketersediaan: hubungi pengelola.'],
    rules: commonRules,
    images: ['/images/agenda-tari.jpg', '/images/agenda-pencak-silat.jpg', '/images/agenda-musik.jpg', '/images/bincang-kebudayaan.jpg'],
    available: true
  },
  {
    slug: 'tracking-hutan-adat',
    name: 'Tracking Hutan Adat',
    category: 'Kegiatan',
    price: null,
    priceUnit: null,
    badge: 'Hubungi pengelola',
    description: 'Kegiatan tracking di hutan adat dengan reservasi melalui pengelola.',
    includes: ['Kegiatan tracking hutan adat.'],
    notes: ['Jadwal dan ketersediaan: hubungi pengelola.'],
    rules: commonRules,
    images: ['/images/pengalaman-jelajah-alam.jpg', '/images/petualangan-wisata.jpg', '/images/hero-rumah-adat.jpg', '/images/tempat-detail-atap.jpeg'],
    available: true
  }
]);

export function getBookingService(slug) {
  return bookingServices.find((service) => service.slug === slug);
}
