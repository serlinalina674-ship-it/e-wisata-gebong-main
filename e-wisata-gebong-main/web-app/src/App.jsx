import React, { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIconUrl from 'leaflet/dist/images/marker-icon.png';
import markerIconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadowUrl from 'leaflet/dist/images/marker-shadow.png';
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Bath, BedDouble, Building2, CalendarDays,
  AlertCircle, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Compass, CookingPot,
  CreditCard, Flower2, Instagram, Leaf, MapPin, Menu, MessageCircle, Mountain,
  Search, ShieldCheck, Sparkles, Sprout, TreePine, Utensils, Wifi, Wheat, X
} from 'lucide-react';
import { api, apiAssetUrl, formatDate, rupiah } from './api.js';
import { contactConfig, instagramUrl, updateContactSettings, whatsappUrl } from './config/contact.js';

const initialCatalog = { attractions: [], packages: [], events: [], guides: [], experiences: [] };
const today = () => new Date().toISOString().slice(0, 10);
const entryFee = 10000;
const lodgingRate = 50000;
const themedPackageRate = 325000;
const bookingResumeKey = 'ewisata-booking-resume';
const openingHours = 'Setiap hari, 07.00 - 20.00 WIB';
const initialSiteSettings = {
  whatsappNumber: contactConfig.whatsappNumber,
  instagram: contactConfig.instagram,
  openingHours,
  entryFee,
  bankName: '',
  accountNumber: '',
  accountHolder: ''
};
const officialAddress = 'Kampung Adat Gebong Memarong, Dusun Air Abik, Desa Gunung Muda, Kecamatan Belinyu, Kabupaten Bangka, Indonesia';
const placePhotos = [
  { src: '/images/tempat-detail-atap.jpeg', filename: 'kampung-dari-atas', caption: 'Tata Kampung dari Udara', title: 'Tata Kampung dari Udara', category: 'Tempat', description: 'Foto udara kampung adat Gebong Memarong.', alt: 'Foto udara kampung adat', position: 'center 48%' },
  { src: '/images/hero-rumah-adat.jpg', filename: 'rumah-adat', caption: 'Rumah Bubung Tujuh', title: 'Rumah Bubung Tujuh', category: 'Rumah adat', description: 'Bubung Tujuh adalah rumah panggung kayu ibul dengan atap nipah, dinding kulit kayu, dan ikatan rotan tanpa paku.', alt: 'Rumah adat Gebong Memarong', position: 'right 55%' },
  { src: '/images/petualangan-wisata.jpg', filename: 'petualangan-wisata', caption: 'Air Terjun dan Jalur Hutan', title: 'Air Terjun dan Jalur Hutan', category: 'Alam', description: 'Tracking hutan adat termasuk kegiatan pengunjung. Reservasi melalui pengelola.', alt: 'Petualangan alam', position: 'center 47%' },
  { src: '/images/pengalaman-jelajah-alam.jpg', filename: 'pengalaman-jelajah-alam-tempat', caption: 'Tracking Hutan Adat', title: 'Tracking Hutan Adat', category: 'Alam', description: 'Kegiatan alam meliputi berkebun lada, menanam padi, dan tracking hutan adat.', alt: 'Pengalaman menjelajah alam', position: 'center 59%' }
];
const experiencePhotos = [
  { src: '/images/pengalaman-jelajah-alam.jpg', filename: 'pengalaman-jelajah-alam', caption: 'Jelajah alam', title: 'Jelajah alam', category: 'Alam', description: 'Berkebun lada, menanam padi, dan tracking hutan adat.', alt: 'Pengalaman menjelajah alam', position: 'center 66%' },
  { src: '/images/pengalaman-menginap.jpg', filename: 'pengalaman-menginap', caption: 'Menginap', title: 'Pengalaman menginap', category: 'Penginapan', description: 'Empat rumah disediakan untuk penginapan, satu rumah untuk satu keluarga. Tarif sekitar Rp50.000 per orang per malam.', alt: 'Pengalaman menginap', position: 'center 50%' },
  { src: '/images/pengalaman-kerajinan.jpg', filename: 'pengalaman-kerajinan', caption: 'Kerajinan', title: 'Kerajinan', category: 'Budaya', description: 'Belajar menganyam dan membatik ecoprint, serta berbelanja kerajinan di galeri warga.', alt: 'Pengalaman kerajinan', position: 'center 52%' },
  { src: '/images/pengalaman-kuliner.jpg', filename: 'pengalaman-kuliner', caption: 'Kuliner', title: 'Kuliner', category: 'Kuliner', description: 'Makan bedulang adalah kegiatan makan bersama dalam kuliner Mapur. Reservasi melalui pengelola.', alt: 'Pengalaman kuliner', position: 'center 58%' }
];
const eventPhotos = [
  { src: '/images/agenda-tari.jpg', filename: 'agenda-tari', caption: 'Tari', title: 'Tari', category: 'Agenda budaya', description: 'Tari Campak, Campak Darat, dan Mak Inang. Jadwal menyesuaikan, hubungi pengelola.', alt: 'Pertunjukan tari', position: 'center 55%' },
  { src: '/images/agenda-pencak-silat.jpg', filename: 'agenda-pencak-silat', caption: 'Pencak silat', title: 'Pencak silat', category: 'Agenda budaya', description: 'Silat Mapur. Jadwal menyesuaikan, hubungi pengelola.', alt: 'Pertunjukan pencak silat', position: 'center 48%' },
  { src: '/images/agenda-musik.jpg', filename: 'agenda-musik', caption: 'Musik', title: 'Musik', category: 'Agenda budaya', description: 'Musik Buluh Perindu. Jadwal menyesuaikan, hubungi pengelola.', alt: 'Pertunjukan musik', position: 'center 52%' }
];
const localPerformances = [
  { ...eventPhotos[0], title: 'Tari Campak dan Mak Inang', description: 'Tari Campak, Campak Darat, dan Mak Inang sebagai sambutan' },
  { ...eventPhotos[1], title: 'Silat Mapur', description: 'Pertunjukan silat tradisional Mapur. Jadwal sesuai reservasi' },
  { ...eventPhotos[2], title: 'Musik Buluh Perindu', description: 'Alunan buluh perindu khas Mapur untuk menemani kunjungan' }
];
const lodgingFacilities = [
  { icon: BedDouble, title: 'Kamar tradisional', text: 'Kasur, bantal, guling, dan tikar anyaman; tersedia bantal herbal anyaman daun berisi lada/sahang.' },
  { icon: Bath, title: 'Kamar mandi', text: 'Toilet dan shower berada di area belakang rumah.' },
  { icon: CookingPot, title: 'Dapur tradisional', text: 'Dapur dengan tungku memasak tradisional.' },
  { icon: Wifi, title: 'Wi-Fi gratis', text: 'Wi-Fi tersedia; sinyal seluler terbatas.' },
  { icon: Building2, title: 'Fasilitas bersama', text: 'Musala dan balai adat.' },
  { icon: Sprout, title: 'Area luar', text: 'Lapangan rumput dan kebun herbal.' }
];
const culturalAgenda = [
  { title: 'Nujuh Jerami', timing: 'Tahunan, biasanya sekitar April', description: 'Syukuran panen padi. Tanggal menyesuaikan kesepakatan adat.', src: '/images/agenda-tari.jpg', alt: 'Pertunjukan tari tradisional' },
  { title: 'Terang Bulan', timing: 'Insidental', description: 'Pertunjukan seni dan edukasi. Jadwal menyesuaikan, hubungi pengelola.', src: '/images/agenda-musik.jpg', alt: 'Pertunjukan musik' },
  { title: 'Bekisah dan Ngopi Bersama', timing: 'Sesekali malam minggu, sekitar pukul 19.00', description: 'Terbuka untuk umum. Jadwal menyesuaikan, hubungi pengelola.', src: '/images/bincang-kebudayaan.jpg', alt: 'Bincang kebudayaan' },
  { title: 'Paket Edukasi Wisata Adat', timing: 'Sesuai reservasi', description: 'Jadwal menyesuaikan, hubungi pengelola.', src: '/images/pengalaman-kerajinan.jpg', alt: 'Kegiatan edukasi kriya' },
  { title: 'Lom Pedalaman', timing: '12–13 Desember 2026', description: 'Menginap, makan 3 kali, transportasi ke hutan Lom, dan kegiatan malam Terang Bulan.', price: themedPackageRate, src: '/images/petualangan-wisata.jpg', alt: 'Perjalanan menuju alam' }
];
const mosaicPhotos = [
  { src: '/images/hero-rumah-adat.jpg', filename: 'hero-rumah-adat', caption: 'Rumah adat', alt: 'Rumah adat Gebong Memarong', position: 'center 58%' },
  { src: '/images/petualangan-wisata.jpg', filename: 'petualangan-wisata', caption: 'Petualangan alam', alt: 'Petualangan alam', position: 'center 50%' },
  { src: '/images/bincang-kebudayaan.jpg', filename: 'bincang-kebudayaan', caption: 'Bincang kebudayaan', alt: 'Bincang kebudayaan', position: 'center 46%' },
  { src: '/images/tempat-detail-atap.jpeg', filename: 'tempat-detail-atap', caption: 'Kampung dari atas', alt: 'Foto udara kampung adat', position: 'center 48%' },
  ...eventPhotos,
  ...experiencePhotos
];

function ImagePanel({ src, className = '', alt = '', placeholder = 'Foto tidak tersedia', position = 'center' }) {
  return (
    <div className={`image-panel ${className}${src ? '' : ' image-placeholder'}`}>
      {src && <img src={apiAssetUrl(src)} alt={alt} loading="lazy" style={{ objectPosition: position }} />}
      {!src && <span>{placeholder}</span>}
    </div>
  );
}

function PhotoGallery({ photos, className = '', onDetail }) {
  return (
    <div className={`photo-gallery ${className}`}>
      {photos.map((photo) => (
        <figure className="photo-card" key={photo.filename}>
          <div className="photo-card-image">
            <ImagePanel src={photo.src} alt={photo.alt} placeholder={photo.caption} position={photo.position} />
            <span className="photo-card-badge">{photo.category}</span>
          </div>
          <div className="photo-card-content">
            <figcaption>{photo.title}</figcaption>
            <p>{photo.description}</p>
            <span className="card-info-line">{className === 'experience-photo-gallery' ? <><Clock3 size={13} />Buka 07.00 - 20.00</> : <><MapPin size={13} />Belinyu, Bangka</>}</span>
            <button type="button" className="photo-detail-button" onClick={() => onDetail(photo)}>Lihat detail<ArrowRight size={15} /></button>
          </div>
        </figure>
      ))}
    </div>
  );
}

function InteractiveVisitMap() {
  const mapElementRef = React.useRef(null);
  const applyOriginRef = React.useRef(null);
  const originMarkerRef = React.useRef(null);
  const routeLineRef = React.useRef(null);
  const [origin, setOrigin] = useState(null);
  const [distance, setDistance] = useState(null);
  const [locationError, setLocationError] = useState('');
  const destination = [contactConfig.mapsLat, contactConfig.mapsLng];

  useEffect(() => {
    if (!mapElementRef.current) return undefined;
    const destinationIcon = L.icon({
      iconUrl: markerIconUrl,
      iconRetinaUrl: markerIconRetinaUrl,
      shadowUrl: markerShadowUrl,
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      tooltipAnchor: [16, -28],
      shadowSize: [41, 41]
    });
    const map = L.map(mapElementRef.current, { zoomControl: true }).setView(destination, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(map);
    L.marker(destination, { icon: destinationIcon })
      .addTo(map)
      .bindPopup('Kampung Adat Gebong Memarong');

    const originIcon = L.divIcon({
      className: 'visit-origin-marker',
      html: '<svg viewBox="0 0 28 40" aria-hidden="true"><path d="M14 1C6.8 1 1 6.8 1 14c0 9.2 13 25 13 25s13-15.8 13-25C27 6.8 21.2 1 14 1Z" fill="#B5653F" stroke="#fff9ec" stroke-width="2"/><circle cx="14" cy="14" r="4.5" fill="#fff9ec"/></svg>',
      iconSize: [28, 40],
      iconAnchor: [14, 39]
    });
    function updateOrigin(point, fit = true) {
      const coordinates = [point.lat, point.lng];
      setOrigin({ lat: point.lat, lng: point.lng });
      const radians = (value) => value * Math.PI / 180;
      const latitudeDelta = radians(point.lat - destination[0]);
      const longitudeDelta = radians(point.lng - destination[1]);
      const haversine = Math.sin(latitudeDelta / 2) ** 2
        + Math.cos(radians(destination[0])) * Math.cos(radians(point.lat))
        * Math.sin(longitudeDelta / 2) ** 2;
      setDistance(6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine)));
      setLocationError('');

      if (!originMarkerRef.current) {
        originMarkerRef.current = L.marker(coordinates, { icon: originIcon, draggable: true }).addTo(map);
        originMarkerRef.current.on('dragend', () => {
          const moved = originMarkerRef.current.getLatLng();
          updateOrigin(moved);
        });
      } else {
        originMarkerRef.current.setLatLng(coordinates);
      }
      if (!routeLineRef.current) {
        routeLineRef.current = L.polyline([coordinates, destination], { color: '#2F4A36', weight: 5, opacity: .9 }).addTo(map);
      } else {
        routeLineRef.current.setLatLngs([coordinates, destination]);
      }
      if (fit) map.fitBounds(L.latLngBounds([coordinates, destination]), { padding: [40, 40], maxZoom: 13 });
    }
    applyOriginRef.current = updateOrigin;

    function handleMapClick(event) {
      updateOrigin(event.latlng);
    }
    map.on('click', handleMapClick);
    return () => {
      map.off('click', handleMapClick);
      map.remove();
      originMarkerRef.current = null;
      routeLineRef.current = null;
      applyOriginRef.current = null;
    };
  }, []);

  function useMyLocation() {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Lokasi tidak tersedia di perangkat ini, klik peta secara manual.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const point = L.latLng(coords.latitude, coords.longitude);
        applyOriginRef.current?.(point);
      },
      (error) => {
        setLocationError(error.code === error.PERMISSION_DENIED
          ? 'Izin lokasi ditolak, klik peta secara manual'
          : 'Lokasi tidak dapat dibaca, klik peta secara manual.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  const routeUrl = new URL('https://www.google.com/maps/dir/');
  routeUrl.searchParams.set('api', '1');
  routeUrl.searchParams.set('destination', `${destination[0]},${destination[1]}`);
  if (origin) routeUrl.searchParams.set('origin', `${origin.lat},${origin.lng}`);

  return (
    <div className="visit-map-panel">
      <div className="visit-map-toolbar">
        <span>Klik peta untuk menandai titik asalmu</span>
        <strong>Perkiraan jarak: {distance == null ? '-' : `${distance.toFixed(1)} km`}</strong>
        <button type="button" className="visit-location-button" onClick={useMyLocation}><MapPin size={15} />Gunakan lokasiku</button>
      </div>
      <div className="visit-map-canvas" ref={mapElementRef} aria-label="Peta interaktif Kampung Adat Gebong Memarong" />
      {locationError && <p className="visit-map-error" role="status">{locationError}</p>}
      <p className="visit-map-note">Jarak adalah perkiraan garis lurus, jarak tempuh jalan bisa lebih jauh</p>
      <div className="visit-map-actions">
        <a className="visit-map-primary" href={routeUrl.toString()} target="_blank" rel="noreferrer">Buka rute di Google Maps<ArrowRight size={16} /></a>
        <a className="visit-map-secondary" href={contactConfig.mapsUrl} target="_blank" rel="noreferrer">Lihat di Google Maps<MapPin size={16} /></a>
      </div>
    </div>
  );
}

function PhotoMosaic() {
  return (
    <div className="photo-mosaic">
      {mosaicPhotos.map((photo, index) => (
        <figure className={`mosaic-tile mosaic-tile-${index % 6}`} key={photo.filename}>
          <ImagePanel src={photo.src} alt={photo.alt} position={photo.position} />
          <figcaption>{photo.caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function WhatsAppLink({ message, className = '', children }) {
  return <a className={className} href={whatsappUrl(message)} target="_blank" rel="noreferrer">{children}</a>;
}

function InstagramLink({ className = '', children }) {
  return <a className={className} href={instagramUrl()} target="_blank" rel="noreferrer">{children}</a>;
}

function DataError({ title, message, onRetry }) {
  return (
    <div className="global-error" role="alert">
      <AlertCircle size={18} aria-hidden="true" />
      <div><strong>{title}</strong><span>{message}</span></div>
      <button type="button" onClick={onRetry}>Coba lagi</button>
    </div>
  );
}

function SectionHeading({ eyebrow, title, copy, link }) {
  return (
    <div className="section-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {copy && <p>{copy}</p>}
      </div>
      {link && <a className="text-link" href={link.href}>{link.label}<ArrowRight size={16} /></a>}
    </div>
  );
}

function Dialog({ title, onClose, children, wide = false }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <button className="icon-button modal-close" type="button" onClick={onClose} aria-label="Tutup"><X size={20} /></button>
        {children}
      </section>
    </div>
  );
}

function DetailDialog({ item, onClose }) {
  return (
    <Dialog title={item.title} onClose={onClose}>
      <span className="eyebrow">{item.category}</span>
      <h2>{item.title}</h2>
      <p className="modal-copy">{item.description}</p>
      <button className="button button-dark button-full" onClick={onClose}>Tutup</button>
    </Dialog>
  );
}

function bookingAmount(item) {
  return item.totalAmount != null
    ? rupiah(item.totalAmount)
    : 'Hubungi pengelola';
}

function pageRoute(pathname = window.location.pathname, search = window.location.search) {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  if (cleanPath === '/admin') return { page: 'admin' };
  if (cleanPath === '/booking') return { page: 'catalog' };
  if (cleanPath === '/booking/pesanan-saya') return { page: 'orders' };
  if (cleanPath.startsWith('/booking/')) {
    return {
      page: 'detail',
      slug: decodeURIComponent(cleanPath.slice('/booking/'.length)),
      checkoutRequested: new URLSearchParams(search).get('checkout') === '1'
    };
  }
  return { page: 'home' };
}

function servicePrice(service) {
  if (service?.price == null) return 'Hubungi pengelola';
  return `${rupiah(service.price)} / ${service.priceUnit}`;
}

function bookingStatusLabel(status) {
  return ({
    PENDING: 'Menunggu konfirmasi',
    CONFIRMED: 'Dikonfirmasi',
    COMPLETED: 'Selesai',
    CANCELLED: 'Dibatalkan',
    PAID: 'Dikonfirmasi'
  })[status] || 'Menunggu konfirmasi';
}

function BookingMarketplace({ route, servicesData, servicesError, onRetry, user, navigate, onRequireLogin }) {
  const services = servicesData?.services || [];
  const paymentDetails = servicesData?.paymentDetails || {};
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ category: 'Semua', sort: 'newest', minPrice: '', maxPrice: '', available: false });
  const [applied, setApplied] = useState({ category: 'Semua', sort: 'newest', minPrice: '', maxPrice: '', available: false, query: '' });
  const [orders, setOrders] = useState([]);
  const [ordersError, setOrdersError] = useState('');
  const [orderBusy, setOrderBusy] = useState('');

  const selectedService = services.find((service) => service.slug === route.slug);
  const orderedServices = useMemo(() => {
    const min = applied.minPrice === '' ? null : Number(applied.minPrice);
    const max = applied.maxPrice === '' ? null : Number(applied.maxPrice);
    const matching = services.filter((service) => {
      const text = `${service.name} ${service.description} ${service.category}`.toLocaleLowerCase('id-ID');
      if (applied.query && !text.includes(applied.query.toLocaleLowerCase('id-ID'))) return false;
      if (applied.category !== 'Semua' && service.category !== applied.category) return false;
      if (applied.available && !service.available) return false;
      if ((min != null || max != null) && service.price == null) return false;
      if (min != null && service.price < min) return false;
      if (max != null && service.price > max) return false;
      return true;
    });
    if (applied.sort === 'low') return matching.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    if (applied.sort === 'high') return matching.sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity));
    return matching;
  }, [services, applied]);

  useEffect(() => {
    if (route.page !== 'orders' || !user) return;
    setOrdersError('');
    api('/bookings/mine').then(setOrders).catch((error) => setOrdersError(error.message));
  }, [route.page, user]);

  async function cancelOrder(order) {
    if (!window.confirm(`Batalkan pesanan ${order.bookingCode || `#${order.id}`}?`)) return;
    setOrderBusy(order.bookingCode);
    setOrdersError('');
    try {
      await api(`/bookings/marketplace/${encodeURIComponent(order.bookingCode)}/cancel`, { method: 'PATCH' });
      setOrders(await api('/bookings/mine'));
    } catch (error) {
      setOrdersError(error.message);
    } finally {
      setOrderBusy('');
    }
  }

  function applyFilters(event) {
    event.preventDefault();
    setApplied({ ...filters, query });
  }

  if (route.page === 'orders') {
    return (
      <section className="market-page">
        <div className="market-page-heading">
          <div className="market-breadcrumb"><button onClick={() => navigate('/booking')}>Katalog layanan</button><ChevronRight size={14} /><span>Pesanan saya</span></div>
          <h1>Pesanan saya</h1>
          <p>Pantau status pesanan dan detail kunjunganmu.</p>
        </div>
        {!user ? (
          <div className="market-empty"><p>Masuk untuk melihat pesananmu.</p><button className="market-primary" onClick={() => onRequireLogin(null)}>Masuk</button></div>
        ) : ordersError ? <p className="market-error">{ordersError}</p> : orders.length ? (
          <div className="market-orders">
            {orders.map((order) => {
              const service = services.find((item) => item.slug === order.serviceSlug);
              const status = order.bookingStatus || (order.paymentStatus === 'CANCELLED' ? 'CANCELLED' : order.paymentStatus);
              return <article className="market-order" key={order.id}>
                <div><small>{order.bookingCode || `#${order.id}`}</small><h2>{service?.name || order.attractionName || order.packageName || order.eventName || 'Pemesanan layanan'}</h2><p>{formatDate(order.visitDate)} · {order.groupSize} orang{order.lodgingNights > 1 ? ` · ${order.lodgingNights} malam` : ''}</p></div>
                <div className="market-order-meta"><strong>{order.totalAmount == null ? 'Hubungi pengelola' : rupiah(order.totalAmount)}</strong><span className={`market-status status-${String(status).toLowerCase()}`}>{bookingStatusLabel(status)}</span>
                  {order.bookingStatus === 'PENDING' && order.bookingCode && <button className="market-cancel" disabled={orderBusy === order.bookingCode} onClick={() => cancelOrder(order)}>{orderBusy === order.bookingCode ? 'Memproses…' : 'Batalkan pesanan'}</button>}
                </div>
              </article>;
            })}
          </div>
        ) : <div className="market-empty"><p>Belum ada pesanan.</p><button className="market-primary" onClick={() => navigate('/booking')}>Jelajahi layanan</button></div>}
      </section>
    );
  }

  if (route.page === 'catalog') {
    return (
      <section className="market-page">
        <div className="market-page-heading">
          <span className="market-eyebrow">Gebong Memarong · Layanan</span>
          <h1>Pilih layanan untukmu</h1>
          <p>Pilih tiket, penginapan, paket, atau kegiatan yang sesuai rencanamu.</p>
        </div>
        <form className="market-filters" onSubmit={applyFilters}>
          <label className="market-search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari layanan…" aria-label="Cari layanan" /></label>
          <label><span>Urutkan</span><select value={filters.sort} onChange={(event) => setFilters({ ...filters, sort: event.target.value })}><option value="newest">Terbaru</option><option value="low">Harga terendah</option><option value="high">Harga tertinggi</option></select></label>
          <label><span>Kategori</span><select value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })}>{['Semua', 'Tiket', 'Menginap', 'Paket', 'Kegiatan'].map((category) => <option key={category}>{category}</option>)}</select></label>
          <label className="market-price-filter"><span>Harga min</span><input type="number" min="0" value={filters.minPrice} onChange={(event) => setFilters({ ...filters, minPrice: event.target.value })} placeholder="Rp" /></label>
          <label className="market-price-filter"><span>Harga maks</span><input type="number" min="0" value={filters.maxPrice} onChange={(event) => setFilters({ ...filters, maxPrice: event.target.value })} placeholder="Rp" /></label>
          <label className="market-available"><input type="checkbox" checked={filters.available} onChange={(event) => setFilters({ ...filters, available: event.target.checked })} />Tersedia</label>
          <button className="market-primary" type="submit">Terapkan</button>
        </form>
        {servicesError ? <div className="market-empty"><p>{servicesError}</p><button className="market-primary" onClick={onRetry}>Coba lagi</button></div> : (
          <div className="market-grid">
            {orderedServices.map((service, index) => (
              <a className={`market-card market-accent-${index % 5}`} href={`/booking/${service.slug}`} key={service.slug} onClick={(event) => { event.preventDefault(); navigate(`/booking/${service.slug}`); }}>
                <div className="market-card-photo"><img src={service.images[0]} alt={service.name} loading="lazy" /></div>
                <div className="market-card-copy"><div className="market-card-title"><h2>{service.name}</h2><span className="market-price-pill">{servicePrice(service)}</span></div><p>{service.description}</p><span className="market-badge">{service.badge}</span></div>
              </a>
            ))}
            {!orderedServices.length && <p className="market-empty">Tidak ada layanan yang cocok dengan pencarian dan filter ini.</p>}
          </div>
        )}
      </section>
    );
  }

  if (!selectedService) {
    if (!servicesData && !servicesError) {
      return <section className="market-page"><p className="market-empty">Memuat detail layanan…</p></section>;
    }
    return <section className="market-page"><div className="market-empty"><p>{servicesError || 'Layanan tidak ditemukan.'}</p><button className="market-primary" onClick={() => navigate('/booking')}>Kembali ke katalog</button></div></section>;
  }

  return <ServiceDetail
    key={selectedService.slug}
    service={selectedService}
    services={services}
    paymentDetails={paymentDetails}
    user={user}
    route={route}
    navigate={navigate}
    onRequireLogin={onRequireLogin}
  />;
}

function ServiceDetail({ service, services, paymentDetails, user, route, navigate, onRequireLogin }) {
  const [activeImage, setActiveImage] = useState(0);
  const [date, setDate] = useState(service.fixedDate || today());
  const [people, setPeople] = useState(1);
  const [nights, setNights] = useState(1);
  const [step, setStep] = useState(0);
  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [customerWhatsapp, setCustomerWhatsapp] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('BANK_TRANSFER');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [order, setOrder] = useState(null);
  const total = service.price == null ? null : service.price * Number(people || 0) * (service.nights ? Number(nights || 0) : 1);
  const confirmationMessage = order
    ? `Halo, saya ingin konfirmasi pesanan ${order.bookingCode}. Nama: ${customerName}. Tanggal: ${formatDate(date)}. Jumlah orang: ${people}.${service.nights ? ` Jumlah malam: ${nights}.` : ''}${order.totalAmount == null ? '' : ` Total: ${rupiah(order.totalAmount)}.`} Metode: ${order.paymentMethod === 'BANK_TRANSFER' ? 'Transfer bank' : order.paymentMethod === 'ONSITE' ? 'Bayar di lokasi' : 'Menunggu konfirmasi harga'}.`
    : '';

  useEffect(() => {
    if (user) {
      setCustomerName(user.fullName || '');
      api('/auth/me').then((response) => {
        const phone = response.user?.phone_number || '';
        setCustomerWhatsapp((previous) => previous || phone);
      }).catch((requestError) => setError(`Nomor kontak akun tidak dapat dimuat: ${requestError.message}`));
    }
  }, [user]);

  useEffect(() => {
    if (!route.checkoutRequested || !user) return;
    const raw = localStorage.getItem(bookingResumeKey);
    if (raw) {
      try {
        const saved = JSON.parse(raw);
        if (saved.serviceSlug === service.slug) {
          setDate(saved.date || service.fixedDate || today());
          setPeople(Number(saved.people) || 1);
          setNights(Number(saved.nights) || 1);
          setNotes(saved.notes || '');
        }
      } catch {
        localStorage.removeItem(bookingResumeKey);
      }
    }
    localStorage.removeItem(bookingResumeKey);
    setStep(1);
  }, [route.checkoutRequested, service, user]);

  function beginCheckout() {
    setError('');
    if (!date || date < today()) {
      setError('Pilih tanggal yang valid dan tidak lampau.');
      return;
    }
    if (!Number.isInteger(Number(people)) || Number(people) < 1 || Number(people) > 30) {
      setError('Jumlah orang harus antara 1 dan 30.');
      return;
    }
    if (service.nights && (!Number.isInteger(Number(nights)) || Number(nights) < 1 || Number(nights) > 30)) {
      setError('Jumlah malam harus antara 1 dan 30.');
      return;
    }
    if (!user) {
      onRequireLogin({ serviceSlug: service.slug, date, people, nights, notes });
      return;
    }
    if (user.role !== 'USER') {
      setError('Akun pengelola tidak dapat membuat pesanan pengunjung.');
      return;
    }
    setStep(1);
  }

  async function submitOrder(event) {
    event.preventDefault();
    setError('');
    if (!agreed) {
      setError('Setujui aturan berkunjung sebelum melanjutkan.');
      return;
    }
    setBusy(true);
    try {
      const created = await api('/bookings/marketplace', {
        method: 'POST',
        body: JSON.stringify({
          serviceSlug: service.slug,
          visitDate: date,
          groupSize: Number(people),
          nights: Number(nights),
          customerName,
          customerWhatsapp,
          notes,
          paymentMethod: service.price == null ? null : paymentMethod,
          agreed
        })
      });
      setOrder(created);
      setStep(3);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  const alternatives = services.filter((item) => item.slug !== service.slug).slice(0, 4);
  return (
    <section className="market-page market-detail-page">
      <div className="market-breadcrumb"><button onClick={() => navigate('/booking')}>Katalog layanan</button><ChevronRight size={14} /><span>{service.name}</span></div>
      <button className="market-back" onClick={() => navigate('/booking')}><ArrowLeft size={16} /> Kembali ke katalog</button>
      <div className="market-detail-grid">
        <div className="market-detail-main">
          <div className="market-gallery">
            <div className="market-gallery-main"><img src={service.images[activeImage]} alt={service.name} /></div>
            <div className="market-thumbnails">{service.images.slice(1, 4).map((src, index) => <button key={src} className={index + 1 === activeImage ? 'active' : ''} onClick={() => setActiveImage(index + 1)} aria-label={`Lihat foto ${index + 2}`}><img src={src} alt="" loading="lazy" /></button>)}</div>
          </div>
          <span className="market-eyebrow">{service.category}</span>
          <h1>{service.name}</h1>
          <div className="market-detail-badges"><span className="market-price-pill">{servicePrice(service)}</span><span className="market-badge">{service.badge}</span></div>
          <p className="market-description">{service.description}</p>
          <div className="market-detail-lists">
            <section><h2>Sudah termasuk</h2><ul>{service.includes.map((item) => <li key={item}><Check size={16} />{item}</li>)}</ul></section>
            <section><h2>Perlu diketahui</h2><ul>{service.notes.map((item) => <li key={item}><Clock3 size={16} />{item}</li>)}</ul></section>
            <section><h2>Aturan berkunjung</h2><ul>{service.rules.map((item) => <li key={item}><ShieldCheck size={16} />{item}</li>)}</ul></section>
          </div>
        </div>
        <aside className="market-booking-box">
          {step === 0 && <>
            <span className="market-eyebrow">Atur pesanan</span><h2>Rencanakan kunjungan</h2>
            <div className="market-booking-fields">
              <label>Tanggal kunjungan<input type="date" min={service.fixedDate || today()} max={service.fixedDate || undefined} value={date} onChange={(event) => setDate(event.target.value)} /></label>
              <label>Jenis layanan<select value={service.slug} onChange={(event) => navigate(`/booking/${event.target.value}`)}>{services.map((item) => <option key={item.slug} value={item.slug}>{item.name} · {servicePrice(item)}</option>)}</select></label>
              <label>Jumlah orang<input type="number" min="1" max="30" value={people} onChange={(event) => setPeople(event.target.value)} /></label>
              {service.nights && <label>Jumlah malam<input type="number" min="1" max="30" value={nights} onChange={(event) => setNights(event.target.value)} /></label>}
              <label className="market-booking-notes">Catatan tambahan<textarea rows="3" maxLength="1000" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Catatan untuk pengelola (opsional)" /></label>
            </div>
            <div className="market-total"><span>{total == null ? 'Harga' : `Total · ${people} orang${service.nights ? ` · ${nights} malam` : ''}`}</span><strong>{total == null ? 'Hubungi pengelola' : rupiah(total)}</strong></div>
            {error && <p className="market-error">{error}</p>}
            <button className="market-primary market-wide" onClick={beginCheckout}>{service.price == null ? 'Ajukan permintaan' : 'Pesan sekarang'}<ArrowRight size={17} /></button>
            <a className="market-whatsapp market-wide" href={whatsappUrl(`Halo, saya ingin bertanya tentang ${service.name} di Gebong Memarong. Tanggal: ${date}. Jumlah orang: ${people}.${service.nights ? ` Jumlah malam: ${nights}.` : ''}`)} target="_blank" rel="noreferrer"><MessageCircle size={17} /> Tanya via WhatsApp</a>
          </>}
          {step > 0 && step < 3 && <>
            <div className="market-progress"><span className={step >= 1 ? 'active' : ''}>1 <small>Data pemesan</small></span><i /><span className={step >= 2 ? 'active' : ''}>2 <small>Ringkasan & bayar</small></span><i /><span>3 <small>Selesai</small></span></div>
            {step === 1 ? <form className="market-checkout-form" onSubmit={(event) => { event.preventDefault(); setError(''); if (!customerName.trim() || !customerWhatsapp.trim()) { setError('Nama dan nomor WhatsApp wajib diisi.'); return; } setStep(2); }}>
              <h2>Data pemesan</h2><p>{formatDate(date)} · {people} orang{service.nights ? ` · ${nights} malam` : ''}</p>
              <label>Nama pemesan<input value={customerName} onChange={(event) => setCustomerName(event.target.value)} required minLength="2" maxLength="120" /></label>
              <label>Nomor WhatsApp<input type="tel" value={customerWhatsapp} onChange={(event) => setCustomerWhatsapp(event.target.value)} required placeholder="Contoh: 08xxxxxxxxxx" /></label>
              <label>Catatan<textarea rows="3" maxLength="1000" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Catatan untuk pengelola (opsional)" /></label>
              {error && <p className="market-error">{error}</p>}<button className="market-primary market-wide">Lanjutkan<ArrowRight size={17} /></button>
            </form> : <form className="market-checkout-form" onSubmit={submitOrder}>
              <h2>Ringkasan & pembayaran</h2><div className="market-summary"><span>{service.name}</span><span>{formatDate(date)} · {people} orang{service.nights ? ` · ${nights} malam` : ''}</span><strong>{total == null ? 'Harga dikonfirmasi pengelola' : rupiah(total)}</strong></div>
              {total != null && <fieldset className="market-payment-options"><legend>Metode bayar</legend><label><input type="radio" name="payment" checked={paymentMethod === 'BANK_TRANSFER'} onChange={() => setPaymentMethod('BANK_TRANSFER')} /><CreditCard size={16} /> Transfer bank</label><label><input type="radio" name="payment" checked={paymentMethod === 'ONSITE'} onChange={() => setPaymentMethod('ONSITE')} /><MapPin size={16} /> Bayar di lokasi</label></fieldset>}
              <label className="market-agreement"><input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} /> Saya menyetujui aturan berkunjung.</label>
              {error && <p className="market-error">{error}</p>}<button className="market-primary market-wide" disabled={busy || !agreed}>{busy ? 'Mengirim pesanan…' : 'Konfirmasi pesanan'}<ArrowRight size={17} /></button>
              <button className="market-text-button" type="button" onClick={() => { setError(''); setStep(1); }}><ChevronLeft size={15} /> Kembali ke data pemesan</button>
            </form>}
          </>}
          {step === 3 && order && <div className="market-success"><div className="market-progress"><span className="active">1<small>Data pemesan</small></span><i /><span className="active">2<small>Ringkasan & bayar</small></span><i /><span className="active">3<small>Selesai</small></span></div><CheckCircle2 size={37} /><span className="market-eyebrow">Pesanan berhasil dikirim</span><h2>{order.bookingCode}</h2><strong>Menunggu konfirmasi</strong><p>{total == null ? 'Pengelola akan menghubungi untuk konfirmasi harga dan jadwal.' : `Total pesanan: ${rupiah(order.totalAmount)}.`}</p>
            {order.paymentMethod === 'BANK_TRANSFER' && <div className="market-bank-details"><strong>Instruksi pembayaran transfer</strong><span>Bank: {paymentDetails.bankName || 'Hubungi pengelola'}</span><span>No. rekening: {paymentDetails.accountNumber || 'Hubungi pengelola'}</span><span>Atas nama: {paymentDetails.accountHolder || 'Hubungi pengelola'}</span></div>}
            <p>Status pesanan: Menunggu konfirmasi.</p><a className="market-primary market-wide" href={whatsappUrl(confirmationMessage)} target="_blank" rel="noreferrer"><MessageCircle size={17} /> Konfirmasi via WhatsApp</a><button className="market-text-button" onClick={() => navigate('/booking/pesanan-saya')}>Lihat Pesanan saya<ArrowRight size={15} /></button>
          </div>}
        </aside>
      </div>
      <section className="market-related"><h2>Layanan lainnya</h2><div className="market-related-grid">{alternatives.map((item, index) => <a className={`market-card market-accent-${index}`} href={`/booking/${item.slug}`} key={item.slug} onClick={(event) => { event.preventDefault(); navigate(`/booking/${item.slug}`); }}><div className="market-card-photo"><img src={item.images[0]} alt={item.name} loading="lazy" /></div><div className="market-card-copy"><h3>{item.name}</h3><span className="market-price-pill">{servicePrice(item)}</span></div></a>)}</div></section>
    </section>
  );
}

function AuthDialog({ onClose, onSignedIn }) {
  const [mode, setMode] = useState('login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const result = await api(`/auth/${mode === 'login' ? 'login' : 'register'}`, {
        method: 'POST',
        body: JSON.stringify({
          fullName: form.get('fullName'),
          email: form.get('email'),
          password: form.get('password'),
          phone: form.get('phone')
        })
      });
      onSignedIn(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title="Masuk ke akun" onClose={onClose}>
      <span className="eyebrow">Selamat datang</span>
      <h2>{mode === 'login' ? 'Mari berkenalan lagi.' : 'Mulai perjalananmu.'}</h2>
      <p className="modal-copy">{mode === 'login' ? 'Masuk untuk melihat rencana perjalanan dan pemesananmu.' : 'Buat akun pengunjung untuk memesan pengalaman di Gebong Memarong.'}</p>
      <form className="form-stack" onSubmit={submit}>
        {mode === 'register' && <>
          <label>Nama lengkap<input name="fullName" autoComplete="name" required minLength="2" /></label>
          <label>Nomor telepon <span className="optional">(opsional)</span><input name="phone" autoComplete="tel" /></label>
        </>}
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <label>Kata sandi<input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength="8" required /></label>
        {error && <p className="form-error">{error}</p>}
        <button className="button button-dark button-full" disabled={busy}>{busy ? 'Memproses…' : mode === 'login' ? 'Masuk' : 'Buat akun'}<ArrowRight size={17} /></button>
      </form>
      <p className="switch-auth">
        {mode === 'login' ? 'Belum punya akun?' : 'Sudah memiliki akun?'}
        <button type="button" onClick={() => { setError(''); setMode(mode === 'login' ? 'register' : 'login'); }}>
          {mode === 'login' ? 'Daftar' : 'Masuk'}
        </button>
      </p>
    </Dialog>
  );
}

function BookingDialog({ selection, onClose, onComplete, user, entryFee: currentEntryFee }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const itemName = selection.item.name;
  const unitPrice = selection.type === 'VISIT'
    ? currentEntryFee
    : Number(selection.item.price ?? selection.item.ticketPrice) || null;
  const eventStartDate = String(selection.item.startDate || '').slice(0, 10);
  const defaultDate = ['EVENT', 'PACKAGE'].includes(selection.type) && eventStartDate > today()
    ? eventStartDate
    : today();

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const groupSize = Number(form.get('groupSize'));
    const body = {
      bookingType: selection.type,
      visitDate: form.get('visitDate'),
      groupSize,
      notes: form.get('notes')
    };
    if (selection.type === 'VISIT') body.attractionId = selection.item.id;
    if (selection.type === 'GUIDE') body.guideId = selection.item.id;
    if (selection.type === 'PACKAGE') body.packageId = selection.item.id;
    if (selection.type === 'EVENT') body.eventId = selection.item.id;
    try {
      const response = await api('/bookings', { method: 'POST', body: JSON.stringify(body) });
      setResult(response);
      onComplete();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title="Pesan pengalaman" onClose={onClose}>
      {result ? (
        <div className="booking-success">
          <span className="success-icon"><Check size={24} /></span>
          <span className="eyebrow">Pemesanan diterima</span>
          <h2>Perjalananmu mulai terasa dekat.</h2>
          <p>Nomor pemesanan <strong>#{result.bookingId}</strong> · {result.totalAmount != null ? rupiah(result.totalAmount) : 'Hubungi pengelola'}. Status pembayaran menunggu konfirmasi manual pengelola.</p>
          <button className="button button-dark button-full" onClick={onClose}>Selesai</button>
        </div>
      ) : (
        <>
          <span className="eyebrow">Rencana perjalanan</span>
          <h2>Pesan {selection.type === 'GUIDE' ? 'pemandu' : selection.type === 'PACKAGE' ? 'paket' : selection.type === 'EVENT' ? 'event' : 'kunjungan'}.</h2>
          <div className="booking-item"><span>{itemName}</span><strong>{unitPrice == null ? 'Hubungi pengelola' : `${rupiah(unitPrice)} / orang`}</strong></div>
          <form className="form-stack" onSubmit={submit}>
            <label>Tanggal kunjungan<input name="visitDate" type="date" min={today()} defaultValue={defaultDate} required /></label>
            <label>Jumlah peserta<input name="groupSize" type="number" min="1" max="30" defaultValue="2" required /></label>
            <label>Catatan untuk pengelola <span className="optional">(opsional)</span><textarea name="notes" rows="3" placeholder="Ceritakan kebutuhan khususmu…" /></label>
            {error && <p className="form-error">{error}</p>}
            <p className="payment-note">Pembayaran dilakukan langsung sesuai instruksi pengelola. Belum ada pembayaran online.</p>
            <button className="button button-dark button-full" disabled={busy}>{busy ? 'Mengirim…' : 'Ajukan pemesanan'}<ArrowRight size={17} /></button>
          </form>
        </>
      )}
    </Dialog>
  );
}

function LodgingAvailabilityManager() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [calendar, setCalendar] = useState({ days: [], capacity: 4 });
  const [selectedDate, setSelectedDate] = useState('');
  const [roomsToBlock, setRoomsToBlock] = useState(1);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    setError('');
    try {
      setCalendar(await api(`/admin/availability?month=${month}`));
    } catch (requestError) {
      setError(requestError.message);
    }
  }
  useEffect(() => { load(); }, [month]);

  const days = calendar.days || [];
  const firstDayOffset = days.length ? new Date(`${days[0].date}T00:00:00`).getDay() : 0;
  const selected = days.find((day) => day.date === selectedDate);

  async function blockDate(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await api('/admin/availability/blocks', {
        method: 'POST',
        body: JSON.stringify({ date: selectedDate, rooms: Number(roomsToBlock), note })
      });
      setNotice('Tanggal berhasil diblokir dan kapasitas diperbarui.');
      setNote('');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function unblockDate() {
    if (!selected || !selected.blockedRooms) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await api(`/admin/availability/blocks/${selectedDate}`, { method: 'DELETE' });
      setNotice('Blokir tanggal dihapus.');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  const changeMonth = (amount) => {
    const [year, value] = month.split('-').map(Number);
    setMonth(new Date(Date.UTC(year, value - 1 + amount, 1)).toISOString().slice(0, 7));
    setSelectedDate('');
  };
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' })
    .format(new Date(`${month}-01T00:00:00`));

  return (
    <section className="availability-admin">
      <header className="availability-heading">
        <div><span className="eyebrow">Penginapan</span><h3>Ketersediaan rumah per malam</h3></div>
        <div className="availability-month">
          <button type="button" onClick={() => changeMonth(-1)} aria-label="Bulan sebelumnya"><ChevronLeft size={18} /></button>
          <strong>{monthLabel}</strong>
          <button type="button" onClick={() => changeMonth(1)} aria-label="Bulan berikutnya"><ChevronRight size={18} /></button>
        </div>
      </header>
      {error && <p className="notice error-notice">{error}</p>}
      {notice && <p className="notice success-notice">{notice}</p>}
      <div className="availability-layout">
        <div className="availability-calendar">
          {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day) => <strong className="availability-weekday" key={day}>{day}</strong>)}
          {Array.from({ length: firstDayOffset }, (_, index) => <span className="availability-blank" key={`blank-${index}`} />)}
          {days.map((day) => {
            const occupied = day.bookedRooms + day.blockedRooms;
            return <button
              type="button"
              key={day.date}
              className={`availability-day${selectedDate === day.date ? ' selected' : ''}${occupied >= 4 ? ' full' : ''}`}
              onClick={() => setSelectedDate(day.date)}
            >
              <strong>{Number(day.date.slice(-2))}</strong>
              <span>{occupied}/4 rumah</span>
              {day.blockedRooms > 0 && <small>Diblokir {day.blockedRooms}</small>}
            </button>;
          })}
        </div>
        <aside className="availability-day-detail">
          {selected ? <>
            <span className="eyebrow">Detail tanggal</span>
            <h4>{formatDate(selected.date)}</h4>
            <p>{selected.bookedRooms} rumah terpakai · {selected.blockedRooms} diblokir · {Math.max(0, 4 - selected.bookedRooms - selected.blockedRooms)} tersedia</p>
            {selected.bookings.length > 0 ? <div className="availability-bookings">
              <strong>Pesanan penginapan</strong>
              {selected.bookings.map((booking) => <article key={booking.id}><b>{booking.bookingCode || `#${booking.id}`}</b><span>{booking.customerName}</span><small>{booking.groupSize} orang · {bookingStatusLabel(booking.bookingStatus)}</small></article>)}
            </div> : <p>Belum ada pesanan untuk tanggal ini.</p>}
            {selected.blockedRooms > 0 ? (
              <button type="button" className="booking-cancel-action" disabled={busy} onClick={unblockDate}>Hapus blokir tanggal</button>
            ) : (
              <form className="availability-block-form" onSubmit={blockDate}>
                <label>Rumah yang diblokir
                  <select value={roomsToBlock} onChange={(event) => setRoomsToBlock(event.target.value)}>
                    {[1, 2, 3, 4].map((count) => <option value={count} key={count}>{count} rumah</option>)}
                  </select>
                </label>
                <label>Catatan (opsional)<input value={note} maxLength="255" onChange={(event) => setNote(event.target.value)} placeholder="Contoh: perawatan rumah" /></label>
                <button type="submit" className="admin-primary" disabled={busy || selected.date < today()}>Blokir tanggal</button>
              </form>
            )}
          </> : <p>Pilih tanggal untuk melihat pesanan dan mengatur kapasitas.</p>}
        </aside>
      </div>
    </section>
  );
}

function BookingServicesManager({ onUpdated }) {
  const [services, setServices] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busySlug, setBusySlug] = useState('');

  async function load() {
    setError('');
    try {
      setServices(await api('/admin/services'));
    } catch (requestError) {
      setError(requestError.message);
    }
  }
  useEffect(() => { load(); }, []);

  async function saveService(event, service) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setError('');
    setNotice('');
    setBusySlug(service.slug);
    try {
      await api(`/admin/services/${encodeURIComponent(service.slug)}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...data,
          price: data.price === '' ? null : Number(data.price),
          available: data.available === 'true'
        })
      });
      setNotice(`Layanan “${data.name}” berhasil diperbarui.`);
      await load();
      await onUpdated();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusySlug('');
    }
  }

  return (
    <section className="booking-services-admin">
      <div className="admin-page-heading"><span className="eyebrow">Katalog booking</span><h3>Layanan dan harga</h3><p>Harga akhir tetap dihitung ulang oleh server saat checkout.</p></div>
      {error && <p className="notice error-notice">{error}</p>}
      {notice && <p className="notice success-notice">{notice}</p>}
      <div className="booking-service-admin-grid">
        {services.map((service) => <form className="booking-service-admin-card" key={service.slug} onSubmit={(event) => saveService(event, service)}>
          <div className="booking-service-admin-title"><div><strong>{service.name}</strong><small>{service.category} · {service.slug}</small></div><label className="service-active-toggle"><input type="checkbox" name="available" value="true" defaultChecked={service.available} /><span>Aktif</span></label></div>
          <label>Nama layanan<input name="name" required maxLength="150" defaultValue={service.name} /></label>
          <label>Deskripsi<textarea name="description" rows="3" maxLength="2000" defaultValue={service.description} /></label>
          <div className="booking-service-price-fields">
            <label>Harga<input name="price" type="number" min="0" step="1000" defaultValue={service.price ?? ''} placeholder="Kosong = hubungi pengelola" /></label>
            <label>Satuan harga<input value={service.priceUnit || 'Belum ditentukan'} readOnly /></label>
          </div>
          <label>Badge<input name="badge" maxLength="120" defaultValue={service.badge} /></label>
          <label>Foto (URL)<input name="imageUrl" maxLength="500" defaultValue={service.imageUrl} /></label>
          <button type="submit" className="admin-primary" disabled={busySlug === service.slug}>{busySlug === service.slug ? 'Menyimpan…' : 'Simpan layanan'}</button>
        </form>)}
      </div>
    </section>
  );
}

function ContentManager({ onUpdated }) {
  const [type, setType] = useState('PLACE');
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setItems(await api(`/admin/content?type=${type}`));
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    }
  }
  useEffect(() => { setEditing(null); load(); }, [type]);

  async function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    const image = fields.photo;
    delete fields.photo;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (image?.size) {
        const upload = new FormData();
        upload.append('photo', image);
        const result = await api('/admin/content/upload', { method: 'POST', body: upload });
        fields.imageUrl = result.imageUrl;
      }
      const body = {
        ...fields,
        type,
        isPublished: fields.isPublished === 'true',
        displayOrder: Number(fields.displayOrder || 0),
        longitude: Number(fields.longitude),
        latitude: Number(fields.latitude)
      };
      await api(`/admin/content${editing ? `/${type}/${editing.id}` : ''}`, {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(body)
      });
      setEditing(null);
      setNotice('Konten berhasil disimpan.');
      await load();
      onUpdated();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(item) {
    if (!window.confirm(`Hapus "${item.title}"? Tindakan ini tidak dapat dibatalkan.`)) return;
    setError('');
    setNotice('');
    try {
      await api(`/admin/content/${type}/${item.id}`, { method: 'DELETE' });
      if (editing?.id === item.id) setEditing(null);
      setNotice('Konten berhasil dihapus.');
      await load();
      onUpdated();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <section className="admin-content-manager">
      <div className="admin-content-toolbar">
        <label>Jenis konten<select value={type} onChange={(event) => setType(event.target.value)}><option value="PLACE">Tempat</option><option value="EXPERIENCE">Pengalaman</option><option value="AGENDA">Agenda</option></select></label>
        <button type="button" className="admin-primary" onClick={() => setEditing({})}>Tambah konten</button>
      </div>
      {error && <p className="notice error-notice">{error}</p>}
      {notice && <p className="notice success-notice">{notice}</p>}
      <div className="admin-content-manager-grid">
        <div className="managed-list">
          <h3>{type === 'PLACE' ? 'Tempat' : type === 'EXPERIENCE' ? 'Pengalaman' : 'Agenda'}</h3>
          {items.map((item) => <article className="admin-content-row" key={item.id}>
            {item.imageUrl && <img src={apiAssetUrl(item.imageUrl)} alt="" />}
            <div><strong>{item.title}</strong><small>{item.category}{item.startDate ? ` · ${formatDate(item.startDate)}` : ''}</small><p>{item.description}</p></div>
            <span className={item.isPublished ? 'content-published' : 'content-hidden'}>{item.isPublished ? 'Aktif' : 'Tersembunyi'}</span>
            <button type="button" className="text-button" onClick={() => setEditing(item)}>Ubah</button>
            <button type="button" className="content-delete" onClick={() => remove(item)}>Hapus</button>
          </article>)}
          {!items.length && <p className="empty-state">Belum ada konten.</p>}
        </div>
        {editing && <form className="admin-form form-stack admin-content-form" onSubmit={save}>
          <h3>{editing.id ? 'Ubah konten' : 'Tambah konten'}</h3>
          <label>Judul<input name="title" required maxLength="150" defaultValue={editing.title || ''} /></label>
          <label>Kategori{type === 'PLACE' ? <select name="category" defaultValue={editing.category || 'RUMAH_ADAT'}><option value="RUMAH_ADAT">Rumah adat</option><option value="BUDAYA">Budaya</option><option value="FASILITAS">Fasilitas</option></select> : <input name="category" required maxLength="100" defaultValue={editing.category || ''} />}</label>
          <label>Deskripsi<textarea name="description" rows="4" maxLength="10000" defaultValue={editing.description || ''} /></label>
          <label>Foto (JPG, PNG, WebP · maks. 3 MB)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
          <label>URL foto<input name="imageUrl" maxLength="500" defaultValue={editing.imageUrl || ''} placeholder="Diisi otomatis setelah unggah foto" /></label>
          {type === 'PLACE' && <div className="form-grid"><label>Longitude<input name="longitude" type="number" step="any" min="-180" max="180" required defaultValue={editing.longitude ?? 105.8869851918791} /></label><label>Latitude<input name="latitude" type="number" step="any" min="-90" max="90" required defaultValue={editing.latitude ?? -1.6663836637506522} /></label></div>}
          {type === 'AGENDA' && <div className="form-grid"><label>Tanggal mulai<input name="startDate" type="date" required defaultValue={String(editing.startDate || '').slice(0, 10)} /></label><label>Tanggal selesai<input name="endDate" type="date" required defaultValue={String(editing.endDate || '').slice(0, 10)} /></label></div>}
          {type === 'EXPERIENCE' && <label>Urutan tampil<input name="displayOrder" type="number" min="0" max="999" defaultValue={editing.displayOrder ?? 0} /></label>}
          <label>Status<select name="isPublished" defaultValue={String(editing.isPublished ?? true)}><option value="true">Tampilkan</option><option value="false">Sembunyikan</option></select></label>
          <div className="admin-content-form-actions"><button type="button" className="button button-outline" onClick={() => setEditing(null)}>Batal</button><button type="submit" className="admin-primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan konten'}</button></div>
        </form>}
      </div>
    </section>
  );
}

function SettingsManager({ onUpdated }) {
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api('/admin/settings').then(setSettings).catch((requestError) => setError(requestError.message));
  }, []);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    fields.entryFee = Number(fields.entryFee);
    try {
      const result = await api('/admin/settings', { method: 'PUT', body: JSON.stringify(fields) });
      setSettings(result.settings);
      setNotice(result.message);
      onUpdated(result.settings);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="admin-settings-manager">
    <div className="admin-page-heading"><span className="eyebrow">Pengaturan situs</span><h2>Informasi publik</h2></div>
    {error && <p className="notice error-notice">{error}</p>}
    {notice && <p className="notice success-notice">{notice}</p>}
    {settings && <form className="admin-form form-stack admin-settings-form" onSubmit={save}>
      <h3>Kontak dan kunjungan</h3>
      <div className="form-grid"><label>Nomor WhatsApp (kode negara, angka saja)<input name="whatsappNumber" required maxLength="15" defaultValue={settings.whatsappNumber} /></label><label>Instagram (nama akun)<input name="instagram" required maxLength="30" defaultValue={settings.instagram} /></label></div>
      <div className="form-grid"><label>Jam buka<input name="openingHours" required maxLength="120" defaultValue={settings.openingHours} /></label><label>Harga tiket masuk<input name="entryFee" type="number" min="0" max="100000000" required defaultValue={settings.entryFee} /></label></div>
      <h3>Rekening pembayaran</h3>
      <div className="form-grid"><label>Nama bank<input name="bankName" maxLength="100" defaultValue={settings.bankName} /></label><label>Nomor rekening<input name="accountNumber" maxLength="80" defaultValue={settings.accountNumber} /></label></div>
      <label>Nama pemilik rekening<input name="accountHolder" maxLength="120" defaultValue={settings.accountHolder} /></label>
      <button type="submit" className="admin-primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan pengaturan'}</button>
    </form>}
  </section>;
}

function UsersManager({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState(null);
  async function load() {
    try {
      setUsers(await api('/admin/users'));
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    }
  }
  useEffect(() => { load(); }, []);
  async function changeRole(user, role) {
    if (user.role === role) return;
    setBusyId(user.id);
    setError('');
    setNotice('');
    try {
      const result = await api(`/admin/users/${user.id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) });
      setNotice(result.message);
      await load();
    } catch (requestError) {
      setError(requestError.message);
      await load();
    } finally {
      setBusyId(null);
    }
  }
  return <section className="admin-users-manager">
    <div className="admin-page-heading"><span className="eyebrow">Akun</span><h2>Pengguna terdaftar</h2></div>
    {error && <p className="notice error-notice">{error}</p>}
    {notice && <p className="notice success-notice">{notice}</p>}
    <div className="table-wrap"><table><thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Tanggal daftar</th></tr></thead><tbody>
      {users.map((item) => <tr key={item.id}><td>{item.fullName}</td><td>{item.email || '-'}</td><td><select aria-label={`Peran ${item.fullName}`} value={item.role} disabled={busyId === item.id || Number(item.id) === Number(currentUser?.userId)} onChange={(event) => changeRole(item, event.target.value)}><option value="USER">Pengguna</option><option value="ADMIN">Admin</option></select></td><td>{formatDate(item.createdAt)}</td></tr>)}
    </tbody></table></div>
  </section>;
}

function AdminPanel({ onClose, catalog, onRefresh, onServicesRefresh, onSettingsRefresh, currentUser, siteSettings, initialTab = 'bookings', compact = false }) {
  const [tab, setTab] = useState(initialTab);
  const [bookings, setBookings] = useState([]);
  const [guides, setGuides] = useState([]);
  const [allAttractions, setAllAttractions] = useState([]);
  const [packages, setPackages] = useState([]);
  const [events, setEvents] = useState([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [setupGuideId, setSetupGuideId] = useState(null);
  const [accountBusy, setAccountBusy] = useState(false);
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('ALL');
  const [bookingDateFilter, setBookingDateFilter] = useState('');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const currentEntryFee = siteSettings?.entryFee ?? entryFee;
  const currentOpeningHours = siteSettings?.openingHours || openingHours;

  async function load() {
    try {
      const [bookingRows, guideRows, attractionRows, packageRows, eventRows] = await Promise.all([
        api('/bookings/admin'), api('/admin/guides'), api('/admin/attractions'),
        api('/admin/packages'), api('/admin/events')
      ]);
      setBookings(bookingRows);
      setGuides(guideRows);
      setAllAttractions(attractionRows);
      setPackages(packageRows);
      setEvents(eventRows);
    } catch (requestError) {
      setError(requestError.message);
    }
  }
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!editId || !editingItem) return;
    const form = document.querySelector('.admin-form');
    if (!form) return;
    Object.entries(editingItem).forEach(([key, value]) => {
      if (key === 'attractionIds' && Array.isArray(value)) {
        form.querySelectorAll('[name="attractionIds"]').forEach((input) => {
          input.checked = value.map(Number).includes(Number(input.value));
        });
        return;
      }
      const field = form.elements.namedItem(key);
      if (field && typeof field.value !== 'undefined') {
        field.value = ['pricePerPerson', 'isPublished'].includes(key) ? String(Boolean(value)) : value ?? '';
      }
    });
  }, [editId, editingItem, tab]);

  async function submit(event) {
    event.preventDefault();
    setNotice('');
    setError('');
    setBusy(true);
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    try {
      if (tab === 'attractions') {
        const body = {
          ...data,
          longitude: Number(data.longitude),
          latitude: Number(data.latitude),
          ticketPrice: currentEntryFee,
          address: officialAddress,
          openingHours: currentOpeningHours,
          isPublished: data.isPublished !== 'false'
        };
        await api(`/admin/attractions${editId ? `/${editId}` : ''}`, { method: editId ? 'PUT' : 'POST', body: JSON.stringify(body) });
      } else if (tab === 'packages') {
        const body = {
          ...data, durationDays: Number(data.durationDays), price: null,
          pricePerPerson: data.pricePerPerson === 'true',
          maxPeople: data.maxPeople ? Number(data.maxPeople) : null,
          attractionIds: Array.from(form.querySelectorAll('[name="attractionIds"]:checked')).map((input) => Number(input.value)),
          isPublished: data.isPublished !== 'false'
        };
        await api(`/admin/packages${editId ? `/${editId}` : ''}`, { method: editId ? 'PUT' : 'POST', body: JSON.stringify(body) });
      } else if (tab === 'events') {
        const body = { ...data, ticketPrice: null, isPublished: data.isPublished !== 'false' };
        await api(`/admin/events${editId ? `/${editId}` : ''}`, { method: editId ? 'PUT' : 'POST', body: JSON.stringify(body) });
      } else {
        await api('/admin/guides', {
          method: 'POST',
          body: JSON.stringify({ ...data, dailyRate: null })
        });
      }
      form.reset();
      setEditId(null);
      setEditingItem(null);
      setNotice('Data berhasil disimpan.');
      await load();
      onRefresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function startEdit(item, kind) {
    setEditId(item.id);
    setEditingItem(item);
    setTab(kind);
  }

  async function provisionGuideAccount(event, guideId) {
    event.preventDefault();
    const form = event.currentTarget;
    setError('');
    setAccountBusy(true);
    try {
      await api(`/admin/guides/${guideId}/account`, {
        method: 'PATCH',
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });
      form.reset();
      setSetupGuideId(null);
      setNotice('Akun pemandu berhasil diaktifkan.');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setAccountBusy(false);
    }
  }

  async function updatePayment(booking, paymentStatus) {
    setError('');
    try {
      await api(`/bookings/admin/${booking.id}/payment`, {
        method: 'PATCH',
        body: JSON.stringify({ paymentStatus, paymentMethod: booking.paymentMethod || 'ONSITE' })
      });
      setNotice(`Status pemesanan #${booking.id} diperbarui.`);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function updateBookingStatus(booking, bookingStatus) {
    if (bookingStatus === 'CANCELLED' && !window.confirm(`Batalkan pesanan ${booking.bookingCode || `#${booking.id}`}? Tindakan ini tidak dapat dibatalkan.`)) return;
    setError('');
    try {
      await api(`/bookings/admin/${booking.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ bookingStatus })
      });
      setNotice(`Status pesanan ${booking.bookingCode || `#${booking.id}`} diperbarui.`);
      await load();
      setSelectedBooking((current) => current?.id === booking.id ? { ...current, bookingStatus } : current);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const filteredBookings = bookings.filter((booking) => {
    const query = bookingSearch.trim().toLowerCase();
    const matchesText = !query || [
      booking.bookingCode,
      booking.customerName,
      booking.serviceName,
      booking.attractionName,
      booking.packageName,
      booking.eventName
    ].some((value) => String(value || '').toLowerCase().includes(query));
    const status = booking.bookingStatus || 'PENDING';
    return matchesText
      && (bookingStatusFilter === 'ALL' || status === bookingStatusFilter)
      && (!bookingDateFilter || String(booking.visitDate).slice(0, 10) === bookingDateFilter);
  });

  function exportBookingsCsv() {
    const columns = [
      ['Kode', 'code'], ['Layanan', 'service'], ['Tanggal', 'visitDate'], ['Jumlah Orang', 'groupSize'],
      ['Total', 'totalAmount'], ['Metode Bayar', 'paymentMethod'], ['Catatan', 'notes'],
      ['Status', 'bookingStatus'], ['User ID', 'userId'], ['Diperbarui Oleh', 'updatedBy'], ['Diperbarui Pada', 'updatedAt']
    ];
    const escapeCsv = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
    const rows = filteredBookings.map((booking) => columns.map(([, key]) => {
      if (key === 'code') return escapeCsv(booking.bookingCode || `#${booking.id}`);
      if (key === 'service') return escapeCsv(booking.serviceName || booking.attractionName || booking.packageName || booking.eventName || 'Layanan');
      if (key === 'bookingStatus') return escapeCsv(bookingStatusLabel(booking.bookingStatus));
      return escapeCsv(booking[key]);
    }).join(','));
    const csv = [columns.map(([label]) => escapeCsv(label)).join(','), ...rows].join('\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `pesanan-gebong-${today()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const tabs = [
    ['bookings', 'Pemesanan'], ['attractions', 'Tempat wisata'], ['packages', 'Paket wisata'],
    ['events', 'Event budaya'], ['guides', 'Pemandu'],
    ['availability', 'Ketersediaan'], ['services', 'Layanan dan harga'],
    ['content', 'Konten'], ['settings', 'Pengaturan'], ['users', 'Pengguna']
  ];

  return (
    <section className="dashboard-wrap" id="dashboard">
      <div className="dashboard-top">
        <div><span className="eyebrow">Ruang pengelola</span><h2>Dashboard admin</h2></div>
        <button className="icon-button" onClick={onClose} aria-label="Tutup dashboard"><X size={20} /></button>
      </div>
      <div className="dashboard-tabs">
        {tabs.map(([id, label]) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => { setTab(id); setEditId(null); setEditingItem(null); }}>{label}</button>)}
      </div>
      {error && <p className="notice error-notice">{error}</p>}
      {notice && <p className="notice success-notice">{notice}</p>}
      {tab === 'bookings' && (
        <div className="booking-admin-page">
          <div className="booking-admin-toolbar">
            <label className="booking-search">Cari pesanan
              <input value={bookingSearch} onChange={(event) => setBookingSearch(event.target.value)} placeholder="Kode atau nama..." />
            </label>
            <label>Status
              <select value={bookingStatusFilter} onChange={(event) => setBookingStatusFilter(event.target.value)}>
                <option value="ALL">Semua status</option><option value="PENDING">Menunggu konfirmasi</option><option value="CONFIRMED">Dikonfirmasi</option><option value="COMPLETED">Selesai</option><option value="CANCELLED">Dibatalkan</option>
              </select>
            </label>
            <label>Tanggal kunjungan
              <input type="date" value={bookingDateFilter} onChange={(event) => setBookingDateFilter(event.target.value)} />
            </label>
            <button type="button" className="booking-export" onClick={exportBookingsCsv}>Ekspor CSV</button>
          </div>
          <div className="booking-admin-layout">
            <div className="table-wrap booking-table">
              <table><thead><tr><th>Kode</th><th>Pemesan</th><th>Layanan</th><th>Tanggal</th><th>Orang</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>{filteredBookings.map((item) => (
                  <tr key={item.id} className={selectedBooking?.id === item.id ? 'selected' : ''} onClick={() => setSelectedBooking(item)}>
                    <td><strong>{item.bookingCode || `#${item.id}`}</strong></td>
                    <td>{item.customerName}</td>
                    <td>{item.serviceName || item.attractionName || item.packageName || item.eventName || (item.guideName ? `Pemandu · ${item.guideName}` : item.bookingType)}</td>
                    <td>{formatDate(item.visitDate)}</td><td>{item.groupSize}</td><td>{bookingAmount(item)}</td>
                    <td><span className={`booking-status status-${String(item.bookingStatus || 'PENDING').toLowerCase()}`}>{bookingStatusLabel(item.bookingStatus)}</span></td>
                  </tr>
                ))}</tbody>
              </table>
              {!filteredBookings.length && <p className="empty-state">Tidak ada pesanan yang cocok dengan pencarian atau filter.</p>}
            </div>
            {selectedBooking && (
              <aside className="booking-detail-panel">
                <button type="button" className="booking-detail-close" onClick={() => setSelectedBooking(null)} aria-label="Tutup detail"><X size={18} /></button>
                <span className="eyebrow">Detail pesanan</span>
                <h3>{selectedBooking.bookingCode || `Pesanan #${selectedBooking.id}`}</h3>
                <dl>
                  <div><dt>Layanan</dt><dd>{selectedBooking.serviceName || selectedBooking.attractionName || selectedBooking.packageName || selectedBooking.eventName || 'Layanan wisata'}</dd></div>
                  <div><dt>Pemesan</dt><dd>{selectedBooking.customerName}<small>{selectedBooking.customerEmail}</small></dd></div>
                  <div><dt>Tanggal</dt><dd>{formatDate(selectedBooking.visitDate)}</dd></div>
                  <div><dt>Jumlah orang</dt><dd>{selectedBooking.groupSize} orang</dd></div>
                  <div><dt>Total</dt><dd>{bookingAmount(selectedBooking)}</dd></div>
                  <div><dt>Metode bayar</dt><dd>{selectedBooking.paymentMethod || 'Belum dipilih'}</dd></div>
                  <div><dt>Catatan</dt><dd>{selectedBooking.notes || '-'}</dd></div>
                  <div><dt>User ID</dt><dd>{selectedBooking.userId ?? '-'}</dd></div>
                  <div><dt>Updated by</dt><dd>{selectedBooking.updatedBy ?? '-'}</dd></div>
                  <div><dt>Updated at</dt><dd>{selectedBooking.updatedAt ? formatDate(selectedBooking.updatedAt) : '-'}</dd></div>
                </dl>
                <div className="booking-detail-actions">
                  {selectedBooking.bookingStatus === 'PENDING' && <button type="button" className="admin-primary" onClick={() => updateBookingStatus(selectedBooking, 'CONFIRMED')}>Konfirmasi</button>}
                  {['PENDING', 'CONFIRMED'].includes(selectedBooking.bookingStatus) && <button type="button" className="booking-cancel-action" onClick={() => updateBookingStatus(selectedBooking, 'CANCELLED')}>Tolak / Batalkan</button>}
                  {selectedBooking.bookingStatus === 'CONFIRMED' && <button type="button" className="booking-complete-action" onClick={() => updateBookingStatus(selectedBooking, 'COMPLETED')}>Tandai Selesai</button>}
                  {selectedBooking.customerWhatsapp && (
                    <a className="booking-whatsapp" target="_blank" rel="noreferrer" href={`https://wa.me/${String(selectedBooking.customerWhatsapp).replace(/\D/g, '')}?text=${encodeURIComponent(`Halo ${selectedBooking.customerName}, pesanan ${selectedBooking.bookingCode || `#${selectedBooking.id}`} untuk ${selectedBooking.serviceName || 'layanan wisata'} sedang kami tindak lanjuti. Terima kasih.`)}`}>Hubungi via WhatsApp</a>
                  )}
                </div>
              </aside>
            )}
          </div>
        </div>
      )}
      {tab === 'availability' && <LodgingAvailabilityManager />}
      {tab === 'services' && <BookingServicesManager onUpdated={onServicesRefresh} />}
      {tab === 'content' && <ContentManager onUpdated={onRefresh} />}
      {tab === 'settings' && <SettingsManager onUpdated={onSettingsRefresh} />}
      {tab === 'users' && <UsersManager currentUser={currentUser} />}
      {!['bookings', 'availability', 'services', 'content', 'settings', 'users'].includes(tab) && (
        <div className="admin-content">
          <form className="admin-form form-stack" onSubmit={submit}>
            <h3>{tab === 'guides' ? 'Tambah pemandu' : `${editId ? 'Ubah' : 'Tambah'} ${tabs.find(([id]) => id === tab)?.[1].toLowerCase()}`}</h3>
            {tab === 'attractions' && <>
              <label>Nama tempat<input name="name" required /></label>
              <label>Kategori<select name="category"><option value="RUMAH_ADAT">Rumah adat</option><option value="BUDAYA">Budaya</option><option value="FASILITAS">Fasilitas</option></select></label>
              <div className="form-grid"><label>Tiket masuk<span className="official-value">{rupiah(currentEntryFee)} / orang</span><input type="hidden" name="ticketPrice" value={currentEntryFee} /></label><label>Jam operasional<span className="official-value">{currentOpeningHours}</span><input type="hidden" name="openingHours" value={currentOpeningHours} /></label></div>
              <div className="form-grid"><label>Longitude<input name="longitude" type="number" step="any" min="-180" max="180" required /></label><label>Latitude<input name="latitude" type="number" step="any" min="-90" max="90" required /></label></div>
              <label>Alamat<span className="official-value">{officialAddress}</span><input type="hidden" name="address" value={officialAddress} /></label><label>URL foto<input name="imageUrl" type="url" /></label><label>Deskripsi<textarea name="description" rows="3" /></label>
              <label>Status publik<select name="isPublished"><option value="true">Tampilkan</option><option value="false">Sembunyikan</option></select></label>
            </>}
            {tab === 'packages' && <>
              <label>Nama paket<input name="name" required /></label><label>Deskripsi<textarea name="description" rows="3" /></label>
              <div className="form-grid"><label>Durasi (hari)<input name="durationDays" type="number" min="1" defaultValue="1" /></label><label>Harga<span className="official-value">Hubungi pengelola</span><input type="hidden" name="price" value="" /></label></div>
              <div className="form-grid"><label>Harga dihitung<select name="pricePerPerson"><option value="true">Per orang</option><option value="false">Per paket</option></select></label><label>Maks. peserta<input name="maxPeople" type="number" min="1" /></label></div>
              <label>URL foto<input name="imageUrl" type="url" /></label>
              <fieldset><legend>Tempat dalam paket</legend><div className="check-list">{catalog.attractions.map((item) => <label key={item.id}><input type="checkbox" name="attractionIds" value={item.id} />{item.name}</label>)}</div></fieldset>
              <label>Status publik<select name="isPublished"><option value="true">Tampilkan</option><option value="false">Sembunyikan</option></select></label>
            </>}
            {tab === 'events' && <>
              <label>Nama event<input name="name" required /></label><label>Deskripsi<textarea name="description" rows="3" /></label>
              <div className="form-grid"><label>Tanggal mulai<input name="startDate" type="date" required /></label><label>Tanggal selesai<input name="endDate" type="date" required /></label></div>
              <div className="form-grid"><label>Lokasi<input name="venue" /></label><label>Harga tiket<span className="official-value">Hubungi pengelola</span><input type="hidden" name="ticketPrice" value="" /></label></div>
              <label>URL foto<input name="imageUrl" type="url" /></label>
              <label>Status publik<select name="isPublished"><option value="true">Tampilkan</option><option value="false">Sembunyikan</option></select></label>
            </>}
            {tab === 'guides' && <>
              <label>Nama lengkap<input name="fullName" required /></label><div className="form-grid"><label>Email<input name="email" type="email" required /></label><label>Telepon<input name="phone" /></label></div>
              <label>Kata sandi awal<input name="password" type="password" minLength="8" required /></label>
              <label>Spesialisasi<input name="specialization" required /></label><label>Tarif harian<span className="official-value">Hubungi pengelola</span><input type="hidden" name="dailyRate" value="" /></label>
            </>}
            <div className="form-actions"><button className="button button-dark" disabled={busy}>{busy ? 'Menyimpan…' : editId ? 'Simpan perubahan' : tab === 'guides' ? 'Buat akun pemandu' : 'Simpan data'}<Check size={16} /></button>{editId && <button className="text-button" type="button" onClick={() => { setEditId(null); setEditingItem(null); document.querySelector('.admin-form')?.reset(); }}>Batal ubah</button>}</div>
          </form>
          {tab === 'attractions' && <ManagedList title="Tempat tersimpan" items={allAttractions} onEdit={(item) => startEdit(item, tab)} />}
          {tab === 'packages' && <ManagedList title="Paket tersimpan" items={packages} onEdit={(item) => startEdit(item, tab)} />}
          {tab === 'events' && <ManagedList title="Event tersimpan" items={events} onEdit={(item) => startEdit(item, tab)} />}
          {tab === 'guides' && <div className="managed-list">
            <h3>Pemandu terdaftar</h3>
            {guides.map((item) => <div className="guide-admin-item" key={item.id}>
              <div className="managed-row">
                <span><strong>{item.name}</strong><small>{item.specialization} · Hubungi pengelola{item.email ? ` · ${item.email}` : ' · akun belum aktif'}</small></span>
                <select value={item.status} onChange={async (event) => { try { await api(`/admin/guides/${item.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: event.target.value }) }); await load(); } catch (e) { setError(e.message); } }}><option value="AVAILABLE">Tersedia</option><option value="BUSY">Tidak tersedia</option></select>
                {!item.email && <button className="text-button" onClick={() => setSetupGuideId(setupGuideId === item.id ? null : item.id)}>Aktifkan akun</button>}
              </div>
              {setupGuideId === item.id && <form className="account-form form-stack" onSubmit={(event) => provisionGuideAccount(event, item.id)}>
                <label>Email pemandu<input name="email" type="email" required /></label>
                <label>Kata sandi awal<input name="password" type="password" minLength="8" maxLength="72" required /></label>
                <button className="button button-dark" disabled={accountBusy}>{accountBusy ? 'Mengaktifkan…' : 'Simpan akses'}</button>
              </form>}
            </div>)}
          </div>}
        </div>
      )}
    </section>
  );
}

function AdminLayout({ user, catalog, siteSettings, onRefresh, onServicesRefresh, onSettingsRefresh, navigate, signOut }) {
  const [active, setActive] = useState('summary');
  const [summary, setSummary] = useState({ pendingConfirmations: 0, visitsToday: 0, ordersThisMonth: 0 });
  const [summaryError, setSummaryError] = useState('');
  const [mobileSidebar, setMobileSidebar] = useState(false);

  useEffect(() => {
    if (user?.role !== 'ADMIN') return;
    api('/admin/summary')
      .then(setSummary)
      .catch((error) => setSummaryError(error.message));
  }, [user]);

  if (!user) {
    return <main className="admin-access"><div><span className="eyebrow">Panel pengelola</span><h1>Silakan masuk</h1><p>Halaman ini khusus untuk akun admin.</p><button className="admin-primary" onClick={() => navigate('/')}>Kembali ke beranda</button></div></main>;
  }
  if (user.role !== 'ADMIN') {
    return <main className="admin-access"><div><span className="eyebrow">Akses ditolak</span><h1>403 — Bukan admin</h1><p>Akun Anda tidak memiliki izin membuka panel pengelola.</p><button className="admin-primary" onClick={() => navigate('/')}>Kembali ke beranda</button></div></main>;
  }

  const tabs = [
    ['summary', 'Ringkasan'],
    ['bookings', 'Pemesanan'],
    ['attractions', 'Tempat wisata'],
    ['packages', 'Paket wisata'],
    ['events', 'Agenda budaya'],
    ['guides', 'Pemandu'],
    ['availability', 'Ketersediaan'],
    ['services', 'Layanan dan harga'],
    ['content', 'Konten'],
    ['settings', 'Pengaturan'],
    ['users', 'Pengguna']
  ];

  return (
    <div className="admin-app-shell">
      <aside className={mobileSidebar ? 'admin-sidebar admin-sidebar-open' : 'admin-sidebar'}>
        <button className="admin-brand" onClick={() => navigate('/')}>
          <span className="brand-mark"><TreePine size={21} /></span>
          <span><strong>Gebong</strong><small>Panel pengelola</small></span>
        </button>
        <nav aria-label="Menu pengelola">
          {tabs.map(([id, label]) => (
            <button key={id} className={active === id ? 'active' : ''} onClick={() => { setActive(id); setMobileSidebar(false); }}>
              {label}
            </button>
          ))}
        </nav>
        <button className="admin-logout" onClick={signOut}>Keluar</button>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <button className="admin-menu-toggle" onClick={() => setMobileSidebar(!mobileSidebar)} aria-label="Buka menu"><Menu size={20} /></button>
          <div><span>Gebong Memarong</span><strong>{tabs.find(([id]) => id === active)?.[1]}</strong></div>
          <div className="admin-user"><span>{user.fullName?.charAt(0) || 'A'}</span><div><strong>{user.fullName}</strong><small>Pengelola</small></div></div>
        </header>
        <main className="admin-content-area">
          {active === 'summary' ? (
            <>
              <div className="admin-page-heading"><span className="eyebrow">Ringkasan</span><h1>Selamat datang kembali</h1></div>
              {summaryError && <p className="notice error-notice">{summaryError}</p>}
              <div className="admin-summary-grid">
                <article><span>Menunggu konfirmasi</span><strong>{summary.pendingConfirmations}</strong><small>Pesanan</small></article>
                <article><span>Kunjungan hari ini</span><strong>{summary.visitsToday}</strong><small>Pesanan aktif</small></article>
                <article><span>Pesanan bulan ini</span><strong>{summary.ordersThisMonth}</strong><small>Sejak awal bulan</small></article>
              </div>
            </>
          ) : (
            <AdminPanel
              compact
              initialTab={active}
              catalog={catalog}
              onRefresh={onRefresh}
              onServicesRefresh={onServicesRefresh}
              onSettingsRefresh={onSettingsRefresh}
              currentUser={user}
              siteSettings={siteSettings}
              onClose={() => setActive('summary')}
            />
          )}
        </main>
      </div>
    </div>
  );
}

function ManagedList({ title, items, onEdit }) {
  return (
    <div className="managed-list"><h3>{title}</h3>
      {items.map((item) => <div className="managed-row" key={item.id}>
        <span><strong>{item.name}</strong><small>{item.description || (item.ticketPrice != null ? rupiah(entryFee) : 'Hubungi pengelola')}</small></span>
        <button className="text-button" onClick={() => onEdit(item)}>Ubah</button>
      </div>)}
      {!items.length && <p className="empty-state">Belum ada data.</p>}
    </div>
  );
}

function GuidePanel({ onClose }) {
  const [profile, setProfile] = useState(null);
  const [availability, setAvailability] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function load() {
    try {
      const [guide, dates, reservations] = await Promise.all([
        api('/guide/me'), api('/guide/availability'), api('/guide/bookings')
      ]);
      setProfile(guide);
      setAvailability(dates);
      setBookings(reservations);
    } catch (requestError) { setError(requestError.message); }
  }
  useEffect(() => { load(); }, []);

  async function saveAvailability(event) {
    event.preventDefault();
    setError('');
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await api('/guide/availability', { method: 'PUT', body: JSON.stringify({ ...data, isAvailable: data.isAvailable === 'true' }) });
      setNotice('Jadwal ketersediaan tersimpan.');
      await load();
    } catch (requestError) { setError(requestError.message); }
  }

  async function saveProfile(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await api('/guide/me', { method: 'PUT', body: JSON.stringify({ ...data, dailyRate: null }) });
      setNotice('Profil pemandu tersimpan.');
      await load();
    } catch (requestError) { setError(requestError.message); }
  }

  return (
    <section className="dashboard-wrap" id="dashboard">
      <div className="dashboard-top"><div><span className="eyebrow">Ruang pemandu</span><h2>Jadwal & perjalanan</h2></div><button className="icon-button" onClick={onClose} aria-label="Tutup dashboard"><X size={20} /></button></div>
      {error && <p className="notice error-notice">{error}</p>}{notice && <p className="notice success-notice">{notice}</p>}
      <div className="guide-grid">
        <div>
          <form className="form-stack profile-form" onSubmit={saveProfile}>
            <h3>Profil pemandu</h3>
            <label>Spesialisasi<input name="specialization" value={profile?.specialization || ''} onChange={(event) => setProfile({ ...profile, specialization: event.target.value })} required /></label>
            <label>Tarif harian<span className="official-value">Hubungi pengelola</span><input type="hidden" name="dailyRate" value="" /></label>
            <button className="button button-dark">Simpan profil</button>
          </form>
          <form className="form-stack profile-form" onSubmit={saveAvailability}>
            <h3>Atur ketersediaan</h3>
            <label>Tanggal<input name="date" type="date" min={today()} required /></label>
            <div className="form-grid"><label>Mulai<input name="startTime" type="time" required /></label><label>Selesai<input name="endTime" type="time" required /></label></div>
            <label>Status<select name="isAvailable"><option value="true">Tersedia</option><option value="false">Tidak tersedia</option></select></label>
            <button className="button button-dark">Simpan jadwal</button>
          </form>
          <div className="managed-list"><h3>Jadwal tersimpan</h3>{availability.map((item) => <div className="managed-row" key={item.id}><span>{formatDate(item.availableDate)} · {String(item.startTime).slice(0, 5)}–{String(item.endTime).slice(0, 5)}</span><strong>{item.isAvailable ? 'Tersedia' : 'Libur'}</strong></div>)}</div>
        </div>
        <div className="managed-list"><h3>Pemesanan ditugaskan</h3>{bookings.map((item) => <article className="guide-booking" key={item.id}><div><strong>{item.customerName}</strong><small>{formatDate(item.visitDate)} · {item.groupSize} peserta</small></div><span>{item.paymentStatus === 'PAID' ? 'Lunas' : 'Menunggu'} · Hubungi pengelola</span>{item.customerPhone && <small>Kontak: {item.customerPhone}</small>}{item.notes && <p>{item.notes}</p>}</article>)}{!bookings.length && <p className="empty-state">Belum ada pemesanan.</p>}</div>
      </div>
    </section>
  );
}

export default function App() {
  const [catalog, setCatalog] = useState(initialCatalog);
  const [catalogError, setCatalogError] = useState('');
  const [siteSettings, setSiteSettings] = useState(initialSiteSettings);
  const [settingsError, setSettingsError] = useState('');
  const [servicesData, setServicesData] = useState(null);
  const [servicesError, setServicesError] = useState('');
  const [route, setRoute] = useState(() => pageRoute());
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ewisata-user') || 'null'); } catch { return null; }
  });
  const [authOpen, setAuthOpen] = useState(false);
  const [booking, setBooking] = useState(null);
  const [detail, setDetail] = useState(null);
  const [dashboard, setDashboard] = useState('');
  const [myBookings, setMyBookings] = useState([]);
  const [bookingsError, setBookingsError] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState('');

  function navigate(path) {
    window.history.pushState({}, '', path);
    setRoute(pageRoute());
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  async function loadCatalog() {
    try {
      const [attractions, packages, events, guides, experiences] = await Promise.all([
        api('/attractions'), api('/packages'), api('/events'), api('/guides'), api('/experiences')
      ]);
      setCatalog({ attractions, packages, events, guides, experiences });
      setCatalogError('');
    } catch (error) {
      setCatalogError(error.message);
    }
  }
  async function loadBookingServices() {
    try {
      setServicesData(await api('/booking-services'));
      setServicesError('');
    } catch (error) {
      setServicesError(error.message);
    }
  }
  async function loadSiteSettings() {
    try {
      const settings = await api('/settings');
      setSiteSettings(settings);
      updateContactSettings(settings);
      setSettingsError('');
    } catch (error) {
      setSettingsError(error.message);
    }
  }
  function updateSiteSettings(settings) {
    setSiteSettings(settings);
    updateContactSettings(settings);
    loadBookingServices();
  }
  useEffect(() => { loadCatalog(); }, []);
  useEffect(() => { loadBookingServices(); }, []);
  useEffect(() => { loadSiteSettings(); }, []);
  useEffect(() => {
    const handlePopState = () => setRoute(pageRoute());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
  useEffect(() => {
    const revealAll = () => {
      document.querySelectorAll('.reveal').forEach((element) => {
        element.classList.remove('reveal-pending');
        element.classList.add('is-visible');
      });
    };
    if (typeof window.IntersectionObserver !== 'function'
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      revealAll();
      return undefined;
    }
    const elements = [...document.querySelectorAll('.reveal:not(.is-visible)')];
    let observer;
    try {
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove('reveal-pending');
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.05, rootMargin: '0px 0px -5% 0px' });
      elements.forEach((element) => {
        element.classList.add('reveal-pending');
        observer.observe(element);
      });
    } catch (error) {
      console.warn('Scroll reveal gagal dimulai; semua konten ditampilkan.', error);
      revealAll();
      return undefined;
    }
    const fallbackTimer = window.setTimeout(() => {
      elements.forEach((element) => {
        if (!element.classList.contains('is-visible')) {
          element.classList.remove('reveal-pending');
          element.classList.add('is-visible');
        }
      });
      observer.disconnect();
    }, 1800);
    return () => {
      window.clearTimeout(fallbackTimer);
      observer.disconnect();
    };
  }, [catalog]);

  const upcomingEvent = useMemo(() => catalog.events.find((event) =>
    String(event.endDate).slice(0, 10) >= today()
    && !culturalAgenda.some((agenda) => agenda.title === event.name)
  ), [catalog.events]);
  const shortOpeningHours = String(siteSettings.openingHours || '').match(/\d{2}\.\d{2}\s*-\s*\d{2}\.\d{2}/)?.[0]
    || siteSettings.openingHours;

  async function signedIn(session) {
    localStorage.setItem('ewisata-token', session.token);
    localStorage.setItem('ewisata-user', JSON.stringify(session.user));
    setUser(session.user);
    setAuthOpen(false);
    setNotice(`Senang bertemu, ${session.user.fullName}.`);
    let pending;
    try {
      pending = JSON.parse(localStorage.getItem(bookingResumeKey) || 'null');
    } catch {
      localStorage.removeItem(bookingResumeKey);
    }
    if (pending?.serviceSlug) {
      navigate(`/booking/${pending.serviceSlug}?checkout=1`);
    } else if (session.user.role === 'ADMIN') {
      navigate('/admin');
    } else if (session.user.role === 'USER' && route.page === 'home') {
      setDashboard('bookings');
    }
  }

  async function loadMyBookings() {
    setBookingsError('');
    try { setMyBookings(await api('/bookings/mine')); } catch (error) { setBookingsError(error.message); }
  }

  function openDashboard(kind) {
    setDashboard(kind);
    setMobileMenu(false);
    if (kind === 'bookings') loadMyBookings();
    setTimeout(() => document.getElementById('dashboard')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
  }

  function signOut() {
    localStorage.removeItem('ewisata-token');
    localStorage.removeItem('ewisata-user');
    setUser(null);
    setDashboard('');
    setNotice('Kamu sudah keluar dari akun.');
  }

  function startBooking(type, item) {
    if (user && user.role !== 'USER') {
      setNotice('Akun pengelola tidak dapat membuat pemesanan pengunjung.');
      return;
    }
    const slug = item?.slug || (type === 'VISIT'
      ? 'tiket-masuk-kampung-adat'
      : type === 'GUIDE'
        ? 'tracking-hutan-adat'
        : type === 'PACKAGE'
          ? 'paket-lom-pedalaman'
          : item?.name?.toLowerCase().includes('lom')
            ? 'paket-lom-pedalaman'
            : 'pertunjukan-tari-silat-musik');
    navigate(`/booking/${slug}`);
  }

  if (route.page === 'admin') {
    return <AdminLayout user={user} catalog={catalog} siteSettings={siteSettings} onRefresh={loadCatalog} onServicesRefresh={loadBookingServices} onSettingsRefresh={updateSiteSettings} navigate={navigate} signOut={signOut} />;
  }

  return (
    <div className="site-shell">
      <div className="announcement"><Leaf size={14} /> Destinasi budaya & alam di Belinyu, Bangka <span>—</span> <a href={route.page === 'home' ? '#stories' : '/'} onClick={route.page === 'home' ? undefined : (event) => { event.preventDefault(); navigate('/'); }}>Temukan kisahnya <ArrowUpRight size={13} /></a></div>
      <header className="site-header">
        <a className="brand" href={route.page === 'home' ? '#' : '/'} onClick={route.page === 'home' ? undefined : (event) => { event.preventDefault(); navigate('/'); }} aria-label="Gebong Memarong beranda"><span className="brand-mark"><TreePine size={22} /></span><span>gebong<span className="brand-light">memarong</span><small>Belinyu, Bangka · Indonesia</small></span></a>
        <button className="menu-toggle icon-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Buka navigasi">{mobileMenu ? <X size={21} /> : <Menu size={21} />}</button>
        <nav className={mobileMenu ? 'nav-links nav-open' : 'nav-links'}>
          {route.page === 'home' ? <>
            <a onClick={() => setMobileMenu(false)} href="#places">Tempat</a><a onClick={() => setMobileMenu(false)} href="#experiences">Pengalaman</a><a onClick={() => setMobileMenu(false)} href="#lodging">Penginapan</a><a onClick={() => setMobileMenu(false)} href="#activities">Kegiatan</a><a onClick={() => setMobileMenu(false)} href="#events">Agenda budaya</a><a onClick={() => setMobileMenu(false)} href="#booking">Cara booking</a>
          </> : <>
            <button className="nav-quiet" onClick={() => navigate('/booking')}>Katalog layanan</button>
            <button className="nav-quiet" onClick={() => navigate('/booking/pesanan-saya')}>Pesanan saya</button>
          </>}
          {user?.role === 'USER' && route.page === 'home' && <button className="nav-quiet" onClick={() => openDashboard('bookings')}>Perjalananku</button>}
          {user?.role === 'ADMIN' && <button className="nav-quiet" onClick={() => navigate('/admin')}>Panel pengelola</button>}
          {user?.role === 'GUIDE' && <button className="nav-quiet" onClick={() => openDashboard('guide')}>Ruang pemandu</button>}
          {user ? <button className="nav-account" onClick={signOut}>{user.fullName.split(' ')[0]} <span>· Keluar</span></button> : <button className="nav-account" onClick={() => setAuthOpen(true)}>Masuk <ArrowUpRight size={15} /></button>}
        </nav>
      </header>

      <main>
        {route.page !== 'home' ? <BookingMarketplace
          route={route}
          servicesData={servicesData}
          servicesError={servicesError}
          onRetry={loadBookingServices}
          user={user}
          navigate={navigate}
          onRequireLogin={(pending) => {
            if (pending) localStorage.setItem(bookingResumeKey, JSON.stringify(pending));
            setAuthOpen(true);
          }}
        /> : <>
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow"><span className="eyebrow-dot" /> Jelajahi dengan hati</span>
            <h1>Ruang untuk<br /><em>kembali alami.</em></h1>
            <p>Temukan rumah adat, jejak budaya, dan hangatnya cerita dari Gebong Memarong.</p>
            <div className="hero-actions"><a className="button button-dark" href="#places">Jelajahi tempat <ArrowRight size={17} /></a><a className="quiet-link" href="#stories">Kenali Gebong <ArrowDown size={15} /></a></div>
            <div className="hero-footnote"><span><span className="mini-avatar">G</span><span className="mini-avatar mini-avatar-two">M</span><span className="mini-avatar mini-avatar-three">B</span></span><small>Perjalanan sederhana,<br />kenangan yang menetap</small></div>
          </div>
          <div className="hero-art">
            <div className="hero-art-top"><span><Sparkles size={14} /> TEMUKAN KETENANGAN</span><span>01 — 04</span></div>
            <div className="landscape-art" role="img" aria-label="Rumah adat Gebong Memarong">
              <img src="/images/hero-rumah-adat.jpg" alt="" />
              <div className="hero-image-overlay" />
              <div className="art-caption"><span>01 / TEMPAT YANG MENJAGA CERITA</span><strong>Hening yang terasa dekat.</strong></div>
            </div>
            <div className="hero-art-bottom"><span>Belinyu, Kabupaten Bangka</span><span><Mountain size={15} /> Alam · Budaya · Cerita</span></div>
          </div>
          <div className="hero-stamp"><span>JELAJAHI<br />DENGAN<br /><i>LEMBUT</i></span><Leaf size={24} /></div>
        </section>

        <section className="facts-strip reveal" aria-label="Informasi ringkas">
          <div className="facts-grid">
            <article><strong>7</strong><span>Rumah adat</span></article>
            <article><strong>4</strong><span>Rumah penginapan</span></article>
            <article><strong>{rupiah(siteSettings.entryFee)}</strong><span>Tiket masuk / orang</span></article>
            <article><strong>{shortOpeningHours}</strong><span>Buka setiap hari</span></article>
          </div>
        </section>

        {notice && <div className="toast"><span>{notice}</span><button aria-label="Tutup pesan" onClick={() => setNotice('')}><X size={15} /></button></div>}

        {dashboard === 'admin' && <AdminPanel catalog={catalog} siteSettings={siteSettings} onSettingsRefresh={updateSiteSettings} onClose={() => setDashboard('')} onRefresh={loadCatalog} />}
        {dashboard === 'guide' && <GuidePanel onClose={() => setDashboard('')} />}
        {dashboard === 'bookings' && <section className="dashboard-wrap" id="dashboard">
          <div className="dashboard-top"><div><span className="eyebrow">Ruang pribadi</span><h2>Perjalananku</h2></div><button className="icon-button" onClick={() => setDashboard('')} aria-label="Tutup pemesanan"><X size={20} /></button></div>
          {bookingsError && <p className="notice error-notice">{bookingsError}</p>}
          {myBookings.length ? <div className="my-bookings">{myBookings.map((item) => <article className="my-booking" key={item.id}><span className="booking-number">{item.bookingCode || `#${item.id}`}</span><div><strong>{item.attractionName || item.packageName || item.eventName || (item.guideName ? `Pemandu · ${item.guideName}` : item.serviceSlug ? 'Layanan wisata' : item.bookingType)}</strong><small>{formatDate(item.visitDate)} · {item.groupSize} peserta</small></div><div><strong>{bookingAmount(item)}</strong><small className={`status-${String(item.bookingStatus || 'PENDING').toLowerCase()}`}>{bookingStatusLabel(item.bookingStatus)}</small></div></article>)}</div> : !bookingsError && <p className="empty-state">Belum ada rencana perjalanan. Temukan pengalaman yang ingin kamu simpan.</p>}
        </section>}

        <section className="intro-section reveal kenali-section" id="stories">
          <div className="kenali-container">
            <figure className="intro-photo-card">
              <ImagePanel src="/images/bincang-kebudayaan.jpg" alt="Bincang kebudayaan bersama warga Gebong Memarong" className="intro-photo photo-crop-bincang" position="center 67%" />
              <figcaption>Bincang budaya bersama warga Gebong Memarong</figcaption>
            </figure>
            <div className="intro-copy">
              <span className="eyebrow">KENALI GEBONG</span>
              <h2>Kenali Gebong Memarong.</h2>
              <p>Gebong Memarong adalah rumah adat Suku Lum (Lom), masyarakat adat Mapur, dibangun PT Timah Tbk bersama Lembaga Adat Mapur. Arsitektur Bubung Tujuh berupa rumah panggung kayu ibul, beratap nipah, berdinding kulit kayu, dan diikat rotan tanpa paku.</p>
              <ul className="highlight-points">
                <li><ShieldCheck size={17} /> Rumah diikat rotan tanpa paku</li>
                <li><Utensils size={17} /> Makan bedulang, tradisi makan bersama</li>
                <li><Wheat size={17} /> Nujuh Jerami, syukuran panen padi</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="content-section reveal" id="places">
          {catalogError && <DataError title="Katalog belum dapat dimuat." message={catalogError} onRetry={loadCatalog} />}
          <SectionHeading eyebrow="Jelajahi perlahan" title="Tempat yang layak dikenang." copy="Setiap sudut menyimpan cerita—temukan yang ingin kamu bawa pulang." link={{ href: '#experiences', label: 'Semua pengalaman' }} />
          <PhotoGallery photos={placePhotos} className="place-photo-gallery" onDetail={setDetail} />
          <div className="card-grid place-grid">
            {catalog.attractions.map((item, index) => {
              const fallbackPhoto = placePhotos[index % placePhotos.length];
              const photo = {
                ...fallbackPhoto,
                src: item.imageUrl || fallbackPhoto.src,
                alt: item.name,
                caption: item.name
              };
              const description = item.description || 'Hubungi pengelola untuk informasi tempat ini.';
              const categoryLabel = item.name === 'Tracking Hutan Adat'
                ? 'Alam'
                : String(item.category).replaceAll('_', ' ');
              return <article className={`place-card reveal photo-crop-card-${index % 3}`} key={item.id}>
                <div className="card-image-wrap"><ImagePanel src={photo.src} alt={photo.alt} position={index % 2 ? 'center 65%' : photo.position} className={`card-art card-art-${index % 3}`} /><span className="category-chip">{categoryLabel}</span></div>
                <div className="card-body"><h3>{item.name}</h3><p>{description}</p><span className="card-info-line"><MapPin size={13} />Belinyu, Bangka</span><button className="photo-detail-button" type="button" onClick={() => setDetail({ title: item.name, category: String(item.category).replaceAll('_', ' '), description })}>Lihat detail<ArrowRight size={15} /></button></div>
              </article>;
            })}
          </div>
          {!catalogError && !catalog.attractions.length && <p className="empty-state">Terdapat 7 rumah adat: 4 untuk penginapan, 2 untuk museum dan galeri kriya, dan 1 balai adat. Tiket masuk {rupiah(siteSettings.entryFee)} / orang.</p>}
        </section>

        <section className="experience-band reveal" id="experiences">
          <div className="experience-heading">
            <div className="experience-marks"><span><Leaf size={15} /></span><span>Pelan-pelan, lebih dekat</span></div>
            <h2>Jelajah lebih utuh.</h2>
            <p>Paket perjalanan yang merangkai tempat, waktu, dan pengalaman jadi satu.</p>
          </div>
          <PhotoGallery photos={experiencePhotos} className="experience-photo-gallery" onDetail={setDetail} />
          <div className="experience-support">
            <div className="experience-story">
              <span className="eyebrow">Rancang hari yang bermakna</span>
              <h2>Lebih dari melihat.<br /><em>Rasakan ceritanya.</em></h2>
              <p>Pilih perjalanan yang sesuai ritmemu. Bersama pemandu lokal, langkah kecil bisa membuka banyak cerita.</p>
            </div>
            <div className="experience-options">
              <div className="experience-option"><span className="experience-icon"><Compass size={19} /></span><div><span className="eyebrow">01 — BERSAMA WARGA LOKAL</span><h3>Temani langkahmu.</h3><p>Informasi pemandu dan ketersediaan dapat ditanyakan kepada pengelola.</p><div className="guide-list">{catalog.guides.map((guide) => <div className="guide-row" key={guide.id}><span className="guide-avatar">{guide.name.charAt(0)}</span><span><strong>{guide.name}</strong><small>{guide.specialization || 'Pemandu lokal'}</small></span><span className="guide-price">Hubungi pengelola</span><button className="round-arrow" onClick={() => startBooking('GUIDE', guide)} aria-label={`Pesan pemandu ${guide.name}`}><ArrowUpRight size={17} /></button></div>)}{!catalog.guides.length && <div className="guide-row guide-row-empty"><span className="guide-avatar"><Compass size={15} /></span><span><strong>Pemandu lokal</strong><small>Hubungi pengelola untuk informasi ketersediaan.</small></span></div>}</div></div></div>
              <div className="experience-option experience-package-option"><span className="experience-icon"><TreePine size={19} /></span><div><span className="eyebrow">02 — PILIHAN YANG SUDAH DIRANGKAI</span><div className="package-list">{catalog.packages.map((item) => <article className="package-row" key={item.id}><div><strong>{item.name}</strong><small>{item.startDate ? `${formatDate(item.startDate)} – ${formatDate(item.endDate)}` : `${item.durationDays} hari · ${item.attractions?.length || 0} tempat`}</small></div><span>{item.price == null ? 'Hubungi pengelola' : `${rupiah(item.price)}${item.pricePerPerson ? ' / orang' : ''}`}</span><button className="round-arrow" onClick={() => startBooking('PACKAGE', item)} aria-label={`Pesan paket ${item.name}`}><ArrowUpRight size={17} /></button></article>)}</div></div></div>
            </div>
          </div>
          {!catalog.packages.length && !catalog.guides.length && <p className="empty-state">Pilihan pemandu dan paket akan ditampilkan di sini.</p>}
        </section>

        <section className="lodging-section reveal" id="lodging">
          <div className="lodging-copy">
            <SectionHeading eyebrow="Menginap di rumah adat" title="Ruang untuk tinggal lebih dekat." copy="Empat rumah disediakan untuk penginapan, satu rumah untuk satu keluarga." />
            <p className="lodging-rate">Tarif sekitar <strong>{rupiah(lodgingRate)} / orang / malam</strong></p>
            <div className="facility-grid">
              {lodgingFacilities.map(({ icon: Icon, title, text }) => <article className="facility-item" key={title}><span><Icon size={19} /></span><div><strong>{title}</strong><p>{text}</p></div></article>)}
            </div>
            <button className="button button-dark" type="button" onClick={() => startBooking('SERVICE', { slug: 'menginap-rumah-adat' })}>
              Booking via WhatsApp <MessageCircle size={17} />
            </button>
            <WhatsAppLink className="text-link" message="Halo, saya ingin bertanya dahulu tentang penginapan di Gebong Memarong. Tanggal: [tanggal]. Jumlah orang: [jumlah orang].">Tanya dulu via WhatsApp <ArrowRight size={15} /></WhatsAppLink>
          </div>
          <figure className="lodging-photo"><ImagePanel src="/images/pengalaman-menginap.jpg" alt="Pengalaman menginap di rumah adat" position="center 50%" /><figcaption>Pengalaman menginap</figcaption></figure>
        </section>

        <section className="activities-section reveal" id="activities">
          <SectionHeading eyebrow="Pengalaman di kampung" title="Kegiatan untuk mengenal kehidupan Mapur." copy="Pilih kegiatan dan reservasi terlebih dahulu bersama pengelola." />
          <div className="activity-grid">
            {catalog.experiences.map((item) => <article className="activity-card" key={item.id}>
              <div className="activity-photo"><ImagePanel src={item.imageUrl} alt={item.name} /><span className="photo-card-badge">{item.category}</span></div>
              <div className="activity-card-body"><h3>{item.name}</h3><p>{item.description}</p><span className="card-info-line"><Clock3 size={13} />{siteSettings.openingHours}</span><button className="photo-detail-button" type="button" onClick={() => setDetail({ title: item.name, category: item.category, description: item.description })}>Lihat detail<ArrowRight size={15} /></button></div>
            </article>)}
          </div>
        </section>

        <section className="event-section reveal" id="events">
          <div className="event-layout">
            <aside className="event-art">
              <span className="event-kicker"><Flower2 size={15} /> KALENDER KEHIDUPAN LOKAL</span>
              <div className="event-performance-list">
                {localPerformances.map((item) => <article className="event-performance-row" key={item.filename}>
                  <ImagePanel src={item.src} alt={item.alt} position={item.position} className="event-performance-photo" />
                  <div className="event-performance-copy">
                    <div className="event-performance-heading"><h3>{item.title}</h3><span>Pertunjukan</span></div>
                    <p>{item.description}</p>
                  </div>
                </article>)}
              </div>
              <WhatsAppLink className="event-schedule-button" message="Halo, saya ingin bertanya jadwal pertunjukan budaya di Gebong Memarong.">Tanya jadwal pertunjukan <ArrowRight size={15} /></WhatsAppLink>
              <p className="event-art-caption">Tradisi tumbuh saat dirayakan bersama.</p>
            </aside>
            <div className="event-copy">
              <span className="eyebrow">AGENDA BUDAYA</span><h2>Rayakan cerita<br /><em>yang terus hidup.</em></h2><p>Jadwal kegiatan mengikuti kesepakatan adat dan reservasi.</p>
              <div className="agenda-timeline">
                {culturalAgenda.map((item) => <article className="agenda-item" key={item.title}>
                  <ImagePanel src={item.src} alt={item.alt} position="center 52%" />
                  <div className="agenda-item-copy"><span className="agenda-timing"><CalendarDays size={14} />{item.timing}</span><h3>{item.title}</h3><p>{item.description}</p>
                    {item.price ? <strong className="agenda-price">{rupiah(item.price)} / orang</strong> : null}
                    <div className="agenda-actions">
                      {item.price ? <button className="button button-warm" onClick={() => startBooking('PACKAGE', { name: item.title })}>Booking paket <ArrowRight size={15} /></button> : null}
                      <WhatsAppLink className="text-link" message={`Halo, saya ingin bertanya dahulu tentang ${item.title} di Gebong Memarong. Tanggal: [tanggal]. Jumlah orang: [jumlah orang].`}>Tanya dulu <ArrowRight size={15} /></WhatsAppLink>
                    </div>
                  </div>
                </article>)}
              </div>
              {upcomingEvent && <article className="event-feature"><span className="event-date"><CalendarDays size={16} />{formatDate(upcomingEvent.startDate)}{String(upcomingEvent.endDate).slice(0, 10) !== String(upcomingEvent.startDate).slice(0, 10) ? ` – ${formatDate(upcomingEvent.endDate)}` : ''}</span><h3>{upcomingEvent.name}</h3><p>{upcomingEvent.description || 'Jadwal menyesuaikan, hubungi pengelola.'}</p><div className="event-feature-bottom"><span>Hubungi pengelola</span><button className="button button-outline" onClick={() => startBooking('EVENT', upcomingEvent)}>Lihat acara <ArrowRight size={16} /></button></div></article>}
              {catalog.events.length > 1 && <div className="event-list">{catalog.events.filter((event) => event.id !== upcomingEvent?.id).map((event) => <article key={event.id}><span>{formatDate(event.startDate)}</span><strong>{event.name}</strong><button className="round-arrow" onClick={() => startBooking('EVENT', event)} aria-label={`Pesan ${event.name}`}><ArrowUpRight size={16} /></button></article>)}</div>}
            </div>
          </div>
        </section>

        <section className="booking-section reveal" id="booking">
          <div className="booking-intro"><span className="eyebrow">Reservasi dan informasi</span><h2>Cara booking.</h2><p>Sebutkan tanggal, jumlah orang, dan kebutuhan: menginap, makan bedulang, atau kegiatan.</p></div>
          <ol className="booking-steps">
            <li><span>01</span><div><strong>Hubungi pengelola</strong><p>Pilih WhatsApp atau DM Instagram @{contactConfig.instagram}.</p></div></li>
            <li><span>02</span><div><strong>Sampaikan rencana</strong><p>Sebutkan tanggal dan jumlah orang serta kebutuhanmu.</p></div></li>
            <li><span>03</span><div><strong>Tunggu konfirmasi</strong><p>Pengelola akan mengonfirmasi reservasi.</p></div></li>
          </ol>
          <div className="booking-contact-actions">
            <button className="button button-dark" onClick={() => navigate('/booking')}>Pilih layanan booking<ArrowRight size={17} /></button>
            <WhatsAppLink className="button button-outline" message="Halo, saya ingin bertanya dahulu tentang layanan di Gebong Memarong. Tanggal: [tanggal]. Jumlah orang: [jumlah orang]."><MessageCircle size={17} /> Tanya dulu via WhatsApp</WhatsAppLink>
            <InstagramLink className="button button-outline"><Instagram size={17} /> DM @{contactConfig.instagram}</InstagramLink>
          </div>
        </section>

        <section className="gallery-section reveal" id="gallery">
          <SectionHeading eyebrow="Momen di Gebong Memarong" title="Galeri suasana." copy="Foto-foto kampung, alam, budaya, dan pengalaman." />
          <PhotoMosaic />
        </section>

        <section className="visit-info-section reveal" id="visit-info">
          <div className="visit-info-container">
            {settingsError && <DataError title="Pengaturan situs belum dapat dimuat." message={settingsError} onRetry={loadSiteSettings} />}
            <header className="visit-info-heading">
              <span className="eyebrow">Rencanakan kunjungan</span>
              <h2>Info kunjungan</h2>
              <p>{officialAddress.split(',')[0]}</p>
            </header>
            <div className="visit-info-grid">
              <div className="visit-info-card">
                <div className="visit-info-rows">
                  <div className="visit-info-row">
                    <span className="visit-info-icon"><Clock3 size={19} aria-hidden="true" /></span>
                    <div><span className="visit-info-label">Jam buka</span><p>{siteSettings.openingHours}</p></div>
                  </div>
                  <div className="visit-info-row">
                    <span className="visit-info-icon"><CreditCard size={19} aria-hidden="true" /></span>
                    <div><span className="visit-info-label">Tiket masuk</span><p>{rupiah(siteSettings.entryFee)} / orang</p></div>
                  </div>
                  <div className="visit-info-row">
                    <span className="visit-info-icon"><MapPin size={19} aria-hidden="true" /></span>
                    <div><span className="visit-info-label">Alamat</span><p>{officialAddress}</p></div>
                  </div>
                  <div className="visit-info-row">
                    <span className="visit-info-icon"><Compass size={19} aria-hidden="true" /></span>
                    <div><span className="visit-info-label">Cara menuju</span><p>Hubungi pengelola untuk arahan perjalanan.</p></div>
                  </div>
                </div>
                <div className="visit-rules">
                  <strong>Aturan dan etika berkunjung</strong>
                  <ul>
                    <li><Check size={15} aria-hidden="true" /><span>Reservasi terlebih dahulu untuk menginap, makan bedulang, atau kegiatan budaya.</span></li>
                    <li><Check size={15} aria-hidden="true" /><span>Berpakaian sopan dan jaga tutur kata.</span></li>
                    <li><Check size={15} aria-hidden="true" /><span>Minta izin sebelum memotret warga atau benda koleksi museum.</span></li>
                    <li><Check size={15} aria-hidden="true" /><span>Jangan merusak bangunan, membuang sampah sembarangan, atau menyalakan api di luar area tungku.</span></li>
                  </ul>
                </div>
                <div className="visit-info-actions">
                  <button type="button" className="visit-booking-button" onClick={() => startBooking('VISIT', {})}>Booking tiket<ArrowRight size={16} /></button>
                  <WhatsAppLink className="visit-whatsapp-button" message="Halo, saya ingin bertanya dahulu tentang kunjungan ke Gebong Memarong. Tanggal: [tanggal]. Jumlah orang: [jumlah orang].">Tanya dulu via WhatsApp<MessageCircle size={15} /></WhatsAppLink>
                </div>
              </div>
              <InteractiveVisitMap />
            </div>
          </div>
        </section>

        <section className="closing-cta reveal"><div className="cta-leaf cta-leaf-one" /><div className="cta-leaf cta-leaf-two" /><span className="eyebrow">Perjalanan dimulai dari rasa ingin tahu</span><h2>Ambil jeda.<br /><em>Temukan yang berarti.</em></h2><button className="button button-light" onClick={() => navigate('/booking')}>Mulai booking <ArrowRight size={17} /></button><span className="cta-foot">Gebong Memarong · Belinyu, Bangka</span></section>
        </>}
      </main>
      {route.page === 'home' ? <footer className="site-footer">
        <a className="brand" href="#"><span className="brand-mark"><TreePine size={22} /></span><span>gebong<span className="brand-light">memarong</span><small>Belinyu, Kabupaten Bangka</small></span></a>
        <p>{officialAddress}</p>
        <div className="footer-links"><a href="#places">Jelajahi</a><a href="#experiences">Pengalaman</a><a href="#events">Agenda</a></div>
        <div className="footer-hours"><strong>Jam buka</strong><span>{siteSettings.openingHours}</span></div>
        <div className="footer-contact"><InstagramLink><Instagram size={16} /> @{contactConfig.instagram}</InstagramLink><WhatsAppLink message="Halo, saya ingin booking di Gebong Memarong. Tanggal: [tanggal]. Jumlah orang: [jumlah orang]. Kebutuhan: [menginap, makan bedulang, atau kegiatan]."><MessageCircle size={16} /> WhatsApp pengelola</WhatsAppLink></div>
        <div className="photo-credit"><strong>Kredit foto</strong><span>Foto udara kampung: Marisa World (Google Maps)</span></div>
        <span className="copyright">© 2026 Gebong Memarong</span>
      </footer> : <footer className="site-footer market-footer"><span>Gebong Memarong · Belinyu, Bangka</span><button onClick={() => navigate('/')}>Kembali ke beranda</button><WhatsAppLink message="Halo, saya ingin bertanya dahulu tentang layanan di Gebong Memarong.">Tanya dulu via WhatsApp</WhatsAppLink></footer>}

      {authOpen && <AuthDialog onClose={() => { setAuthOpen(false); localStorage.removeItem(bookingResumeKey); }} onSignedIn={signedIn} />}
      {detail && <DetailDialog item={detail} onClose={() => setDetail(null)} />}
      {booking && <BookingDialog selection={booking} user={user} entryFee={siteSettings.entryFee} onClose={() => { setBooking(null); if (user?.role === 'USER') loadMyBookings(); }} onComplete={() => { setNotice('Pemesanan berhasil dikirim.'); }} />}
      <button className="floating-booking" onClick={() => navigate('/booking')}><MessageCircle size={19} /><span>Booking</span></button>
    </div>
  );
}
