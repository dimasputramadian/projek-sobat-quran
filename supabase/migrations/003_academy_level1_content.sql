-- ============================================================================
-- SobatQuran Day 2 — Quran Academy LEVEL 1 content (ADDITIVE)
-- File: supabase/migrations/003_academy_level1_content.sql
--
-- - Does NOT modify supabase/migrations/002_day2_academy_schema.sql
-- - Does NOT touch any Day-1 table/data
-- - Does NOT run automatically; run manually in a controlled Supabase session
-- - Idempotent seeding (on conflict / not-exists guards) sebisa mungkin
-- - Level 1 + 7 lessons + kuis 10 soal dibuat "in_review"; Level 2-8 "draft"
-- - Tidak ada materi/ayat/hadis/sumber placeholder; sumber resmi Kemenag/LPMQ
-- - Kunci jawaban `quiz_options.is_correct` tetap SECRET; tidak diberi GRANT baru
--   dan RLS 002 tetap berlaku; scoring server-side via SECURITY DEFINER RPC.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- Additive columns for richer lesson metadata (nullable; existing rows intact).
-- Existing app/API can ignore these; schema existing remains valid.
-- ----------------------------------------------------------------------------
alter table public.academy_lessons
  add column if not exists slug text;
alter table public.academy_lessons
  add column if not exists short_description text;
alter table public.academy_lessons
  add column if not exists learning_objectives jsonb not null default '[]'::jsonb;
alter table public.academy_lessons
  add column if not exists source_title text;
alter table public.academy_lessons
  add column if not exists source_url text;
alter table public.academy_lessons
  add column if not exists examples jsonb not null default '[]'::jsonb;
alter table public.academy_lessons
  add column if not exists exercises jsonb not null default '[]'::jsonb;

-- Helpful additive index; does not alter existing constraints.
create index if not exists idx_academy_lessons_slug
  on public.academy_lessons (level_id, slug);

-- ============================================================================
-- LEVELS
-- ============================================================================

-- Level 1: Dasar Huruf Hijaiyah — in_review
insert into public.academy_levels (position, title, description, passing_score, status)
values (
  1,
  'Dasar Huruf Hijaiyah',
  'Mengenal huruf hijaiyah, arah membaca tulisan Arab, bentuk dasar huruf, serta harakat fathah, kasrah, dan dammah pada tingkat dasar. Makhraj/pelafalan mendalam dipelajari di level berikutnya.',
  80,
  'in_review'
)
on conflict (position) do update set
  title = excluded.title,
  description = excluded.description,
  passing_score = excluded.passing_score,
  status = excluded.status,
  updated_at = now();

-- Levels 2-8: tetap draft. Konten level ini tidak diisi di migration 003.
insert into public.academy_levels (position, title, description, passing_score, status)
values
  (2, 'Makharijul Huruf', 'Mengenal tempat keluarnya huruf dan kelompok makhraj', 80, 'draft'),
  (3, 'Sifat Huruf', 'Mengenal karakteristik dasar huruf beserta contoh yang benar', 80, 'draft'),
  (4, 'Nun Sukun dan Tanwin', 'Mengidentifikasi hukum nun sukun/tanwin dari contoh bacaan', 80, 'draft'),
  (5, 'Mim Sukun', 'Mengidentifikasi hukum mim sukun dari contoh bacaan', 80, 'draft'),
  (6, 'Mad', 'Mengenal jenis mad yang dipilih dalam kurikulum dan aturan dasar panjang bacaan', 80, 'draft'),
  (7, 'Tajwid Lanjutan', 'Mengintegrasikan identifikasi beberapa kaidah tajwid dan contoh bacaan', 80, 'draft'),
  (8, 'Praktik Membaca', 'Latihan penerapan/identifikasi teori dengan contoh bacaan terverifikasi; bukan evaluasi audio pengguna', 80, 'draft')
on conflict (position) do update set
  status = 'draft',
  updated_at = now();

-- ============================================================================
-- LEVEL 1 LESSONS (7, required=true, positions 1-7, in_review)
-- Original/paraphrase, bahasa Indonesia sederhana. Tidak copy panjang buku.
-- Tidak membuat ayat/hadis contoh. Tidak menguji/klaim makhraj/pelafalan.
-- ============================================================================

-- ---------- Lesson 1 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 1),
  1,
  'Mengenal Huruf Hijaiyah',
  'mengenal-huruf-hijaiyah',
  true,
  $lesson$Tujuan belajar
Kamu dapat menyebutkan apa itu huruf hijaiyah, mengenali 28 huruf dasar, dan mengenali bentuk dasar setiap huruf.

Pengertian singkat
Huruf hijaiyah adalah aksara atau huruf yang dipakai untuk menuliskan bahasa Arab dan membaca Al-Qur'an. Pada level ini kita hanya mengenali bentuk huruf, bukan membahas makhraj atau hukum tajwid secara mendalam.

Daftar huruf hijaiyah mengikuti sumber Kemenag
Urutan dasar berikut selaras dengan sumber utama Kemenag Kelas I MI. Setiap baris ditulis dalam bentuk Arab dan nama huruf; kamu tidak perlu menghafal nama dalam satu hari.

Arab | Nama
ا | Alif
ب | Ba
ت | Ta
ث | Tsa
ج | Jim
ح | Ha
خ | Kha
د | Dal
ذ | Dzal
ر | Ra
ز | Zay
س | Sin
ش | Syin
ص | Shad
ض | Dhad
ط | Ta
ظ | Zha
ع | Ain
غ | Ghain
ف | Fa
ق | Qaf
ك | Kaf
ل | Lam
م | Mim
ن | Nun
ه | Ha
و | Waw
ي | Ya

Jumlah huruf hijaiyah dasar adalah 28. Beberapa huruf memiliki bentuk dasar yang mirip tetapi jumlah atau posisi titik berbeda; perbedaan titik ada di lesson berikutnya.

Pengenalan bentuk huruf
- Bentuk dasar huruf dapat berubah sedikit saat berada di awal kata, tengah kata, atau akhir kata; level ini fokus pada bentuk dasar.
- Arah membaca tulisan Arab dari kanan ke kiri; ini dijelaskan khusus di Lesson 3.
- Titik (nuqṭah) adalah penanda pelengkap bentuk huruf, bukan bagian yang boleh diabaikan.

Latihan identifikasi sederhana
1. Lihat satu huruf Arab dan pilih nama huruf yang tepat.
2. Kelompokkan huruf berdasarkan bentuk dasar yang sama.
3. Bedakan huruf yang mirip berdasarkan jumlah/posisi titik.
4. Sebutkan bahwa tulisan Arab dibaca dari kanan ke kiri.

Catatan
Mengenali huruf bukan otomatis menilai pelafalan. Aplikasi tidak mengklaim "bacaan kamu benar" atau menilai pengucapan.$lesson$,
  'Al-Qur''an Hadis Kelas I MI — Kementerian Agama RI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf',
  'in_review',
  'Kenali huruf hijaiyah, 28 huruf dasar, bentuk huruf, dan latihan identifikasi sederhana.',
  '["Menyebutkan pengertian singkat huruf hijaiyah","Mengenali 28 huruf hijaiyah dasar sesuai sumber Kemenag","Mengenali bentuk dasar huruf","Mengidentifikasi huruf dengan latihan sederhana"]'::jsonb,
  'Al-Qur''an Hadis Kelas I MI — Kementerian Agama RI',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf',
  '["ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي","28 huruf hijaiyah dasar","Bentuk dasar huruf"]'::jsonb,
  '["Pilih nama huruf yang tepat untuk satu huruf Arab","Kelompokkan huruf mirip berdasarkan bentuk dasar","Bedakan huruf mirip berdasarkan titik"]'::jsonb

on conflict (level_id, position) do update set
  title = excluded.title,
  slug = excluded.slug,
  required = excluded.required,
  content = excluded.content,
  source = excluded.source,
  status = excluded.status,
  short_description = excluded.short_description,
  learning_objectives = excluded.learning_objectives,
  source_title = excluded.source_title,
  source_url = excluded.source_url,
  examples = excluded.examples,
  exercises = excluded.exercises,
  updated_at = now();

-- ---------- Lesson 2 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 1),
  2,
  'Mengenali Huruf yang Bentuknya Mirip',
  'mengenali-huruf-yang-bentuknya-mirip',
  true,
  $lesson$Tujuan belajar
Kamu dapat membedakan huruf yang bentuk dasarnya mirip berdasarkan bentuk dan titik, tanpa membahas makhraj secara mendalam.

Pengertian singkat
Sebagian huruf hijaiyah memiliki bentuk dasar yang sama atau hampir sama. Pembeda utama pada level ini adalah bentuk dan jumlah/posisi titik. Makhraj (tempat keluar huruf) akan dipelajari di level berikutnya.

Contoh kelompok
Berikut contoh kelompok yang sering tertukar. Perhatikan bentuk dasar dan titik; ini hanya pengenalan bentuk, bukan penilaian pelafalan.

1. ب ت ث
- ب (Ba): satu titik di bawah.
- ت (Ta): dua titik di atas.
- ث (Tsa): tiga titik di atas.
Bentuk dasarnya mirip; titiknya berbeda.

2. ج ح خ
- ج (Jim): satu titik di bawah.
- ح (Ha): tanpa titik.
- خ (Kha): satu titik di atas.
Bentuk dasarnya mirip; titiknya berbeda.

3. د ذ
- د (Dal): tanpa titik.
- ذ (Dzal): satu titik di atas.
Bentuk dasarnya mirip; titiknya berbeda.

4. ر ز
- ر (Ra): tanpa titik.
- ز (Zay): satu titik di atas.
Bentuk dasarnya mirip; titiknya berbeda.

5. س ش
- س (Sin): tanpa titik.
- ش (Syin): tiga titik di atas.
Bentuk dasarnya mirip; titiknya berbeda.

Fokus pada perbedaan bentuk dan titik
- Perhatikan jumlah titik.
- Perhatikan posisi titik (atas/bawah).
- Perhatikan bentuk dasar huruf.
Jangan menambahkan klaim makhraj atau hukum tajwid pada lesson ini.

Latihan singkat
1. Dari kelompok ب ت ث, mana huruf dengan dua titik di atas? Jawaban: ت.
2. Dari kelompok ج ح خ, mana huruf dengan satu titik di atas? Jawaban: خ.
3. Dari kelompok د ذ, mana huruf dengan satu titik di atas? Jawaban: ذ.
4. Dari kelompok ر ز, mana huruf dengan satu titik di atas? Jawaban: ز.
5. Dari kelompok س ش, mana huruf dengan tiga titik di atas? Jawaban: ش.$lesson$,
  'Al-Qur''an Hadis Kelas I MI — Kementerian Agama RI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf',
  'in_review',
  'Bedakan huruf mirip seperti ب ت ث, ج ح خ, د ذ, ر ز, س ش berdasarkan bentuk dan titik.',
  '["Membedakan bentuk dasar huruf mirip","Membedakan jumlah/posisi titik","Tidak membahas makhraj secara mendalam"]'::jsonb,
  'Al-Qur''an Hadis Kelas I MI — Kementerian Agama RI',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf',
  '["ب ت ث","ج ح خ","د ذ","ر ز","س ش"]'::jsonb,
  '["Bedakan ب ت ث","Bedakan ج ح خ","Bedakan د ذ","Bedakan ر ز","Bedakan س ش"]'::jsonb

on conflict (level_id, position) do update set
  title = excluded.title,
  slug = excluded.slug,
  required = excluded.required,
  content = excluded.content,
  source = excluded.source,
  status = excluded.status,
  short_description = excluded.short_description,
  learning_objectives = excluded.learning_objectives,
  source_title = excluded.source_title,
  source_url = excluded.source_url,
  examples = excluded.examples,
  exercises = excluded.exercises,
  updated_at = now();

-- ---------- Lesson 3 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 1),
  3,
  'Arah Membaca Tulisan Arab',
  'arah-membaca-tulisan-arab',
  true,
  $lesson$Tujuan belajar
Kamu dapat menjelaskan bahwa tulisan Arab dibaca dari kanan ke kiri dan menentukan urutan huruf pada contoh sederhana.

Arah membaca tulisan Arab
Tulisan Arab dibaca dari kanan ke kiri. Kata pertama berada di kanan; lalu pindah ke kiri. Di dalam kata, huruf pertama berada di kanan dan huruf berikutnya ke kiri. Ini berbeda dengan bahasa Indonesia yang dibaca dari kiri ke kanan.

Contoh visual sederhana
Perhatikan urutan huruf. Contoh ini hanya latihan arah baca, bukan ayat/hadis dan bukan penilaian pelafalan.

- ب ت ث: dibaca/urutkan ب (kanan) → ت → ث (kiri).
- د ذ ر ز: dibaca/urutkan د → ذ → ر → ز dari kanan ke kiri.
- س ش ص ض: dibaca/urutkan س → ش → ص → ض dari kanan ke kiri.
- ا ب ت ث: dibaca/urutkan ا → ب → ت → ث dari kanan ke kiri.

Cara membaca baris kanan-ke-kiri
1. Letakkan jari di huruf paling kanan.
2. Baca huruf itu dulu.
3. Geser ke kiri untuk huruf berikutnya.
4. Selesai di huruf paling kiri.

Referensi urutan pembelajaran/evaluasi
Sebagai referensi urutan pembelajaran dan evaluasi yang relevan, lihat Panduan Belajar Membaca Mushaf Al-Qur'an — LPMQ Kementerian Agama RI. Catatan penting: sumber kedua adalah Panduan Al-Qur'an Isyarat. Gunakan hanya sebagai referensi urutan/evaluasi yang relevan; JANGAN mengubah materi utama menjadi pembelajaran bahasa isyarat. Sumber utama materi tetap Al-Qur'an Hadis Kelas I MI Kementerian Agama RI.

Sumber utama materi: Al-Qur'an Hadis Kelas I MI — Kementerian Agama RI
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf

Referensi urutan/evaluasi: Panduan Belajar Membaca Mushaf Al-Qur'an — LPMQ Kementerian Agama RI
https://quran.kemenag.go.id/assets/files/Panduan-Belajar-Membaca-Mushaf-Al-Quran-Isyarat-Versi-PDF-Website.pdf

Latihan menentukan urutan huruf
1. Tentukan huruf pertama (paling kanan) dan huruf terakhir (paling kiri) pada ب ت ث.
2. Urutkan س ش ص ض dari kanan ke kiri.
3. Pada د ذ, huruf mana dibaca lebih dulu? Jawaban: د (kanan) lalu ذ (kiri).
4. Buat urutan ج ح خ dari kanan ke kiri. Jawaban: ج → ح → خ.$lesson$,
  'Al-Qur''an Hadis Kelas I MI — Kementerian Agama RI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf' || E'\n' || 'Referensi urutan/evaluasi (bukan bahasa isyarat): Panduan Belajar Membaca Mushaf Al-Qur''an — LPMQ Kementerian Agama RI' || E'\n' || 'https://quran.kemenag.go.id/assets/files/Panduan-Belajar-Membaca-Mushaf-Al-Quran-Isyarat-Versi-PDF-Website.pdf',
  'in_review',
  'Jelaskan tulisan Arab dibaca kanan ke kiri dengan contoh visual dan latihan urutan huruf.',
  '["Menjelaskan arah baca kanan ke kiri","Memberi contoh visual sederhana","Menentukan urutan huruf pada contoh sederhana"]'::jsonb,
  'Al-Qur''an Hadis Kelas I MI — Kementerian Agama RI',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf',
  '["ب ت ث","د ذ ر ز","س ش ص ض","ا ب ت ث"]'::jsonb,
  '["Tentukan huruf pertama/terakhir","Urutkan huruf kanan ke kiri","Tentukan urutan kelompok huruf"]'::jsonb

on conflict (level_id, position) do update set
  title = excluded.title,
  slug = excluded.slug,
  required = excluded.required,
  content = excluded.content,
  source = excluded.source,
  status = excluded.status,
  short_description = excluded.short_description,
  learning_objectives = excluded.learning_objectives,
  source_title = excluded.source_title,
  source_url = excluded.source_url,
  examples = excluded.examples,
  exercises = excluded.exercises,
  updated_at = now();

-- ---------- Lesson 4 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 1),
  4,
  'Harakat Fathah',
  'harakat-fathah',
  true,
  $lesson$Tujuan belajar
Kamu dapat mengenali tanda fathah َ, posisinya di atas huruf, bunyi dasar a, dan contoh sederhana.

Tanda fathah
Fathah ditulis tanda َ. Bunyi dasar huruf dengan fathah adalah a. Tanda ini berada di atas huruf.

Contoh
- بَ = ba
- تَ = ta
- جَ = ja
Contoh ini hanya pengenalan harakat dasar pada huruf, bukan penilaian pelafalan dan bukan pembuktian makhraj.

Posisi tanda
- Fathah di atas huruf.
- Bunyi dasar a.
- Tidak memberi tanda jika huruf sukun, tetapi level ini fokus fathah.

Latihan singkat
1. Tanda mana yang disebut fathah? Jawaban: َ.
2. Di mana fathah diletakkan? Jawaban: di atas huruf.
3. Bunyi dasar huruf dengan fathah? Jawaban: a.
4. Tambahkan fathah pada ب, ت, ج. Jawaban: بَ تَ جَ.$lesson$,
  'Al-Qur''an Hadis Kelas I MI — Kementerian Agama RI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf',
  'in_review',
  'Kenali tanda fathah َ, posisi di atas huruf, bunyi dasar a, contoh بَ تَ جَ.',
  '["Mengenali tanda َ","Mengetahui fathah di atas huruf","Mengetahui bunyi dasar a","Mengidentifikasi contoh dasar"]'::jsonb,
  'Al-Qur''an Hadis Kelas I MI — Kementerian Agama RI',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf',
  '["َ","بَ","تَ","جَ"]'::jsonb,
  '["Kenali tanda","Kenali posisi","Kenali bunyi dasar","Tambahkan fathah pada huruf"]'::jsonb

on conflict (level_id, position) do update set
  title = excluded.title,
  slug = excluded.slug,
  required = excluded.required,
  content = excluded.content,
  source = excluded.source,
  status = excluded.status,
  short_description = excluded.short_description,
  learning_objectives = excluded.learning_objectives,
  source_title = excluded.source_title,
  source_url = excluded.source_url,
  examples = excluded.examples,
  exercises = excluded.exercises,
  updated_at = now();

-- ---------- Lesson 5 ----------
-- ---------- Lesson 5 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 1),
  5,
  'Harakat Kasrah',
  'harakat-kasrah',
  true,
  $lesson$Tujuan belajar
Kamu dapat mengenali tanda kasrah ِ, mengetahui posisinya di bawah huruf, mengenali bunyi dasar i, dan membaca contoh sederhana.

Tanda kasrah
Kasrah ditulis dengan tanda ِ. Tanda ini berada di bawah huruf. Pada pembelajaran dasar, huruf yang diberi kasrah menghasilkan bunyi dasar i.

Contoh
- بِ = bi
- تِ = ti
- جِ = ji

Contoh ini digunakan untuk mengenali harakat dasar. Materi ini tidak menilai ketepatan makhraj atau pelafalan pengguna.

Posisi tanda
- Kasrah berada di bawah huruf.
- Bunyi dasarnya i.
- Bedakan dengan fathah yang berada di atas huruf dan menghasilkan bunyi dasar a.

Latihan singkat
1. Tanda mana yang disebut kasrah? Jawaban: ِ.
2. Di mana kasrah diletakkan? Jawaban: di bawah huruf.
3. Apa bunyi dasar huruf dengan kasrah? Jawaban: i.
4. Tambahkan kasrah pada ب, ت, ج. Jawaban: بِ تِ جِ.$lesson$,
  'Al-Qur''an Hadis Kelas I MI — Kementerian Agama RI' || E'\n' ||
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf',
  'in_review',
  'Mengenal tanda kasrah ِ, posisinya di bawah huruf, bunyi dasar i, serta contoh بِ تِ جِ.',
  '[
    "Mengenali tanda kasrah",
    "Mengetahui kasrah berada di bawah huruf",
    "Mengetahui bunyi dasar i",
    "Mengidentifikasi contoh dasar berharakat kasrah"
  ]'::jsonb,
  'Al-Qur''an Hadis Kelas I MI — Kementerian Agama RI',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf',
  '["ِ","بِ","تِ","جِ"]'::jsonb,
  '[
    "Kenali tanda kasrah",
    "Kenali posisi kasrah",
    "Kenali bunyi dasar i",
    "Tambahkan kasrah pada ب ت ج"
  ]'::jsonb

on conflict (level_id, position) do update set
  title = excluded.title,
  slug = excluded.slug,
  required = excluded.required,
  content = excluded.content,
  source = excluded.source,
  status = excluded.status,
  short_description = excluded.short_description,
  learning_objectives = excluded.learning_objectives,
  source_title = excluded.source_title,
  source_url = excluded.source_url,
  examples = excluded.examples,
  exercises = excluded.exercises,
  updated_at = now();


-- ---------- Lesson 6 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 1),
  6,
  'Harakat Dammah',
  'harakat-dammah',
  true,
  $lesson$Tujuan belajar
Kamu dapat mengenali tanda dammah ُ, mengetahui posisinya di atas huruf, mengenali bunyi dasar u, dan membaca contoh sederhana.

Tanda dammah
Dammah ditulis dengan tanda ُ. Tanda ini berada di atas huruf. Pada pembelajaran dasar, huruf yang diberi dammah menghasilkan bunyi dasar u.

Contoh
- بُ = bu
- تُ = tu
- جُ = ju

Contoh ini digunakan untuk mengenali harakat dasar. Materi ini tidak menilai ketepatan makhraj atau pelafalan pengguna.

Posisi tanda
- Dammah berada di atas huruf.
- Bunyi dasarnya u.
- Bedakan dengan fathah: keduanya berada di atas huruf, tetapi bentuk tanda dan bunyinya berbeda.

Latihan singkat
1. Tanda mana yang disebut dammah? Jawaban: ُ.
2. Di mana dammah diletakkan? Jawaban: di atas huruf.
3. Apa bunyi dasar huruf dengan dammah? Jawaban: u.
4. Tambahkan dammah pada ب, ت, ج. Jawaban: بُ تُ جُ.$lesson$,
  'Al-Qur''an Hadis Kelas I MI — Kementerian Agama RI' || E'\n' ||
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf',
  'in_review',
  'Mengenal tanda dammah ُ, posisinya di atas huruf, bunyi dasar u, serta contoh بُ تُ جُ.',
  '[
    "Mengenali tanda dammah",
    "Mengetahui dammah berada di atas huruf",
    "Mengetahui bunyi dasar u",
    "Mengidentifikasi contoh dasar berharakat dammah"
  ]'::jsonb,
  'Al-Qur''an Hadis Kelas I MI — Kementerian Agama RI',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf',
  '["ُ","بُ","تُ","جُ"]'::jsonb,
  '[
    "Kenali tanda dammah",
    "Kenali posisi dammah",
    "Kenali bunyi dasar u",
    "Tambahkan dammah pada ب ت ج"
  ]'::jsonb
)
on conflict (level_id, position) do update set
  title = excluded.title,
  slug = excluded.slug,
  required = excluded.required,
  content = excluded.content,
  source = excluded.source,
  status = excluded.status,
  short_description = excluded.short_description,
  learning_objectives = excluded.learning_objectives,
  source_title = excluded.source_title,
  source_url = excluded.source_url,
  examples = excluded.examples,
  exercises = excluded.exercises,
  updated_at = now();


-- ---------- Lesson 7 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 1),
  7,
  'Latihan A-I-U',
  'latihan-a-i-u',
  true,
  $lesson$Tujuan belajar
Kamu dapat membedakan fathah, kasrah, dan dammah serta mengenali bunyi dasar a, i, dan u.

Review tiga harakat
- Fathah َ berada di atas huruf → bunyi dasar a.
- Kasrah ِ berada di bawah huruf → bunyi dasar i.
- Dammah ُ berada di atas huruf → bunyi dasar u.

Contoh perbandingan
Huruf ب dapat diberi tiga harakat:

- بَ = ba
- بِ = bi
- بُ = bu

Huruf dasarnya tetap sama, yaitu ب. Harakat yang berbeda menghasilkan bunyi dasar yang berbeda.

Contoh lain
- تَ تِ تُ = ta, ti, tu
- جَ جِ جُ = ja, ji, ju

Latihan identifikasi
1. َ adalah fathah dan menghasilkan bunyi dasar a.
2. ِ adalah kasrah dan menghasilkan bunyi dasar i.
3. ُ adalah dammah dan menghasilkan bunyi dasar u.
4. بَ بِ بُ = ba, bi, bu.
5. تَ تِ تُ = ta, ti, tu.
6. جَ جِ جُ = ja, ji, ju.

Rangkuman Level 1
- Mengenal bentuk dasar huruf hijaiyah.
- Tulisan Arab dibaca dari kanan ke kiri.
- Huruf yang bentuknya mirip dapat dibedakan melalui bentuk dan titik.
- Fathah َ → a.
- Kasrah ِ → i.
- Dammah ُ → u.
- Makhraj dan pelafalan secara lebih mendalam dipelajari pada level berikutnya.
- Aplikasi tidak mengklaim dapat menentukan bahwa makhraj atau pelafalan pengguna sudah benar.$lesson$,
  'Al-Qur''an Hadis Kelas I MI — Kementerian Agama RI' || E'\n' ||
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf',
  'in_review',
  'Review fathah, kasrah, dammah dan latihan membedakan bunyi dasar A-I-U.',
  '[
    "Membedakan fathah kasrah dan dammah",
    "Mengenali bunyi dasar a i u",
    "Mengidentifikasi harakat pada contoh sederhana",
    "Merangkum materi Level 1"
  ]'::jsonb,
  'Al-Qur''an Hadis Kelas I MI — Kementerian Agama RI',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf',
  '[
    "بَ بِ بُ",
    "تَ تِ تُ",
    "جَ جِ جُ",
    "َ ِ ُ"
  ]'::jsonb,
  '[
    "Kenali tiga tanda harakat",
    "Bedakan bunyi dasar a i u",
    "Bandingkan بَ بِ بُ",
    "Rangkum Level 1"
  ]'::jsonb
)
on conflict (level_id, position) do update set
  title = excluded.title,
  slug = excluded.slug,
  required = excluded.required,
  content = excluded.content,
  source = excluded.source,
  status = excluded.status,
  short_description = excluded.short_description,
  learning_objectives = excluded.learning_objectives,
  source_title = excluded.source_title,
  source_url = excluded.source_url,
  examples = excluded.examples,
  exercises = excluded.exercises,
  updated_at = now();


-- ============================================================================
-- KUIS LEVEL 1
-- 10 soal, masing-masing 4 pilihan, tepat 1 jawaban benar.
-- Passing score 80.
-- Status tetap in_review.
-- ============================================================================

insert into public.quizzes (
  level_id,
  title,
  version,
  passing_score,
  status
)
select
  (select id from public.academy_levels where position = 1),
  'Kuis Akhir Level 1 — Dasar Huruf Hijaiyah',
  1,
  80,
  'in_review'
on conflict (level_id, version) do update set
  title = excluded.title,
  passing_score = excluded.passing_score,
  status = excluded.status,
  updated_at = now();


-- Insert / update 10 pertanyaan
with q as (
  select id as quiz_id
  from public.quizzes
  where level_id = (
    select id
    from public.academy_levels
    where position = 1
  )
  and version = 1
),
questions(position, prompt, explanation) as (
  values
    (
      1,
      'Dalam materi Level 1, berapa jumlah huruf hijaiyah dasar yang dikenalkan?',
      'Pada materi Level 1 dikenalkan 28 huruf hijaiyah dasar.'
    ),
    (
      2,
      'Tulisan Arab dibaca dari arah...',
      'Tulisan Arab dibaca dari kanan ke kiri.'
    ),
    (
      3,
      'Huruf mana yang bentuk dasarnya mirip dengan ب tetapi memiliki dua titik di atas?',
      'ب memiliki satu titik di bawah, sedangkan ت memiliki dua titik di atas.'
    ),
    (
      4,
      'Dalam kelompok ج ح خ, huruf mana yang memiliki satu titik di bawah?',
      'ج memiliki satu titik di bawah, ح tidak memiliki titik, dan خ memiliki satu titik di atas.'
    ),
    (
      5,
      'Dalam kelompok د ذ, huruf mana yang memiliki satu titik di atas?',
      'د tidak memiliki titik, sedangkan ذ memiliki satu titik di atas.'
    ),
    (
      6,
      'Tanda َ disebut fathah. Di mana posisinya dan apa bunyi dasarnya?',
      'Fathah berada di atas huruf dan menghasilkan bunyi dasar a.'
    ),
    (
      7,
      'Tanda ِ disebut kasrah. Di mana posisinya dan apa bunyi dasarnya?',
      'Kasrah berada di bawah huruf dan menghasilkan bunyi dasar i.'
    ),
    (
      8,
      'Tanda ُ disebut dammah. Di mana posisinya dan apa bunyi dasarnya?',
      'Dammah berada di atas huruf dan menghasilkan bunyi dasar u.'
    ),
    (
      9,
      'Bagaimana urutan bunyi dasar بَ بِ بُ?',
      'بَ = ba, بِ = bi, dan بُ = bu.'
    ),
    (
      10,
      'Dalam kelompok س ش, apa perbedaan utama keduanya?',
      'س tidak memiliki titik, sedangkan ش memiliki tiga titik di atas.'
    )
)
insert into public.quiz_questions (
  quiz_id,
  position,
  prompt,
  explanation
)
select
  q.quiz_id,
  questions.position,
  questions.prompt,
  questions.explanation
from q
cross join questions
on conflict (quiz_id, position) do update set
  prompt = excluded.prompt,
  explanation = excluded.explanation,
  updated_at = now();


-- Insert pilihan jawaban.
-- Karena migration ini BELUM pernah dijalankan, blok ini menghasilkan
-- tepat 4 opsi per pertanyaan pada eksekusi pertama.
with q as (
  select id as quiz_id
  from public.quizzes
  where level_id = (
    select id
    from public.academy_levels
    where position = 1
  )
  and version = 1
),
opts(position, option_text, is_correct) as (
  values

    -- Q1
    (1, '26', false),
    (1, '28', true),
    (1, '30', false),
    (1, '32', false),

    -- Q2
    (2, 'kanan ke kiri', true),
    (2, 'kiri ke kanan', false),
    (2, 'atas ke bawah', false),
    (2, 'bawah ke atas', false),

    -- Q3
    (3, 'ب', false),
    (3, 'ت', true),
    (3, 'ث', false),
    (3, 'ج', false),

    -- Q4
    (4, 'ج', true),
    (4, 'ح', false),
    (4, 'خ', false),
    (4, 'د', false),

    -- Q5
    (5, 'د', false),
    (5, 'ذ', true),
    (5, 'ر', false),
    (5, 'ز', false),

    -- Q6
    (6, 'di atas huruf dan bunyi dasar a', true),
    (6, 'di bawah huruf dan bunyi dasar a', false),
    (6, 'di atas huruf dan bunyi dasar i', false),
    (6, 'di bawah huruf dan bunyi dasar u', false),

    -- Q7
    (7, 'di bawah huruf dan bunyi dasar i', true),
    (7, 'di atas huruf dan bunyi dasar i', false),
    (7, 'di bawah huruf dan bunyi dasar a', false),
    (7, 'di atas huruf dan bunyi dasar u', false),

    -- Q8
    (8, 'di atas huruf dan bunyi dasar u', true),
    (8, 'di bawah huruf dan bunyi dasar u', false),
    (8, 'di atas huruf dan bunyi dasar a', false),
    (8, 'di bawah huruf dan bunyi dasar i', false),

    -- Q9
    (9, 'ba, bi, bu', true),
    (9, 'ba, bu, bi', false),
    (9, 'bi, ba, bu', false),
    (9, 'bu, bi, ba', false),

    -- Q10
    (10, 'س tanpa titik; ش memiliki tiga titik di atas', true),
    (10, 'س memiliki tiga titik; ش tanpa titik', false),
    (10, 'Keduanya tidak memiliki titik', false),
    (10, 'س memiliki satu titik; ش memiliki dua titik', false)
),
question_ids as (
  select
    qq.id as question_id,
    qq.position
  from q
  join public.quiz_questions qq
    on qq.quiz_id = q.quiz_id
)
insert into public.quiz_options (
  question_id,
  option_text,
  is_correct
)
select
  qi.question_id,
  o.option_text,
  o.is_correct
from opts o
join question_ids qi
  on qi.position = o.position
where not exists (
  select 1
  from public.quiz_options existing
  where existing.question_id = qi.question_id
    and existing.option_text = o.option_text
);


commit;

-- ============================================================================
-- VERIFICATION NOTES (jalankan manual setelah migration; tidak dieksekusi di sini)
-- ============================================================================
-- Level1 in_review; Level2-8 draft:
--   select position,title,status from public.academy_levels order by position;
-- 7 lessons required in_review positions 1-7:
--   select position,title,slug,required,status,source_title,source_url
--   from public.academy_lessons l join public.academy_levels v on v.id=l.level_id
--   where v.position=1 order by l.position;
-- No placeholder source:
--   select count(*) from public.academy_lessons
--   where source is null or source ~* '(placeholder|todo|tbd|dummy|lorem|example\.com|sumber\s*\?)';
-- Kuis 10 soal, 4 opsi, tepat 1 benar, passing 80, in_review:
--   select q.passing_score,q.status,count(distinct qq.id) questions
--   from public.quizzes q left join public.quiz_questions qq on qq.quiz_id=q.id
--   where q.level_id=(select id from public.academy_levels where position=1) group by q.id;
--   select qq.position, count(o.id) options, sum((o.is_correct)::int) correct
--   from public.quiz_questions qq join public.quiz_options o on o.question_id=qq.id
--   where qq.quiz_id=(select id from public.quizzes where level_id=(select id from public.academy_levels where position=1) and version=1)
--   group by qq.position order by qq.position;
-- Answer key NOT exposed:
--   schema 002 revoke all on quiz_options; grant select(id,question_id,option_text,created_at,updated_at);
--   is_correct readable only by admin RPC admin_get_answer_keys / server scoring.
