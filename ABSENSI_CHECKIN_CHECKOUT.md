# Rancangan Halaman Check-in dan Check-out

## Tujuan

Menambahkan halaman absensi karyawan yang dibuka melalui QR code khusus kantor. Karyawan memilih shift, melakukan check-in, lalu melakukan check-out setelah waktu yang ditentukan. Hasil check-in langsung tercermin sebagai status pada matriks absensi Dashboard.

## Alur halaman `/absen`

1. QR code kantor membuka halaman `/absen` dengan identitas kantor yang sesuai. Untuk rancangan awal, gunakan **Kantor Canggu**. Tampilkan nama kantor di bagian atas halaman sebagai lokasi yang terdeteksi dari QR.
2. Tampilkan form absensi dengan input nama karyawan. Nama cukup dimasukkan pertama kali pada perangkat/browser tersebut; pada penggunaan berikutnya, isi nama dari penyimpanan browser agar tidak perlu diketik ulang.
3. Sediakan pilihan shift dalam dropdown:
   - **Pagi (08.00–16.00)**.
   - **Sore**, tanpa menetapkan jam dulu karena rincian jam akan ditentukan kemudian.
   - **Pagi dan Sore**, tanpa menetapkan jam dulu karena rincian jam akan ditentukan kemudian.
4. Setelah nama dan shift dipilih, tombol **Check-in** mencatat absensi untuk karyawan, kantor, tanggal, dan shift tersebut.
5. Setelah check-in berhasil, halaman langsung beralih ke tahap **Check-out**. Tampilkan tombol check-out dalam keadaan terkunci sampai waktu check-out yang berlaku.
6. Untuk shift Pagi, waktu check-out adalah pukul **16.00**. Ketika waktunya tiba, tombol berubah ke warna aktif yang jelas dan dapat ditekan.
7. Ketika tombol **Check-out** ditekan, simpan waktu check-out pada catatan absensi hari yang sama dan tampilkan konfirmasi berhasil.
8. Jangan mengarang waktu atau aturan check-out untuk shift Sore maupun Pagi dan Sore. Buat bagian jadwal tersebut mudah dilengkapi ketika aturan shift sudah ditentukan.

## Integrasi dengan Dashboard

- Check-in yang berhasil langsung memperbarui status karyawan pada tanggal yang sama di matriks Dashboard.
- Sebelum check-in, sel absensi menampilkan status **Belum**.
- Setelah check-in, sel berubah menjadi **Hadir**.
- Sel matriks menampilkan status saja. Jangan tampilkan jam check-in atau check-out di dalam sel.
- Hapus status lama **Belum Absen (s.d. 09.00)** dari sel matriks.
- Pertahankan status lain yang sudah ada, termasuk Cuti, OFF, Sakit/Izin, dan status terkait lainnya.

## Batasan dan catatan implementasi

- Ikuti gaya visual project yang sudah ada dan dukung desktop serta mobile.
- Batasi perubahan pada halaman absensi, penyimpanan/pencatatan absensi yang diperlukan, routing `/absen`, dan komponen Dashboard yang perlu menampilkan status hasil check-in.
- Pertahankan cara penyimpanan demo yang sudah dipakai project saat ini. Jangan menambahkan database atau autentikasi sungguhan dalam tahap ini.
- Nama yang diingat di browser hanya untuk kemudahan demo, bukan verifikasi identitas. Jangan menggunakan alamat IP sebagai identitas karyawan.
- Jika aplikasi masih memakai penyimpanan lokal browser, jelaskan bahwa data demo hanya tersedia pada browser/perangkat yang menyimpan data tersebut; sinkronisasi lintas perangkat memerlukan backend pada tahap berikutnya.
- Jangan mengubah halaman atau fitur lain yang tidak terkait dengan alur ini.
