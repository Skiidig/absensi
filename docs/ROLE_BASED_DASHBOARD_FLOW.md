# Alur Dashboard Berdasarkan Jenis Akun

Dokumen ini merangkum hasil diskusi tentang perbedaan tampilan akun Manajer/HR dan akun Karyawan. Ini adalah catatan rancangan, bukan implementasi autentikasi atau database.

## Tujuan

Saat pengguna login, aplikasi menampilkan navigasi dan dashboard sesuai peran akun. Manajer/HR mempertahankan tampilan pengelolaan yang sekarang. Karyawan mendapat dashboard untuk penggunaan pribadi, dengan beberapa bagian rekap tim tetap terlihat sesuai kesepakatan.

## Peran akun

- **Manajer/HR**: peran ditetapkan oleh pihak yang mengelola akun. Manajer/HR dapat menggunakan tampilan pengelolaan karyawan dan persetujuan.
- **Karyawan**: akun dihubungkan dengan profil karyawan yang sesuai. Karyawan tidak memilih perannya sendiri pada halaman login.

## Alur setelah login

1. Pengguna memasukkan kredensial pada halaman login.
2. Sistem memeriksa akun dan membaca peran akun.
3. Sistem menampilkan navigasi serta dashboard sesuai peran tersebut.
4. Untuk akun Karyawan, akun harus terhubung ke ID/profil karyawan agar bagian personal menggunakan data orang yang benar.

## Tampilan akun Manajer/HR

- Tidak ada perubahan dari tampilan pengelolaan yang sedang digunakan.
- Navigasi: **Dashboard**, **Karyawan**, dan **Persetujuan HR**.
- Dashboard dan daftar menampilkan data tim sesuai fungsi yang sudah ada.
- Aktivitas karyawan menampilkan catatan check-in/check-out seluruh karyawan.

## Tampilan akun Karyawan

### Navigasi

- Tampilkan **Dashboard** dan **Profil Saya**.
- Jangan tampilkan navigasi **Karyawan** atau **Persetujuan HR**.
- **Profil Saya** membuka profil dan riwayat milik karyawan yang sedang login.

### Dashboard

- Buat komponen UI Dashboard karyawan tersendiri karena susunan kontennya berbeda dari Dashboard Manajer/HR.
- Dashboard tetap menjadi halaman Dashboard dalam aplikasi; tidak perlu URL atau item navigasi Dashboard kedua. Setelah login, aplikasi memilih komponen dashboard berdasarkan peran akun.
- **Planned Absences** tetap menampilkan seluruh karyawan, sama seperti pada akun Manajer/HR.
- Kartu ringkasan **Sudah Absen** dan **Belum Absen** juga tetap menampilkan rekap seluruh karyawan, tanpa perubahan.
- **Future Events** hanya menampilkan pengajuan cuti/izin milik karyawan yang sedang login.
- **Aktivitas Karyawan** hanya menampilkan waktu check-in dan check-out milik karyawan yang sedang login.
- Pertahankan bagian dan alur **Ajukan Cuti** seperti yang sudah ada.

### Tombol dan absensi

- Sembunyikan tombol dashboard **Catat Absensi**, **Buka Direktori Karyawan**, dan **Tinjau Pengajuan** untuk akun Karyawan.
- Check-in dan check-out karyawan dilakukan melalui scan QR kantor saja.
- Bagian QR/check-in/check-out menggunakan halaman absensi `/absen` sesuai rancangan terpisah.

## Batasan dan catatan keamanan

- Pada tahap demo saat ini, halaman login belum memverifikasi akun sungguhan. Perbedaan peran dapat disimulasikan untuk melihat UI.
- Penyimpanan lokal browser tidak memberikan autentikasi atau pembatasan akses yang aman. Pada implementasi sungguhan, server harus memverifikasi sesi, peran akun, dan hubungan akun dengan profil karyawan untuk setiap data yang diminta.
- Jangan menganggap menyembunyikan navigasi saja sebagai perlindungan data. Setiap pembatasan akses perlu ditegakkan pada backend saat autentikasi/database tersedia.
- Detail pembuatan akun, pilihan database, dan mekanisme autentikasi akan ditentukan pada tahap berikutnya.

## Hal yang belum ditentukan

- Cara Manajer/HR membuat akun dan memberikan kredensial kepada karyawan.
- Database dan penyedia autentikasi untuk versi sungguhan.
- Jadwal serta aturan check-out untuk pilihan shift selain Pagi.
