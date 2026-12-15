# Mapindo Auto Repair

Responsive mobile-first & desktop web application for **Mapindo Auto Repair** — *Professional Finishing & Bodywork*.  
> *"Mapindo – Your Car, Our Priority"*

## Tech Stack
- **React 18 + Vite + TypeScript (strict)**
- **Tailwind CSS** (brand tokens in `src/index.css` & `tailwind.config.js`)
- **React Router v6** (role-based route guards for Customer & Admin)
- **Zustand** (auth, app state, multi-step booking draft)
- **lucide-react** (icons) & **Recharts** (admin revenue chart)
- **Vitest** (unit tests for Price Guide, compatibility map, transitions, and quote lock)

## Menjalankan demo di Windows

1. Ekstrak atau clone repo di luar htdocs. Gunakan XAMPP dengan PHP 8.1+, mysqli dan MariaDB. Nyalakan MySQL di XAMPP.
2. Jalankan `START-MAPINDO.cmd`. Peluncur memakai database **lokal** bernama mapindo_demo, host 127.0.0.1, user root dan password kosong sesuai instalasi standar XAMPP. Untuk akun lokal berbeda, gunakan variabel MAPINDO_LOCAL_USER dan MAPINDO_LOCAL_PASS di sesi terminal pribadi.
3. Saat pertama dijalankan, peluncur membuat sembilan tabel aplikasi, penanda demo lokal, contoh rewards dan dua akun demo. Simpan password acak yang muncul sekali di terminal. Jangan mengimpor SQL manual jika memakai peluncur.
4. Buka http://127.0.0.1:8080/login. Gunakan admin@example.test atau customer@example.test. Simulasi email hanya untuk kedua akun lokal ini. Biarkan jendela terminal terbuka selama demo. Gunakan Ctrl+C untuk berhenti.

## Source dan pengujian

Source berasal dari arsip GitHub commit 2f955a0. Nilai password contoh dalam seed frontend dikosongkan. Data akun demo dibuat di database lokal saat menjalankan peluncur. Gunakan data fiktif.

Dengan Node.js 22.12+ jalankan `npm ci`, `npm test`, dan `npm run build`. Untuk pengembangan, jalankan server demo lebih dulu. Di PowerShell terpisah gunakan:

```powershell
$env:VITE_API_URL="http://127.0.0.1:8080/api.php"
npm run dev
```

Tutup terminal pengembangan sebelum build produksi agar nilai API lokal tidak ikut terpakai. Gunakan `php backend/tests/auth_flow_test.php` untuk tes PHP dengan PDO SQLite pada lingkungan yang sesuai dengan adapter tes. SMTP disimulasikan dalam tes.

## Database dan hosting

- [Panduan database](backend/database/README.md) menjelaskan alternatif instalasi manual untuk database kosong. Jangan ulangi migrasi di server yang sudah dimigrasi.
- `dist/` adalah build produksi dari source. `deploy/infinityfree/` berisi HTML mandiri beserta PHP dan .htaccess untuk hosting. HTML mandiri adalah snapshot build final sebelumnya dengan nilai password contoh dihapus. Build Vite tidak memperbaruinya secara otomatis.
- Pertahankan konfigurasi privat server. Lihat `backend/mapindo-config.example.php` untuk nama variabel saja. Jangan masukkan password asli ke Git. Jangan aktifkan simulasi email di server publik.
- Push GitHub tidak mengunggah berkas ke InfinityFree. Hanya pasang isi folder deploy/infinityfree ke htdocs setelah backup jika memang ingin memperbarui hosting. API PHP harus tersedia di domain yang sama. Hosting statis saja tidak cukup.
