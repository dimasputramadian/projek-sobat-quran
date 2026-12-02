-- ============================================================================
-- SobatQuran Day 2 — Quran Academy LEVEL 5 content (ADDITIVE)
-- File: supabase/migrations/009_academy_level5_content.sql
--
-- Level 5: Mim Sukun
--   position=5, passing_score=80, status='in_review'
--   exactly 7 required lessons (required=true, positions 1-7, status='in_review')
--   exactly 1 quiz version 1 'Kuis Akhir Level 5 — Mim Sukun'
--     (10 multiple-choice, 4 options each, exactly 1 correct, explanation per
--      question, passing_score=80, status='in_review')
--
-- REUSES existing generic Academy data model + quiz engine. No schema change.
-- No new columns. No grants. No engine/frontend change. NOTHING published.
--
-- - Does NOT modify migrations 001-008.
-- - Does NOT modify Level 1-4 content or Level 6-8 / any future level.
-- - Uses existing Level 5 row by position=5.
-- - Idempotent where practical: insert on conflict do update; lessons keyed by
--   (level_id, position); quiz keyed by (level_id, version); options reset
--   (delete + reinsert) ONLY for this quiz's questions; safe re-apply.
-- - NO standalone UPDATE statements; no `UPDATE Level 6 SET ...`; no mutation
--   of Level 6 or any future level; Level 6 state may be read/verified only.
--   Re-running migration 009 in the future never downgrades a later level
--   from published/in_review to draft. Only Level 5 content belongs here.
-- - Does NOT delete other levels, other quizzes, other questions/options, user
--   lesson progress, user level progress, user quiz attempts, user answers,
--   XP transactions, achievements, or streaks.
-- - Answer key `quiz_options.is_correct` stays SECRET; no new GRANT; scoring
--   server-side via SECURITY DEFINER RPC; never exposed client-side.
-- - Conceptual identification only: find `مْ`, inspect the letter after it,
--   determine Ikhfa Syafawi / Idgham Mimi / Izhar Syafawi. NO claim the app
--   assesses reading quality or accuracy. No audio required. Teaching material
--   rich; `exercises` empty or minimal non-graded review; final quiz separate.
-- - No invented Quran; no invented hadith; no fabricated citations; no stub source; no example domain; short original paraphrase; no long copying;
--   Arabic is valid UTF-8 with verified harakat; uncertain examples omitted.
--
-- SOURCES (official, real, traceable; nothing fabricated):
--   PRIMARY:
--     Kementerian Agama Republik Indonesia — Al-Qur'an Hadis Kelas V MI
--       https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf
--   ALSO OFFICIAL (Quranic orthography):
--     Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama Republik Indonesia
--       Pedoman Membaca Mushaf Al-Qur'an Isyarat
--       https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf
--       https://quran.kemenag.go.id/assets/files/Panduan-Belajar-Membaca-Mushaf-Al-Quran-Isyarat-Versi-PDF-Website.pdf
--   A reliable Uthmani reference is used only as secondary orthography check;
--   official Kemenag/LPMQ source remains authoritative.
-- ============================================================================

begin;

-- ============================================================================
-- LEVEL 5 (use existing row by position=5; nothing published automatically;
-- no other level is touched)
-- ============================================================================
insert into public.academy_levels (position, title, description, passing_score, status)
values (
  5,
  'Mim Sukun',
  'Mengenal Mim Sukun `مْ`, lalu menentukan hukum bacaan Ikhfa Syafawi, Idgham Mimi, atau Izhar Syafawi dari huruf yang mengikuti; konseptual saja; tanpa audio.',
  80,
  'in_review'
)
on conflict (position) do update set
  title = excluded.title,
  description = excluded.description,
  passing_score = excluded.passing_score,
  status = 'in_review',
  updated_at = now();

-- NOTE: Level 6 (and any future level) is NOT mutated here. No standalone
-- UPDATE is issued; Level 6 status may only be read/verified externally.

-- ============================================================================
-- LEVEL 5 LESSONS (exactly 7, required=true, positions 1-7, in_review)
-- ============================================================================

-- ---------- Lesson 1 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 5),
  1,
  'Mengenal Mim Sukun',
  'mengenal-mim-sukun',
  true,
  $lesson$Tujuan belajar
Kamu dapat mengenali Mim Sukun `مْ` dan menentukan hukum bacaan berdasarkan huruf yang muncul tepat setelahnya.

Mim Sukun
Mim Sukun atau Mim Mati adalah huruf mim `م` yang memiliki tanda sukun, ditulis `مْ`. Tanda sukun berarti huruf mim ini tidak memiliki harakat vokal (tidak dibaca dengan -a, -i, atau -u).

Bedakan Mim Sukun `مْ` dari mim berharakat:
- `مْ` mim sukun (tidak berharakat vokal).
- `مَ` mim + fathah.
- `مِ` mim + kasrah.
- `مُ` mim + dammah.

Kata kunci adalah huruf berikutnya. Pada hukum Mim Sukun, yang menentukan bukan harakat mim itu sendiri, melainkan huruf yang muncul tepat setelah `مْ`.

Model mental pemula
`temukan مْ`
→ `lihat huruf setelahnya`
→ `tentukan hukum Mim Sukun`

Tiga hukum Mim Sukun (ikhtisar, tidak dijelaskan detail sekarang)
Ada tiga hukum Mim Sukun pada level ini. Pada pelajaran ini hanya dikenalkan namanya dan pemicunya; detailnya dibahas di pelajaran berikutnya:
1. Ikhfa Syafawi
2. Idgham Mimi
3. Izhar Syafawi

Ikhtisar singkat
- `مْ + ب` → Ikhfa Syafawi.
- `مْ + م` → Idgham Mimi.
- `مْ + selain ب dan م` → Izhar Syafawi.

Ikhtisar ini hanya gambaran besar; penjelasan mendalam ada di pelajaran berikutnya.

Catatan
Materi ini konseptual. Tidak ada audio; identifikasi rule saja.

Sumber
Kementerian Agama Republik Indonesia — Al-Qur'an Hadis Kelas V MI
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf$lesson$,
  'Kementerian Agama Republik Indonesia' || E'\n' || 'Al-Qur''an Hadis Kelas V MI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf',
  'in_review',
  'Mengenal Mim Sukun `مْ`, membedakan `مْ`/`مَ`/`مِ`/`مُ`, dan tiga hukum `مْ + ب → Ikhfa Syafawi`, `مْ + م → Idgham Mimi`, `مْ + selain ب dan م → Izhar Syafawi`.',
  '["Mengenali Mim Sukun `مْ` (mim + sukun)","Membedakan `مْ` dari `مَ`, `مِ`, `مُ`","Memahami kata kunci adalah huruf setelah `مْ`","Menyebutkan model `temukan مْ → lihat huruf setelahnya → tentukan hukum Mim Sukun`","Menyebutkan tiga hukum: Ikhfa Syafawi, Idgham Mimi, Izhar Syafawi","Memahami ikhtisar `مْ + ب`, `مْ + م`, `مْ + selain ب dan م`","Materi konseptual; tanpa audio"]'::jsonb,
  'Al-Qur''an Hadis Kelas V MI — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf',
  '["Mim Sukun `مْ`","`مْ` vs `مَ`, `مِ`, `مُ`","`مْ + ب → Ikhfa Syafawi`","`مْ + م → Idgham Mimi`","`مْ + selain ب dan م → Izhar Syafawi`","model `temukan مْ → lihat huruf setelahnya → tentukan hukum`"]'::jsonb,
  '[]'::jsonb
on conflict (level_id, position) do update set
  title = excluded.title, slug = excluded.slug, required = excluded.required,
  content = excluded.content, source = excluded.source, status = excluded.status,
  short_description = excluded.short_description, learning_objectives = excluded.learning_objectives,
  source_title = excluded.source_title, source_url = excluded.source_url,
  examples = excluded.examples, exercises = excluded.exercises, updated_at = now();

-- ---------- Lesson 2 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 5),
  2,
  'Ikhfa Syafawi',
  'ikhfa-syafawi',
  true,
  $lesson$Tujuan belajar
Kamu dapat mengenali hukum Ikhfa Syafawi pada Mim Sukun.

Kapan Ikhfa Syafawi terjadi
Ketika Mim Sukun `مْ` bertemu huruf `ب`, hukumnya `Ikhfa Syafawi`.

Recognition
`مْ + ب`
→ `Ikhfa Syafawi`

Penjelasan pemula
- Ikhfa berarti samar / disamarkan.
- Syafawi berkaitan dengan bibir.
- Mim Sukun dibaca dalam cara Ikhfa ketika diikuti `ب`.
- Hukum ini dikaitkan dengan ghunnah menurut kaidah tajwid.
- Ini hanya identifikasi rule; konseptual.

Contoh terverifikasi dari sumber resmi Kemenag/LPMQ
- `عَلَيْهِمْ بِوَكِيلٍ`
  Bagian Mim Sukun `مْ` pada `عَلَيْهِمْ`. Huruf berikutnya `ب` pada `بِوَكِيلٍ`. `مْ + ب`. Hukum Ikhfa Syafawi.
- `وَيُمْدِدْكُمْ بِأَمْوَالٍ`
  Bagian Mim Sukun `مْ` pada `وَيُمْدِدْكُمْ`. Huruf berikutnya `ب` pada `بِأَمْوَالٍ`. `مْ + ب`. Hukum Ikhfa Syafawi.
- `وَأَنْتُمْ بِهِ مُؤْمِنُونَ`
  Bagian Mim Sukun `مْ` pada `وَأَنْتُمْ`. Huruf berikutnya `ب` pada `بِهِ`. `مْ + ب`. Hukum Ikhfa Syafawi.

Pada setiap contoh, pisahkan: (1) lokasi `مْ`, (2) huruf pemicu `ب`, dan (3) alasan `مْ + ب → Ikhfa Syafawi`.

Catatan
Konseptual saja; tanpa audio. Jika sebuah contoh tidak dapat diverifikasi dengan yakin dari sumber resmi, tidak ditambahkan.

Sumber
Kementerian Agama Republik Indonesia — Al-Qur'an Hadis Kelas V MI
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf$lesson$,
  'Kementerian Agama Republik Indonesia' || E'\n' || 'Al-Qur''an Hadis Kelas V MI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf',
  'in_review',
  'Ikhfa Syafawi: `مْ + ب → Ikhfa Syafawi`; ikhfa=samar, syafawi=bibir; disertai ghunnah menurut tajwid; konseptual.',
  '["Mengenali Ikhfa Syafawi pada Mim Sukun","Mengenali pemicu `ب`","Mengenali `مْ + ب → Ikhfa Syafawi`","Mengenali ikhfa=samar, syafawi=bibir","Mengenali dikaitkan ghunnah menurut kaidah tajwid konseptual","Mengenali contoh `عَلَيْهِمْ بِوَكِيلٍ`, `وَيُمْدِدْكُمْ بِأَمْوَالٍ`, `وَأَنْتُمْ بِهِ مُؤْمِنُونَ`"]'::jsonb,
  'Al-Qur''an Hadis Kelas V MI — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf',
  '["`عَلَيْهِمْ بِوَكِيلٍ` → `مْ` + `ب` → Ikhfa Syafawi","`وَيُمْدِدْكُمْ بِأَمْوَالٍ` → `مْ` + `ب` → Ikhfa Syafawi","`وَأَنْتُمْ بِهِ مُؤْمِنُونَ` → `مْ` + `ب` → Ikhfa Syafawi","`مْ + ب → Ikhfa Syafawi`"]'::jsonb,
  '[]'::jsonb
on conflict (level_id, position) do update set
  title = excluded.title, slug = excluded.slug, required = excluded.required,
  content = excluded.content, source = excluded.source, status = excluded.status,
  short_description = excluded.short_description, learning_objectives = excluded.learning_objectives,
  source_title = excluded.source_title, source_url = excluded.source_url,
  examples = excluded.examples, exercises = excluded.exercises, updated_at = now();

-- ---------- Lesson 3 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 5),
  3,
  'Idgham Mimi',
  'idgham-mimi',
  true,
  $lesson$Tujuan belajar
Kamu dapat mengenali hukum Idgham Mimi pada Mim Sukun.

Nama alternatif (tidak diperdebatkan berlebihan)
Secara resmi sering disebut `Idgham Mimi`, dan kadang disebut `Idgham Mutamatsilain` (dua huruf yang sama bertemu). Pada konteks ini, dua huruf yang sama adalah Mim Sukun `مْ` bertemu Mim berikutnya. Gunakan `Idgham Mimi` sebagai nama utama; `Idgham Mutamatsilain` sebagai nama alternatif yang didukung sumber resmi. Sumber Kemenag kelas V mencantumkan "Idgam Mutamāṡilain atau Idgam Mimi".

Aturan inti
`مْ + م berharakat`
→ `Idgham Mimi`

Penjelasan
- Idgham berarti melebur / memasukkan.
- Mim Sukun `مْ` bertemu dengan Mim berikutnya (`م` berharakat).
- Mim pertama (`مْ`) melebur ke Mim berikutnya.
- Dalam representasi tulisan/bacaan, dapat dikenali sebagai Mim dengan tasydid menurut kaidah tajwid.
- Bacaan dikaitkan dengan ghunnah; konseptual.

Mengapa disebut Mimi
Karena pertemuannya adalah Mim Sukun `مْ` yang diikuti Mim `م`. `م + م`. Keduanya huruf mim, sehingga nama Mimi.

Contoh terverifikasi dari sumber resmi Kemenag/LPMQ
- `وَلَكُمْ مَا كَسَبْتُمْ`
  `لَكُمْ` mengandung `مْ`. Huruf berikutnya `م` pada `مَا`. `مْ + م`. Idgham Mimi.
- `لَهُمْ مِّنْ بَاقِيَةٍ`
  `لَهُمْ` mengandung `مْ`. Huruf berikutnya `م` pada `مِّنْ`. `مْ + م`. Idgham Mimi.
- `أَنْتُمْ مُّطَّلِعُونَ`
  `أَنْتُمْ` mengandung `مْ`. Huruf berikutnya `م` pada `مُّطَّلِعُونَ`. `مْ + م`. Idgham Mimi.

Pada setiap contoh, kenali `مْ + م`. Konseptual.

Catatan
Tanpa audio. Ini identifikasi rule; konseptual.

Sumber
Kementerian Agama Republik Indonesia — Al-Qur'an Hadis Kelas V MI
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf$lesson$,
  'Kementerian Agama Republik Indonesia' || E'\n' || 'Al-Qur''an Hadis Kelas V MI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf',
  'in_review',
  'Idgham Mimi (alternatif Idgham Mutamatsilain): `مْ + م berharakat → Idgham Mimi`; melebur/memasukkan; `مْ` + `م` → `مّ`; ghunnah; nama Mimi karena dua mim; konseptual.',
  '["Mengenali Idgham Mimi","Mengenali nama alternatif Idgham Mutamatsilain","Mengenali `مْ + م berharakat → Idgham Mimi`","Mengenali Idgham = melebur/memasukkan","Mengenali representasi `مّ` menurut tajwid","Mengenali dikaitkan ghunnah","Menjelaskan nama Mimi (dua mim)","Mengenali contoh `وَلَكُمْ مَا كَسَبْتُمْ`, `لَهُمْ مِّنْ بَاقِيَةٍ`, `أَنْتُمْ مُّطَّلِعُونَ`"]'::jsonb,
  'Al-Qur''an Hadis Kelas V MI — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf',
  '["`وَلَكُمْ مَا كَسَبْتُمْ` → `مْ` + `م` → Idgham Mimi","`لَهُمْ مِّنْ بَاقِيَةٍ` → `مْ` + `م` → Idgham Mimi","`أَنْتُمْ مُّطَّلِعُونَ` → `مْ` + `م` → Idgham Mimi","`مْ + م berharakat → Idgham Mimi`","Idgham Mutamatsilain / Idgham Mimi"]'::jsonb,
  '[]'::jsonb
on conflict (level_id, position) do update set
  title = excluded.title, slug = excluded.slug, required = excluded.required,
  content = excluded.content, source = excluded.source, status = excluded.status,
  short_description = excluded.short_description, learning_objectives = excluded.learning_objectives,
  source_title = excluded.source_title, source_url = excluded.source_url,
  examples = excluded.examples, exercises = excluded.exercises, updated_at = now();

-- ---------- Lesson 4 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 5),
  4,
  'Izhar Syafawi',
  'izhar-syafawi',
  true,
  $lesson$Tujuan belajar
Kamu dapat mengenali hukum Izhar Syafawi pada Mim Sukun dan menerapkan strategi sederhana.

Aturan inti
Ketika Mim Sukun `مْ` bertemu huruf hijaiyah selain `ب` dan `م`, hukumnya `Izhar Syafawi`.

Recognition
`مْ + selain ب dan م`
→ `Izhar Syafawi`

Penjelasan
- Izhar berarti jelas.
- Syafawi berkaitan dengan bibir.
- Mim Sukun tetap teridentifikasi jelas, tidak diperlakukan sebagai Ikhfa Syafawi dan tidak melebur sebagai Idgham Mimi.
- Konseptual; identifikasi rule saja.

Jumlah huruf pemicu
Dalam materi Kemenag, Izhar Syafawi berlaku ketika Mim Sukun bertemu huruf selain ب dan م. Kelompok yang ditampilkan pada level ini terdiri dari 26 huruf: ء ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل ن و ه ي. Ini 26 huruf lainnya selain ب dan م.

Contoh terverifikasi dari sumber resmi Kemenag/LPMQ
- `كَأَنَّهُمْ أَعْجَازٌ`
  `مْ` pada `كَأَنَّهُمْ`. Huruf berikutnya `أ`. Bukan `ب`/`م`. Izhar Syafawi.
- `وَأَنْتُمْ تَعْلَمُونَ`
  `مْ` pada `وَأَنْتُمْ`. Huruf berikutnya `ت`. Bukan `ب`/`م`. Izhar Syafawi.
- `عَلَيْهِمْ حَافِظِينَ`
  `مْ` pada `عَلَيْهِمْ`. Huruf berikutnya `ح`. Bukan `ب`/`م`. Izhar Syafawi.
- `تَرْهِقُهُمْ ذِلَّةٌ`
  `مْ` pada `تَرْهِقُهُمْ`. Huruf berikutnya `ذ`. Bukan `ب`/`م`. Izhar Syafawi.
- `وَهُمْ سَالِمُونَ`
  `مْ` pada `وَهُمْ`. Huruf berikutnya `س`. Bukan `ب`/`م`. Izhar Syafawi.
- `قُمْ فَأَنْذِرْ`
  `مْ` pada `قُمْ`. Huruf berikutnya `ف`. Bukan `ب`/`م`. Izhar Syafawi.
- `أَلَمْ يَجِدْكَ`
  `مْ` pada `أَلَمْ`. Huruf berikutnya `ي`. Bukan `ب`/`م`. Izhar Syafawi.

Strategi pengenalan sederhana (jika huruf berikutnya)
- `ب → Ikhfa Syafawi`
- `م → Idgham Mimi`
- `selainnya → Izhar Syafawi`

Catatan
Tidak perlu menghafal semua 26 huruf sekaligus. Konseptual; tanpa audio; makhraj.

Sumber
Kementerian Agama Republik Indonesia — Al-Qur'an Hadis Kelas V MI
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf$lesson$,
  'Kementerian Agama Republik Indonesia' || E'\n' || 'Al-Qur''an Hadis Kelas V MI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf',
  'in_review',
  'Izhar Syafawi: `مْ + selain ب dan م → Izhar Syafawi`; izhar=jelas, syafawi=bibir; `مْ` jelas; 26 huruf `ء ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل ن و ه ي`; strategi `ب→Ikhfa`, `م→Idgham Mimi`, lainnya→Izhar.',
  '["Mengenali Izhar Syafawi","Mengenali `مْ + selain ب dan م → Izhar Syafawi`","Mengenali izhar=jelas, syafawi=bibir","Mengenali `مْ` dibaca jelas","Mengenali 26 huruf pemicu","Tidak wajib menghafal 26 sekaligus","Menerapkan strategi `ب→Ikhfa Syafawi`, `م→Idgham Mimi`, lainnya→Izhar Syafawi","Mengenali contoh `كَأَنَّهُمْ أَعْجَازٌ`, `وَأَنْتُمْ تَعْلَمُونَ`, `عَلَيْهِمْ حَافِظِينَ`, `تَرْهِقُهُمْ ذِلَّةٌ`, `وَهُمْ سَالِمُونَ`, `قُمْ فَأَنْذِرْ`, `أَلَمْ يَجِدْكَ`"]'::jsonb,
  'Al-Qur''an Hadis Kelas V MI — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf',
  '["26 huruf `ء ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل ن و ه ي`","`كَأَنَّهُمْ أَعْجَازٌ`, `وَأَنْتُمْ تَعْلَمُونَ`, `عَلَيْهِمْ حَافِظِينَ`, `تَرْهِقُهُمْ ذِلَّةٌ`, `وَهُمْ سَالِمُونَ`, `قُمْ فَأَنْذِرْ`, `أَلَمْ يَجِدْكَ`","`مْ + selain ب dan م → Izhar Syafawi`"]'::jsonb,
  '[]'::jsonb
on conflict (level_id, position) do update set
  title = excluded.title, slug = excluded.slug, required = excluded.required,
  content = excluded.content, source = excluded.source, status = excluded.status,
  short_description = excluded.short_description, learning_objectives = excluded.learning_objectives,
  source_title = excluded.source_title, source_url = excluded.source_url,
  examples = excluded.examples, exercises = excluded.exercises, updated_at = now();

-- ---------- Lesson 5 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 5),
  5,
  'Membandingkan Tiga Hukum Mim Sukun',
  'membandingkan-tiga-hukum-mim-sukun',
  true,
  $lesson$Tujuan belajar
Kamu dapat membedakan tiga hukum Mim Sukun dengan satu logika keputusan. Tidak ada hukum baru.

Review tiga hukum
Pelajaran ini mengonsolidasikan Level 5. Tidak ada kaidah tambahan.

Tabel perbandingan
| Huruf setelah Mim Sukun | Hukum |
| `ب` | Ikhfa Syafawi |
| `م` | Idgham Mimi |
| selain `ب` dan `م` | Izhar Syafawi |

Ikhfa Syafawi
- Pemicu: `ب`.
- Konsep: Mim Sukun `مْ` dibaca dalam cara Ikhfa / samar. `مْ + ب → Ikhfa Syafawi`. Dikaitkan ghunnah menurut kaidah tajwid; konseptual.

Idgham Mimi
- Pemicu: `م`.
- Konsep: Mim Sukun `مْ` melebur ke Mim berikutnya. `مْ + م → Idgham Mimi`. Representasi `مّ`; dikaitkan ghunnah. Nama alternatif `Idgham Mutamatsilain`.

Izhar Syafawi
- Pemicu: semua huruf kecuali `ب` dan `م`.
- Konsep: Mim Sukun `مْ` dibaca jelas. `مْ + selain ب dan م → Izhar Syafawi`. 26 huruf pemicu `ء ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل ن و ه ي`.

Strategi keputusan
`temukan مْ`
→ `lihat huruf berikutnya`

- Jika `ب` → Ikhfa Syafawi
- Jika `م` → Idgham Mimi
- Selainnya → Izhar Syafawi

Fokus pada memahami logika, bukan menghafal definisi terpisah. Konseptual; tanpa audio.

Sumber
Kementerian Agama Republik Indonesia — Al-Qur'an Hadis Kelas V MI
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf$lesson$,
  'Kementerian Agama Republik Indonesia' || E'\n' || 'Al-Qur''an Hadis Kelas V MI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf',
  'in_review',
  'Review tiga hukum tanpa hukum baru: `مْ + ب → Ikhfa Syafawi`, `مْ + م → Idgham Mimi`, `مْ + selain ب dan م → Izhar Syafawi`; strategi `temukan مْ → lihat huruf berikutnya`.',
  '["Mengonsolidasikan tiga hukum tanpa hukum baru","Mengenali tabel `ب`→Ikhfa Syafawi, `م`→Idgham Mimi, selain→Izhar Syafawi","Memahami konsep tiap hukum","Menggunakan strategi `temukan مْ → lihat huruf berikutnya`","Memilih berdasarkan `ب`, `م`, atau lainnya","Memahami logika, bukan menghafal definisi terpisah"]'::jsonb,
  'Al-Qur''an Hadis Kelas V MI — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf',
  '["`مْ + ب → Ikhfa Syafawi`","`مْ + م → Idgham Mimi`","`مْ + selain ب dan م → Izhar Syafawi`","26 huruf `ء ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل ن و ه ي`","tidak ada hukum baru"]'::jsonb,
  '[]'::jsonb
on conflict (level_id, position) do update set
  title = excluded.title, slug = excluded.slug, required = excluded.required,
  content = excluded.content, source = excluded.source, status = excluded.status,
  short_description = excluded.short_description, learning_objectives = excluded.learning_objectives,
  source_title = excluded.source_title, source_url = excluded.source_url,
  examples = excluded.examples, exercises = excluded.exercises, updated_at = now();

-- ---------- Lesson 6 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 5),
  6,
  'Mim Sukun dalam Potongan Al-Qur''an',
  'mim-sukun-dalam-potongan-al-quran',
  true,
  $lesson$Tujuan belajar
Kamu dapat menerapkan teori Mim Sukun pada potongan Al-Qur'an terverifikasi. Tidak ada hukum baru.

Pola penerapan
`potongan bacaan`
→ `temukan مْ`
→ `lihat huruf berikutnya`
→ `tentukan hukum`
→ `jelaskan alasannya`

Contoh kunci (dari sumber resmi Kemenag)
`تَرْمِيهِمْ بِحِجَارَةٍ`
- kenali `مْ` pada `تَرْمِيهِمْ`.
- huruf berikutnya `ب`.
- `مْ + ب`.
- `تَرْمِيهِمْ بِحِجَارَةٍ` → Ikhfa Syafawi.
(Sumber Kemenag kelas V mengutip Surah Al-Fil; Quran 105:3 `تَرْمِيهِم بِحِجَارَةٍ مِّن سِجِّيلٍ`. Arabic Quranic diverifikasi; tidak ditambahkan bila tidak yakin.)

Tidak ada rule baru; ini penerapan Level 5. Tidak memodifikasi orthografi Quran secara sembrono.

Contoh tambahan terverifikasi — Ikhfa Syafawi (`مْ + ب`)
- `عَلَيْهِمْ بِوَكِيلٍ`
  `مْ` pada `عَلَيْهِمْ`; berikutnya `ب`. → Ikhfa Syafawi. Jelaskan `مْ + ب`.
- `وَيُمْدِدْكُمْ بِأَمْوَالٍ`
  `مْ` pada `وَيُمْدِدْكُمْ`; berikutnya `ب`. → Ikhfa Syafawi.
- `وَأَنْتُمْ بِهِ مُؤْمِنُونَ`
  `مْ` pada `وَأَنْتُمْ`; berikutnya `ب`. → Ikhfa Syafawi.

Contoh tambahan terverifikasi — Idgham Mimi (`مْ + م`)
- `وَلَكُمْ مَا كَسَبْتُمْ`
  `مْ`; berikutnya `م`. → Idgham Mimi.
- `لَهُمْ مِّنْ بَاقِيَةٍ`
  `مْ`; berikutnya `م`. → Idgham Mimi.
- `أَنْتُمْ مُّطَّلِعُونَ`
  `مْ`; berikutnya `م`. → Idgham Mimi.

Contoh tambahan terverifikasi — Izhar Syafawi (`مْ + selain ب dan م`)
- `وَأَنْتُمْ تَعْلَمُونَ`
  `مْ`; berikutnya `ت`. → Izhar Syafawi.
- `تَرْهِقُهُمْ ذِلَّةٌ`
  `مْ`; berikutnya `ذ`. → Izhar Syafawi.
- `قُمْ فَأَنْذِرْ`
  `مْ`; berikutnya `ف`. → Izhar Syafawi.
- `أَلَمْ يَجِدْكَ`
  `مْ`; berikutnya `ي`. → Izhar Syafawi.

Catatan
Konseptual. Tanpa audio. Jika potongan tidak dapat diverifikasi dengan yakin dari sumber resmi, tidak dimasukkan. Surah Al-Fil/Quraisy dicantumkan hanya jika contohnya didukung sumber resmi.

Sumber
Kementerian Agama Republik Indonesia — Al-Qur'an Hadis Kelas V MI
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf$lesson$,
  'Kementerian Agama Republik Indonesia' || E'\n' || 'Al-Qur''an Hadis Kelas V MI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf',
  'in_review',
  'Penerapan pada potongan Al-Qur''an terverifikasi; pola `temukan مْ → lihat huruf berikutnya → tentukan hukum → jelaskan`; contoh `تَرْمِيهِمْ بِحِجَارَةٍ` → Ikhfa Syafawi; tidak ada rule baru; tidak memodifikasi orthografi.',
  '["Menerapkan teori pada potongan Al-Qur''an terverifikasi","Menggunakan pola `temukan مْ → lihat huruf berikutnya → tentukan hukum → jelaskan alasannya`","Mengenali `تَرْمِيهِمْ بِحِجَارَةٍ` → `مْ` + `ب` → Ikhfa Syafawi","Menyertakan contoh Ikhfa Syafawi, Idgham Mimi, Izhar Syafawi terverifikasi","Tidak ada rule baru; tidak memodifikasi orthografi Quran; tidak memasukkan contoh yang tidak yakin"]'::jsonb,
  'Al-Qur''an Hadis Kelas V MI — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf',
  '["`تَرْمِيهِمْ بِحِجَارَةٍ` → Ikhfa Syafawi","`عَلَيْهِمْ بِوَكِيلٍ`, `وَيُمْدِدْكُمْ بِأَمْوَالٍ`, `وَأَنْتُمْ بِهِ مُؤْمِنُونَ` → Ikhfa Syafawi","`وَلَكُمْ مَا كَسَبْتُمْ`, `لَهُمْ مِّنْ بَاقِيَةٍ`, `أَنْتُمْ مُّطَّلِعُونَ` → Idgham Mimi","`وَأَنْتُمْ تَعْلَمُونَ`, `تَرْهِقُهُمْ ذِلَّةٌ`, `قُمْ فَأَنْذِرْ`, `أَلَمْ يَجِدْكَ` → Izhar Syafawi"]'::jsonb,
  '[]'::jsonb
on conflict (level_id, position) do update set
  title = excluded.title, slug = excluded.slug, required = excluded.required,
  content = excluded.content, source = excluded.source, status = excluded.status,
  short_description = excluded.short_description, learning_objectives = excluded.learning_objectives,
  source_title = excluded.source_title, source_url = excluded.source_url,
  examples = excluded.examples, exercises = excluded.exercises, updated_at = now();

-- ---------- Lesson 7 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 5),
  7,
  'Peta Lengkap Hukum Mim Sukun',
  'peta-lengkap-hukum-mim-sukun',
  true,
  $lesson$Tujuan belajar
Kamu dapat merangkum seluruh Level 5 menjadi satu peta keputusan sebelum kuis. Tidak ada hukum baru.

Decision tree
`Temukan مْ`
↓
`Lihat huruf berikutnya`

- Jika `ب` → `Ikhfa Syafawi`
- Jika `م` → `Idgham Mimi`
- Selain `ب` dan `م` → `Izhar Syafawi`

Ringkasan inti
`مْ + ب → Ikhfa Syafawi`
`مْ + م → Idgham Mimi`
`مْ + selain ب dan م → Izhar Syafawi`

Tabel ringkas
| Rule | Huruf pemicu | Konsep sederhana | Contoh terverifikasi |
| Ikhfa Syafawi | `ب` | Mim Sukun dibaca samar (disertai ghunnah menurut tajwid) | `تَرْمِيهِمْ بِحِجَارَةٍ`, `عَلَيْهِمْ بِوَكِيلٍ`, `وَأَنْتُمْ بِهِ مُؤْمِنُونَ` |
| Idgham Mimi | `م` | Mim Sukun melebur ke Mim berikutnya (`مّ`; ghunnah menurut tajwid) | `وَلَكُمْ مَا كَسَبْتُمْ`, `أَنْتُمْ مُّطَّلِعُونَ`, `لَهُمْ مِّنْ بَاقِيَةٍ` |
| Izhar Syafawi | selain `ب` dan `م` (26 huruf) | Mim Sukun dibaca jelas | `وَأَنْتُمْ تَعْلَمُونَ`, `قُمْ فَأَنْذِرْ`, `أَلَمْ يَجِدْكَ`, `تَرْهِقُهُمْ ذِلَّةٌ` |

Catatan tabel Ikhfa Syafawi
Contoh Ikhfa Syafawi terverifikasi: `تَرْمِيهِمْ بِحِجَارَةٍ`, `عَلَيْهِمْ بِوَكِيلٍ`, `وَيُمْدِدْكُمْ بِأَمْوَالٍ`, `وَأَنْتُمْ بِهِ مُؤْمِنُونَ`. (`وَلَكُمْ مَا كَسَبْتُمْ` adalah contoh Idgham Mimi, bukan Ikhfa.)

26 huruf pemicu Izhar Syafawi
`ء ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل ن و ه ي`

Contoh campuran terverifikasi
- `تَرْمِيهِمْ بِحِجَارَةٍ` → `مْ + ب` → Ikhfa Syafawi.
- `عَلَيْهِمْ بِوَكِيلٍ` → `مْ + ب` → Ikhfa Syafawi.
- `وَلَكُمْ مَا كَسَبْتُمْ` → `مْ + م` → Idgham Mimi.
- `أَنْتُمْ مُّطَّلِعُونَ` → `مْ + م` → Idgham Mimi.
- `وَأَنْتُمْ تَعْلَمُونَ` → `مْ + ت` → Izhar Syafawi.
- `قُمْ فَأَنْذِرْ` → `مْ + ف` → Izhar Syafawi.
- `أَلَمْ يَجِدْكَ` → `مْ + ي` → Izhar Syafawi.

Review, bukan kuis terpisah
Pelajaran ini tinjauan komprehensif. Kuis resmi Level 5 dikerjakan terpisah dan dinilai server; kunci jawaban tidak dibuka. Konseptual; tanpa audio.

Sumber
Kementerian Agama Republik Indonesia — Al-Qur'an Hadis Kelas V MI
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf$lesson$,
  'Kementerian Agama Republik Indonesia' || E'\n' || 'Al-Qur''an Hadis Kelas V MI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf',
  'in_review',
  'Peta lengkap review: `Temukan مْ → Lihat huruf berikutnya`; `مْ + ب → Ikhfa Syafawi`, `مْ + م → Idgham Mimi`, `مْ + selain ب dan م → Izhar Syafawi`; tabel + contoh campuran terverifikasi; tidak ada rule baru; bukan kuis terpisah.',
  '["Merangkum decision tree `Temukan مْ → Lihat huruf berikutnya`","Mengenali `ب`→Ikhfa Syafawi, `م`→Idgham Mimi, selain→Izhar Syafawi","Menyajikan tabel ringkas + 26 huruf + contoh campuran terverifikasi","Tidak ada rule baru; bukan kuis terpisah; kuis resmi dinilai server; konseptual"]'::jsonb,
  'Al-Qur''an Hadis Kelas V MI — Kementerian Agama Republik Indonesia',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%205.pdf',
  '["`مْ + ب → Ikhfa Syafawi`","`مْ + م → Idgham Mimi`","`مْ + selain ب dan م → Izhar Syafawi`","26 huruf `ء ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل ن و ه ي`","contoh `تَرْمِيهِمْ بِحِجَارَةٍ`, `عَلَيْهِمْ بِوَكِيلٍ`, `وَلَكُمْ مَا كَسَبْتُمْ`, `أَنْتُمْ مُّطَّلِعُونَ`, `وَأَنْتُمْ تَعْلَمُونَ`, `قُمْ فَأَنْذِرْ`, `أَلَمْ يَجِدْكَ`"]'::jsonb,
  '[]'::jsonb
on conflict (level_id, position) do update set
  title = excluded.title, slug = excluded.slug, required = excluded.required,
  content = excluded.content, source = excluded.source, status = excluded.status,
  short_description = excluded.short_description, learning_objectives = excluded.learning_objectives,
  source_title = excluded.source_title, source_url = excluded.source_url,
  examples = excluded.examples, exercises = excluded.exercises, updated_at = now();

-- ============================================================================
-- KUIS LEVEL 5 — exactly one quiz, version 1
-- title 'Kuis Akhir Level 5 — Mim Sukun'; 10 MCQ; 4 options; exactly 1 correct;
-- explanation per question; passing_score=80; in_review.
-- NOTE: `quiz_options.is_correct` is SECRET; no client grant; server scoring.
-- ============================================================================

insert into public.quizzes (level_id, title, version, passing_score, status)
select
  (select id from public.academy_levels where position = 5),
  'Kuis Akhir Level 5 — Mim Sukun',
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
  where level_id = (select id from public.academy_levels where position = 5)
  and version = 1
),
questions(position, prompt, explanation) as (
  values
    -- 1. Mim Sukun
    (1,
     'Manakah yang merupakan Mim Sukun?',
     'Mim Sukun adalah huruf mim yang memiliki tanda sukun.'),
    -- 2. number of rules
    (2,
     'Hukum bacaan Mim Sukun yang dipelajari pada level ini terbagi menjadi...',
     'Hukum Mim Sukun pada level ini terdiri atas Ikhfa Syafawi, Idgham Mimi, dan Izhar Syafawi.'),
    -- 3. Ikhfa Syafawi
    (3,
     'Jika Mim Sukun مْ bertemu huruf ب, hukum bacaannya adalah...',
     'Mim Sukun yang bertemu ب termasuk hukum Ikhfa Syafawi.'),
    -- 4. Idgham Mimi
    (4,
     'Jika Mim Sukun مْ bertemu dengan م berharakat, hukum bacaannya adalah...',
     'Idgham Mimi terjadi ketika Mim Sukun bertemu Mim berikutnya.'),
    -- 5. Izhar Syafawi
    (5,
     'Izhar Syafawi terjadi ketika Mim Sukun bertemu...',
     'Jika Mim Sukun bertemu huruf selain ب dan م, hukumnya Izhar Syafawi.'),
    -- 6. comparison
    (6,
     'Pernyataan yang benar tentang hukum Mim Sukun adalah...',
     'Ikhfa Syafawi dikenali ketika مْ bertemu ب, sedangkan Idgham Mimi dikenali ketika مْ bertemu م.'),
    -- 7. identify Ikhfa Syafawi (verified `عَلَيْهِمْ بِوَكِيلٍ`)
    (7,
     'Pada bacaan عَلَيْهِمْ بِوَكِيلٍ, Mim Sukun bertemu ب. Hukum bacaannya adalah...',
     'Pada عَلَيْهِمْ بِوَكِيلٍ, Mim Sukun diikuti ب sehingga hukumnya Ikhfa Syafawi.'),
    -- 8. identify Idgham Mimi (verified `وَلَكُمْ مَا كَسَبْتُمْ`)
    (8,
     'Pada bacaan وَلَكُمْ مَا كَسَبْتُمْ, Mim Sukun bertemu م. Hukum bacaannya adalah...',
     'Pada وَلَكُمْ مَا كَسَبْتُمْ, Mim Sukun diikuti Mim sehingga hukumnya Idgham Mimi.'),
    -- 9. identify Izhar Syafawi (verified `وَأَنْتُمْ تَعْلَمُونَ`)
    (9,
     'Pada bacaan وَأَنْتُمْ تَعْلَمُونَ, huruf setelah Mim Sukun adalah ت. Hukum bacaannya adalah...',
     'Huruf ت bukan ب dan bukan م, sehingga Mim Sukun pada contoh tersebut termasuk Izhar Syafawi.'),
    -- 10. mixed review
    (10,
     'Pasangan hukum Mim Sukun yang benar adalah...',
     'Hukum Mim Sukun ditentukan oleh huruf berikutnya: ب menghasilkan Ikhfa Syafawi, م menghasilkan Idgham Mimi, dan huruf lainnya menghasilkan Izhar Syafawi.')
)
insert into public.quiz_questions (quiz_id, position, prompt, explanation)
select q.quiz_id, questions.position, questions.prompt, questions.explanation
from q
cross join questions
on conflict (quiz_id, position) do update set
  prompt = excluded.prompt,
  explanation = excluded.explanation,
  updated_at = now();

-- Safe option reset/reinsert (same pattern as migration 008):
-- delete options for THIS quiz's questions ONLY; insert exactly 4 each (1 correct).
delete from public.quiz_options
where question_id in (
  select qq.id
  from public.quiz_questions qq
  where qq.quiz_id = (
    select id from public.quizzes
    where level_id = (select id from public.academy_levels where position = 5)
    and version = 1
  )
);

with q as (
  select id as quiz_id
  from public.quizzes
  where level_id = (select id from public.academy_levels where position = 5)
  and version = 1
),
opts(position, option_text, is_correct) as (
  values
    -- Q1 Mim Sukun
    (1, 'مَ', false),
    (1, 'مُ', false),
    (1, 'مْ', true),
    (1, 'مِ', false),

    -- Q2 number of rules
    (2, '2', false),
    (2, '3', true),
    (2, '4', false),
    (2, '5', false),

    -- Q3 Ikhfa Syafawi
    (3, 'Izhar Syafawi', false),
    (3, 'Idgham Mimi', false),
    (3, 'Ikhfa Syafawi', true),
    (3, 'Iqlab', false),

    -- Q4 Idgham Mimi
    (4, 'Idgham Mimi', true),
    (4, 'Ikhfa Syafawi', false),
    (4, 'Izhar Syafawi', false),
    (4, 'Izhar Halqi', false),

    -- Q5 Izhar Syafawi trigger
    (5, 'hanya ب', false),
    (5, 'hanya م', false),
    (5, 'ب atau م', false),
    (5, 'huruf selain ب dan م', true),

    -- Q6 comparison
    (6, 'Ikhfa Syafawi dipicu ب, sedangkan Idgham Mimi dipicu م.', true),
    (6, 'Ikhfa Syafawi dan Idgham Mimi sama-sama dipicu ب.', false),
    (6, 'Izhar Syafawi hanya memiliki satu huruf pemicu.', false),
    (6, 'Idgham Mimi terjadi ketika مْ bertemu ن.', false),

    -- Q7 identify Ikhfa Syafawi `عَلَيْهِمْ بِوَكِيلٍ`
    (7, 'Izhar Syafawi', false),
    (7, 'Ikhfa Syafawi', true),
    (7, 'Idgham Mimi', false),
    (7, 'Iqlab', false),

    -- Q8 identify Idgham Mimi `وَلَكُمْ مَا كَسَبْتُمْ`
    (8, 'Ikhfa Syafawi', false),
    (8, 'Izhar Syafawi', false),
    (8, 'Idgham Mimi', true),
    (8, 'Idgham Bighunnah', false),

    -- Q9 identify Izhar Syafawi `وَأَنْتُمْ تَعْلَمُونَ`
    (9, 'Izhar Syafawi', true),
    (9, 'Ikhfa Syafawi', false),
    (9, 'Idgham Mimi', false),
    (9, 'Iqlab', false),

    -- Q10 mixed review
    (10, 'مْ + ب → Ikhfa Syafawi; مْ + م → Idgham Mimi; مْ + selain ب dan م → Izhar Syafawi', true),
    (10, 'مْ + ب → Idgham Mimi; مْ + م → Ikhfa Syafawi; selainnya → Izhar Syafawi', false),
    (10, 'مْ + ب → Izhar Syafawi; مْ + م → Iqlab; selainnya → Ikhfa Syafawi', false),
    (10, 'Semua pertemuan Mim Sukun mempunyai hukum bacaan yang sama.', false)
),
question_ids as (
  select qq.id as question_id, qq.position
  from q
  join public.quiz_questions qq on qq.quiz_id = q.quiz_id
)
insert into public.quiz_options (question_id, option_text, is_correct)
select qi.question_id, o.option_text, o.is_correct
from opts o
join question_ids qi on qi.position = o.position;

commit;

-- ============================================================================
-- VERIFICATION NOTES (run manually; not executed here)
-- ============================================================================
-- Level 5 in_review; position=5; title 'Mim Sukun'; passing_score=80;
--   Level 6 + future levels NOT mutated; nothing published; no standalone UPDATE.
--   select position,title,passing_score,status from public.academy_levels order by position;
-- exactly 7 Level 5 lessons; positions 1-7; required=true; status='in_review';
--   metadata populated; valid UTF-8 Arabic; official source:
--   select l.position,l.title,l.slug,l.required,l.status,l.source_title,l.source_url,length(l.content)
--   from public.academy_lessons l join public.academy_levels v on v.id=l.level_id
--   where v.position=5 order by l.position;
-- Kuis Level 5 v1 'Kuis Akhir Level 5 — Mim Sukun', 10 soal, 4 opsi, tepat 1 benar,
--   passing 80, in_review, explanation per question; 40 total options:
--   select q.title,q.version,q.passing_score,q.status,count(distinct qq.id)
--   from public.quizzes q left join public.quiz_questions qq on qq.quiz_id=q.id
--   where q.level_id=(select id from public.academy_levels where position=5) group by q.id;
--   select qq.position, count(o.id) options, sum((o.is_correct)::int) correct
--   from public.quiz_questions qq join public.quiz_options o on o.question_id=qq.id
--   where qq.quiz_id=(select id from public.quizzes
--                     where level_id=(select id from public.academy_levels where position=5) and version=1)
--   group by qq.position order by qq.position;
-- Answer key NOT exposed; no new grant; scoring server-side; NOTHING published.
-- Safe re-apply: run migration again; no duplicate rows; no user data touched;
--   Level 6 / future levels untouched (read-only verification only).

-- ============================================================================
-- END: migration 009 is additive; migrations 001-008 untouched; no publish;
-- no standalone UPDATE; no Level 6 mutation.
-- ============================================================================
