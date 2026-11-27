import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown, ArrowRight, ArrowUpRight, Bath, BedDouble, Building2, CalendarDays,
  Check, Compass, CookingPot, Flower2, Instagram, Leaf, MapPin, Menu,
  MessageCircle, Mountain, ShieldCheck, Sparkles, Sprout, TreePine, Utensils,
  Wifi, Wheat, X
} from 'lucide-react';
import { api, formatDate, rupiah } from './api.js';
import { contactConfig, instagramUrl, mapEmbedUrl, whatsappUrl } from './config/contact.js';

const initialCatalog = { attractions: [], packages: [], events: [], guides: [] };
const today = () => new Date().toISOString().slice(0, 10);
const entryFee = 10000;
const lodgingRate = 50000;
const themedPackageRate = 325000;
const openingHours = 'Setiap hari, 07.00 - 20.00 WIB';
const officialAddress = 'Kampung Adat Gebong Memarong, Dusun Air Abik, Desa Gunung Muda, Kecamatan Belinyu, Kabupaten Bangka, Indonesia';
const placePhotos = [
  { src: '/images/tempat-detail-atap.jpeg', filename: 'kampung-dari-atas', caption: 'Kampung dari atas', title: 'Kampung dari atas', category: 'Tempat', description: 'Foto udara area kampung adat. Informasi kunjungan akan diperbarui.', alt: 'Foto udara kampung adat', position: 'center 48%' },
  { src: '/images/hero-rumah-adat.jpg', filename: 'rumah-adat', caption: 'Rumah adat', title: 'Rumah adat', category: 'Rumah adat', description: 'Informasi tempat akan diperbarui.', alt: 'Rumah adat Gebong Memarong', position: 'right 55%' },
  { src: '/images/petualangan-wisata.jpg', filename: 'petualangan-wisata', caption: 'Petualangan alam', title: 'Petualangan alam', category: 'Alam', description: 'Informasi tempat akan diperbarui.', alt: 'Petualangan alam', position: 'center 47%' },
  { src: '/images/pengalaman-jelajah-alam.jpg', filename: 'pengalaman-jelajah-alam-tempat', caption: 'Jelajah alam', title: 'Jelajah alam', category: 'Alam', description: 'Informasi tempat akan diperbarui.', alt: 'Pengalaman menjelajah alam', position: 'center 59%' }
];
const experiencePhotos = [
  { src: '/images/pengalaman-jelajah-alam.jpg', filename: 'pengalaman-jelajah-alam', caption: 'Jelajah alam', title: 'Jelajah alam', category: 'Alam', description: 'Informasi pengalaman akan diperbarui.', alt: 'Pengalaman menjelajah alam', position: 'center 66%' },
  { src: '/images/pengalaman-menginap.jpg', filename: 'pengalaman-menginap', caption: 'Menginap', title: 'Pengalaman menginap', category: 'Pengalaman', description: 'Informasi pengalaman akan diperbarui.', alt: 'Pengalaman menginap', position: 'center 50%' },
  { src: '/images/pengalaman-kerajinan.jpg', filename: 'pengalaman-kerajinan', caption: 'Kerajinan', title: 'Kerajinan', category: 'Budaya', description: 'Informasi pengalaman akan diperbarui.', alt: 'Pengalaman kerajinan', position: 'center 52%' },
  { src: '/images/pengalaman-kuliner.jpg', filename: 'pengalaman-kuliner', caption: 'Kuliner', title: 'Kuliner', category: 'Kuliner', description: 'Informasi pengalaman akan diperbarui.', alt: 'Pengalaman kuliner', position: 'center 58%' }
];
const eventPhotos = [
  { src: '/images/agenda-tari.jpg', filename: 'agenda-tari', caption: 'Tari', title: 'Tari', category: 'Agenda budaya', description: 'Jadwal akan diperbarui.', alt: 'Pertunjukan tari', position: 'center 55%' },
  { src: '/images/agenda-pencak-silat.jpg', filename: 'agenda-pencak-silat', caption: 'Pencak silat', title: 'Pencak silat', category: 'Agenda budaya', description: 'Jadwal akan diperbarui.', alt: 'Pertunjukan pencak silat', position: 'center 48%' },
  { src: '/images/agenda-musik.jpg', filename: 'agenda-musik', caption: 'Musik', title: 'Musik', category: 'Agenda budaya', description: 'Jadwal akan diperbarui.', alt: 'Pertunjukan musik', position: 'center 52%' }
];
const lodgingFacilities = [
  { icon: BedDouble, title: 'Kamar tradisional', text: 'Kasur, bantal, guling, dan tikar anyaman; tersedia bantal herbal anyaman daun berisi lada/sahang.' },
  { icon: Bath, title: 'Kamar mandi', text: 'Toilet dan shower berada di area belakang rumah.' },
  { icon: CookingPot, title: 'Dapur tradisional', text: 'Dapur dengan tungku memasak tradisional.' },
  { icon: Wifi, title: 'Wi-Fi gratis', text: 'Wi-Fi tersedia; sinyal seluler terbatas.' },
  { icon: Building2, title: 'Fasilitas bersama', text: 'Musala dan balai adat.' },
  { icon: Sprout, title: 'Area luar', text: 'Lapangan rumput dan kebun herbal.' }
];
const activityCards = [
  { title: 'Seni dan budaya', category: 'Budaya', src: '/images/agenda-tari.jpg', alt: 'Tari tradisional', description: 'Kenali Tari Campak, Campak Darat, Mak Inang, Silat Mapur, musik Buluh Perindu, dan permainan tradisional Mapur.' },
  { title: 'Belajar kriya', category: 'Kriya', src: '/images/pengalaman-kerajinan.jpg', alt: 'Kegiatan kerajinan', description: 'Belajar menganyam dan membatik ecoprint, serta berbelanja kerajinan di galeri warga.' },
  { title: 'Kuliner Mapur', category: 'Kuliner', src: '/images/pengalaman-kuliner.jpg', alt: 'Kuliner tradisional', description: 'Makan bedulang, tradisi makan bersama.' },
  { title: 'Alam dan kebun', category: 'Alam', src: '/images/pengalaman-jelajah-alam.jpg', alt: 'Menjelajah alam', description: 'Berkebun lada, menanam padi, dan tracking hutan adat.' }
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

function ImagePanel({ src, className = '', alt = '', placeholder = 'nama-file-gambar.jpg', position = 'center' }) {
  return (
    <div className={`image-panel ${className}${src ? '' : ' image-placeholder'}`}>
      {src && <img src={src} alt={alt} loading="lazy" style={{ objectPosition: position }} />}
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
            <ImagePanel src={photo.src} alt={photo.alt} placeholder={photo.filename} position={photo.position} />
            <span className="photo-card-badge">{photo.category}</span>
          </div>
          <div className="photo-card-content">
            <figcaption>{photo.title}</figcaption>
            <p>{photo.description}</p>
            <button type="button" className="photo-detail-button" onClick={() => onDetail(photo)}>Lihat detail<ArrowRight size={15} /></button>
          </div>
        </figure>
      ))}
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
  return <a className={className} href={instagramUrl} target="_blank" rel="noreferrer">{children}</a>;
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
  return item.bookingType === 'VISIT' && item.totalAmount != null
    ? rupiah(item.totalAmount)
    : 'Hubungi pengelola';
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

function BookingDialog({ selection, onClose, onComplete, user }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const itemName = selection.item.name;
  const unitPrice = selection.type === 'VISIT' ? entryFee : null;
  const eventStartDate = String(selection.item.startDate || '').slice(0, 10);
  const defaultDate = selection.type === 'EVENT' && eventStartDate > today() ? eventStartDate : today();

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
          <p>Nomor pemesanan <strong>#{result.bookingId}</strong> · {selection.type === 'VISIT' ? rupiah(result.totalAmount) : 'Hubungi pengelola'}. Status pembayaran menunggu konfirmasi manual pengelola.</p>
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

function AdminPanel({ onClose, catalog, onRefresh }) {
  const [tab, setTab] = useState('bookings');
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
          ticketPrice: entryFee,
          address: officialAddress,
          openingHours,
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

  const tabs = [
    ['bookings', 'Pemesanan'], ['attractions', 'Tempat wisata'], ['packages', 'Paket wisata'],
    ['events', 'Event budaya'], ['guides', 'Pemandu']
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
        <div className="table-wrap">
          <table><thead><tr><th>Tamu</th><th>Perjalanan</th><th>Tanggal</th><th>Total</th><th>Pembayaran</th></tr></thead>
            <tbody>{bookings.map((item) => <tr key={item.id}>
              <td><strong>{item.customerName}</strong><small>{item.customerEmail || 'Email belum tersedia'}</small></td>
              <td>{item.attractionName || item.packageName || item.eventName || (item.guideName ? `Pemandu · ${item.guideName}` : item.bookingType)}</td>
              <td>{formatDate(item.visitDate)}</td><td>{bookingAmount(item)}</td>
              <td><select value={item.paymentStatus} onChange={(event) => updatePayment(item, event.target.value)}>
                <option value="PENDING">Menunggu</option><option value="PAID">Lunas</option><option value="CANCELLED">Dibatalkan</option>
              </select></td>
            </tr>)}</tbody>
          </table>
          {!bookings.length && <p className="empty-state">Belum ada pemesanan.</p>}
        </div>
      )}
      {tab !== 'bookings' && (
        <div className="admin-content">
          <form className="admin-form form-stack" onSubmit={submit}>
            <h3>{tab === 'guides' ? 'Tambah pemandu' : `${editId ? 'Ubah' : 'Tambah'} ${tabs.find(([id]) => id === tab)?.[1].toLowerCase()}`}</h3>
            {tab === 'attractions' && <>
              <label>Nama tempat<input name="name" required /></label>
              <label>Kategori<select name="category"><option value="RUMAH_ADAT">Rumah adat</option><option value="BUDAYA">Budaya</option><option value="FASILITAS">Fasilitas</option></select></label>
              <div className="form-grid"><label>Tiket masuk<span className="official-value">Rp10.000 / orang</span><input type="hidden" name="ticketPrice" value={entryFee} /></label><label>Jam operasional<span className="official-value">{openingHours}</span><input type="hidden" name="openingHours" value={openingHours} /></label></div>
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

  async function loadCatalog() {
    try {
      const [attractions, packages, events, guides] = await Promise.all([
        api('/attractions'), api('/packages'), api('/events'), api('/guides')
      ]);
      setCatalog({ attractions, packages, events, guides });
      setCatalogError('');
    } catch (error) {
      setCatalogError(error.message);
    }
  }
  useEffect(() => { loadCatalog(); }, []);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal').forEach((element) => element.classList.add('is-visible'));
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal:not(.is-visible)').forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [catalog]);

  const upcomingEvent = useMemo(() => catalog.events.find((event) => String(event.endDate).slice(0, 10) >= today()), [catalog.events]);

  async function signedIn(session) {
    localStorage.setItem('ewisata-token', session.token);
    localStorage.setItem('ewisata-user', JSON.stringify(session.user));
    setUser(session.user);
    setAuthOpen(false);
    setNotice(`Senang bertemu, ${session.user.fullName}.`);
    if (session.user.role === 'VISITOR') setDashboard('bookings');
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
    if (!user) {
      setNotice('Masuk atau daftar dahulu untuk membuat pemesanan.');
      setAuthOpen(true);
      return;
    }
    if (user.role !== 'VISITOR') {
      setNotice('Akun pengelola tidak dapat membuat pemesanan pengunjung.');
      return;
    }
    setBooking({ type, item });
  }

  return (
    <div className="site-shell">
      <div className="announcement"><Leaf size={14} /> Destinasi budaya & alam di Belinyu, Bangka <span>—</span> <a href="#stories">Temukan kisahnya <ArrowUpRight size={13} /></a></div>
      <header className="site-header">
        <a className="brand" href="#" aria-label="Gebong Memarong beranda"><span className="brand-mark"><TreePine size={22} /></span><span>gebong<span className="brand-light">memarong</span><small>Belinyu, Bangka · Indonesia</small></span></a>
        <button className="menu-toggle icon-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Buka navigasi">{mobileMenu ? <X size={21} /> : <Menu size={21} />}</button>
        <nav className={mobileMenu ? 'nav-links nav-open' : 'nav-links'}>
          <a onClick={() => setMobileMenu(false)} href="#places">Tempat</a><a onClick={() => setMobileMenu(false)} href="#experiences">Pengalaman</a><a onClick={() => setMobileMenu(false)} href="#lodging">Penginapan</a><a onClick={() => setMobileMenu(false)} href="#activities">Kegiatan</a><a onClick={() => setMobileMenu(false)} href="#events">Agenda budaya</a><a onClick={() => setMobileMenu(false)} href="#booking">Cara booking</a>
          {user?.role === 'VISITOR' && <button className="nav-quiet" onClick={() => openDashboard('bookings')}>Perjalananku</button>}
          {user?.role === 'ADMIN' && <button className="nav-quiet" onClick={() => openDashboard('admin')}>Kelola</button>}
          {user?.role === 'GUIDE' && <button className="nav-quiet" onClick={() => openDashboard('guide')}>Ruang pemandu</button>}
          {user ? <button className="nav-account" onClick={signOut}>{user.fullName.split(' ')[0]} <span>· Keluar</span></button> : <button className="nav-account" onClick={() => setAuthOpen(true)}>Masuk <ArrowUpRight size={15} /></button>}
        </nav>
      </header>

      <main>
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
          <article><strong>7</strong><span>Rumah adat</span></article>
          <article><strong>4</strong><span>Rumah penginapan</span></article>
          <article><strong>Rp10.000</strong><span>Tiket masuk / orang</span></article>
          <article><strong>07.00 - 20.00</strong><span>Buka setiap hari · WIB</span></article>
        </section>

        {catalogError && <div className="global-error"><strong>Katalog belum dapat dimuat.</strong> {catalogError} <button onClick={loadCatalog}>Coba lagi</button></div>}
        {notice && <div className="toast"><span>{notice}</span><button aria-label="Tutup pesan" onClick={() => setNotice('')}><X size={15} /></button></div>}

        {dashboard === 'admin' && <AdminPanel catalog={catalog} onClose={() => setDashboard('')} onRefresh={loadCatalog} />}
        {dashboard === 'guide' && <GuidePanel onClose={() => setDashboard('')} />}
        {dashboard === 'bookings' && <section className="dashboard-wrap" id="dashboard">
          <div className="dashboard-top"><div><span className="eyebrow">Ruang pribadi</span><h2>Perjalananku</h2></div><button className="icon-button" onClick={() => setDashboard('')} aria-label="Tutup pemesanan"><X size={20} /></button></div>
          {bookingsError && <p className="notice error-notice">{bookingsError}</p>}
          {myBookings.length ? <div className="my-bookings">{myBookings.map((item) => <article className="my-booking" key={item.id}><span className="booking-number">#{item.id}</span><div><strong>{item.attractionName || item.packageName || item.eventName || (item.guideName ? `Pemandu · ${item.guideName}` : item.bookingType)}</strong><small>{formatDate(item.visitDate)} · {item.groupSize} peserta</small></div><div><strong>{bookingAmount(item)}</strong><small className={`status-${item.paymentStatus.toLowerCase()}`}>{item.paymentStatus === 'PAID' ? 'Lunas' : item.paymentStatus === 'CANCELLED' ? 'Dibatalkan' : 'Menunggu konfirmasi'}</small></div></article>)}</div> : !bookingsError && <p className="empty-state">Belum ada rencana perjalanan. Temukan pengalaman yang ingin kamu simpan.</p>}
        </section>}

        <section className="intro-section reveal kenali-section" id="stories">
          <div className="intro-note"><span className="eyebrow">Kenali Gebong</span><span className="leaf-doodle">✳</span></div>
          <div className="intro-text">
            <figure className="intro-photo-card"><ImagePanel src="/images/bincang-kebudayaan.jpg" alt="Bincang kebudayaan" className="intro-photo photo-crop-bincang" position="center 67%" /><figcaption>bincang-kebudayaan.jpg</figcaption></figure>
            <div className="intro-copy"><h2>Kenali Gebong Memarong.</h2><p>Gebong Memarong adalah rumah adat Suku Lum (Lom), masyarakat adat Mapur, dibangun PT Timah Tbk bersama Lembaga Adat Mapur. Arsitektur Bubung Tujuh berupa rumah panggung kayu ibul, beratap nipah, berdinding kulit kayu, dan diikat rotan tanpa paku.</p><ul className="highlight-points"><li><ShieldCheck size={17} /> Rumah diikat rotan tanpa paku</li><li><Utensils size={17} /> Makan bedulang, tradisi makan bersama</li><li><Wheat size={17} /> Nujuh Jerami, syukuran panen padi</li></ul></div>
          </div>
        </section>

        <section className="content-section reveal" id="places">
          <SectionHeading eyebrow="Jelajahi perlahan" title="Tempat yang layak dikenang." copy="Setiap sudut menyimpan cerita—temukan yang ingin kamu bawa pulang." link={{ href: '#experiences', label: 'Semua pengalaman' }} />
          <PhotoGallery photos={placePhotos} className="place-photo-gallery" onDetail={setDetail} />
          <div className="card-grid place-grid">
            {catalog.attractions.map((item, index) => <article className={`place-card reveal photo-crop-card-${index % 3}`} key={item.id}>
              <div className="card-image-wrap"><ImagePanel src={placePhotos[index % placePhotos.length].src} alt={placePhotos[index % placePhotos.length].alt} placeholder={placePhotos[index % placePhotos.length].filename} position={index % 2 ? 'center 65%' : placePhotos[index % placePhotos.length].position} className={`card-art card-art-${index % 3}`} /><span className="image-index">0{index + 1}</span><span className="category-chip">{String(item.category).replaceAll('_', ' ')}</span></div>
              <span className="catalog-photo-caption">{placePhotos[index % placePhotos.length].caption}</span>
              <div className="card-body"><div><h3>{item.name}</h3><span className="card-location"><Compass size={13} />Belinyu, Kabupaten Bangka · Indonesia</span></div><p>{item.description || 'Informasi tempat akan diperbarui.'}</p><div className="card-bottom"><span>{rupiah(entryFee)} / orang</span><button className="round-arrow" aria-label={`Pesan kunjungan ke ${item.name}`} onClick={() => startBooking('VISIT', item)}><ArrowUpRight size={18} /></button></div><button className="photo-detail-button" type="button" onClick={() => setDetail({ title: item.name, category: String(item.category).replaceAll('_', ' '), description: item.description || 'Informasi tempat akan diperbarui.' })}>Lihat detail<ArrowRight size={15} /></button></div>
            </article>)}
          </div>
          {!catalogError && !catalog.attractions.length && <p className="empty-state">Informasi tempat wisata akan segera hadir.</p>}
        </section>

        <section className="experience-band reveal" id="experiences">
          <div className="experience-intro"><span className="eyebrow">Rancang hari yang bermakna</span><h2>Lebih dari melihat.<br /><em>Rasakan ceritanya.</em></h2><p>Pilih perjalanan yang sesuai ritmemu. Bersama pemandu lokal, langkah kecil bisa membuka banyak cerita.</p><div className="experience-marks"><span><Leaf size={18} /></span><span>Pelan-pelan, lebih dekat</span></div><PhotoGallery photos={experiencePhotos} className="experience-photo-gallery" onDetail={setDetail} /></div>
          <div className="experience-options">
            <div className="experience-option"><span className="experience-icon"><Compass size={21} /></span><div><span className="eyebrow">01 — BERSAMA WARGA LOKAL</span><h3>Temani langkahmu.</h3><p>Pemandu lokal berbagi kisah dan menunjukkan sudut yang mungkin terlewat.</p><div className="guide-list">{catalog.guides.map((guide) => <div className="guide-row" key={guide.id}><span className="guide-avatar">{guide.name.charAt(0)}</span><span><strong>{guide.name}</strong><small>{guide.specialization || 'Pemandu lokal'}</small></span><span className="guide-price">Hubungi pengelola</span><button className="round-arrow" onClick={() => startBooking('GUIDE', guide)} aria-label={`Pesan pemandu ${guide.name}`}><ArrowUpRight size={17} /></button></div>)}</div></div></div>
            <div className="experience-divider" />
            <div className="experience-option"><span className="experience-icon"><TreePine size={21} /></span><div><span className="eyebrow">02 — PILIHAN YANG SUDAH DIRANGKAI</span><h3>Jelajah lebih utuh.</h3><p>Paket perjalanan yang merangkai tempat, waktu, dan pengalaman jadi satu.</p><div className="package-list">{catalog.packages.map((item) => <article className="package-row" key={item.id}><div><strong>{item.name}</strong><small>{item.durationDays} hari · {item.attractions?.length || 0} tempat</small></div><span>Hubungi pengelola</span><button className="round-arrow" onClick={() => startBooking('PACKAGE', item)} aria-label={`Pesan paket ${item.name}`}><ArrowUpRight size={17} /></button></article>)}</div></div>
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
            <WhatsAppLink className="button button-dark" message="Halo, saya ingin booking penginapan di Gebong Memarong untuk tanggal [tanggal]. Jumlah orang: [jumlah orang]. Kebutuhan: penginapan.">
              Booking via WhatsApp <MessageCircle size={17} />
            </WhatsAppLink>
          </div>
          <figure className="lodging-photo"><ImagePanel src="/images/pengalaman-menginap.jpg" alt="Pengalaman menginap di rumah adat" position="center 50%" /><figcaption>Pengalaman menginap</figcaption></figure>
        </section>

        <section className="activities-section reveal" id="activities">
          <SectionHeading eyebrow="Pengalaman di kampung" title="Kegiatan untuk mengenal kehidupan Mapur." copy="Pilih kegiatan dan reservasi terlebih dahulu bersama pengelola." />
          <div className="activity-grid">
            {activityCards.map((item) => <article className="activity-card" key={item.title}>
              <div className="activity-photo"><ImagePanel src={item.src} alt={item.alt} /><span className="photo-card-badge">{item.category}</span></div>
              <div className="activity-card-body"><h3>{item.title}</h3><p>{item.description}</p><button className="photo-detail-button" type="button" onClick={() => setDetail({ title: item.title, category: item.category, description: item.description })}>Lihat detail<ArrowRight size={15} /></button></div>
            </article>)}
          </div>
        </section>

        <section className="event-section reveal" id="events">
          <div className="event-art"><span className="event-kicker"><Flower2 size={15} /> KALENDER KEHIDUPAN LOKAL</span><PhotoGallery photos={eventPhotos} className="event-photo-gallery timeline-gallery" onDetail={setDetail} /><div className="event-art-caption"><span>Tradisi tumbuh saat dirayakan bersama.</span><span>— Catatan perjalanan</span></div></div>
          <div className="event-copy"><span className="eyebrow">Agenda budaya</span><h2>Rayakan cerita<br /><em>yang terus hidup.</em></h2><p>Jadwal kegiatan mengikuti kesepakatan adat dan reservasi.</p>
            <div className="agenda-timeline">
              {culturalAgenda.map((item) => <article className="agenda-item" key={item.title}>
                <ImagePanel src={item.src} alt={item.alt} position="center 52%" />
                <div className="agenda-item-copy"><span className="agenda-timing"><CalendarDays size={14} />{item.timing}</span><h3>{item.title}</h3><p>{item.description}</p>
                  {item.price ? <strong className="agenda-price">{rupiah(item.price)} / orang</strong> : null}
                  <WhatsAppLink className="text-link" message={`Halo, saya ingin bertanya dan reservasi untuk ${item.title} di Gebong Memarong. Tanggal: [tanggal]. Jumlah orang: [jumlah orang].`}>Tanya / reservasi <ArrowRight size={15} /></WhatsAppLink>
                </div>
              </article>)}
            </div>
            {upcomingEvent && <article className="event-feature"><span className="event-date"><CalendarDays size={16} />{formatDate(upcomingEvent.startDate)}{String(upcomingEvent.endDate).slice(0, 10) !== String(upcomingEvent.startDate).slice(0, 10) ? ` – ${formatDate(upcomingEvent.endDate)}` : ''}</span><h3>{upcomingEvent.name}</h3><p>{upcomingEvent.description || 'Jadwal menyesuaikan, hubungi pengelola.'}</p><div className="event-feature-bottom"><span>Hubungi pengelola</span><button className="button button-outline" onClick={() => startBooking('EVENT', upcomingEvent)}>Lihat acara <ArrowRight size={16} /></button></div></article>}
            {catalog.events.length > 1 && <div className="event-list">{catalog.events.filter((event) => event.id !== upcomingEvent?.id).map((event) => <article key={event.id}><span>{formatDate(event.startDate)}</span><strong>{event.name}</strong><button className="round-arrow" onClick={() => startBooking('EVENT', event)} aria-label={`Pesan ${event.name}`}><ArrowUpRight size={16} /></button></article>)}</div>}
          </div>
        </section>

        <section className="booking-section reveal" id="booking">
          <div className="booking-intro"><span className="eyebrow">Reservasi dan informasi</span><h2>Cara booking.</h2><p>Sebutkan tanggal, jumlah orang, dan kebutuhan: menginap, makan bedulang, atau kegiatan.</p></div>
          <ol className="booking-steps">
            <li><span>01</span><div><strong>Hubungi pengelola</strong><p>Pilih WhatsApp atau DM Instagram @gebongmemarong.</p></div></li>
            <li><span>02</span><div><strong>Sampaikan rencana</strong><p>Sebutkan tanggal dan jumlah orang serta kebutuhanmu.</p></div></li>
            <li><span>03</span><div><strong>Tunggu konfirmasi</strong><p>Pengelola akan mengonfirmasi reservasi.</p></div></li>
          </ol>
          <div className="booking-contact-actions">
            <WhatsAppLink className="button button-dark" message="Halo, saya ingin booking di Gebong Memarong. Tanggal: [tanggal]. Jumlah orang: [jumlah orang]. Kebutuhan: [menginap, makan bedulang, atau kegiatan]."><MessageCircle size={17} /> Hubungi via WhatsApp</WhatsAppLink>
            <InstagramLink className="button button-outline"><Instagram size={17} /> DM @gebongmemarong</InstagramLink>
          </div>
        </section>

        <section className="gallery-section reveal" id="gallery">
          <SectionHeading eyebrow="Momen di Gebong Memarong" title="Galeri suasana." copy="Foto-foto kampung, alam, budaya, dan pengalaman." />
          <PhotoMosaic />
        </section>

        <section className="visit-info-section reveal" id="visit-info">
          <div className="visit-info-card">
            <div><span className="eyebrow">Rencanakan kunjungan</span><h2>Info kunjungan</h2><p className="visit-hours">{openingHours}</p><p className="visit-ticket">Tiket masuk <strong>Rp10.000 / orang</strong></p></div>
            <div className="visit-details">
              <p><strong>Alamat</strong><span>{officialAddress}</span></p>
              <p><strong>Cara menuju</strong><span>Hubungi pengelola untuk arahan perjalanan.</span></p>
              <div className="visit-rules"><strong>Aturan dan etika berkunjung</strong><ul>
                <li>Reservasi terlebih dahulu untuk menginap, makan bedulang, atau kegiatan budaya.</li>
                <li>Berpakaian sopan dan jaga tutur kata.</li>
                <li>Minta izin sebelum memotret warga atau benda koleksi museum.</li>
                <li>Jangan merusak bangunan, membuang sampah sembarangan, atau menyalakan api di luar area tungku.</li>
              </ul></div>
              <a className="button button-warm" href={contactConfig.mapsUrl} target="_blank" rel="noreferrer">Buka di Google Maps<MapPin size={16} /></a>
            </div>
            <iframe className="visit-map" src={mapEmbedUrl} title="Peta Kampung Adat Gebong Memarong" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
        </section>

        <section className="closing-cta reveal"><div className="cta-leaf cta-leaf-one" /><div className="cta-leaf cta-leaf-two" /><span className="eyebrow">Perjalanan dimulai dari rasa ingin tahu</span><h2>Ambil jeda.<br /><em>Temukan yang berarti.</em></h2><WhatsAppLink className="button button-light" message="Halo, saya ingin booking di Gebong Memarong. Tanggal: [tanggal]. Jumlah orang: [jumlah orang]. Kebutuhan: [menginap, makan bedulang, atau kegiatan].">Mulai booking <MessageCircle size={17} /></WhatsAppLink><span className="cta-foot">Gebong Memarong · Belinyu, Bangka</span></section>
      </main>
      <footer className="site-footer">
        <a className="brand" href="#"><span className="brand-mark"><TreePine size={22} /></span><span>gebong<span className="brand-light">memarong</span><small>Belinyu, Kabupaten Bangka</small></span></a>
        <p>{officialAddress}</p>
        <div className="footer-links"><a href="#places">Jelajahi</a><a href="#experiences">Pengalaman</a><a href="#events">Agenda</a></div>
        <div className="footer-hours"><strong>Jam buka</strong><span>Setiap hari · 07.00 - 20.00 WIB</span></div>
        <div className="footer-contact"><InstagramLink><Instagram size={16} /> @gebongmemarong</InstagramLink><WhatsAppLink message="Halo, saya ingin booking di Gebong Memarong. Tanggal: [tanggal]. Jumlah orang: [jumlah orang]. Kebutuhan: [menginap, makan bedulang, atau kegiatan]."><MessageCircle size={16} /> WhatsApp pengelola</WhatsAppLink></div>
        <div className="photo-credit"><strong>Kredit foto</strong><span>Foto udara kampung: Marisa World (Google Maps)</span></div>
        <span className="copyright">© 2026 Gebong Memarong</span>
      </footer>

      {authOpen && <AuthDialog onClose={() => setAuthOpen(false)} onSignedIn={signedIn} />}
      {detail && <DetailDialog item={detail} onClose={() => setDetail(null)} />}
      {booking && <BookingDialog selection={booking} user={user} onClose={() => { setBooking(null); if (user?.role === 'VISITOR') loadMyBookings(); }} onComplete={() => { setNotice('Pemesanan berhasil dikirim.'); }} />}
      <WhatsAppLink className="floating-booking" message="Halo, saya ingin booking di Gebong Memarong. Tanggal: [tanggal]. Jumlah orang: [jumlah orang]. Kebutuhan: [menginap, makan bedulang, atau kegiatan]."><MessageCircle size={19} /><span>Booking</span></WhatsAppLink>
    </div>
  );
}
