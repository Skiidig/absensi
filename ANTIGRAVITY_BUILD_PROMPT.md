# Prompt Antigravity — Implementasi Dashboard Absensi

Implementasikan UI dashboard absensi karyawan berdasarkan spesifikasi di bawah ini dan gambar referensi yang saya lampirkan.

## Instruksi utama

- **Abaikan PRD lama sepenuhnya.** Gunakan hanya arahan dalam file ini dan gambar referensi yang saya lampirkan.
- Lakukan implementasi sekarang, bukan sesi brainstorming baru. Jika ada detail visual kecil yang belum ditentukan, pilih solusi sederhana yang konsisten dengan referensi dan catat asumsi tersebut.
- Sebelum mengubah proyek, tinjau struktur dan teknologi yang sudah ada. Pertahankan bagian yang sudah berfungsi; jangan mengganti framework tanpa alasan.
- Gunakan **HTML, CSS, dan JavaScript**. Untuk UI interaktif multi-halaman ini, gunakan **React + Vite dengan JavaScript (bukan TypeScript)** bila proyek belum memiliki framework. Pisahkan komponen, data, gaya, dan logika berdasarkan fitur. Jangan menaruh seluruh aplikasi dalam satu file.
- Bila backend belum tersedia, buat UI interaktif dengan data contoh yang diberi label jelas. Simpan perubahan demo di `localStorage` bila praktis. Jangan mengklaim data demo sebagai data nyata atau membuat integrasi backend palsu.
- Jangan menambahkan fitur dari PRD lama seperti QR/GPS, aturan radius, siklus tanggal khusus, ekspor Excel, atau aturan check-out kecuali diminta secara terpisah.

## Arah visual

Saya melampirkan dua gambar referensi:

1. **Dashboard:** ikuti komposisi, hierarki, dan tampilan halaman pada gambar pertama sedekat mungkin. Pertahankan area besar “Planned Absences”, bar navigasi, serta susunan panel di bawahnya; sesuaikan isi dengan absensi karyawan.
2. **Karyawan:** gunakan gambar kedua sebagai acuan halaman direktori: daftar tabel yang bersih, ringkas, mudah dipindai, dengan nama, kontak, jadwal kerja, dan kontrol filter.

Jaga konsistensi antarhalaman melalui latar terang, permukaan putih, garis pemisah halus, aksen biru, kontrol sederhana, tipografi terbaca, dan ruang yang cukup. Hindari efek dekoratif atau kartu berulang yang tidak membantu penggunaan. Gunakan teks Bahasa Indonesia.

## Struktur navigasi

Buat tiga bagian utama:

1. **Dashboard**
2. **Karyawan**
3. **Persetujuan HR**

Pengajuan cuti dibuka melalui tombol di halaman Karyawan, bukan menu navigasi terpisah.

## Halaman Dashboard

- Tampilkan siapa saja yang sudah melakukan absensi hari ini sampai waktu pemeriksaan. Contoh: jika manajer melihat dashboard pukul 09.00, ia dapat membedakan karyawan yang sudah absen dan yang belum.
- Pertahankan matriks karyawan dan tanggal pada area utama “Planned Absences” dari referensi. Isi dengan status yang mudah dikenali, seperti Hadir, Belum Absen, Cuti, Sakit, atau OFF, sesuai data yang tersedia.
- Sediakan cara yang jelas untuk melihat tanggal/periode yang ditampilkan. Jangan mengarang aturan jadwal atau absensi yang belum diberikan.
- Isi panel “Future Events” dengan kumpulan jadwal atau pengajuan cuti dan izin sakit. Tampilkan nama, tanggal, jenis, dan status.
- Gabungkan panel “Onboarding” dan “AI Welcome” menjadi satu panel draf bernama **Panduan Karyawan**. Untuk versi awal, tampilkan progres onboarding dan area bantuan AI HR kontekstual dalam satu panel. Buat modular agar mudah direvisi. Tanpa layanan AI yang sudah tersedia, tandai interaksi AI sebagai contoh/demo dan jangan mengklaim jawaban berasal dari kebijakan HR sungguhan.

## Halaman Karyawan

- Buat direktori dengan gaya yang kurang lebih sama seperti gambar referensi kedua.
- Sediakan pencarian dan filter yang relevan. Tampilkan kolom ringkas seperti nama/divisi, kontak, jadwal kerja mingguan, serta informasi kerja yang memang tersedia. Gunakan data contoh yang masuk akal dan konsisten.
- Klik baris atau nama karyawan untuk membuka detail profil.
- Profil menampilkan ringkasan bulan yang dipilih: **jumlah hari hadir/kerja, jumlah hari OFF, sisa cuti**, dan kalender rincian status hariannya.
- Tambahkan tombol utama **Ajukan Cuti** di bagian atas halaman Karyawan.

## Pop-up formulir pengajuan

- Saat tombol **Ajukan Cuti** dipilih, tampilkan pop-up tanpa berpindah halaman. Pada desktop gunakan dialog atau panel yang nyaman dibaca; pada ponsel gunakan tampilan layar penuh atau panel yang sesuai.
- Formulir memuat data diri karyawan, jenis pengajuan (cuti atau izin sakit), tanggal, dan keterangan. Jika data diri sudah ada, isi otomatis dan biarkan karyawan memeriksanya.
- Validasi field wajib dan tampilkan kesalahan dekat field terkait.
- Sediakan tombol **Batal** dan **Kirim Pengajuan**.
- Setelah dikirim, tampilkan konfirmasi dan status **Menunggu**. Perbarui daftar/riwayat demo agar perubahan terlihat tanpa memuat ulang halaman.

## Halaman Persetujuan HR

- Gunakan tampilan daftar yang kurang lebih sama dengan halaman Karyawan.
- Sediakan tab status **Menunggu**, **Disetujui**, dan **Ditolak**.
- Tampilkan nama karyawan, jenis pengajuan, tanggal/durasi, status, serta tombol **Tinjau**.
- Tombol Tinjau membuka pop-up berisi detail dan keterangan pengajuan. Sediakan tindakan **Setujui** dan **Tolak**.
- Setelah tindakan dipilih, perbarui status pada daftar dan dashboard. Untuk penolakan, sediakan kolom alasan opsional atau wajib dan jelaskan pilihan yang digunakan.

## Struktur berkas yang diharapkan

Ikuti struktur yang sudah ada jika proyek memiliki pola yang baik. Jika proyek kosong atau hanya berisi satu prototipe, gunakan struktur modular seperti berikut dan sesuaikan seperlunya:

```text
src/
  app/
    App.jsx
  components/
    layout/
      AppShell.jsx
      Sidebar.jsx
      Topbar.jsx
    common/
      Modal.jsx
      StatusBadge.jsx
  features/
    dashboard/
      DashboardPage.jsx
      AttendanceMatrix.jsx
      FutureEvents.jsx
      PeopleGuide.jsx
    employees/
      EmployeePage.jsx
      EmployeeProfile.jsx
      LeaveRequestModal.jsx
    approvals/
      ApprovalsPage.jsx
      ApprovalDetailModal.jsx
  data/
    mockData.js
  services/
    attendanceService.js
  styles/
    tokens.css
    global.css
  main.jsx
index.html
```

Jangan membuat komponen terlalu kecil tanpa manfaat. Pisahkan data contoh dari komponen tampilan agar nantinya mudah diganti dengan API. Gunakan ikon SVG yang konsisten; jangan gunakan emoji sebagai ikon.

## Kriteria hasil

- Navigasi Dashboard, Karyawan, dan Persetujuan HR berfungsi.
- Dashboard menampilkan matriks absensi dan Future Events sesuai referensi.
- Klik karyawan membuka profil dengan ringkasan bulanan.
- Tombol Ajukan Cuti membuka pop-up formulir; mengirim formulir membuat pengajuan berstatus Menunggu.
- Manajer dapat meninjau, menyetujui, atau menolak pengajuan dan melihat status yang berubah.
- Layout beradaptasi untuk desktop, tablet, dan ponsel; status selalu memiliki label teks, bukan hanya warna.
- Laporkan struktur berkas yang dibuat/diubah, interaksi yang berfungsi, bagian yang masih memakai data contoh, serta integrasi yang belum tersedia.
