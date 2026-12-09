# Panduan Setup Database Supabase — GSU Absensi

Ikuti langkah berikut untuk menjalankan sistem **GSU Absensi** secara nyata dengan Supabase (Database PostgreSQL, Auth, RLS, dan Realtime).

## 1. Jalankan Skema SQL & Seed Kantor

1. Buka [Supabase Dashboard](https://supabase.com/dashboard) dan pilih proyekmu.
2. Masuk ke menu **SQL Editor** → **New query**.
3. Salin seluruh isi file [`supabase/schema.sql`](../supabase/schema.sql) lalu klik **Run**.
4. Pastikan eksekusi berhasil tanpa error. Skrip ini otomatis membuat:
   - 6 tabel utama: `offices`, `office_shifts`, `employees`, `user_profiles`, `attendance_records`, dan `leave_requests`.
   - Seed 6 kantor resmi dan jadwal shift sesuai [ABSENSI_CHECKIN_CHECKOUT.md](./ABSENSI_CHECKIN_CHECKOUT.md).
   - Kebijakan keamanan **Row Level Security (RLS)** dan publikasi **Realtime**.

## 2. Buat Akun Login Pertama (Manajer/HR & Karyawan)

1. Buka **Authentication** → **Users** → **Add user** → **Create new user**.
2. Buat akun pertama untuk Manajer/HR (misalnya `hr@gsu.id`), lalu salin **User UID** yang dihasilkan.
3. Kembali ke **SQL Editor** dan jalankan query berikut untuk memberi peran `manager`:
   ```sql
   insert into public.user_profiles (user_id, role, display_name)
   values ('TEMPEL_USER_UID_HR', 'manager', 'Admin HR')
   on conflict (user_id) do update
   set role = 'manager', display_name = excluded.display_name;
   ```
4. Setelah login sebagai **Manajer/HR**, tambahkan data karyawan di menu **Karyawan** → **Tambah Karyawan** (atau **Persetujuan HR** → **+ Tambah Karyawan**).
5. Untuk membuat akun login milik seorang **Karyawan**:
   - Buat user di **Authentication** → **Users** untuk karyawan tersebut dan salin **User UID**-nya.
   - Ambil `id` karyawan dari tabel `public.employees`, lalu hubungkan lewat **SQL Editor**:
     ```sql
     insert into public.user_profiles (user_id, role, employee_id, display_name)
     values ('TEMPEL_USER_UID_KARYAWAN', 'employee', 'TEMPEL_ID_EMPLOYEE', 'Nama Karyawan')
     on conflict (user_id) do update
     set role = 'employee',
         employee_id = excluded.employee_id,
         display_name = excluded.display_name;
     ```

## 3. Isi `.env.local` & Jalankan Aplikasi

1. Di root folder proyek (`C:\Users\romero\OneDrive\Dokumen\GSUABSEN'`), buat file `.env.local` (gunakan `.env.example` sebagai acuan):
   ```env
   VITE_SUPABASE_URL=https://PROJECT_REF_KAMU.supabase.co
   VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY=PUBLISHABLE_OR_ANON_KEY_KAMU
   ```
   > **Penting:** Gunakan **Publishable / Anon Key**, jangan pernah menaruh `service_role` key di file `.env.local` frontend.
2. Jalankan Vite dari root folder proyek (gunakan `--host` bila ingin diakses dari HP pada Wi-Fi yang sama):
   ```powershell
   cd "C:\Users\romero\OneDrive\Dokumen\GSUABSEN'"
   npm run dev -- --host
   ```

## 4. Daftar URL QR 6 Kantor Resmi

Gunakan URL berikut saat mencetak atau membuat QR code masing-masing kantor (ganti host sesuai IP/domain aktif):

- **Tanah Lot 1**: `/absen?kantor=tanah-lot-1`
- **Tanah Lot 2**: `/absen?kantor=tanah-lot-2`
- **Sanur**: `/absen?kantor=sanur`
- **Tanjung Benoa**: `/absen?kantor=tanjung-benoa`
- **KS Square**: `/absen?kantor=ks-square`
- **Semat**: `/absen?kantor=semat`
