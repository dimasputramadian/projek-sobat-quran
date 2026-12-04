-- ============================================================================
-- SobatQuran Quran Academy — LEVEL 7 content (ADDITIVE)
-- File: supabase/migrations/011_academy_level7_content.sql
--
-- Level 7: Tajwid Lanjutan
-- position=7, passing_score=80, status='in_review'
-- exactly 7 required lessons + 1 quiz v1 (10 questions, 40 options)
-- No schema/RLS/grant/RPC/frontend changes. Nothing is published automatically.
-- ============================================================================

begin;

-- LEVEL 7
insert into public.academy_levels (
  position, title, description, passing_score, status
)
values (
  7,
  'Tajwid Lanjutan',
  'Mempelajari Mad lanjutan: Mad ''Iwad, Mad Silah Qasirah dan Tawilah, Mad Badal, Mad Tamkin, Mad Farqi, Mad Lazim Kalimi, dan Mad Lazim Harfi; materi konseptual tanpa audio assessment.',
  80,
  'in_review'
)
on conflict (position) do update set
  title = excluded.title,
  description = excluded.description,
  passing_score = excluded.passing_score,
  status = 'in_review',
  updated_at = now();

-- Lesson 1: Mad 'Iwad
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 7),
  1,
  'Mad ''Iwad',
  'mad-iwad',
  true,
  $lesson$Tujuan belajar
Pengguna memahami konsep Mad 'Iwad dan mampu membedakan kondisi waqaf dari wasal.

Mad 'Iwad terjadi ketika pembaca berhenti (waqaf) pada kata yang berakhir fathah tanwin. Pada kondisi ini, bunyi tanwin diganti menjadi bacaan panjang.

Dalam sumber Kemenag yang digunakan pada Level 7 ini, Mad 'Iwad dibaca 2 harakat.

Model mental:
fathah tanwin
→ waqaf
→ Mad 'Iwad
→ 2 harakat

Poin penting:
- Kondisi waqaf merupakan bagian penting dari identifikasi Mad 'Iwad.
- Tidak setiap tanwin otomatis termasuk Mad 'Iwad.
- Jika bacaan diteruskan (wasal), jangan otomatis mengklasifikasikannya sebagai Mad 'Iwad.$lesson$,
  'Kementerian Agama Republik Indonesia — Al-Qur''an Hadis MTs Kelas VIII',
  'in_review',
  'Mad ''Iwad terjadi saat waqaf pada kata yang berakhir fathah tanwin dan dibaca 2 harakat menurut sumber Kemenag yang digunakan.',
  '["Mengenali Mad ''Iwad", "Memahami peran waqaf dalam Mad ''Iwad", "Membedakan kondisi waqaf dan wasal", "Menyebutkan panjang 2 harakat menurut sumber Kemenag yang digunakan"]'::jsonb,
  'Al-Qur''an Hadis MTs Kelas VIII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf',
  '[]'::jsonb,
  '[]'::jsonb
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

-- Lesson 2: Mad Silah Qasirah dan Tawilah
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 7),
  2,
  'Mad Silah Qasirah dan Tawilah',
  'mad-silah-qasirah-tawilah',
  true,
  $lesson$Tujuan belajar
Pengguna memahami perbedaan Mad Silah Qasirah dan Mad Silah Tawilah pada ha damir.

Mad Silah berkaitan dengan ha damir yang memenuhi syarat bacaan Silah dalam kondisi wasal.

Mad Silah Qasirah:
- ha damir memenuhi syarat Mad Silah;
- tidak diikuti hamzah;
- dalam sumber Kemenag yang digunakan pada Level 7 ini dibaca 2 harakat.

Mad Silah Tawilah:
- ha damir memenuhi syarat Mad Silah;
- diikuti hamzah;
- dalam sumber Kemenag yang digunakan pada Level 7 ini diajarkan dengan panjang 4–5 harakat.

Perbandingan:
ha damir + tidak diikuti hamzah
→ Mad Silah Qasirah

ha damir + diikuti hamzah
→ Mad Silah Tawilah

Contoh Qasirah:
وَنَحْنُ لَهُ مُسْلِمُونَ

Fokus level ini adalah mengenali pola secara konseptual. Aplikasi tidak menilai kualitas pengucapan pengguna.$lesson$,
  'Kementerian Agama Republik Indonesia — Al-Qur''an Hadis MTs Kelas VIII',
  'in_review',
  'Membedakan Mad Silah Qasirah dan Tawilah berdasarkan keberadaan hamzah setelah ha damir dalam kondisi bacaan Silah.',
  '["Mengenali Mad Silah Qasirah", "Mengenali Mad Silah Tawilah", "Membedakan Qasirah dan Tawilah berdasarkan keberadaan hamzah", "Memahami bahwa pembahasan Mad Silah terkait kondisi wasal"]'::jsonb,
  'Al-Qur''an Hadis MTs Kelas VIII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf',
  '["وَنَحْنُ لَهُ مُسْلِمُونَ"]'::jsonb,
  '[]'::jsonb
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

-- Lesson 3: Mad Badal
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 7),
  3,
  'Mad Badal',
  'mad-badal',
  true,
  $lesson$Tujuan belajar
Pengguna memahami konsep Mad Badal dan mampu mengenali contoh dasarnya.

Mad Badal berkaitan dengan perubahan hamzah menjadi huruf Mad yang sesuai dalam struktur bacaan.

Dalam sumber Kemenag yang digunakan pada Level 7 ini, Mad Badal dibaca 2 harakat.

Model mental:
hamzah
→ berubah menjadi huruf Mad yang sesuai
→ Mad Badal
→ 2 harakat

Contoh:
آمَنَ
إِيمَانًا
أُوتُوا
إِيتُونِي

Fokuskan identifikasi pada struktur bacaan, bukan hanya pada keberadaan huruf Mad secara umum.$lesson$,
  'Kementerian Agama Republik Indonesia — Al-Qur''an Hadis MTs Kelas VIII',
  'in_review',
  'Mad Badal berkaitan dengan perubahan hamzah menjadi huruf Mad yang sesuai dan dibaca 2 harakat menurut sumber Kemenag.',
  '["Mengenali Mad Badal", "Memahami konsep perubahan hamzah menjadi huruf Mad", "Menyebutkan panjang 2 harakat menurut sumber Kemenag", "Mengenali contoh Mad Badal"]'::jsonb,
  'Al-Qur''an Hadis MTs Kelas VIII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf',
  '["آمَنَ", "إِيمَانًا", "أُوتُوا", "إِيتُونِي"]'::jsonb,
  '[]'::jsonb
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

-- Lesson 4: Mad Tamkin
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 7),
  4,
  'Mad Tamkin',
  'mad-tamkin',
  true,
  $lesson$Tujuan belajar
Pengguna memahami pola Mad Tamkin dan mampu membedakannya dari jenis Mad lain.

Pada pembahasan Level 7, Mad Tamkin dikenali melalui pola dua ya yang berdekatan dalam satu kata:
- ya pertama terkait kasrah dan tasydid;
- ya berikutnya sukun;
- dalam sumber Kemenag yang digunakan dibaca 2 harakat.

Contoh:
أُمِّيِّينَ
عِلِّيِّينَ
الْحَوَارِيِّينَ

Model mental:
dua ya berdekatan
→ periksa tasydid, kasrah, dan ya sukun
→ Mad Tamkin
→ 2 harakat$lesson$,
  'Kementerian Agama Republik Indonesia — Al-Qur''an Hadis MTs Kelas VIII',
  'in_review',
  'Mad Tamkin dikenali melalui pola dua ya berdekatan dalam satu kata dan dibaca 2 harakat menurut sumber Kemenag.',
  '["Mengenali Mad Tamkin", "Memahami pola dua ya berdekatan", "Mengenali hubungan kasrah, tasydid, dan ya sukun", "Menyebutkan panjang 2 harakat menurut sumber Kemenag"]'::jsonb,
  'Al-Qur''an Hadis MTs Kelas VIII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf',
  '["أُمِّيِّينَ", "عِلِّيِّينَ", "الْحَوَارِيِّينَ"]'::jsonb,
  '[]'::jsonb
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

-- Lesson 5: Mad Farqi
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 7),
  5,
  'Mad Farqi',
  'mad-farqi',
  true,
  $lesson$Tujuan belajar
Pengguna memahami fungsi Mad Farqi sebagai pembeda dan mampu mengenali pola dasarnya.

Pada materi Kemenag yang digunakan, Mad Farqi dibahas ketika hamzah istifham bertemu hamzah wasal pada struktur alif-lam ma'rifah.

Dalam sumber Kemenag yang digunakan pada Level 7 ini, Mad Farqi dibaca 6 harakat.

Model mental:
hamzah istifham
+
hamzah wasal
→ Mad Farqi
→ 6 harakat

Contoh:
ءَآللّٰهُ
ءَآلذَّكَرَيْنِ

Fokuskan identifikasi pada struktur tersebut, bukan hanya pada panjang bacaannya.$lesson$,
  'Kementerian Agama Republik Indonesia — Al-Qur''an Hadis MTs Kelas VIII',
  'in_review',
  'Mad Farqi berfungsi sebagai pembeda; pada materi Kemenag dikenali melalui hamzah istifham yang bertemu hamzah wasal dan dibaca 6 harakat.',
  '["Mengenali Mad Farqi", "Memahami hubungan hamzah istifham dan hamzah wasal", "Memahami fungsi Mad Farqi sebagai pembeda", "Menyebutkan panjang 6 harakat menurut sumber Kemenag"]'::jsonb,
  'Al-Qur''an Hadis MTs Kelas VIII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf',
  '["ءَآللّٰهُ", "ءَآلذَّكَرَيْنِ"]'::jsonb,
  '[]'::jsonb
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

-- Lesson 6: Mad Lazim Kalimi
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 7),
  6,
  'Mad Lazim Kalimi',
  'mad-lazim-kalimi',
  true,
  $lesson$Tujuan belajar
Pengguna memahami konsep Mad Lazim Kalimi dan mampu membedakan Mukhaffaf Kalimi dari Musaqqal Kalimi.

Mad Lazim secara umum terjadi ketika huruf Mad bertemu sukun asli. Sukun asli berbeda dari sukun sementara yang muncul karena waqaf.

Mad Lazim Kalimi terjadi dalam satu kata.

Mad Lazim Mukhaffaf Kalimi:
- terjadi dalam satu kata;
- setelah huruf Mad terdapat sukun asli;
- tidak berupa tasydid;
- dalam sumber Kemenag yang digunakan dibaca 6 harakat.

Contoh:
ءَآلْـٰٔنَ

Mad Lazim Musaqqal Kalimi:
- terjadi dalam satu kata;
- setelah huruf Mad terdapat huruf bertasydid;
- dalam sumber Kemenag yang digunakan dibaca 6 harakat.

Contoh:
وَلَا الضَّآلِّينَ
الْحَآقَّةُ
الطَّآمَّةُ

Perbandingan:
Mukhaffaf Kalimi → sukun asli tanpa tasydid
Musaqqal Kalimi → terdapat tasydid setelah huruf Mad$lesson$,
  'Kementerian Agama Republik Indonesia — Al-Qur''an Hadis MTs Kelas IX',
  'in_review',
  'Mad Lazim Kalimi terjadi dalam satu kata dan dibagi menjadi Mukhaffaf Kalimi serta Musaqqal Kalimi; keduanya dibaca 6 harakat menurut sumber Kemenag.',
  '["Mengenali konsep Mad Lazim", "Mengenali Mad Lazim Kalimi", "Membedakan Mukhaffaf Kalimi dan Musaqqal Kalimi", "Menyebutkan panjang 6 harakat menurut sumber Kemenag"]'::jsonb,
  'Al-Qur''an Hadis MTs Kelas IX — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%209.pdf',
  '["ءَآلْـٰٔنَ", "وَلَا الضَّآلِّينَ", "الْحَآقَّةُ", "الطَّآمَّةُ"]'::jsonb,
  '[]'::jsonb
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

-- Lesson 7: Mad Lazim Harfi
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 7),
  7,
  'Mad Lazim Harfi',
  'mad-lazim-harfi',
  true,
  $lesson$Tujuan belajar
Pengguna memahami Mad Lazim Harfi dan merangkum seluruh materi Level 7.

Mad Lazim Harfi ditemukan pada pembacaan huruf muqatta'ah tertentu di awal surah. Tidak semua huruf muqatta'ah otomatis memiliki hukum yang sama.

Mad Lazim Harfi dibagi menjadi:
- Mad Lazim Mukhaffaf Harfi;
- Mad Lazim Musaqqal Harfi.

Pada jenis yang dipelajari dalam sumber Kemenag Level 7 ini, panjang bacaannya 6 harakat.

Contoh:
طسٓ

Peta ringkas Level 7:
- Mad 'Iwad → waqaf pada fathah tanwin;
- Mad Silah Qasirah → ha damir tanpa hamzah setelahnya;
- Mad Silah Tawilah → ha damir diikuti hamzah;
- Mad Badal → perubahan hamzah menjadi huruf Mad;
- Mad Tamkin → pola dua ya dalam satu kata;
- Mad Farqi → hamzah istifham bertemu hamzah wasal;
- Mad Lazim Kalimi → sukun asli dalam satu kata;
- Mad Lazim Harfi → huruf muqatta'ah tertentu di awal surah.

Lesson ini hanya merangkum hukum yang telah dipelajari dan tidak memperkenalkan jenis Mad baru.$lesson$,
  'Kementerian Agama Republik Indonesia — Al-Qur''an Hadis MTs Kelas IX',
  'in_review',
  'Mad Lazim Harfi berkaitan dengan huruf muqatta''ah tertentu di awal surah dan menjadi penutup sekaligus review seluruh Mad lanjutan Level 7.',
  '["Mengenali Mad Lazim Harfi", "Membedakan konsep Kalimi dan Harfi", "Mengenali pembagian Mukhaffaf Harfi dan Musaqqal Harfi", "Merangkum seluruh materi Mad lanjutan Level 7"]'::jsonb,
  'Al-Qur''an Hadis MTs Kelas IX — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%209.pdf',
  '["طسٓ"]'::jsonb,
  '[]'::jsonb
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

-- QUIZ LEVEL 7
insert into public.quizzes (
  level_id, title, version, passing_score, status
)
select
  (select id from public.academy_levels where position = 7),
  'Kuis Akhir Level 7 — Tajwid Lanjutan',
  1,
  80,
  'in_review'
on conflict (level_id, version) do update set
  title = excluded.title,
  passing_score = excluded.passing_score,
  status = excluded.status,
  updated_at = now();

with q as (
  select id as quiz_id
  from public.quizzes
  where level_id = (select id from public.academy_levels where position = 7)
    and version = 1
),
questions(position, prompt, explanation) as (
  values
    (1, 'Mad ''Iwad terjadi ketika...', 'Mad ''Iwad terjadi saat waqaf pada kata yang berakhir fathah tanwin. Dalam sumber Kemenag yang digunakan, bacaan ini dipanjangkan 2 harakat.'),
    (2, 'Mad Silah Qasirah berkaitan dengan...', 'Mad Silah Qasirah berkaitan dengan ha damir yang memenuhi syarat Mad Silah dan tidak diikuti hamzah.'),
    (3, 'Perbedaan utama Mad Silah Qasirah dan Mad Silah Tawilah adalah...', 'Mad Silah Tawilah terjadi ketika ha damir diikuti hamzah, sedangkan Qasirah tidak diikuti hamzah pada kondisi Mad Silah.'),
    (4, 'Lafaz آمَنَ pada pembahasan Mad lanjutan merupakan contoh...', 'آمَنَ digunakan sebagai contoh Mad Badal, yaitu perubahan hamzah menjadi huruf Mad yang sesuai dalam struktur bacaan.'),
    (5, 'Pada lafaz أُمِّيِّينَ, hukum Mad lanjutan yang dipelajari pada Level 7 adalah...', 'أُمِّيِّينَ merupakan contoh Mad Tamkin yang menampilkan pola dua ya berdekatan dalam satu kata.'),
    (6, 'Pada lafaz ءَآلذَّكَرَيْنِ, hukum Mad yang dipelajari pada Level 7 adalah...', 'Lafaz tersebut digunakan sebagai contoh Mad Farqi, yang berkaitan dengan hamzah istifham bertemu hamzah wasal pada struktur yang dipelajari.'),
    (7, 'Mad Lazim secara umum terjadi ketika huruf Mad bertemu...', 'Mad Lazim berkaitan dengan huruf Mad yang bertemu sukun asli, bukan sukun sementara karena waqaf.'),
    (8, 'Pada lafaz وَلَا الضَّآلِّينَ, hukum yang tepat adalah...', 'Pada lafaz tersebut, huruf Mad diikuti struktur tasydid dalam satu kata sehingga termasuk Mad Lazim Musaqqal Kalimi.'),
    (9, 'Mad Lazim Harfi ditemukan terutama pada...', 'Mad Lazim Harfi berkaitan dengan pembacaan huruf muqatta''ah tertentu pada awal surah.'),
    (10, 'Menurut contoh Kemenag, huruf س pada rangkaian طسٓ termasuk...', 'Huruf س pada rangkaian طسٓ merupakan contoh Mad Lazim Mukhaffaf Harfi dalam pembahasan huruf muqatta''ah dan dibaca 6 harakat menurut sumber Kemenag.')
)
insert into public.quiz_questions (
  quiz_id, position, prompt, explanation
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

-- Reset options only for this Level 7 quiz.
delete from public.quiz_options
where question_id in (
  select qq.id
  from public.quiz_questions qq
  where qq.quiz_id = (
    select id
    from public.quizzes
    where level_id = (select id from public.academy_levels where position = 7)
      and version = 1
  )
);

with q as (
  select id as quiz_id
  from public.quizzes
  where level_id = (select id from public.academy_levels where position = 7)
    and version = 1
),
opts(position, option_text, is_correct) as (
  values
    (1, 'berhenti pada kata yang berakhir fathah tanwin', true),
    (1, 'huruf Mad bertemu hamzah dalam satu kata', false),
    (1, 'ha damir diikuti hamzah', false),
    (1, 'huruf Mad bertemu sukun asli', false),
    (2, 'ha damir yang memenuhi syarat Mad Silah dan tidak diikuti hamzah', true),
    (2, 'hamzah istifham bertemu hamzah wasal', false),
    (2, 'dua ya berdekatan dalam satu kata', false),
    (2, 'waqaf pada kata yang berakhir fathah tanwin', false),
    (3, 'Mad Silah Tawilah terjadi ketika ha damir diikuti hamzah', true),
    (3, 'Mad Silah Qasirah hanya terjadi saat waqaf', false),
    (3, 'Mad Silah Tawilah terjadi karena tasydid', false),
    (3, 'Mad Silah Qasirah terjadi karena fathah tanwin', false),
    (4, 'Mad Badal', true),
    (4, 'Mad Tamkin', false),
    (4, 'Mad Farqi', false),
    (4, 'Mad Silah Tawilah', false),
    (5, 'Mad Tamkin', true),
    (5, 'Mad Badal', false),
    (5, 'Mad Farqi', false),
    (5, 'Mad Silah Tawilah', false),
    (6, 'Mad Farqi', true),
    (6, 'Mad Tamkin', false),
    (6, 'Mad Silah Qasirah', false),
    (6, 'Mad ''Iwad', false),
    (7, 'sukun asli', true),
    (7, 'fathah tanwin', false),
    (7, 'ha damir', false),
    (7, 'hamzah pada kata berikutnya', false),
    (8, 'Mad Lazim Musaqqal Kalimi', true),
    (8, 'Mad Lazim Mukhaffaf Harfi', false),
    (8, 'Mad Silah Tawilah', false),
    (8, 'Mad Tamkin', false),
    (9, 'huruf-huruf muqatta''ah di awal surah tertentu', true),
    (9, 'setiap akhir ayat', false),
    (9, 'semua kata yang memiliki alif', false),
    (9, 'setiap ha damir', false),
    (10, 'Mad Lazim Mukhaffaf Harfi', true),
    (10, 'Mad Lazim Musaqqal Kalimi', false),
    (10, 'Mad Farqi', false),
    (10, 'Mad Badal', false)
),
question_ids as (
  select qq.id as question_id, qq.position
  from q
  join public.quiz_questions qq
    on qq.quiz_id = q.quiz_id
)
insert into public.quiz_options (
  question_id, option_text, is_correct
)
select
  qi.question_id,
  o.option_text,
  o.is_correct
from opts o
join question_ids qi
  on qi.position = o.position;

commit;

-- ============================================================================
-- EXPECTED AFTER APPLY
-- Level 7: position=7, title='Tajwid Lanjutan', passing_score=80, in_review
-- Lessons: exactly 7, positions 1..7, required=true, in_review
-- Quiz: v1, passing_score=80, in_review
-- Questions: exactly 10
-- Options: exactly 40
-- Exactly 1 correct option/question
-- Level 8 and user-owned tables are not mutated.
-- ============================================================================
