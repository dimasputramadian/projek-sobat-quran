-- ============================================================================
-- SobatQuran Quran Academy — LEVEL 8 content (ADDITIVE)
-- File: supabase/migrations/012_academy_level8_content.sql
--
-- Level 8: Praktik Membaca
-- position=8, passing_score=80, status='in_review'
-- Exactly 7 required lessons (positions 1-7, status='in_review')
-- Exactly 1 quiz version 1, 10 MCQ, 4 options each, exactly 1 correct
-- No schema/RLS/grant/RPC/frontend changes. Nothing is published automatically.
-- ============================================================================

begin;

-- ============================================================================
-- LEVEL 8
-- ============================================================================

insert into public.academy_levels (position, title, description, passing_score, status)
values (
  8,
  'Praktik Membaca',
  'Praktik terpadu dari materi Level 1-7: membaca teks secara bertahap, menemukan pola tajwid, menganalisis Nun Sukun/Tanwin, Mim Sukun, Mad dasar dan lanjutan, pengaruh waqaf, beberapa hukum dalam satu potongan ayat, dan self-practice. Tidak ada audio assessment.',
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
-- LESSON 1 — Strategi Membaca Al-Qur'an Bertahap
-- ============================================================================

insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 8),
  1,
  'Strategi Membaca Al-Qur''an Bertahap',
  'strategi-membaca-alquran-bertahap',
  true,
  $lesson$Tujuan belajar
Pengguna memahami workflow analisis mandiri untuk membaca Al-Qur'an tanpa audio assessment.

Workflow analisis ditetapkan sebagai LIHAT → IDENTIFIKASI → BACA → CEK → ULANGI:

1. Lihat teks dan harakat
2. Identifikasi pola huruf yang terlihat
3. Cari Nun Sukun atau Tanwin dalam teks
4. Cari Mim Sukun dalam teks
5. Cari pola Mad (Thabi'i, Wajib Muttasil, Jaiz Munfasil, dll.)
6. Perhatikan kondisi wasal/waqaf
7. Baca secara mandiri
8. Lakukan self-check konseptual

Poin penting:
- Jangan buru-buru membaca sebelum mengidentifikasi hukum yang relevan
- Gunakan Level 1–7 sebagai referensi
- Aplikasi tidak mendengarkan atau menilai suara pengguna

Model mental:
lihat teks → identifikasi hukum → baca dengan hukum yang sesuai → cek hasil → ulangi jika perlu$lesson$,
  'Kementerian Agama Republik Indonesia — Al-Qur''an Hadis MTs Kelas VIII',
  'in_review',
  'Strategi membaca Al-Qur''an bertahap: LIHAT → IDENTIFIKASI → BACA → CEK → ULANGI; analisis mandiri tanpa audio; referensi Level 1–7',
  jsonb_build_array(
    'Memahami workflow LIHAT → IDENTIFIKASI → BACA → CEK → ULANGI',
    'Mengidentifikasi hukum tajwid sebelum membaca',
    'Menggunakan Level 1–7 sebagai referensi hukum',
    'Melakukan self-check konseptual setelah membaca',
    'Mengetahui aplikasi tidak menilai suara pengguna'
  ),
  'Al-Qur''an Hadis MTs Kelas VIII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf',
  jsonb_build_array(
    'Workflow LIHAT → IDENTIFIKASI → BACA → CEK → ULANGI'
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
-- LESSON 2 — Praktik Nun Sukun dan Tanwin
-- ============================================================================

insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 8),
  2,
  'Praktik Nun Sukun dan Tanwin',
  'praktik-nun-sukun-dan-tanwin',
  true,
  $lesson$Tujuan belajar
Pengguna dapat mengidentifikasi Nun Sukun atau Tanwin dalam potongan Al-Qur'an dan menentukan hukum yang sesuai.

Model analisis:
temukan نْ / tanwin
→ lihat huruf setelahnya
→ klasifikasikan

Lima hukum Nun Sukun/Tanwin yang ditinjau:
- Izhar Halqi: Nun Sukun/Tanwin bertemu ء ه ع ح غ خ
- Idgham Bighunnah: Nun Sukun/Tanwin bertemu ي ن م و
- Idgham Bila Ghunnah: Nun Sukun/Tanwin bertemu ل ر
- Iqlab: Nun Sukun/Tanwin bertemu ب
- Ikhfa Haqiqi: Nun Sukun/Tanwin bertemu ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك

Review hukum dari Level 4 dalam bentuk praktik:

Contoh resmi verifikasi QS Al-Qadr ayat 3: خَيْرٌ مِنْ أَلْفِ شَهْرٍ

1. خَيْرٌ مِنْ
   → Tanwin bertemu huruf م
   → Idgham Bighunnah (dengan ghunnah)

2. مِنْ أَلْفِ
   → Nun Sukun bertemu hamzah (أ)
   → Izhar Halqi

Poin penting:
- Jangan menentukan panjang 6 harakat sebelum melihat huruf setelah
- Hukum ditentukan oleh karakter huruf setelah Nun Sukun/Tanwin
- Aplikasi membantu identifikasi konseptual, tidak menilai suara$lesson$,
  'Kementerian Agama Republik Indonesia — Al-Qur''an Hadis MTs Kelas VIII',
  'in_review',
  'Praktik Nun Sukun dan Tanwin: temukan نْ/tanwin → lihat huruf setelahnya → klasifikasikan hukum; contoh QS Al-Qadr ayat 3: خَيْرٌ مِنْ أَلْفِ شَهْرٍ; Idgham Bighunnah dan Izhar Halqi',
  jsonb_build_array(
    'Mengenali Nun Sukun atau Tanwin dalam teks',
    'Memperhatikan huruf setelah Nun Sukun/Tanwin',
    'Mengklasifikasikan lima hukum: Izhar Halqi, Idgham Bighunnah, Idgham Bila Ghunnah, Iqlab, dan Ikhfa Haqiqi',
    'Menerapkan pada QS Al-Qadr: ayat 3 (خَيْرٌ مِنْ أَلْفِ شَهْرٍ)'
  ),
  'Al-Qur''an Hadis MTs Kelas VIII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf',
  jsonb_build_array(
    'خَيْرٌ مِنْ → Idgham Bighunnah (tanwin bertemu م)',
    'مِنْ أَلْفِ → Izhar Halqi (Nun Sukun bertemu hamzah)'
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
-- LESSON 3 — Praktik Mim Sukun
-- ============================================================================

insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 8),
  3,
  'Praktik Mim Sukun',
  'praktik-mim-sukun',
  true,
  $lesson$Tujuan belajar
Pengguna dapat mengidentifikasi Mim Sukun dan menentukan hukum berdasarkan huruf berikutnya.

Decision tree:
temukan مْ
→ lihat huruf setelahnya

Jika ب (Ba) → Ikhfa Syafawi
Jika م (Mim berharakat) → Idgham Mimi
Selain ب dan م → Izhar Syafawi

Gunakan contoh Arab resmi yang sudah diverifikasi:

Contoh Ikhfa Syafawi:
- عَلَيْهِمْ بِوَكِيلٍ
  → Mim Sukun bertemu ب → Ikhfa Syafawi

Contoh Izhar Syafawi:
- وَأَنْتُمْ تَعْلَمُونَ
  → Mim Sukun bertemu ت → Izhar Syafawi

Contoh Idgham Mimi:
- وَلَكُمْ مَا كَسَبْتُمْ
  → Mim Sukun bertemu م → Idgham Mimi

Poin penting:
- Mim Sukun → huruf berikutnya → hukum
- Tidak perlu menjelaskan definisi panjang seperti Level 4
- Aplikasi membantu identifikasi konseptual$lesson$,
  'Kementerian Agama Republik Indonesia — Al-Qur''an Hadis MTs Kelas VIII',
  'in_review',
  'Praktik Mim Sukun: temukan مْ → lihat huruf setelahnya → tentukan hukum; tiga pilihan: Ikhfa Syafawi (bila bertemu ب), Idgham Mimi (bila bertemu م), Izhar Syafawi (selainnya); contoh verified dari Quran Kemenag',
  jsonb_build_array(
    'Mengenali Mim Sukun dalam teks Al-Qur''an',
    'Memperhatikan huruf setelah Mim Sukun',
    'Menerapkan decision tree: ب→Ikhfa Syafawi, م→Idgham Mimi, selain→Izhar Syafawi',
    'Menganalisis contoh: عَلَيْهِمْ بِوَكِيلٍ (Ikhfa Syafawi), وَأَنْتُمْ تَعْلَمُونَ (Izhar Syafawi), dan وَلَكُمْ مَا كَسَبْتُمْ (Idgham Mimi)'
  ),
  'Al-Qur''an Hadis MTs Kelas VIII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf',
  jsonb_build_array(
    'عَلَيْهِمْ بِوَكِيلٍ → Mim + ب → Ikhfa Syafawi',
    'وَأَنْتُمْ تَعْلَمُونَ → Mim + ت → Izhar Syafawi',
    'وَلَكُمْ مَا كَسَبْتُمْ → Mim + م → Idgham Mimi'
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
-- LESSON 4 — Praktik Mad dalam Bacaan
-- ============================================================================

insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 8),
  4,
  'Praktik Mad dalam Bacaan',
  'praktik-mad-dalam-bacaan',
  true,
  $lesson$Tujuan belajar
Pengguna dapat mengklasifikasikan pola Mad dalam potongan ayat menggunakan decision tree.

Gunakan decision tree:
TEMUKAN POLA MAD

Jika bentuk Mad dasar tanpa sebab tambahan:
→ Mad Thabi'i

Jika bertemu hamzah:
→ cek posisi

Satu kata:
→ Mad Wajib Muttasil

Dua kata:
→ Mad Jaiz Munfasil

Jika berkaitan dengan waqaf:
→ cek Mad 'Aridh Lissukun / Mad Layyin / Mad 'Iwad

Jika pola khusus:
→ cek Silah / Badal / Tamkin / Farqi / Lazim

Gunakan contoh Arab terverifikasi.

Contoh wajib:
- إِنَّا أَنْزَلْنَاهُ
  → Huruf Mad (alif pada إِنّا) berada di akhir kata pertama
  → Hamzah (alif pada أَنْزَلْنَاهُ) berada di awal kata kedua
  → Mad Jaiz Munfasil (terpisah dua kata)

Poin penting:
- Tidak perlu menjelaskan semua definisi dari awal
- Fokus pada proses klasifikasi
- Gunakan decision tree untuk mengidentifikasi jenis Mad$lesson$,
  'Kementerian Agama Republik Indonesia — Al-Qur''an Hadis MTs Kelas VIII',
  'in_review',
  'Praktik Mad dalam bacaan: decision tree klasifikasi Mad Thabi''i, Wajib Muttasil, Jaiz Munfasil, ''Aridh Lissukun, Layyin, dan variasi waqaf; fokus proses identifikasi bukan definisi panjang',
  jsonb_build_array(
    'Menggunakan decision tree: TEMUKAN POLA MAD → cek posisi hamzah → satu kata/kata berikutnya → waqaf',
    'Membedakan Mad Thabi''i, Mad Wajib Muttasil, Mad Jaiz Munfasil',
    'Mengenali pengaruh waqaf terhadap klasifikasi Mad',
    'Menganalisis contoh إِنَّا أَنْزَلْنَاهُ → Mad Jaiz Munfasil'
  ),
  'Al-Qur''an Hadis MTs Kelas VIII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf',
  jsonb_build_array(
    'إِنَّا أَنْزَلْنَاهُ → Mad Jaiz Munfasil',
    'Pola dasar → Mad Thabi''i'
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
-- LESSON 5 — Praktik Waqaf dan Perubahan Hukum
-- ============================================================================

insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 8),
  5,
  'Praktik Waqaf dan Perubahan Hukum',
  'praktik-waqaf-dan-perubahan-hukum',
  true,
  $lesson$Tujuan belajar
Pengguna dapat membedakan kondisi wasal dan waqaf, serta memahami bahwa waqaf dapat memengaruhi hukum Mad yang sudah dipelajari.

Fokus pada perbedaan:
WASAL → bacaan diteruskan
WAQAF → bacaan dihentikan

Jelaskan bahwa kondisi berhenti dapat memengaruhi hukum/panjang bacaan yang sudah dipelajari.

Review hanya hukum yang sudah ada:

1. Mad 'Iwad
   fathah tanwin + waqaf → Mad 'Iwad
   (bacaan panjang mengganti tanwin ketika berhenti)

2. Mad 'Aridh Lissukun
   huruf Mad + huruf hidup setelahnya menjadi sukun karena waqaf → Mad 'Aridh Lissukun

3. Mad Layyin
   fathah + وْ / يْ + kondisi waqaf → Mad Layyin

Gunakan contoh terverifikasi:

- خَوْفٍ untuk Mad Layyin

Poin penting:
- Jangan memperkenalkan daftar simbol waqaf baru secara mendalam
- Fokus pada perbedaan wasal vs waqaf
- Hukum Mad dapat berubah berdasarkan kondisi berhenti$lesson$,
  'Kementerian Agama Republik Indonesia — Al-Qur''an Hadis MTs Kelas VIII',
  'in_review',
  'Praktik Waqaf dan Perubahan Hukum: beda wasal (lanjut) vs waqaf (henti); Mad ''Iwad, Mad ''Aridh Lissukun, Mad Layyin terkondisi berhenti; contoh verifikasi resmi',
  jsonb_build_array(
    'Memahami perbedaan wasal dan waqaf',
    'Mengenali Mad ''Iwad: fathah tanwin + waqaf',
    'Mengenali Mad ''Aridh Lissukun: huruf Mad → sukun karena waqaf',
    'Mengenali Mad Layyin: fathah + وْ/يْ + waqaf',
    'Menerapkan pada contoh: خَوْفٍ → Mad Layyin'
  ),
  'Al-Qur''an Hadis MTs Kelas VIII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf',
  jsonb_build_array(
    'Mad Layyin: contoh خَوْفٍ saat waqaf',
    'Mad ''Iwad: fathah tanwin + waqaf',
    'Mad ''Aridh Lissukun: sukun sementara karena waqaf'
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
-- LESSON 6 — Analisis Tajwid dalam Potongan Ayat
-- ============================================================================

insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 8),
  6,
  'Analisis Tajwid dalam Potongan Ayat',
  'analisis-tajwid-potongan-ayat',
  true,
  $lesson$Tujuan belajar
Pengguna dapat menganalisis satu potongan ayat yang mengandung lebih dari satu hukum tajwid.

Workflow capstone:
1. Cari Nun Sukun/Tanwin
2. Cari Mim Sukun
3. Cari pola Mad
4. Perhatikan wasal/waqaf
5. Catat semua hukum yang ditemukan

Gunakan contoh resmi.

Wajib gunakan QS Al-Qadr ayat 3: خَيْرٌ مِنْ أَلْفِ شَهْرٍ

Analisis rinci:
- خَيْرٌ مِنْ → Idgham Bighunnah (tanwin bertemu م)
- مِنْ أَلْفِ → Izhar Halqi (Nun Sukun bertemu hamzah)

Satu rangkaian ayat dapat dianalisis menjadi beberapa hukum sekaligus.

Poin penting:
- Jangan membuat aplikasi menilai pembacaan audio
- Fokus pada identifikasi konseptual dari teks tertulis
- Capstone: menguji lebih dari satu hukum dalam satu rangkaian bacaan$lesson$,
  'Kementerian Agama Republik Indonesia — Al-Qur''an Hadis MTs Kelas VIII',
  'in_review',
  'Analisis Tajwid dalam Potongan Ayat: capstone workflow 5 langkah; satu potongan ayat dapat memiliki beberapa hukum; contoh QS Al-Qadr ayat 3: خَيْرٌ مِنْ → Idgham Bighunnah dan مِنْ أَلْفِ → Izhar Halqi; aplikasi membantu identifikasi konseptual',
  jsonb_build_array(
    'Menganalisis potongan ayat berganda hukum',
    'Menemukan Nun Sukun/Tanwin di awal analisis',
    'Menemukan Mim Sukun jika ada',
    'Mencari pola Mad',
    'Menganalisis kondisi wasal/waqaf',
    'Mencatat semua hukum yang ditemukan',
    'Menerapkan analisis pada QS Al-Qadr ayat 3: خَيْرٌ مِنْ أَلْفِ شَهْرٍ'
  ),
  'Al-Qur''an Hadis MTs Kelas VIII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf',
  jsonb_build_array(
    'خَيْرٌ مِنْ → Idgham Bighunnah',
    'مِنْ أَلْفِ شَهْرٍ → Izhar Halqi'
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
-- LESSON 7 — Praktik Terpadu: Final Reading Challenge
-- ============================================================================

insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url,
  examples, exercises
)
select
  (select id from public.academy_levels where position = 8),
  7,
  'Praktik Terpadu — Final Reading Challenge',
  'praktik-terpadu-final-reading-challenge',
  true,
  $lesson$Tujuan belajar
Ini lesson terakhir seluruh Quran Academy. Tidak memperkenalkan hukum tajwid baru.

Bagi menjadi 3 tahap:

Tahap 1 — Identifikasi
Pengguna mengamati teks dan menemukan kemungkinan hukum tajwid.

Tahap 2 — Analisis
Pengguna menentukan alasan:
- huruf apa yang ditemukan
- huruf setelahnya
- satu kata atau dua kata
- wasal atau waqaf
- sukun asli atau sementara

Tahap 3 — Baca Mandiri
Pengguna membaca sendiri berdasarkan hasil analisis.

Tampilkan workflow:
AMATI TEKS → IDENTIFIKASI → ANALISIS → BACA MANDIRI → SELF-CHECK

Akhiri dengan pesan edukatif:
SobatQuran membantu pengguna mengenali dan memahami kaidah tajwid. Penilaian kualitas pelafalan, makhraj, panjang bacaan, kefasihan, dan tartil tetap memerlukan pendengaran serta bimbingan guru/ustaz yang kompeten.

Jangan mengklaim Academy memberikan sertifikasi kemampuan membaca Al-Qur'an.

Workflow akhir:
AMATI TEKS
→ IDENTIFIKASI
→ ANALISIS
→ BACA MANDIRI
→ SELF-CHECK

Poin penting:
- Tidak memperkenalkan hukum tajwid baru di lesson ini
- Tiga tahap yang jelas: identifikasi, analisis, baca mandiri
- Pesan edukatif bahwa penilaian kualitas memerlukan guru/ustaz
- Aplikasi membantu identifikasi dan latihan konseptual$lesson$,
  'Kementerian Agama Republik Indonesia — Al-Qur''an Hadis MTs Kelas VIII',
  'in_review',
  'Praktik Terpadu — Final Reading Challenge: 3 tahap (Identifikasi → Analisis → Baca Mandiri); workflow AMATI TEKS → IDENTIFIKASI → ANALISIS → BACA MANDIRI → SELF-CHECK; edukatif: penilaian kualitas butuh guru/ustaz; tidak memberikan sertifikasi',
  jsonb_build_array(
    'Tahap 1: Identifikasi - amati teks temukan hukum tajwid',
    'Tahap 2: Analisis - tentukan alasan berdasarkan huruf, posisi, kata, wasal/waqaf',
    'Tahap 3: Baca Mandiri - bacalah berdasarkan hasil analisis',
    'Workflow: AMATI TEKS → IDENTIFIKASI → ANALISIS → BACA MANDIRI → SELF-CHECK',
    'Pesan edukatif: penilaian kualitas butuh guru/ustaz kompeten'
  ),
  'Al-Qur''an Hadis MTs Kelas VIII — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%208.pdf',
  jsonb_build_array(
    'Workflow AMATI TEKS → IDENTIFIKASI → ANALISIS → BACA MANDIRI → SELF-CHECK',
    '3 tahap: Identifikasi, Analisis, Baca Mandiri'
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
-- QUIZ LEVEL 8
-- ============================================================================

insert into public.quizzes (level_id, title, version, passing_score, status)
select
  (select id from public.academy_levels where position = 8),
  'Kuis Akhir Level 8 — Praktik Membaca',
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
  where level_id = (select id from public.academy_levels where position = 8)
    and version = 1
),
questions(position, prompt, explanation) as (
  values
    -- Q1: Strategi Analisis
    (1,
     'Saat menemukan Nun Sukun atau tanwin dalam potongan Al-Qur''an, langkah paling tepat berikutnya adalah...',
     'Hukum Nun Sukun/Tanwin ditentukan dengan memperhatikan huruf setelahnya.'),
    -- Q2: Idgham Bighunnah
    (2,
     'Pada potongan خَيْرٌ مِنْ, tanwin bertemu huruf م. Hukum yang tepat adalah...',
     'Tanwin bertemu م, yang termasuk kelompok Idgham Bighunnah.'),
    -- Q3: Izhar Halqi
    (3,
     'Pada potongan مِنْ أَلْفِ, Nun Sukun bertemu hamzah. Hukum yang tepat adalah...',
     'Hamzah termasuk huruf Izhar Halqi.'),
    -- Q4: Ikhfa Syafawi
    (4,
     'Pada potongan عَلَيْهِمْ بِوَكِيلٍ, Mim Sukun bertemu huruf ب. Hukum yang tepat adalah...',
     'Mim Sukun + ب → Ikhfa Syafawi.'),
    -- Q5: Izhar Syafawi
    (5,
     'Pada potongan وَأَنْتُمْ تَعْلَمُونَ, Mim Sukun pada أَنْتُمْ bertemu huruf ت. Hukum Mim Sukun yang tepat adalah...',
     'Mim Sukun yang bertemu selain ب dan م termasuk Izhar Syafawi.'),
    -- Q6: Mad Jaiz Munfasil
    (6,
     'Pada إِنَّا أَنْزَلْنَاهُ, huruf Mad berada pada akhir kata pertama dan hamzah berada pada awal kata berikutnya. Hukum yang tepat adalah...',
     'Mad dan hamzah berada pada dua kata berbeda sehingga termasuk Mad Jaiz Munfasil.'),
    -- Q7: Mad 'Iwad
    (7,
     'Jika pembaca berhenti pada kata yang berakhir fathah tanwin dalam kondisi yang memenuhi hukum yang telah dipelajari, Mad yang harus diperiksa adalah...',
     'Mad ''Iwad berkaitan dengan waqaf pada kata yang berakhir fathah tanwin.'),
    -- Q8: Mad Layyin
    (8,
     'Jika lafaz خَوْفٍ dibaca dengan waqaf sesuai kondisi yang dipelajari, hukum Mad yang tepat adalah...',
     'Pada خَوْفٍ terdapat وْ yang didahului fathah. Dalam kondisi waqaf yang dipelajari, termasuk Mad Layyin.'),
    -- Q9: Mad 'Aridh Lissukun
    (9,
     'Bacaan memiliki huruf Mad, lalu huruf setelahnya menjadi sukun sementara karena pembaca berhenti. Hukum yang harus diperiksa adalah...',
     'Ciri Mad ''Aridh Lissukun adalah munculnya sukun sementara akibat waqaf.'),
    -- Q10: Final Reading Challenge
    (10,
     'Perhatikan potongan خَيْرٌ مِنْ أَلْفِ شَهْرٍ. Pasangan analisis yang tepat adalah...',
     'Pada bagian pertama tanwin bertemu م, sehingga Idgham Bighunnah. Pada bagian kedua Nun Sukun bertemu hamzah, sehingga Izhar Halqi.')
)
insert into public.quiz_questions (quiz_id, position, prompt, explanation)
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

-- Safe option reset/reinsert (same pattern as migrations 008-011):
-- delete options for THIS quiz's questions ONLY; insert exactly 4 each (1 correct).
delete from public.quiz_options
where question_id in (
  select qq.id
  from public.quiz_questions qq
  where qq.quiz_id = (
    select id
    from public.quizzes
    where level_id = (select id from public.academy_levels where position = 8)
      and version = 1
  )
);

with q as (
  select id as quiz_id
  from public.quizzes
  where level_id = (select id from public.academy_levels where position = 8)
    and version = 1
),
opts(position, option_text, is_correct) as (
  values
    -- Q1 Strategi Analisis
    (1, 'melihat huruf setelah Nun Sukun atau tanwin', true),
    (1, 'langsung menentukan panjang 6 harakat', false),
    (1, 'mencari Mim Sukun', false),
    (1, 'selalu berhenti membaca', false),

    -- Q2 Idgham Bighunnah
    (2, 'Idgham Bighunnah', true),
    (2, 'Izhar Halqi', false),
    (2, 'Iqlab', false),
    (2, 'Ikhfa Haqiqi', false),

    -- Q3 Izhar Halqi
    (3, 'Izhar Halqi', true),
    (3, 'Idgham Bila Ghunnah', false),
    (3, 'Iqlab', false),
    (3, 'Ikhfa Haqiqi', false),

    -- Q4 Ikhfa Syafawi
    (4, 'Ikhfa Syafawi', true),
    (4, 'Izhar Syafawi', false),
    (4, 'Idgham Mimi', false),
    (4, 'Iqlab', false),

    -- Q5 Izhar Syafawi
    (5, 'Izhar Syafawi', true),
    (5, 'Idgham Mimi', false),
    (5, 'Ikhfa Syafawi', false),
    (5, 'Idgham Bighunnah', false),

    -- Q6 Mad Jaiz Munfasil
    (6, 'Mad Jaiz Munfasil', true),
    (6, 'Mad Wajib Muttasil', false),
    (6, 'Mad Layyin', false),
    (6, 'Mad Thabi''i', false),

    -- Q7 Mad 'Iwad
    (7, 'Mad ''Iwad', true),
    (7, 'Mad Badal', false),
    (7, 'Mad Tamkin', false),
    (7, 'Mad Farqi', false),

    -- Q8 Mad Layyin
    (8, 'Mad Layyin', true),
    (8, 'Mad Wajib Muttasil', false),
    (8, 'Mad Jaiz Munfasil', false),
    (8, 'Mad Thabi''i', false),

    -- Q9 Mad 'Aridh Lissukun
    (9, 'Mad ''Aridh Lissukun', true),
    (9, 'Mad Tamkin', false),
    (9, 'Mad Farqi', false),
    (9, 'Mad Silah Qasirah', false),

    -- Q10 Final Reading Challenge
    (10, 'خَيْرٌ مِنْ = Idgham Bighunnah dan مِنْ أَلْفِ = Izhar Halqi', true),
    (10, 'خَيْرٌ مِنْ = Iqlab dan مِنْ أَلْفِ = Ikhfa Haqiqi', false),
    (10, 'خَيْرٌ مِنْ = Izhar Halqi dan مِنْ أَلْفِ = Idgham Mimi', false),
    (10, 'keduanya termasuk Ikhfa Syafawi', false)
),
question_ids as (
  select qq.id as question_id, qq.position
  from q
  join public.quiz_questions qq on qq.quiz_id = q.quiz_id
)
insert into public.quiz_options (question_id, option_text, is_correct)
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
-- ============================================================================
-- Level 8: position=8, title='Praktik Membaca', passing_score=80, status=in_review
-- Lessons: exactly 7, positions 1-7, required=true, status=in_review
-- Quiz: exactly 1, version=1, title='Kuis Akhir Level 8 — Praktik Membaca', passing_score=80, status=in_review
-- Questions: exactly 10
-- Options: exactly 40 (4 per question)
-- Exactly 1 correct option per question
-- Level 1-7 tidak disentuh
-- Migrations 001-011 tidak berubah
-- No schema/RLS/grant/RPC/frontend changes
-- ============================================================================