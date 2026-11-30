# E-Wisata Gebong Memarong

Aplikasi wisata dengan dua aplikasi terpisah: React + Tailwind CSS untuk web, dan Express + MySQL untuk API.

## Cara menjalankan

1. Buka Laragon, lalu jalankan **MySQL**.
2. Siapkan konfigurasi API sekali di `api/.env` (salin dari `.env.example` jika belum ada). Pengaturan lokal bawaan memakai MySQL `127.0.0.1:3306`, user `root`, password kosong, dan database `ewisata_gebong_memarong`. Isi `JWT_SECRET` dengan nilai acak minimal 32 karakter.
3. Di terminal pertama:

   ```powershell
   cd C:\laragon\www\e-wisata-gebong-main\e-wisata-gebong-main\api
   npm install
   npm run db:setup
   npm run dev
   ```

   `db:setup` membuat database bila belum ada, mengimpor `initial.sql` hanya saat database belum memiliki tabel, menerapkan `upgrade.sql` dan `admin.sql`, lalu mengisi data resmi dari `official-info.sql`. Upgrade dan seed dapat dijalankan ulang; akun, pengaturan, dan pemesanan yang sudah ada tidak diimpor ulang atau dihapus.

4. Di terminal kedua:

   ```powershell
   cd C:\laragon\www\e-wisata-gebong-main\e-wisata-gebong-main\web-app
   npm install
   npm run dev
   ```

   API berjalan di `http://localhost:4000` dan web di `http://localhost:5173`. Status API dapat dicek di `http://localhost:4000/api/health`.

Untuk membuat admin pertama, isi `ADMIN_NAME`, `ADMIN_EMAIL`, dan `ADMIN_PASSWORD` (minimal 8 karakter) di `api/.env`, lalu jalankan `npm run create-admin` dari folder `api`. Pendaftar dari web otomatis menjadi pengunjung. Bila API memakai alamat berbeda, sesuaikan `VITE_API_URL` di `web-app/.env` dan `WEB_ORIGIN` di `api/.env`.

## Fitur

- Pengunjung: katalog tempat, paket, dan agenda budaya; pendaftaran/login; pemesanan kunjungan, paket, event, atau pemandu; status pemesanan.
- Admin: kelola konten Tempat/Pengalaman/Agenda, pengaturan situs, dan peran akun; unggah foto JPG/PNG/WebP hingga 3 MB. File foto tersimpan di `api/uploads`. Kelola juga layanan dan harga, ketersediaan penginapan, pemandu, serta pesanan.
- Pemandu: kelola spesialisasi/tarif dan ketersediaan per tanggal; lihat pemesanan yang ditugaskan.
- Pembayaran online/payment gateway tidak termasuk. Foto dan informasi katalog awal menggunakan berkas lokal dan seed data resmi.

Setiap aplikasi dijalankan secara independen pada terminalnya sendiri. Jangan commit file `.env` atau kredensial.
