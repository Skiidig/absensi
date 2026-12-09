# Rancangan Halaman Check-in dan Check-out

## Tujuan

Menambahkan halaman absensi karyawan yang dibuka melalui QR code khusus kantor. Karyawan memilih shift, melakukan check-in, lalu melakukan check-out setelah waktu yang ditentukan. Hasil check-in langsung tercermin sebagai status pada matriks absensi Dashboard.

## Alur halaman `/absen`

1. QR code kantor membuka halaman `/absen` dengan identitas kantor yang sesuai. Tampilkan nama kantor dari QR di bagian atas halaman; jangan menetapkan satu kantor sebagai lokasi default untuk semua QR.
2. Tampilkan form absensi dengan input nama karyawan. Nama cukup dimasukkan pertama kali pada perangkat/browser tersebut; pada penggunaan berikutnya, isi nama dari penyimpanan browser agar tidak perlu diketik ulang.
3. Sediakan pilihan shift sesuai kantor yang terdeteksi dari QR, menggunakan jadwal berikut:

   | Kantor | Pagi | Mid | Sore | Pagi dan Sore |
   |---|---|---|---|---|
   | Tanah Lot 1 | 08.00–16.00 | — | 11.00–19.00 | Tidak tersedia |
   | Tanah Lot 2 | — | — | 11.00–16.00 | Tidak tersedia |
   | Sanur | 07.00–15.00 | — | — | Tidak tersedia |
   | Tanjung Benoa | 08.00–16.00 | — | 15.00–23.00 | 08.00–23.00 |
   | KS Square | 08.00–16.00 | — | 15.00–22.00 | 08.00–22.00 |
   | Semat | 08.00–16.00 | 10.00–18.00 | 15.00–22.00 | 08.00–22.00 |

   Opsi shift **Pagi dan Sore** tidak tersedia untuk kantor Tanah Lot 1, Tanah Lot 2, dan Sanur. Semua waktu mengikuti waktu lokal kantor.
4. Setelah nama dan shift dipilih, tombol **Check-in** mencatat absensi untuk karyawan, kantor, tanggal, dan shift tersebut.
5. Setelah check-in berhasil, halaman langsung beralih ke tahap **Check-out**. Tampilkan tombol check-out dalam keadaan terkunci sampai waktu check-out yang berlaku.
6. Waktu check-out mengikuti jam selesai shift yang dipilih pada tabel jadwal kantor. Ketika waktu tersebut tiba, tombol berubah ke warna aktif yang jelas dan dapat ditekan.
7. Ketika tombol **Check-out** ditekan, simpan waktu check-out pada catatan absensi hari yang sama dan tampilkan konfirmasi berhasil.
8. Gunakan hanya pilihan shift dan jam yang tercantum pada tabel. Jangan menambahkan shift atau jam untuk kantor lain tanpa jadwal yang diberikan.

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
