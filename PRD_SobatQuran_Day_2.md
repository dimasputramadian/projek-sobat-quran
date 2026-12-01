# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# SobatQuran — Day 2: Quran Academy & Gamification

| Informasi | Keterangan |
|---|---|
| Produk | SobatQuran |
| Versi dokumen | 1.0 |
| Tanggal | 1 Desember 2026 |
| Pemilik produk | Dimas Putra Madian |
| Tahap | Day 2 — pengembangan setelah fitur inti Day 1 |
| Status | Spesifikasi pengembangan; belum merupakan bukti implementasi |
| Target branch | `day-2-academy` |

> Dokumen ini adalah acuan produk dan implementasi untuk OpenCode/Antigravity. Jangan membuat ulang proyek. Integrasikan fitur baru ke repository SobatQuran yang sudah ada.

## 1. Latar belakang dan permasalahan

SobatQuran telah memiliki fondasi aplikasi Al-Qur'an berbasis web: autentikasi, profil dan avatar, Quran Reader beserta audio, bookmark, tanda terakhir baca, jadwal/pengingat salat, dan PWA. Day 1 menyelesaikan kebutuhan membaca dan utilitas dasar. Namun pengguna pemula juga membutuhkan panduan belajar yang terstruktur, latihan untuk mengukur pemahaman teori, dan cara mengetahui perkembangan belajarnya.

Day 2 memperkenalkan Quran Academy: kurikulum bertahap, materi terverifikasi, kuis, progres personal, gamifikasi yang mendukung konsistensi, serta panel admin untuk menjaga kualitas konten. Academy membantu pembelajaran, tidak menggantikan bimbingan guru Al-Qur'an dan tidak mengesahkan kualitas pelafalan pengguna.

## 2. Tujuan dan indikator keberhasilan

- Pengguna dapat mengetahui urutan belajar dan menyelesaikan pelajaran sesuai level.
- Progres pengguna, hasil kuis, XP, streak dan achievement tercatat di Supabase dan tetap tersedia setelah refresh atau login kembali.
- Level berikutnya terbuka hanya jika seluruh materi wajib level sebelumnya selesai dan pengguna lulus kuis dengan nilai minimal 80/100.
- Pengguna mendapatkan umpan balik dan pembahasan setelah kuis tanpa kebocoran kunci jawaban sebelum submit.
- Admin dapat mengelola materi, kuis, guru/sumber dan status publikasi tanpa merusak riwayat belajar.
- Data antar pengguna terisolasi, reward tidak dapat dimanipulasi, dan seluruh fitur Day 1 tetap berfungsi.

**Definition of Done:** seluruh acceptance criteria P0/P1 yang relevan telah lulus pengujian, migration diterapkan di environment uji, dan tidak ada bug kritis yang belum ditangani. Ketersediaan materi terverifikasi harus dilaporkan terpisah dari keberhasilan teknis.

## 3. Target pengguna dan role

| Role | Kebutuhan | Hak akses |
|---|---|---|
| Guest | Mengenal Academy tanpa membuat akun | Lihat learning path dan preview konten yang sudah dipublikasikan; tidak menyimpan progres/menjalankan kuis resmi |
| Member | Belajar secara bertahap dan memantau perkembangan | Akses level terbuka, menyelesaikan materi, mengerjakan kuis, melihat hasil/progres/gamifikasi milik sendiri |
| Admin | Mengelola kualitas, kurikulum, dan operasional Academy | Seluruh akses member ditambah manajemen konten, kuis, data guru/reviewer dan publikasi; monitoring agregat dan data yang diperlukan |

Gunakan role `member` dan `admin` yang sudah tersedia pada `profiles`. Guest tidak perlu menjadi role database baru. Guru/reviewer dapat berupa entitas atribusi konten; jangan membuat role login guru baru tanpa kebutuhan yang disetujui. Peran admin tidak boleh dipilih saat registrasi ataupun diubah oleh member melalui profil.

## 4. Ruang lingkup

### 4.1 In scope

- Learning path 8 level dengan detail materi, contoh dan audio berizin jika tersedia.
- Penyimpanan progres materi dan level, kuis pilihan ganda, penilaian server, riwayat percobaan, pembahasan dan review jawaban salah.
- XP, streak, achievement, daily challenge, grafik progres dan statistik personal.
- Academy terhubung dengan dashboard dan navigasi SobatQuran.
- Admin Dashboard untuk CRUD konten, kuis, guru/sumber dan approval/publikasi.
- Migration database aditif, API, RLS, GRANT, error handling, pengujian dan dokumentasi.

### 4.2 Out of scope — Day 3 atau pengembangan mendatang

- Practice Studio interaktif dengan evaluasi pengucapan, rekaman suara, analisis makhraj berbasis AI.
- Sistem avatar lanjutan, sertifikasi kemampuan baca, atau penilaian kualitas pelafalan otomatis.
- Deployment produksi final dan finalisasi menyeluruh PWA (PWA Day 1 harus tetap berjalan).
- Pembayaran, leaderboard publik, role tambahan, atau pergantian framework.

## 5. Kurikulum Quran Academy

| Level | Judul | Sasaran teori / hasil belajar | Syarat akses |
|---|---|---|---|
| 1 | Huruf Hijaiyah | Mengenal huruf dan bentuk/harakat dasar sesuai materi yang ditinjau | Member; level awal terbuka |
| 2 | Makharijul Huruf | Mengenal tempat keluarnya huruf dan kelompok makhraj | Lulus level 1 |
| 3 | Sifat Huruf | Mengenal karakteristik dasar huruf beserta contoh yang benar | Lulus level 2 |
| 4 | Nun Sukun dan Tanwin | Mengidentifikasi hukum nun sukun/tanwin dari contoh bacaan | Lulus level 3 |
| 5 | Mim Sukun | Mengidentifikasi hukum mim sukun dari contoh bacaan | Lulus level 4 |
| 6 | Mad | Mengenal jenis mad yang dipilih dalam kurikulum dan aturan dasar panjang bacaan | Lulus level 5 |
| 7 | Tajwid Lanjutan | Mengintegrasikan identifikasi beberapa kaidah tajwid dan contoh bacaan | Lulus level 6 |
| 8 | Praktik Membaca | Latihan penerapan/identifikasi teori dengan contoh bacaan terverifikasi; bukan evaluasi audio pengguna | Lulus level 7 |

Setiap level memiliki judul, deskripsi, tujuan belajar, urutan materi, penanda materi wajib, contoh bacaan, referensi sumber, kuis akhir dan status publikasi. Jumlah materi dan soal mengikuti kurikulum yang disetujui; untuk pengujian teknis gunakan fixture terpisah, bukan konten agama rekaan yang ditampilkan sebagai fakta.

**Kualitas konten:** materi harus memiliki sumber yang dapat ditelusuri, status izin penggunaan audio/media bila relevan, dan catatan peninjauan guru yang kompeten. Jangan mengarang ayat, hadis, sumber, identitas guru, atau tanda bahwa konten sudah diverifikasi. Jika konten belum ditinjau, simpan sebagai draft; jika belum tersedia, tampilkan empty state informatif. Skor kuis mengukur pemahaman materi, bukan keabsahan bacaan.

## 6. User journey

**Member:** Login → Dashboard → Quran Academy → pilih level tersedia → baca materi dan dengarkan contoh jika ada → tandai materi selesai → kuis akhir → lihat skor/pembahasan → jika lulus dan materi lengkap, level berikutnya terbuka → reward dan progres diperbarui.

Jika skor di bawah 80, member dapat membaca pembahasan, mengulang materi dan mencoba kembali. Status level berikutnya tetap terkunci. Jika kuis lulus tetapi materi wajib belum lengkap, tampilkan syarat yang belum dipenuhi.

**Guest:** Dashboard → Academy → lihat overview/preview konten published → CTA masuk/daftar ketika mencoba aktivitas yang membutuhkan akun.

**Admin:** Login → Admin Dashboard → buat/edit draft → catat sumber dan reviewer → ajukan review → publish sesuai hasil verifikasi → lihat konten yang tampil pada Academy. Pengarsipan konten tidak boleh menghapus rekam jejak kuis/progres pengguna.

## 7. Functional requirements

Prioritas: P0 = wajib untuk alur inti dan keamanan, P1 = wajib Day 2 setelah fondasi, P2 = polish jika kapasitas memungkinkan.

| ID | Requirement | Prioritas |
|---|---|---|
| FR-01 | Learning path menampilkan delapan level berurutan dengan status locked, available, completed dan progres aktual | P0 |
| FR-02 | Detail level menampilkan materi published, tujuan belajar, referensi dan media terverifikasi yang tersedia | P0 |
| FR-03 | Member dapat menyelesaikan materi, menyimpan progres per user, serta kembali ke materi yang terakhir dibuka | P0 |
| FR-04 | Level terkunci tidak dapat diakses langsung lewat URL atau API oleh member; akses level dihitung/diterapkan di server | P0 |
| FR-05 | Kuis pilihan ganda memiliki navigasi soal, indikator jumlah soal, submit dan validasi payload | P0 |
| FR-06 | Server menilai jawaban menggunakan versi soal yang benar, menyimpan attempt, skor dan jawaban. Kunci tidak dikirim sebelum attempt selesai | P0 |
| FR-07 | Lulus level membutuhkan seluruh materi wajib selesai dan hasil kuis minimal 80/100; pembukaan level selanjutnya dilakukan secara atomik/idempoten | P0 |
| FR-08 | Hasil kuis menampilkan skor, status lulus/gagal, pembahasan, review jawaban salah dan opsi mengulang | P1 |
| FR-09 | XP diperoleh dari aktivitas sah; riwayat reward tersimpan dan tidak dapat digandakan melalui refresh, retry, request paralel atau pengulangan tidak sah | P1 |
| FR-10 | Streak menampilkan jumlah hari berturut-turut belajar dan longest streak berdasarkan aktivitas yang telah divalidasi | P1 |
| FR-11 | Achievement diberikan otomatis ketika persyaratan terpenuhi, maksimal satu per user per achievement | P1 |
| FR-12 | Daily challenge menampilkan satu tantangan harian yang relevan dan mencatat penyelesaiannya serta reward sekali per hari | P1 |
| FR-13 | Dashboard Academy menampilkan total XP, streak, achievement, jumlah level selesai, progress bar dan grafik aktivitas berdasarkan data aktual | P1 |
| FR-14 | Admin dapat CRUD level, materi, kuis, pertanyaan, opsi, sumber dan data guru/reviewer | P0 |
| FR-15 | Konten memiliki lifecycle draft → in_review → published; hanya konten published yang dapat diakses member/guest sesuai izin | P0 |
| FR-16 | Admin dapat mengarsipkan konten tanpa mengganggu histori attempt/progres; edit soal published menggunakan versi atau snapshot agar skor historis tetap valid | P1 |
| FR-17 | Admin melihat ringkasan jumlah user aktif, completion dan statistik quiz sesuai kewenangan; tidak menampilkan data pribadi yang tidak diperlukan | P1 |
| FR-18 | Academy dapat diakses dari navigasi dan kartu dashboard menggantikan label “Segera hadir” | P0 |
| FR-19 | Loading, empty state, error state, disabled state dan feedback sukses tersedia pada alur akademik/admin | P0 |
| FR-20 | Semua endpoint dan halaman admin memverifikasi identitas dan role server-side; request tanpa autentikasi mendapat 401, member yang mencoba akses admin mendapat 403 | P0 |

## 8. Business rules

### 8.1 Progres dan kuis

- Level pertama terbuka bagi member. Untuk melanjutkan, selesaikan semua lesson wajib yang dipublikasikan dan lulus kuis akhir. Kuis harus tersedia dan berisi soal valid; level tanpa materi/kuis terverifikasi tidak dianggap selesai.
- Formula skor pilihan ganda: `(jumlah jawaban benar / jumlah soal valid) × 100`. Simpan jumlah benar, jumlah soal dan skor; keputusan lulus berdasarkan perbandingan rasio asli dengan 80%, bukan pembulatan tampilan.
- Skor minimal 80/100. Pengguna dapat mengulang kuis, tetapi attempt sebelumnya tetap tersimpan.
- Progres keseluruhan = jumlah level selesai / 8 × 100%. Progres materi per level = materi wajib selesai / materi wajib published × 100%; ketika tidak ada materi, tampilkan belum tersedia, bukan 100%.
- Completion/unlock dihitung berdasarkan data sah milik user dan tidak boleh ditentukan oleh nilai yang dikirim client.
- Ketika konten diubah, pertahankan hasil attempt lama dengan versi/snapshot; jangan menurunkan level yang sudah sah tanpa aturan yang disepakati.

### 8.2 Gamifikasi — nilai awal usulan, dapat disesuaikan

Aturan angka di bawah merupakan rekomendasi awal untuk implementasi, bukan keputusan nilai XP yang sebelumnya ditetapkan oleh pemilik produk.

| Aktivitas tervalidasi | Reward awal | Aturan |
|---|---:|---|
| Menyelesaikan materi wajib untuk pertama kali | +10 XP | Satu kali per user/lesson |
| Menyelesaikan level untuk pertama kali | +25 XP | Lulus kuis dan materi wajib lengkap; satu kali per level |
| Menyelesaikan daily challenge | +15 XP | Satu kali per user, tanggal, challenge |
| Mengulang kuis/materi yang sudah selesai | 0 XP | Tidak ada farming XP dari pengulangan |

Gunakan ledger `xp_transactions` dengan kunci event unik dan transaksi atomik bersama perubahan progres. Total XP adalah akumulasi ledger, bukan nilai yang diterima dari request pengguna.

Streak bertambah maksimal satu kali per tanggal lokal ketika member menyelesaikan aktivitas Academy yang valid (misalnya menyelesaikan materi baru, mengirim attempt kuis sah, atau menyelesaikan tantangan). Banyak aktivitas di hari sama tidak menambah hari streak. Jika melewatkan satu hari kalender, streak berikutnya dimulai dari 1. Gunakan zona waktu tersimpan jika tersedia; default yang diusulkan adalah Asia/Jakarta. Jangan menghitung streak dari sekadar membuka halaman.

Achievement awal yang diusulkan:

| Badge | Kriteria |
|---|---|
| Langkah Pertama | Menyelesaikan 1 materi |
| Pencapaian Pertama | Menyelesaikan 1 level |
| Konsisten Belajar | Streak 3 hari |
| Sepekan Bersama Quran | Streak 7 hari |
| Penjelajah Ilmu | Menyelesaikan 4 level |
| Perjalanan Tuntas | Menyelesaikan 8 level |

Contoh daily challenge: menyelesaikan satu materi yang belum selesai atau menyelesaikan kuis sah pada level tersedia. Tantangan harus dapat dikerjakan dengan konten yang tersedia dan tidak memaksa mengulang aktivitas demi reward.

## 9. Desain UI/UX

- Identitas visual: emerald, putih, aksen amber, dark mode; gunakan token Tailwind dan komponen yang sudah ada.
- Academy home: judul, ringkasan progres, tiga kartu statistik XP/streak/achievement, learning path, daily challenge, CTA lanjut belajar.
- Kartu level: nomor, nama, deskripsi singkat, status icon lock/check, progres, CTA yang relevan. Status tidak hanya dibedakan dengan warna.
- Halaman materi: breadcrumb, daftar materi, isi, referensi, contoh/audio jika tersedia, navigasi sebelumnya/berikutnya, tombol tandai selesai.
- Halaman kuis: satu soal per tampilan atau tampilan yang sesuai pada perangkat kecil, pilihan jawaban, indikator progres, konfirmasi submit, hasil dan pembahasan.
- Admin Dashboard: navigasi sesuai role, tabel dengan pencarian/pagination bila diperlukan, form validasi, status publikasi, dialog konfirmasi untuk arsip.
- Konsisten pada desktop dan mobile; gunakan target sentuh yang memadai, label input, fokus keyboard, kontras yang baik, teks Arab RTL yang tidak terpotong.
- Tidak mengubah desain fitur Day 1 kecuali titik integrasi Academy.

### Rute aplikasi (usulan, sesuaikan struktur existing)

| Rute | Tujuan |
|---|---|
| `/academy` | Learning path dan ringkasan progres |
| `/academy/levels/[levelId]` | Detail level dan daftar materi |
| `/academy/lessons/[lessonId]` | Materi |
| `/academy/quiz/[quizId]` | Kuis |
| `/academy/results/[attemptId]` | Hasil dan review |
| `/academy/progress` | Statistik dan riwayat |
| `/admin` | Ringkasan administrasi |
| `/admin/academy` | Level, materi, kuis, guru/sumber dan publikasi |

Gunakan route group App Router existing dan pengaturan autentikasi yang sesuai. Pastikan nama route tidak bertabrakan dengan route lama.

## 10. Data model dan integrasi backend

Tabel di bawah merupakan rancangan konseptual. Developer boleh menyesuaikan nama atau menormalisasi tabel selama requirement, keamanan dan integritas tetap terpenuhi.

| Entitas | Kolom/kunci utama dan relasi | Fungsi |
|---|---|---|
| academy_levels | id PK, position UNIQUE, title, description, status | 8 level berurutan |
| academy_lessons | id PK, level_id FK, position, required, content, source, status | Materi; unik berdasarkan level dan urutan |
| teachers | id PK, name, attribution, review credentials/references yang dapat dicatat | Atribusi guru/reviewer, tanpa mengarang identitas |
| quizzes | id PK, level_id FK, version, passing_score, status | Kuis akhir per level/versi |
| quiz_questions | id PK, quiz_id FK, position, prompt, explanation | Pertanyaan |
| quiz_options | id PK, question_id FK, option_text, kunci jawaban privat | Pilihan jawaban; kunci tidak dapat dibaca sebelum submit |
| user_lesson_progress | user_id FK auth.users, lesson_id FK, completed_at, UNIQUE(user_id, lesson_id) | Progres materi |
| quiz_attempts | id PK, user_id FK, quiz_id FK, quiz_version, score, status, submitted_at | Percobaan kuis |
| quiz_attempt_answers | attempt_id FK, question_id, selected_option_id, snapshot hasil, UNIQUE(attempt_id, question_id) | Riwayat jawaban |
| user_level_progress | user_id FK, level_id FK, unlocked_at, completed_at, UNIQUE(user_id, level_id) | Unlock dan completion |
| xp_transactions | id PK, user_id FK, event_key unik per user, amount, created_at | Ledger XP idempoten |
| user_streaks | user_id PK/FK, last_activity_date, current_streak, longest_streak | Konsistensi harian |
| achievements | id PK, code UNIQUE, title, rule | Definisi badge |
| user_achievements | user_id FK, achievement_id FK, earned_at, UNIQUE(user_id, achievement_id) | Badge pengguna |
| daily_challenges | id PK, date/rule, reward, status | Definisi tantangan |
| user_daily_challenges | user_id FK, challenge_id FK, challenge_date, completed_at, UNIQUE(user_id, challenge_id, challenge_date) | Penyelesaian tantangan |

Tambahkan metadata sumber/reviewer/tanggal review dan riwayat publikasi sesuai kebutuhan. Gunakan UUID/tipe yang konsisten dengan database existing. Pertimbangkan index pada foreign key, user_id, waktu aktivitas, status publikasi dan urutan level.

**Relasi inti:** satu level memiliki banyak materi dan versi kuis; satu kuis memiliki banyak soal; satu soal memiliki banyak opsi. User memiliki banyak progres materi, attempt, transaksi XP dan achievement. Relasi user–lesson dan user–level adalah many-to-many melalui tabel progres. Satu user memiliki maksimal satu ringkasan streak.

### Kontrak endpoint (usulan)

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/academy/levels | Learning path published dan progres own-user jika login |
| GET | /api/academy/lessons/[id] | Materi sesuai akses level |
| POST | /api/academy/lessons/[id]/complete | Penyelesaian materi secara idempoten |
| POST | /api/academy/quizzes/[id]/attempts | Membuat attempt dan memberi soal tanpa kunci |
| POST | /api/academy/attempts/[id]/submit | Validasi, skor, progres dan reward atomik |
| GET | /api/academy/attempts/[id] | Hasil attempt milik user |
| GET | /api/academy/progress | Statistik dan riwayat milik user |
| GET | /api/academy/challenges/today | Tantangan hari ini |
| API CRUD | /api/admin/academy/... | Pengelolaan oleh admin terotorisasi |

Gunakan Zod dan response konsisten, termasuk 400 untuk validasi, 401/403 untuk akses, 404 untuk resource yang tidak ditemukan, 409 jika terjadi konflik yang bermakna, 500 untuk kegagalan internal dengan pesan aman. Data pribadi jangan di-cache bersama pengguna lain. API tidak menerima skor, XP, role atau user_id dari client sebagai sumber kebenaran.

## 11. Non-functional requirements dan keamanan

- **Stack:** Next.js App Router, React, TypeScript, Tailwind CSS, Lucide React, Supabase Auth/PostgreSQL/Storage, Zod, EQuran.id existing. Tidak mengganti framework atau menginisialisasi proyek baru.
- **Prerendering:** pertahankan konfigurasi existing; akses request-bound/uncached Supabase dan `connection()` di dalam boundary `Suspense` yang sesuai atau loading segment. Fallback deterministik. Hindari akses waktu aktual saat render awal client; jangan menyembunyikan warning dengan mematikan Cache Components.
- **Autentikasi:** ambil identitas server-side dari sesi Supabase yang tervalidasi; jangan mempercayai role/payload frontend. Pastikan akses admin dilindungi di halaman, API dan database.
- **RLS + GRANT:** aktifkan RLS pada setiap tabel yang sesuai, buat kebijakan least privilege, dan verifikasi GRANT eksplisit untuk PostgREST. User hanya membaca progresnya sendiri. Konten draft, jawaban benar, skor internal, ledger XP dan unlock tidak boleh dapat dibaca/ditulis bebas.
- **Mutasi sensitif:** gunakan jalur server terpercaya atau RPC terproteksi dengan auth.uid(), validasi ownership dan transaksi atomik. Jika memakai SECURITY DEFINER, batasi EXECUTE, tetapkan search_path aman dan lakukan pemeriksaan izin di fungsi. Jangan berikan service role key ke browser.
- **Profil Day 1:** pertahankan update kolom full_name, username, avatar_id saja; jangan memberi member hak mengubah role.
- **Data integrity:** constraint, index, timestamp consistent, idempotensi dan concurrency tests. Jangan menghapus tabel/data existing; gunakan migration terpisah yang dapat dijalankan terkontrol.
- **Privasi:** jangan menampilkan atau mengumpulkan data sensitif yang tidak dibutuhkan; admin monitoring memakai data agregat sejauh memungkinkan. Jangan mencatat token/password di log.
- **Performa:** hindari query N+1 dan pengambilan data yang berlebihan; pagination untuk tabel admin/riwayat; pisahkan data publik yang aman di-cache dari data per-user. Tampilkan loading state ketika request berlangsung.
- **Aksesibilitas/compatibility:** mobile/desktop, keyboard, focus state, kontras, dukungan dark mode, teks Arab RTL, dan PWA existing tidak regresi.

## 12. Acceptance criteria dan skenario uji

| ID | Skenario | Hasil yang diwajibkan |
|---|---|---|
| AC-01 | Guest membuka /academy | Learning path/preview published tampil; aktivitas yang memerlukan akun meminta login |
| AC-02 | Member baru login | Level 1 available; level 2–8 terkunci; progres awal berasal dari data aktual |
| AC-03 | Member membuka URL/API level yang terkunci | Akses ditolak server-side; tidak dapat mengubah status dengan client |
| AC-04 | Member menyelesaikan lesson dan refresh/login ulang | Progres tersimpan; reward pertama kali diberikan satu kali |
| AC-05 | Member mengirim kuis dengan skor 79% | Status gagal; level berikutnya tetap terkunci |
| AC-06 | Member memperoleh 80% tetapi materi wajib belum selesai | Syarat materi belum terpenuhi; level berikutnya tetap terkunci |
| AC-07 | Materi lengkap dan skor minimal 80% | Level selesai dan level berikutnya terbuka secara sah |
| AC-08 | Attempt telah submit | Skor/pembahasan dan review jawaban salah tersedia; hasil tetap tercatat ketika mengulang |
| AC-09 | Request submit/complete diulang atau berjalan paralel | Tidak ada duplikasi attempt final, level reward, XP, challenge reward ataupun achievement |
| AC-10 | Client memalsukan score, XP, role atau user_id | Nilai tidak dipercaya; akses ilegal ditolak |
| AC-11 | User belajar dua kali pada tanggal yang sama lalu hari berikutnya | Streak hari yang sama tidak bertambah; hari berikutnya bertambah satu |
| AC-12 | User melewatkan hari belajar | Streak berikutnya kembali 1; longest streak tetap dipertahankan |
| AC-13 | User menuntaskan daily challenge dua kali | Satu penyelesaian dan satu reward untuk tanggal/challenge terkait |
| AC-14 | Member A mencoba membaca progres/attempt Member B | Ditolak; RLS dan pembatas server teruji |
| AC-15 | Member mencoba akses URL/API admin | Ditolak; tidak bisa publish atau mengubah role |
| AC-16 | Admin membuat draft, review, publish | Draft tidak terlihat publik; hanya published yang memenuhi syarat data dapat diakses |
| AC-17 | Admin mengedit kuis setelah ada attempt | Hasil sebelumnya tetap konsisten dengan versi/snapshot |
| AC-18 | Konten terverifikasi belum tersedia | Empty state jujur; tidak ada dummy yang diklaim resmi atau skor palsu |
| AC-19 | Semua halaman Academy dibuka desktop/mobile dan dark mode | UI responsif, loading/error states bekerja; tidak ada duplicate route/hydration error |
| AC-20 | Regression test Day 1 | Login/logout, profil/avatar, bookmarks & pagination, tanda terakhir baca, Quran/audio, reminder/jadwal salat, PWA dan navigasi tetap berfungsi |
| AC-21 | Migration diterapkan pada environment uji | Tabel, relation, constraint, RLS dan GRANT tervalidasi; data Day 1 utuh |
| AC-22 | Typecheck, lint, tests dan production build | Lulus atau blocker dilaporkan secara faktual; tidak ada klaim pengujian yang tidak dilakukan |

## 13. Tahapan implementasi dan handoff

| Tahap | Fokus | Deliverable |
|---|---|---|
| A | Audit Day 1; migration dan data model; learning path, materi, penyimpanan progres; integrasi navigasi | Migration SQL + `DAY_2_STAGE_A_REPORT.md` |
| B | Kuis, server scoring, unlock, XP, streak, achievement, daily challenge, grafik progres | `DAY_2_STAGE_B_REPORT.md` + pengujian aturan bisnis |
| C | Admin Dashboard, pengelolaan guru/sumber, approval/publikasi, QA dan regression | `DAY_2_FINAL_REPORT.md` + checklist acceptance criteria |

- Mulai dari branch `day-2-academy` yang berasal dari main stabil. Verifikasi status Git dan commit Day 1 terlebih dahulu.
- Jalankan migration pada database pengembangan/ujian yang tepat, setelah memeriksa schema aktual. Jika migration harus diterapkan manual di Supabase SQL Editor, berikan file SQL dan langkah verifikasi; jangan menganggap migration sudah diterapkan hanya karena file ada di repo.
- Setelah tiap tahap, laporkan file berubah, dependency baru, migration, hasil pengujian aktual dan blocker. Jangan merekayasa data produksi maupun klaim lulus testing.
- Gunakan konfigurasi npm scripts existing untuk lint, typecheck, test dan production build. Uji akses RLS dengan sesi authenticated sebenarnya atau fixture test yang aman, bukan hanya SQL Editor sebagai admin.
- Sebelum merge ke main, pastikan acceptance criteria lulus, lakukan code review dan konfirmasi kesiapan.

## 14. Risiko dan keputusan yang perlu divalidasi

| Risiko/keputusan | Mitigasi |
|---|---|
| Belum tersedia materi/guru reviewer yang terverifikasi | Bangun alur teknis dengan fixture test terpisah; draft tidak dipublikasikan sampai verifikasi tersedia |
| Izin Supabase tidak cocok dengan API (pernah terjadi pada bookmark/reading progress) | Verifikasi privilege per tabel/kolom, RLS dan jalur insert/update sebelum integrasi |
| Manipulasi reward atau level unlock | Penilaian server, transaksi atomik, ledger idempoten dan uji request paralel |
| Perubahan konten merusak histori | Versioning/snapshot soal; archive alih-alih menghapus data riwayat |
| Batas model OpenCode dan ruang disk developer | Eksekusi A–C secara terpisah, hindari dependency tak diperlukan, simpan laporan tahap dan periksa kapasitas sebelum build |
| Nilai XP, badge, zona waktu default | Usulan awal pada §8.2; dapat dikonfigurasi dan dikalibrasi oleh pemilik produk |
| Jumlah lesson/soal dan media | Tentukan bersama peninjau konten; jangan membuat klaim kelengkapan kurikulum jika review belum dilakukan |

**Catatan:** PRD menetapkan spesifikasi Day 2 berdasarkan roadmap yang telah disepakati. Nama tabel/rute, nilai reward, dan kriteria badge usulan merupakan keputusan desain yang dapat direvisi. Dokumen ini tidak menyatakan bahwa implementasi, migration atau pengujian Day 2 telah selesai.
