# GSU Absensi

Aplikasi manajemen absensi karyawan berbasis **React 19 + Vite 6 + Supabase** (Auth, PostgreSQL + RLS, Realtime) dengan halaman scan QR kantor (`/absen`), validasi GPS Geofencing, penguncian perangkat (Device Binding), pengajuan & persetujuan cuti/izin, serta ekspor laporan `.xls`.

> **Untuk developer & AI coding agent:** Baca [`AGENTS.md`](./AGENTS.md) terlebih dahulu untuk peta arsitektur, aturan shift, aturan keamanan, dan keputusan UI/UX yang berlaku di proyek ini.

---

## Fitur Utama

- **Dashboard Berbasis Peran (`/`):**
  - **Manajer / HR (`role: 'manager'`):** Rekap kehadiran seluruh karyawan, pencatatan absensi manual, manajemen direktori karyawan, persetujuan cuti/izin & izin ganti perangkat, pengaturan koordinat GPS & radius per kantor, serta ekspor laporan `.xls`.
  - **Karyawan (`role: 'employee'`):** Ringkasan kehadiran pribadi, status cuti & izin, pengajuan cuti/izin sakit, serta aktivitas harian.
- **Absensi QR per Kantor (`/absen?office=<id>`):**
  - Mendukung 6 kantor resmi: `tanah-lot-1`, `tanah-lot-2`, `sanur`, `tanjung-benoa`, `ks-square`, dan `semat`.
  - Jendela Check-in otomatis dibuka 1 jam sebelum mulai shift dan dikunci 1 jam setelah mulai shift.
  - Check-out dibuka 20 menit sebelum jam selesai shift hingga pukul `23:59`.
- **Keamanan Berlapis:**
  - **GPS Geofencing** per kantor (konfigurasi Latitude, Longitude, dan Radius meter melalui menu Persetujuan → Lokasi Kantor).
  - **Device Binding** (mencegah titip absen; perangkat baru memerlukan persetujuan Manajer/HR).
- **Sinkronisasi Realtime:** Perubahan data karyawan, absensi, cuti/izin, dan izin perangkat disinkronkan secara otomatis via Supabase Realtime.

---

## Prasyarat

- **Node.js** versi `20 LTS` atau lebih baru
- **npm** dan **Git**
- Akun & proyek **Supabase** (untuk database, Auth, dan Edge Function)

---

## Cara Setup di Laptop / Perangkat Baru

1. **Clone repositori & masuk ke folder proyek:**
   ```bash
   git clone <URL_REPO_GITHUB>
   cd GSUABSEN
   npm install
   ```

2. **Siapkan file environment (`.env.local`):**
   - Salin `.env.example` menjadi `.env.local`:
     ```powershell
     Copy-Item .env.example .env.local
     ```
   - Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY` dari **Project Settings → API** di Dashboard Supabase.
   - Jangan pernah meng-commit `.env.local` ke Git.

3. **Siapkan Database Supabase:**
   - **Untuk proyek Supabase baru:** buka **SQL Editor**, lalu jalankan seluruh isi [`supabase/schema.sql`](./supabase/schema.sql).
   - **Untuk proyek Supabase yang sudah berjalan:** jalankan file migrasi yang belum diterapkan di folder [`supabase/migrations/`](./supabase/migrations) sesuai urutan tanggal. Untuk hardening keamanan, urutannya: `20261217_security_hardening_p0.sql` lalu `20261218_transactions_p1.sql`.
   - Tambahkan akun Manajer/HR dan profil awal mengikuti panduan di [`docs/SUPABASE_SETUP.md`](./docs/SUPABASE_SETUP.md) dan [`docs/PANDUAN_TAMBAH_AKUN_DAN_ROLE.md`](./docs/PANDUAN_TAMBAH_AKUN_DAN_ROLE.md).

   > **Wajib setelah hardening:**
   > 1. Isi **koordinat & radius keenam cabang** melalui menu **Persetujuan HR → Lokasi Kantor**. Geofence bersifat *fail-closed*: sebelum koordinat/radius diisi, check-in/check-out QR akan ditolak.
   > 2. Set secret **`ALLOWED_ORIGINS`** di Supabase Edge Function `create-employee-account` (daftar origin dipisah koma, contoh `https://domain-produksi.vercel.app,http://localhost:5173`), lalu **redeploy** function tersebut. Tanpa secret ini seluruh request ke Edge Function ditolak (403).

4. **Jalankan server pengembangan lokal:**
   ```bash
   npm run dev
   ```
   Buka alamat lokal yang muncul di terminal (umumnya `http://localhost:5173/`). Untuk menguji halaman QR secara lokal, akses misalnya `http://localhost:5173/absen?office=tanah-lot-1`.

5. **Build produksi:**
   ```bash
   npm run build
   ```
   Untuk pratinjau hasil build di lokal, jalankan `npm run preview`.

> **Di VS Code:** Anda juga dapat menjalankan task melalui **Terminal → Run Task...** (`Start GSU Dashboard`, `Build GSU Dashboard`, atau `Preview GSU Dashboard`) yang sudah dikonfigurasi di [`.vscode/tasks.json`](./.vscode/tasks.json).

---

## Deploy ke Vercel

Proyek ini sudah dilengkapi [`vercel.json`](./vercel.json) untuk SPA rewrite (`/absen` dan route lainnya ke `/index.html`).

1. Hubungkan repositori ke Vercel (Framework Preset: **Vite**).
2. Tambahkan environment variable `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY` di **Project Settings → Environment Variables** di Vercel.
3. Panduan lengkap deployment tersedia di [`docs/PANDUAN_DEPLOY_VERCEL.md`](./docs/PANDUAN_DEPLOY_VERCEL.md).

---

## Dokumentasi Terkait

- [`AGENTS.md`](./AGENTS.md) — Panduan arsitektur, aturan bisnis, dan konteks pengembangan untuk agent & developer
- [`docs/SUPABASE_SETUP.md`](./docs/SUPABASE_SETUP.md) — Setup Supabase Auth, database, & profil awal
- [`docs/PANDUAN_TAMBAH_AKUN_DAN_ROLE.md`](./docs/PANDUAN_TAMBAH_AKUN_DAN_ROLE.md) — Manajemen akun HR & karyawan
- [`docs/ROLE_BASED_DASHBOARD_FLOW.md`](./docs/ROLE_BASED_DASHBOARD_FLOW.md) — Alur akses berdasarkan peran
- [`docs/PANDUAN_DEPLOY_VERCEL.md`](./docs/PANDUAN_DEPLOY_VERCEL.md) — Panduan deploy ke Vercel
