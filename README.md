# GSU Absensi

Dashboard absensi karyawan berbasis React + Vite dengan input manual dan penyimpanan lokal browser (`localStorage`).

## Menjalankan aplikasi

Pastikan perintah dijalankan dari **root folder proyek** (tempat `package.json` berada), bukan dari folder pengguna (`C:\Users\romero`):

```powershell
cd "C:\Users\romero\OneDrive\Dokumen\GSUABSEN'"
npm install
npm run dev
```

Setelah dijalankan, buka alamat lokal yang ditampilkan Vite di terminal (biasanya `http://localhost:5173/`). Biarkan terminal tetap berjalan selama aplikasi digunakan.

Alternatif di VS Code: jalankan task **Start GSU Dashboard** melalui menu **Terminal → Run Task...** (otomatis menggunakan `${workspaceFolder}` sebagai working directory).

> **Penting:** Jangan membuka `index.html` menggunakan ekstensi **Live Server** atau lewat `file://`. Entri aplikasi mengimpor JSX dari `src/main.jsx`; server Vite (`npm run dev`) diperlukan untuk memproses JSX dan modul React sebelum browser merender halaman.

Untuk membuat build produksi:

```powershell
npm run build
```

## Fitur & alur kerja saat ini

- **Mulai dari data kosong:** Semua angka, ringkasan, tab, daftar karyawan, absensi, pengajuan cuti/izin, dan tugas onboarding dimulai dari `0` / kosong.
- **Input manual:**
  - **Tambah & Edit Karyawan** dari halaman **Karyawan** dan **Profil Karyawan** (sisa cuti awal bernilai `0` sampai jatah cuti diisi manual).
  - **Catat Absensi** dari **Dashboard** maupun **Profil Karyawan** (pilih karyawan, tanggal, waktu, dan status absensi).
  - **Ajukan Cuti / Izin Sakit** melalui tombol **Ajukan Cuti** dan form pop-up.
  - **Persetujuan HR** untuk meninjau, menyetujui, atau menolak pengajuan.
- **Penyimpanan lokal:** Seluruh data disimpan di `localStorage` browser melalui service terpisah (`src/services/attendanceService.js`) agar mudah diganti dengan API di kemudian hari.

## Keterbatasan saat ini

- Belum ada backend, autentikasi, atau sinkronisasi cloud. Data hanya tersimpan secara lokal pada browser dan perangkat yang digunakan saat ini.
