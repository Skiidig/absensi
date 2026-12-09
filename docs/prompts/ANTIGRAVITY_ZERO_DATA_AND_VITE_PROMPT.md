# Prompt Antigravity — Data Kosong dan Menjalankan Dashboard

Gunakan prompt ini sebagai tindak lanjut pada proyek dashboard absensi yang sudah ada. **Pertahankan UI dan desain yang telah dibuat**; fokus pada data awal yang kosong, input data manual, dan cara menjalankan aplikasi.

## 1. Mulai dari data kosong

- Hapus data karyawan, absensi, cuti/izin, event, dan tugas onboarding contoh dari state awal.
- Semua kartu angka, ringkasan, hitungan tab, dan statistik harus mulai dari **0**.
- Tabel dan daftar mulai kosong. Tampilkan empty state yang jelas, misalnya “Belum ada karyawan” atau “Belum ada pengajuan”, tanpa nama atau transaksi fiktif.
- Jangan mengisi nilai demo tersembunyi saat halaman dibuka atau saat data di-refresh.
- Sisa cuti untuk karyawan baru bernilai 0 sampai diisi secara manual.

## 2. Sediakan input manual

- Pertahankan alur dan desain halaman yang sudah ada. Tambahkan kontrol yang diperlukan agar data benar-benar dapat diisi dari UI:
  - Tombol **Tambah Karyawan** membuka formulir untuk menambah dan mengedit profil.
  - Sediakan tindakan **Catat Absensi** untuk memilih karyawan, tanggal, waktu, dan status absensi.
  - Pengajuan cuti/izin tetap dibuat melalui tombol **Ajukan Cuti** dan pop-up yang sudah disepakati.
  - Manajer tetap dapat meninjau, menyetujui, atau menolak pengajuan.
- Setelah data dimasukkan atau diubah, perbarui matriks, ringkasan, profil karyawan, dan angka tab secara otomatis.
- Validasi field wajib dan tampilkan pesan kesalahan di dekat field terkait.
- Simpan data yang dimasukkan ke `localStorage` agar tetap ada setelah refresh. Pisahkan akses penyimpanan ke service agar nanti dapat diganti dengan API.
- Beri label yang jelas bahwa penyimpanan saat ini hanya lokal pada browser dan belum tersinkron ke pengguna/perangkat lain.

## 3. Perbaiki cara menjalankan aplikasi

Proyek ini menggunakan React + Vite. Jangan membuka `index.html` dengan ekstensi Live Server: Live Server tidak memproses JSX pada `src/main.jsx`.

Pada tangkapan layar terakhir, PowerShell berada di `C:\Users\romero`, sehingga `npm` mencari `package.json` di direktori yang salah. `package.json` berada di folder proyek. Perbaiki petunjuk dan alur start agar perintah dijalankan dari root proyek:

```powershell
cd "C:\Users\romero\OneDrive\Dokumen\GSUABSEN'"
npm run dev
```

- Perbarui README agar menyebutkan langkah tersebut dan alamat lokal yang dicetak Vite.
- Jika tidak bertentangan dengan struktur proyek, tambahkan task VS Code **Start GSU Dashboard** yang menjalankan `npm run dev` dengan working directory root proyek (`${workspaceFolder}`).
- Pertahankan `npm run dev` sebagai development server. Jangan menyebut ekstensi Live Server sebagai cara menjalankan aplikasi React/Vite.
- Jangan mengubah framework atau menulis ulang aplikasi hanya untuk menyembunyikan masalah direktori kerja.

## Kriteria selesai

- Pada pemasangan baru, daftar karyawan dan pengajuan kosong, dan semua angka mulai dari 0.
- Pengguna dapat menambah karyawan dan mencatat absensi secara manual; tampilan terkait ikut terbarui.
- Pengajuan cuti/izin dan keputusan HR tetap berfungsi serta tersimpan setelah halaman di-refresh.
- Data demo tidak muncul kembali setelah data dihapus atau halaman dimuat ulang.
- README dan task start (jika dibuat) mengarahkan ke Vite dari root proyek, bukan Live Server.
- Sebutkan file yang diubah dan keterbatasan penyimpanan lokal. Jangan mengklaim ada backend atau sinkronisasi cloud.
