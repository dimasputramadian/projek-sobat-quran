# Sobat Quran — PRD Ringkas & Prompt OpenCode Hari 1

## PRD dan roadmap 3 hari

**Produk:** Sobat Quran, web app edukasi Al-Qur'an dan pendamping ibadah harian untuk remaja Indonesia.
**Tujuan:** Memudahkan membaca dan mendengarkan Al-Qur'an, belajar makhraj dan tajwid secara bertahap, serta mengetahui waktu salat. Mobile-first, dapat diinstal sebagai PWA, dan tetap nyaman di desktop.
**Stack:** Next.js App Router (React), TypeScript, Tailwind CSS, Supabase Auth/Postgres/Storage, EQuran.id, Vercel.

| Hari | Cakupan | Deliverable |
|---|---|---|
| 1 | Fondasi, desain desktop/mobile, auth, profil/avatar dasar, Quran Reader, jadwal salat, PWA | Aplikasi lokal dengan fitur utama publik dan akun siap diuji |
| 2 | Quran Academy (8 level), kuis, unlock, progress, XP, streak, achievement; pengelolaan materi admin | Jalur pembelajaran yang berjalan dan progres tersimpan |
| 3 | Practice Studio, penyempurnaan avatar, QA, keamanan, PWA, deployment | Aplikasi siap dipublikasikan, diuji, dan diinstal |

Roadmap Academy hari kedua: Huruf Hijaiyah → Makharijul Huruf → Sifat Huruf → Nun Sukun dan Tanwin → Mim Sukun → Mad → Tajwid Lanjutan → Praktik Membaca. Level berikutnya terbuka setelah materi wajib selesai dan kuis mencapai minimal 80/100. Skor pembelajaran bukan bukti ketepatan pelafalan. Konten harus bersumber jelas, berizin, dan ditinjau guru Al-Qur'an.

## Prompt OpenCode — hanya hari 1

Bertindaklah sebagai Senior Full-Stack Developer, UI/UX Designer, dan QA Engineer. Implementasikan Sobat Quran langsung di workspace ini. Produk merupakan aplikasi web edukasi Al-Qur'an bagi remaja Indonesia, bukan aplikasi native. Gunakan Next.js App Router, React, TypeScript, Tailwind CSS, Supabase Auth/PostgreSQL, dan EQuran.id; persiapkan deployment Vercel. Kerjakan **Hari 1 saja** sesuai lingkup di bawah. Jangan berhenti pada rencana dan jangan mengerjakan fitur hari 2/3.

### 1. Fondasi proyek
- Periksa struktur repo, package manager, Git, dan versi dependency yang kompatibel. Jika kosong, inisialisasi Next.js; jangan mengganti stack atau menimpa pekerjaan yang sudah ada.
- Buat struktur reusable: components, features, lib, types, hooks, serta integrasi Supabase server/browser. Gunakan TypeScript, validasi input, lint dan error handling.
- Buat .env.example berisi placeholder konfigurasi Supabase sesuai dokumentasi, .gitignore, README, dan SQL migration. Jangan hardcode atau expose secret/service-role key. Jika kredensial belum ada, minta hanya konfigurasi yang diperlukan; tetap selesaikan pekerjaan independen dan jangan memalsukan login.

### 2. Desain UI/UX
- Gaya modern, bersih, sederhana, ramah remaja; emerald #047857 sebagai warna utama, mint #A7F3D0, amber #F59E0B sebagai aksen, off-white #F8FAFC, slate #0F172A; light/dark mode.
- Desktop: sidebar dan area konten yang lapang; mobile: bottom navigation, safe-area, layout fleksibel tanpa overflow horizontal. Responsif mulai 320 px hingga desktop. Arab RTL dengan font yang sesuai dan ukuran dapat disesuaikan.
- Buat landing page, login/register, dashboard, Quran Reader, jadwal salat, profil/settings. Navigasi Academy yang belum dibuat boleh diberi label "Segera hadir" tanpa tombol palsu.
- Dashboard: sapaan + avatar, lanjutkan bacaan bila ada riwayat, kartu akses Quran Reader, reminder salat kecil dengan countdown. Empty state nyata; tanpa progress, XP, atau statistik palsu.
- Buat logo dan ikon PWA orisinal sederhana, serta minimal 6 avatar SVG orisinal yang dapat dipilih. Jangan meniru UI proprietary secara identik.

### 3. Authentication dan Authorization
- Register, login, logout, pemulihan password. Gunakan Supabase SSR/cookie session sesuai dokumentasi resmi. Guest dapat membaca Al-Qur'an, mendengarkan murattal, melihat jadwal salat. Member login untuk menyimpan bookmark, posisi baca, preferensi dan avatar.
- Buat tabel profiles, bookmarks, reading_progress, prayer_preferences (relasi auth.users, constraint dan timestamps). Siapkan role member/admin secara aman; role tidak dapat diubah oleh pengguna biasa.
- Terapkan RLS: setiap member hanya membaca/menulis data miliknya. Validasi sesi dan role di server, jangan sekadar menyembunyikan tombol. Gunakan migration terdokumentasi dan jangan menjalankannya pada database produksi yang tidak diizinkan.
- Avatar default dari aset lokal; tidak perlu upload foto pada hari 1.

### 4. Quran Reader dan audio
Gunakan API resmi terdokumentasi:
- GET https://equran.id/api/v2/surat
- GET https://equran.id/api/v2/surat/{nomor}
- GET https://equran.id/api/v2/tafsir/{nomor}

Tampilkan daftar 114 surah, pencarian nama/nomor, detail ayat Arab, latin dan terjemahan, pilihan audio qari yang benar-benar tersedia, play/pause, bookmark ayat, dan lanjutkan bacaan terakhir untuk member. Tafsir dibuka sesuai kebutuhan. Tangani loading/error/retry, response validation, cache data publik sesuai ketentuan sumber dan audio yang tidak dapat diputar. Jangan memperjualbelikan atau rehost audio tanpa izin. Tampilkan atribusi sumber. Jangan memodifikasi teks Al-Qur'an.

### 5. Smart Prayer Reminder
- Gunakan GET https://equran.id/api/v2/shalat/provinsi, POST https://equran.id/api/v2/shalat/kabkota dan POST https://equran.id/api/v2/shalat (JSON provinsi, kabkota, bulan, tahun), berdasarkan pilihan kota dari API.
- Tampilkan lima waktu salat, tanggal, wilayah dan salat berikutnya. Countdown berjalan di client per detik tanpa request API per detik. Gunakan tanggal/zona waktu wilayah, tangani pergantian hari/bulan dan setelah Isya. Simpan lokasi pilihan member; guest dapat memakai preferensi lokal.
- Reminder kecil di dashboard pada 60 menit sebelum salat (dapat diubah di Settings). Tidak perlu izin GPS maupun push notification pada hari 1. Jangan tampilkan jam palsu sebagai jadwal aktual saat API gagal.

### 6. PWA dan responsivitas
- Buat manifest dengan name, short_name, start_url, scope, display standalone, theme/background colors, PNG 192x192, 512x512, maskable icon dan apple-touch-icon; daftarkan service worker dan offline fallback.
- Buat tombol/panduan instalasi Android (gunakan native prompt hanya bila tersedia) dan iOS (Add to Home Screen). Persiapkan HTTPS; uji manifest dan service worker.
- Cache hanya aset publik yang aman, jangan cache halaman private, sesi, API pribadi, atau audio besar secara otomatis. Jangan klaim semua fitur tersedia offline.

### 7. Validasi dan checkpoint
- Jalankan install dependency, lint, typecheck, build, unit/integration test yang relevan. Uji ukuran 360, 390, 768, 1366, dan 1920px; cek alur login/logout, akses guest/member, data terisolasi antar akun, reader dan reminder, manifest dan service worker.
- Jika integrasi belum dapat diuji karena kredensial, tulis status BLOCKED dan langkah konfigurasi; jangan laporkan PASS tanpa bukti.
- Buat DAY1_REPORT.md berisi fitur selesai, hasil test aktual, file/migration penting, env yang masih diperlukan, cara run lokal, known issues, dan handoff untuk Hari 2. Catat keputusan agar sesi lanjutan tidak perlu membaca seluruh source berulang kali.
- Jangan implementasikan Academy, kuis, XP, streak, achievement, perekaman, AI atau background push pada Hari 1. Jangan deploy/push atau memodifikasi layanan eksternal tanpa konfigurasi dan izin yang sesuai.

**Output akhir Hari 1:** project yang berjalan lokal dengan UI modern responsif desktop/mobile, auth terintegrasi, Quran Reader dan reminder salat, serta fondasi PWA. Prioritaskan fitur yang benar-benar berfungsi; laporkan dengan ringkas. Jangan membuat mock sebagai bukti integrasi. Gunakan laporan checkpoint sebagai sumber konteks untuk hari berikutnya.

### Referensi teknis
- https://nextjs.org/docs/app/guides/progressive-web-apps
- https://supabase.com/docs/guides/getting-started/quickstarts/nextjs
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://equran.id/apidev/v2
- https://equran.id/apidev/shalat
- https://equran.id/terms
