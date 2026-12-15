# Mapindo Auto Repair

## Demo di laptop Windows

1. Ekstrak ZIP ke folder baru di luar htdocs. Gunakan XAMPP dengan PHP 8.1+ dan MySQL atau MariaDB.
2. Klik Start untuk MySQL di XAMPP. Peluncur memakai konfigurasi lokal standar (127.0.0.1, root, tanpa password). Bila berbeda, sesuaikan DB_USER dan DB_PASS secara privat pada salinan lokal START-MAPINDO.cmd. Jangan bagikan kembali salinan yang sudah diisi.
3. Klik dua kali START-MAPINDO.cmd. Saat pertama dibuka peluncur membuat database baru mapindo_demo, sembilan tabel aplikasi, satu penanda lokal, contoh reward, serta dua akun demo. Database dengan nama sama tanpa penanda akan ditolak. Jangan impor SQL secara manual jika menggunakan peluncur ini.
4. Simpan password acak yang muncul sekali di terminal untuk admin@example.test dan customer@example.test. Biarkan terminal terbuka. Buka http://127.0.0.1:8080/login.
5. Simulasi email hanya untuk dua akun lokal tersebut. Gunakan Forgot Password untuk mengganti password. Hentikan server dengan Ctrl+C. Database tetap ada.

## Isi paket

- src dan public berisi source React, TypeScript dan Tailwind. Source awal dipulihkan dari d03fb27. Integrasi API, pemulihan password dan sesi direkonstruksi berdasarkan backend dari Mapindo-FINAL.zip. Source ini tidak identik dengan commit 2f955a0.
- dist adalah hasil build baru dari source ini. START-MAPINDO.cmd memakai folder ini dan backend PHP. Tidak perlu npm untuk menjalankan demo.
- backend berisi API, handler autentikasi, mailer, contoh konfigurasi dan SQL. mapindo-full.sql menyatukan 000, 001 dan 002 untuk instalasi manual di database kosong. SQL direkonstruksi dari query PHP dan informasi migrasi, bukan dump server. Akun demo hanya dibuat peluncur lokal.
- deploy/infinityfree adalah salinan terpisah untuk hosting. Halaman mandiri memakai build final yang diberikan dengan dua nilai password contoh dikosongkan. File ini berbeda dari dist. Pertahankan mapindo-config.php di server. Jangan upload seluruh paket atau file konfigurasi contoh ke htdocs. Jangan aktifkan demo di server publik.
- Riwayat Git, node_modules, data pengguna, konfigurasi privat, file pengujian PHP asli yang tidak tersedia dan arsip lama tidak disertakan.

## Mengedit aplikasi

Gunakan Node.js 22.12+ dan jalankan npm ci, npm test, lalu npm run build. Untuk mode pengembangan jalankan START-MAPINDO.cmd terlebih dulu lalu npm run dev di terminal kedua. Vite meneruskan /api.php ke port 8080. Perubahan build tidak otomatis memperbarui deploy/infinityfree. Untuk melihat salinan GitHub asli gunakan https://github.com/shintiaannisa-bit/Mapindo/tree/2f955a0 secara terpisah.

## Batas verifikasi

Build dan lima tes frontend lulus. Tes tersebut mencakup harga dan booking. PHP diperiksa secara sintaksis dengan parser. Server XAMPP, SQL MySQL, integrasi login, email dan peluncur Windows belum diuji langsung. Gunakan data fiktif di lingkungan lokal. Jangan membagikan ulang hasil ekstrak yang berisi konfigurasi pribadi.
