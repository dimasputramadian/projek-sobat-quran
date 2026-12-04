-- ============================================================================
-- SobatQuran Day 2 — Quran Academy LEVEL 6 content (ADDITIVE)
-- File: supabase/migrations/010_academy_level6_content.sql
--
-- Level 6: Mad
--   position=6, title='Mad', passing_score=80, status='in_review'
--   exactly 7 required lessons (positions 1-7, status='in_review')
--   exactly 1 quiz version 1 'Kuis Akhir Level 6 — Mad'
--   10 MCQ, 4 options each, exactly 1 correct, explanation per question
--
-- Reuses existing Academy schema + quiz engine.
-- No schema/RLS/grant/RPC/API/frontend changes.
-- Nothing is published automatically.
-- Level 7+ and all user-owned progress/attempt/reward data are untouched.
-- ============================================================================

begin;

-- ============================================================================
-- LEVEL 6
-- ============================================================================

insert into public.academy_levels (
  position, title, description, passing_score, status
)
values (
  6,
  'Mad',
  'Mengenal konsep Mad dasar: huruf Mad, Mad Thabi''i/Mad Asli, Mad Wajib Muttasil, Mad Jaiz Munfasil, Mad ''Aridh Lissukun, dan Mad Layyin; konseptual saja; tanpa audio.',
  80,
  'in_review'
)
on conflict (position) do update set
  title = excluded.title,
  description = excluded.description,
  passing_score = excluded.passing_score,
  status = 'in_review',
  updated_at = now();

-- ============================================================================
-- LESSON 1 — Mengenal Mad dan Huruf Mad
-- ============================================================================

insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 6),
  1,
  'Mengenal Mad dan Huruf Mad',
  'mengenal-mad-dan-huruf-mad',
  true,
  $lesson$
Tujuan belajar
Pengguna memahami konsep dasar Mad dan mampu mengenali tiga pola huruf Mad.

Mad secara umum berkaitan dengan memanjangkan bacaan sesuai kaidah tajwid.

Tiga pola dasar huruf Mad:
- fathah + ا → Alif Mad
- dammah + وْ → Wawu Mad
- kasrah + يْ → Ya Mad

Artinya:
- Alif sebagai huruf Mad didahului fathah.
- Wawu sukun sebagai huruf Mad didahului dammah.
- Ya sukun sebagai huruf Mad didahului kasrah.
- Tidak setiap وْ atau يْ otomatis merupakan huruf Mad; harakat sebelumnya harus diperiksa.

Model mental:
temukan ا / وْ / يْ
→ cek harakat sebelumnya
→ tentukan apakah memenuhi pola huruf Mad

Contoh terverifikasi dari materi Kemenag:
- نَاصِرٌ
- خَاشِعُونَ
- سَبِيلٌ

Materi ini bersifat konseptual. Tidak ada audio dan aplikasi tidak menilai kualitas panjang bacaan pengguna.
$lesson$,
  $source$
Kementerian Agama Republik Indonesia — Al-Qur'an Hadis MTs Kelas VII
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%207.pdf
$source$,
  'in_review',
  'Mengenal konsep Mad dan tiga pola huruf Mad: fathah + ا, dammah + وْ, kasrah + يْ.',
  jsonb_build_array(
    'Memahami pengertian dasar Mad',
    'Mengenali Alif Mad setelah fathah',
    'Mengenali Wawu Mad setelah dammah',
    'Mengenali Ya Mad setelah kasrah',
    'Membedakan huruf Mad dari وْ atau يْ yang tidak memenuhi pola',
    'Menggunakan model temukan huruf → cek harakat → tentukan pola'
  ),
  'Al-Qur''an Hadis MTs Kelas VII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%207.pdf',
  jsonb_build_array(
    'نَاصِرٌ',
    'خَاشِعُونَ',
    'سَبِيلٌ',
    'fathah + ا → Alif Mad',
    'dammah + وْ → Wawu Mad',
    'kasrah + يْ → Ya Mad'
  ),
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

-- ============================================================================
-- LESSON 2 — Mad Thabi'i / Mad Asli
-- ============================================================================

insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 6),
  2,
  'Mad Thabi''i / Mad Asli',
  'mad-thabii-mad-asli',
  true,
  $lesson$
Tujuan belajar
Pengguna memahami Mad Thabi'i atau Mad Asli sebagai bentuk dasar Mad.

Mad Thabi'i juga disebut Mad Asli. Pada level ini, Mad Thabi'i dipahami sebagai bacaan Mad dasar sebelum ada sebab tambahan yang mengubah klasifikasinya.

Dalam sumber Kemenag yang digunakan pada Level 6 ini, Mad Thabi'i dibaca 2 harakat atau 1 alif.

Contoh terverifikasi:
- فِيهَا
- نُوحِيهَا

Contoh analisis:
فِي
→ kasrah + يْ
→ Ya Mad
→ Mad Thabi'i

Klasifikasi sederhana:
MAD
→ Mad Asli / Thabi'i
→ Mad Far'i

Lesson ini hanya memperkenalkan pembagian tersebut dan tidak membahas seluruh jenis Mad Far'i.
$lesson$,
  $source$
Kementerian Agama Republik Indonesia — Al-Qur'an Hadis MTs Kelas VII
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%207.pdf
$source$,
  'in_review',
  'Mad Thabi''i/Mad Asli sebagai bentuk dasar Mad, dibaca 2 harakat menurut sumber Kemenag yang digunakan.',
  jsonb_build_array(
    'Memahami Mad Thabi''i sebagai Mad Asli',
    'Memahami acuan 2 harakat / 1 alif pada sumber Kemenag yang digunakan',
    'Mengenali contoh فِيهَا dan نُوحِيهَا',
    'Mengenali pola kasrah + يْ pada فِي',
    'Memahami pembagian sederhana Mad Asli dan Mad Far''i'
  ),
  'Al-Qur''an Hadis MTs Kelas VII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%207.pdf',
  jsonb_build_array(
    'فِيهَا',
    'نُوحِيهَا',
    'فِي → kasrah + يْ → Ya Mad → Mad Thabi''i'
  ),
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

-- ============================================================================
-- LESSON 3 — Mad Wajib Muttasil
-- ============================================================================

insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 6),
  3,
  'Mad Wajib Muttasil',
  'mad-wajib-muttasil',
  true,
  $lesson$
Tujuan belajar
Pengguna dapat mengidentifikasi Mad Wajib Muttasil ketika huruf Mad bertemu hamzah dalam satu kata.

Aturan inti:
Mad Thabi'i + hamzah dalam SATU kata
→ Mad Wajib Muttasil

Muttasil berarti bersambung. Fokus identifikasinya adalah huruf Mad dan hamzah berada dalam satu kata.

Dalam sumber Kemenag yang digunakan pada Level 6 ini, Mad Wajib Muttasil diajarkan dengan panjang 5 harakat.

Contoh terverifikasi:
- جَاءَ
- يَشَاءُ
- سُوءَ
- بَلَاءٌ

Kata kunci:
satu kata = Muttasil

Materi ini bersifat konseptual dan tidak mengklaim bahwa aplikasi menilai kualitas panjang bacaan pengguna.
$lesson$,
  $source$
Kementerian Agama Republik Indonesia — Al-Qur'an Hadis MTs Kelas VII
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%207.pdf
$source$,
  'in_review',
  'Mad Wajib Muttasil: huruf Mad bertemu hamzah dalam satu kata; 5 harakat menurut sumber Kemenag yang digunakan.',
  jsonb_build_array(
    'Mengenali Mad Wajib Muttasil',
    'Mengenali pola Mad + hamzah dalam satu kata',
    'Memahami kata kunci satu kata = Muttasil',
    'Memahami acuan 5 harakat pada sumber Kemenag yang digunakan',
    'Mengenali contoh جَاءَ, يَشَاءُ, سُوءَ, dan بَلَاءٌ'
  ),
  'Al-Qur''an Hadis MTs Kelas VII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%207.pdf',
  jsonb_build_array(
    'جَاءَ',
    'يَشَاءُ',
    'سُوءَ',
    'بَلَاءٌ',
    'Mad + hamzah satu kata → Mad Wajib Muttasil'
  ),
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

-- ============================================================================
-- LESSON 4 — Mad Jaiz Munfasil
-- ============================================================================

insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 6),
  4,
  'Mad Jaiz Munfasil',
  'mad-jaiz-munfasil',
  true,
  $lesson$
Tujuan belajar
Pengguna dapat mengidentifikasi Mad Jaiz Munfasil ketika huruf Mad berada di akhir kata dan hamzah berada di awal kata berikutnya.

Aturan inti:
Mad pada akhir kata
+
hamzah pada awal kata berikutnya
→ Mad Jaiz Munfasil

Munfasil berarti terpisah. Huruf Mad dan hamzah berada pada dua kata berbeda.

Contoh terverifikasi:
إِنَّا أَنْزَلْنَاهُ

Pisahkan:
إِنَّا | أَنْزَلْنَاهُ

Huruf Mad berada pada kata pertama, sedangkan hamzah berada pada awal kata berikutnya.

Dalam sumber Kemenag yang digunakan pada Level 6 ini, Mad Jaiz Munfasil diajarkan dengan panjang 5 harakat.

Perbandingan:
- Mad + hamzah SATU kata → Mad Wajib Muttasil
- Mad + hamzah DUA kata → Mad Jaiz Munfasil
$lesson$,
  $source$
Kementerian Agama Republik Indonesia — Al-Qur'an Hadis MTs Kelas VII
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%207.pdf
$source$,
  'in_review',
  'Mad Jaiz Munfasil: huruf Mad di akhir kata bertemu hamzah pada awal kata berikutnya; 5 harakat menurut sumber Kemenag yang digunakan.',
  jsonb_build_array(
    'Mengenali Mad Jaiz Munfasil',
    'Mengenali pola Mad di akhir kata + hamzah di awal kata berikutnya',
    'Membedakan Muttasil satu kata dan Munfasil dua kata',
    'Memahami acuan 5 harakat pada sumber Kemenag yang digunakan',
    'Menganalisis contoh إِنَّا أَنْزَلْنَاهُ'
  ),
  'Al-Qur''an Hadis MTs Kelas VII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%207.pdf',
  jsonb_build_array(
    'إِنَّا أَنْزَلْنَاهُ',
    'إِنَّا | أَنْزَلْنَاهُ',
    'Mad + hamzah satu kata → Mad Wajib Muttasil',
    'Mad + hamzah dua kata → Mad Jaiz Munfasil'
  ),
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

-- ============================================================================
-- LESSON 5 — Mad 'Aridh Lissukun
-- ============================================================================

insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 6),
  5,
  'Mad ''Aridh Lissukun',
  'mad-aridh-lissukun',
  true,
  $lesson$
Tujuan belajar
Pengguna memahami Mad 'Aridh Lissukun sebagai Mad yang berkaitan dengan sukun sementara karena waqaf.

Aturan inti:
terdapat bacaan Mad
→ huruf setelahnya hidup
→ dibaca waqaf
→ huruf tersebut menjadi sukun sementara
→ Mad 'Aridh Lissukun

Jika bacaan diteruskan atau wasal sehingga tidak muncul sukun karena waqaf, jangan otomatis mengklasifikasikannya sebagai Mad 'Aridh Lissukun.

Dalam sumber Kemenag yang digunakan pada Level 6 ini, pilihan panjang ketika waqaf adalah:
- 2 harakat
- 4 harakat
- 6 harakat

Contoh untuk latihan identifikasi saat waqaf:
- بِرَبِّ النَّاسِ
- يُكَذِّبُ بِالدِّينِ
- يَا أَيُّهَا الْكَافِرُونَ

Fokus lesson ini adalah mengenali pengaruh waqaf terhadap klasifikasi Mad, bukan menilai kualitas suara pengguna.
$lesson$,
  $source$
Kementerian Agama Republik Indonesia — Al-Qur'an Hadis MTs Kelas VIII
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf
$source$,
  'in_review',
  'Mad ''Aridh Lissukun: Mad yang menjadi terkait sukun sementara karena waqaf; pilihan 2, 4, atau 6 harakat menurut sumber Kemenag yang digunakan.',
  jsonb_build_array(
    'Mengenali Mad ''Aridh Lissukun',
    'Memahami sukun sementara karena waqaf',
    'Membedakan kondisi waqaf dan wasal',
    'Memahami pilihan 2, 4, atau 6 harakat pada sumber Kemenag yang digunakan',
    'Mengenali contoh بِرَبِّ النَّاسِ, يُكَذِّبُ بِالدِّينِ, dan يَا أَيُّهَا الْكَافِرُونَ saat waqaf'
  ),
  'Al-Qur''an Hadis MTs Kelas VIII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf',
  jsonb_build_array(
    'بِرَبِّ النَّاسِ',
    'يُكَذِّبُ بِالدِّينِ',
    'يَا أَيُّهَا الْكَافِرُونَ',
    'waqaf → sukun sementara → Mad ''Aridh Lissukun'
  ),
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

-- ============================================================================
-- LESSON 6 — Mad Layyin
-- ============================================================================

insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 6),
  6,
  'Mad Layyin',
  'mad-layyin',
  true,
  $lesson$
Tujuan belajar
Pengguna dapat mengenali huruf Layyin dan membedakannya dari huruf Mad.

Pola huruf Layyin:
- fathah + وْ
- fathah + يْ

Perbandingan:
- dammah + وْ → Wawu sebagai huruf Mad
- fathah + وْ → huruf Layyin
- kasrah + يْ → Ya sebagai huruf Mad
- fathah + يْ → huruf Layyin

Dalam pembahasan Level 6, Mad Layyin dikenali ketika pola huruf Layyin tersebut dibaca dalam kondisi waqaf sesuai materi Kemenag.

Dalam sumber Kemenag yang digunakan pada Level 6 ini, Mad Layyin dapat dibaca:
- 2 harakat
- 4 harakat
- 6 harakat

Contoh terverifikasi:
- قُرَيْشٍ
- الصَّيْفِ
- الْبَيْتِ
- خَوْفٍ

Contoh analisis:
خَوْفٍ
→ terdapat وْ
→ sebelumnya fathah
→ dibaca waqaf sesuai kondisi materi
→ Mad Layyin

Materi ini tidak mengklaim aplikasi dapat menilai benar atau salah pengucapan pengguna.
$lesson$,
  $source$
Kementerian Agama Republik Indonesia — Al-Qur'an Hadis MTs Kelas VIII
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf
$source$,
  'in_review',
  'Mad Layyin: fathah + وْ atau fathah + يْ dalam kondisi waqaf sesuai materi; dibedakan dari huruf Mad.',
  jsonb_build_array(
    'Mengenali pola fathah + وْ',
    'Mengenali pola fathah + يْ',
    'Membedakan huruf Layyin dari Wawu Mad dan Ya Mad',
    'Memahami acuan 2, 4, atau 6 harakat pada sumber Kemenag yang digunakan',
    'Menganalisis contoh خَوْفٍ ketika waqaf'
  ),
  'Al-Qur''an Hadis MTs Kelas VIII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf',
  jsonb_build_array(
    'قُرَيْشٍ',
    'الصَّيْفِ',
    'الْبَيْتِ',
    'خَوْفٍ',
    'fathah + وْ → huruf Layyin',
    'fathah + يْ → huruf Layyin'
  ),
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

-- ============================================================================
-- LESSON 7 — Peta Lengkap Mad Dasar
-- ============================================================================

insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 6),
  7,
  'Peta Lengkap Mad Dasar',
  'peta-lengkap-mad-dasar',
  true,
  $lesson$
Tujuan belajar
Pengguna dapat merangkum seluruh Level 6 menjadi satu peta keputusan sebelum kuis. Tidak ada hukum Mad baru pada lesson ini.

Decision tree:

TEMUKAN POLA MAD

1. Huruf Mad dasar tanpa sebab tambahan yang dipelajari pada level ini
→ Mad Thabi'i

2. Mad bertemu hamzah
→ cek apakah satu kata atau dua kata

Satu kata
→ Mad Wajib Muttasil

Dua kata
→ Mad Jaiz Munfasil

3. Terkait waqaf
→ cek struktur sebelum berhenti

Mad yang diikuti huruf hidup lalu menjadi sukun sementara karena waqaf
→ Mad 'Aridh Lissukun

Fathah + وْ atau يْ dalam kondisi waqaf yang dipelajari
→ Mad Layyin

Ringkasan acuan panjang pada sumber Kemenag yang digunakan:
- Mad Thabi'i → 2 harakat
- Mad Wajib Muttasil → 5 harakat
- Mad Jaiz Munfasil → 5 harakat
- Mad 'Aridh Lissukun → 2 / 4 / 6 harakat
- Mad Layyin → 2 / 4 / 6 harakat

Angka di atas mengikuti sumber Kemenag yang digunakan dalam Level 6 ini dan tidak dimaksudkan sebagai klaim bahwa tidak terdapat variasi pengajaran lain.
$lesson$,
  $source$
Kementerian Agama Republik Indonesia — Al-Qur'an Hadis MTs Kelas VII
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%207.pdf

Kementerian Agama Republik Indonesia — Al-Qur'an Hadis MTs Kelas VIII
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf
$source$,
  'in_review',
  'Review seluruh Mad dasar Level 6 dalam decision tree: Thabi''i, Wajib Muttasil, Jaiz Munfasil, ''Aridh Lissukun, dan Layyin.',
  jsonb_build_array(
    'Merangkum seluruh materi Level 6',
    'Membedakan Mad Thabi''i, Wajib Muttasil, dan Jaiz Munfasil',
    'Mengenali pengaruh waqaf pada ''Aridh Lissukun',
    'Membedakan huruf Mad dan huruf Layyin',
    'Menggunakan decision tree untuk identifikasi konseptual'
  ),
  'Al-Qur''an Hadis MTs Kelas VII & VIII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%207.pdf',
  jsonb_build_array(
    'Mad Thabi''i → 2 harakat',
    'Mad Wajib Muttasil → 5 harakat menurut sumber Kemenag yang digunakan',
    'Mad Jaiz Munfasil → 5 harakat menurut sumber Kemenag yang digunakan',
    'Mad ''Aridh Lissukun → 2 / 4 / 6 harakat',
    'Mad Layyin → 2 / 4 / 6 harakat'
  ),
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

-- ============================================================================
-- QUIZ LEVEL 6
-- ============================================================================

insert into public.quizzes (
  level_id, title, version, passing_score, status
)
select
  (select id from public.academy_levels where position = 6),
  'Kuis Akhir Level 6 — Mad',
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
  where level_id = (select id from public.academy_levels where position = 6)
    and version = 1
),
questions(position, prompt, explanation) as (
  values
    (
      1,
      'Dalam ilmu tajwid, istilah Mad secara umum berkaitan dengan...',
      'Mad berkaitan dengan memanjangkan bacaan sesuai sebab dan kaidah tajwid.'
    ),
    (
      2,
      'Manakah pasangan pola huruf Mad yang benar?',
      'Tiga pola dasar huruf Mad adalah fathah + ا, dammah + وْ, dan kasrah + يْ.'
    ),
    (
      3,
      'Mad dasar yang tidak disebabkan oleh hamzah atau sukun tambahan yang dipelajari pada level ini disebut...',
      'Mad Thabi''i juga disebut Mad Asli dan menjadi bentuk dasar Mad pada pembahasan Level 6.'
    ),
    (
      4,
      'Dalam sumber Kemenag yang digunakan pada Level 6, Mad Thabi''i dibaca sepanjang...',
      'Dalam sumber Kemenag yang digunakan pada Level 6 ini, Mad Thabi''i dibaca 2 harakat atau 1 alif.'
    ),
    (
      5,
      'Mad Wajib Muttasil terjadi apabila...',
      'Mad Wajib Muttasil terjadi ketika huruf Mad bertemu hamzah dalam satu kata.'
    ),
    (
      6,
      'Pada bacaan إِنَّا أَنْزَلْنَاهُ, huruf Mad berada pada kata pertama dan hamzah berada pada awal kata berikutnya. Hukum bacaannya adalah...',
      'Huruf Mad dan hamzah berada pada dua kata berbeda, sehingga termasuk Mad Jaiz Munfasil.'
    ),
    (
      7,
      'Perbedaan utama Mad Wajib Muttasil dan Mad Jaiz Munfasil adalah...',
      'Pada Muttasil, huruf Mad dan hamzah berada dalam satu kata; pada Munfasil, keduanya berada pada dua kata.'
    ),
    (
      8,
      'Ketika bacaan yang memiliki Mad diikuti huruf hidup lalu dibaca waqaf sehingga huruf tersebut menjadi sukun sementara, hukum yang dipelajari pada Level 6 adalah...',
      'Sukun muncul karena waqaf, sehingga kondisi tersebut termasuk Mad ''Aridh Lissukun.'
    ),
    (
      9,
      'Pola yang menjadi dasar huruf Layyin adalah...',
      'Huruf Layyin berupa وْ atau يْ yang didahului fathah.'
    ),
    (
      10,
      'Jika lafaz خَوْفٍ dibaca dengan waqaf sesuai kondisi yang dipelajari pada Level 6, hukum Mad yang tepat adalah...',
      'Pada خَوْفٍ terdapat وْ yang didahului fathah. Ketika dibaca waqaf sesuai kondisi materi, termasuk Mad Layyin.'
    )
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

-- Reset options only for this Level 6 quiz.
delete from public.quiz_options
where question_id in (
  select qq.id
  from public.quiz_questions qq
  where qq.quiz_id = (
    select id
    from public.quizzes
    where level_id = (select id from public.academy_levels where position = 6)
      and version = 1
  )
);

with q as (
  select id as quiz_id
  from public.quizzes
  where level_id = (select id from public.academy_levels where position = 6)
    and version = 1
),
opts(position, option_text, is_correct) as (
  values
    -- Q1
    (1, 'Memantulkan suara huruf', false),
    (1, 'Memanjangkan bacaan', true),
    (1, 'Menyamarkan Mim Sukun', false),
    (1, 'Meleburkan dua huruf', false),

    -- Q2
    (2, 'fathah + ا, dammah + وْ, kasrah + يْ', true),
    (2, 'kasrah + ا, fathah + وْ, dammah + يْ', false),
    (2, 'dammah + ا, kasrah + وْ, fathah + يْ', false),
    (2, 'fathah + ب, dammah + م, kasrah + ن', false),

    -- Q3
    (3, 'Mad Thabi''i / Mad Asli', true),
    (3, 'Mad Layyin', false),
    (3, 'Mad Jaiz Munfasil', false),
    (3, 'Mad ''Aridh Lissukun', false),

    -- Q4
    (4, '1 harakat', false),
    (4, '2 harakat', true),
    (4, '5 harakat', false),
    (4, '6 harakat', false),

    -- Q5
    (5, 'huruf Mad bertemu hamzah dalam satu kata', true),
    (5, 'huruf Mad bertemu hamzah pada kata berikutnya', false),
    (5, 'fathah bertemu وْ atau يْ lalu waqaf', false),
    (5, 'huruf Mad berada di akhir ayat tanpa syarat lain', false),

    -- Q6
    (6, 'Mad Thabi''i', false),
    (6, 'Mad Wajib Muttasil', false),
    (6, 'Mad Jaiz Munfasil', true),
    (6, 'Mad Layyin', false),

    -- Q7
    (7, 'posisi huruf Mad dan hamzah berada dalam satu kata atau dua kata', true),
    (7, 'jenis huruf Mad yang digunakan', false),
    (7, 'ada atau tidaknya Mim Sukun', false),
    (7, 'semua Muttasil hanya terjadi ketika waqaf', false),

    -- Q8
    (8, 'Mad Wajib Muttasil', false),
    (8, 'Mad ''Aridh Lissukun', true),
    (8, 'Mad Jaiz Munfasil', false),
    (8, 'Mad Thabi''i', false),

    -- Q9
    (9, 'fathah sebelum وْ atau يْ', true),
    (9, 'dammah sebelum وْ atau يْ', false),
    (9, 'kasrah sebelum ا', false),
    (9, 'fathah sebelum hamzah', false),

    -- Q10
    (10, 'Mad Wajib Muttasil', false),
    (10, 'Mad Jaiz Munfasil', false),
    (10, 'Mad Layyin', true),
    (10, 'Mad Thabi''i', false)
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
-- MANUAL VERIFICATION
-- ============================================================================
-- Expected:
-- Level 6: position=6, title='Mad', passing_score=80, status='in_review'
-- Lessons: exactly 7, positions 1-7, required=true, status='in_review'
-- Quiz: exactly 1 v1, passing_score=80, status='in_review'
-- Questions: exactly 10
-- Options: exactly 40
-- Exactly 1 correct option per question
-- Level 7/8 untouched
-- No user progress/attempt/answer/XP/streak/achievement mutation
-- ============================================================================
