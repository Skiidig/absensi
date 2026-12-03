# Prompt Implementasi UI Dashboard Absensi

Implementasikan UI web dashboard absensi karyawan berdasarkan keputusan berikut dan dua gambar referensi yang saya lampirkan.

## Batasan penting

- **Abaikan PRD lama** yang pernah saya bagikan. Saya sudah meminta agar PRD itu dilupakan.
- Kerjakan UI yang dijelaskan dalam prompt ini.
- Periksa proyek yang sudah ada dan ikuti framework serta struktur yang digunakan. Jangan mengganti teknologi atau merombak bagian lain tanpa alasan.
- Jika backend atau data nyata belum tersedia, gunakan data contoh yang jelas ditandai sebagai contoh. Jangan tampilkan absensi contoh seolah-olah data produksi.
- Buat UI interaktif dan responsif. Jangan mengklaim autentikasi, penyimpanan permanen, atau integrasi backend sudah tersedia jika memang belum ada.

## Tujuan

Buat dashboard untuk melihat absensi karyawan, meninjau profil dan ringkasan kehadiran, mengajukan cuti atau izin sakit, serta memproses pengajuan melalui halaman Persetujuan HR.

## Referensi visual

Saya melampirkan dua gambar:

1. **Referensi Dashboard:** ikuti komposisi dan tampilannya sedekat mungkin. Pertahankan area utama “Planned Absences”, panel-panel di bagian bawah, navigasi, dan hierarki visualnya. Sesuaikan kontennya untuk absensi karyawan.
2. **Referensi Karyawan:** gunakan sebagai acuan halaman daftar karyawan—tabel yang rapi, ringkas, mudah dipindai, serta memiliki filter.

Gunakan visual yang konsisten: permukaan terang, baris yang jelas, aksen biru, kontrol sederhana, dan jarak yang nyaman. Jangan menyalin logo atau data dari gambar.

## Halaman dan perilaku

### Dashboard

- Tampilkan siapa saja yang sudah absen pada hari ini dan waktu yang dipilih. Contohnya, manajer memeriksa pukul 09.00 dan bisa melihat karyawan yang telah absen sampai waktu tersebut.
- Gunakan area “Planned Absences” sebagai bagian utama, dengan tampilan matriks karyawan dan tanggal seperti pada referensi.
- Isi area “Future Events” dengan jadwal atau pengajuan cuti dan izin sakit. Tampilkan tanggal dan statusnya.
- Gabungkan kartu “Onboarding” dan “AI Welcome” menjadi satu kartu draf bernama **Panduan Karyawan**. Untuk rancangan awal, kartu dapat menampilkan progres onboarding dan bantuan AI HR kontekstual. Buat bagian ini modular agar mudah diubah setelah ditinjau.

### Karyawan

- Tampilkan direktori karyawan dengan gaya mirip referensi kedua. Sediakan pencarian atau filter yang sesuai.
- Klik satu karyawan untuk membuka profilnya.
- Profil menampilkan ringkasan bulan berjalan: jumlah hari hadir/kerja, hari OFF, sisa cuti, dan kalender rincian absensi.
- Letakkan tombol **“Ajukan Cuti”** di bagian atas halaman Karyawan. Jangan buat navigasi khusus untuk pengajuan.

### Pop-up pengajuan

Saat tombol **“Ajukan Cuti”** dipilih, buka pop-up tanpa berpindah halaman. Formulir memuat data diri, jenis pengajuan (cuti atau izin sakit), tanggal, dan keterangan. Jika data diri tersedia dari profil, isi otomatis dan izinkan karyawan memeriksanya.

Sediakan tombol **Batal** dan **Kirim Pengajuan**. Setelah formulir dikirim, tampilkan konfirmasi dan status **Menunggu** pada riwayat pengajuan yang relevan.

### Persetujuan HR

- Buat halaman Persetujuan HR dengan tampilan daftar yang kurang lebih sama seperti halaman Karyawan.
- Tampilkan nama karyawan, jenis pengajuan, tanggal atau durasi, status, dan tombol **Tinjau**.
- Sediakan tab **Menunggu**, **Disetujui**, dan **Ditolak**.
- Tombol **Tinjau** membuka pop-up berisi detail dan keterangan pengajuan, dengan tindakan **Setujui** dan **Tolak**.
- Setelah tindakan dipilih, perbarui status pada UI.

## Navigasi

Gunakan tiga bagian utama:

- Dashboard
- Karyawan
- Persetujuan HR

Pengajuan cuti diakses dari tombol pada halaman Karyawan, bukan dari menu navigasi.

## Responsivitas dan pemeriksaan

Pastikan tabel dan pop-up tetap mudah digunakan di ponsel, tablet, dan desktop. Gunakan label yang jelas, ukuran tombol yang nyaman disentuh, serta status teks yang tidak bergantung pada warna saja.

Setelah implementasi, jelaskan halaman dan interaksi yang sudah dibuat, sebutkan bagian yang masih memakai data contoh, lalu jalankan pemeriksaan proyek yang sudah tersedia dan laporkan hasilnya.
