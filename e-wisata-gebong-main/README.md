# E-Wisata Gebong Memarong

Aplikasi wisata dengan dua aplikasi terpisah: React + Tailwind CSS untuk web, dan Express + MySQL untuk API.

## Database

Dump awal disimpan di `api/sql/initial.sql`. Impor dump tersebut ke MySQL database `ewisata_gebong_memarong`, lalu jalankan `api/sql/upgrade.sql` **satu kali** pada database yang sama. Setelah itu jalankan `api/sql/official-info.sql` untuk menyamakan tiket masuk, alamat, jam buka, mengosongkan harga kategori yang belum ditetapkan, dan menghapus nilai waktu ketersediaan pemandu yang belum dikonfirmasi sebagai default. Skrip informasi resmi ini juga dapat dijalankan ulang jika perlu menyelaraskan data.

Skema dump awal dapat menjadi dasar direktori wisata dan pemesanan kunjungan/pemandu. Namun, belum ada struktur untuk paket dan event, konten deskriptif/foto, kredensial login, dan ketersediaan pemandu per tanggal. Pengguna lama di dump juga tidak memiliki email atau kata sandi; mereka tidak dapat masuk sampai akun ber-email dibuat. Admin dapat mengaktifkan akses pemandu yang sudah ada dari dashboard; pendaftar baru otomatis menjadi pengunjung.

## Persiapan API

Buka terminal pertama di `api/`:

```powershell
cd C:\laragon\www\e-wisata-gebong\api
npm install
Copy-Item .env.example .env
```

Isi pengaturan MySQL di `api/.env`, kemudian buat nilai rahasia JWT acak minimal 32 karakter. Contoh PowerShell:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Salin hasilnya ke `JWT_SECRET`. Buat admin pertama dengan menambahkan `ADMIN_NAME`, `ADMIN_EMAIL`, dan `ADMIN_PASSWORD` (minimal 8 karakter) ke `.env`, lalu jalankan:

```powershell
npm run create-admin
npm run dev
```

API berjalan di `http://localhost:4000`. Pemeriksaan koneksi tersedia di `http://localhost:4000/api/health`.

## Persiapan web

Buka terminal kedua di `web-app/`:

```powershell
cd C:\laragon\www\e-wisata-gebong\web-app
npm install
Copy-Item .env.example .env
npm run dev
```

Web berjalan di `http://localhost:5173`. Bila API memakai origin/port yang berbeda, perbarui `VITE_API_URL` pada `web-app/.env` dan `WEB_ORIGIN` pada `api/.env`.

## Fitur

- Pengunjung: katalog tempat, paket, dan agenda budaya; pendaftaran/login; pemesanan kunjungan, paket, event, atau pemandu; status pemesanan.
- Admin: kelola tempat, paket, event, dan akun pemandu; tinjau pemesanan serta konfirmasi pembayaran secara manual.
- Pemandu: kelola spesialisasi/tarif dan ketersediaan per tanggal; lihat pemesanan yang ditugaskan.
- Pembayaran online/payment gateway tidak termasuk. Ilustrasi alam pada halaman depan bersifat dekoratif; tambahkan foto dan informasi faktual melalui pengelolaan katalog.

Setiap aplikasi dijalankan secara independen pada terminalnya sendiri. Jangan commit file `.env` atau kredensial.
