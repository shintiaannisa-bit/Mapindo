# Instalasi manual untuk database baru

Lewati langkah ini jika memakai START-MAPINDO.cmd. Jangan jalankan di database produksi yang sudah terisi.

1. Buat database MySQL atau MariaDB baru yang kosong.
2. Impor mapindo-full.sql sekali. File ini berisi enam tabel awal yang disusun dari query PHP, migrasi autentikasi asli yang disesuaikan untuk instalasi baru, serta tiga contoh reward. Tidak ada akun admin atau data pelanggan di SQL ini.
3. Atur koneksi privat dan daftarkan pelanggan lewat aplikasi. Untuk demo admin gunakan peluncur lokal di database terpisah.

File 000_base.sql, ../migrations/001_auth_lockout_reset.sql dan 002_demo_rewards.sql adalah komponen terpisah. Jangan impor lagi setelah mapindo-full.sql. Versi gabungan menghilangkan IF NOT EXISTS pada ADD COLUMN untuk kompatibilitas instalasi baru.
