-- ============================================================================
-- SobatQuran Day 2 — Quran Academy LEVEL 4 content (ADDITIVE)
-- File: supabase/migrations/008_academy_level4_content.sql
--
-- Level 4: Nun Sukun dan Tanwin
--   position=4, passing_score=80, status='in_review'
--   exactly 7 required lessons (required=true, positions 1-7, status='in_review')
--   exactly 1 quiz version 1 'Kuis Akhir Level 4 — Nun Sukun dan Tanwin'
--     (10 multiple-choice, 4 options each, exactly 1 correct, explanation per
--      question, passing_score=80, status='in_review')
--
-- REUSES existing generic Academy data model + quiz engine (migrations 002-007).
-- No schema change. No new columns. No grants. No engine/frontend change.
-- NOTHING is published automatically.
--
-- - Does NOT modify migrations 001-007.
-- - Does NOT modify Level 1, Level 2, Level 3 content.
-- - Uses existing Level 4 row by position=4.
-- - Idempotent where practical: insert on conflict do update; lessons keyed by
--   (level_id, position); quiz keyed by (level_id, version); options reset
--   (delete + reinsert) ONLY for this quiz's questions; safe re-apply.
-- - Does NOT delete other levels, other quizzes, other questions, user
--   progression, user attempts, or user scores.
-- - Answer key `quiz_options.is_correct` stays SECRET; no new GRANT; scoring
--   server-side via SECURITY DEFINER RPC; never exposed client-side.
-- - Conceptual identification only: recognize nun sukun / tanwin, inspect the
--   letter after it, determine Izhar / Idgham / Iqlab / Ikhfa. NO claim that
--   the application assesses a learner's reading quality.
-- - No invented Quran verses; no invented hadith; no fabricated citations; no
--   stub/example source; short original paraphrase; no long copying; Arabic is
--   valid UTF-8 with correct harakat.
--
-- SOURCES (official, real, traceable; nothing fabricated):
--   PRIMARY:
--     Lajnah Pentashihan Mushaf Al-Qur'an
--     Kementerian Agama Republik Indonesia
--     Pedoman Membaca Mushaf Al-Qur'an Isyarat
--       https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf
--   ADDITIONAL OFFICIAL GUIDE:
--     Kementerian Agama RI — Panduan Belajar Membaca Mushaf Al-Qur'an Isyarat
--       https://quran.kemenag.go.id/assets/files/Panduan-Belajar-Membaca-Mushaf-Al-Quran-Isyarat-Versi-PDF-Website.pdf
--   SUPPORTING OFFICIAL SOURCE (if required):
--     Kementerian Agama RI — Al-Qur'an Hadis MI materials.
--   Quranic examples used are verified against official Quran orthography.
-- ============================================================================

begin;

-- ============================================================================
-- LEVEL 4 (use existing row by position; nothing published automatically)
-- ============================================================================
insert into public.academy_levels (position, title, description, passing_score, status)
values (
  4,
  'Nun Sukun dan Tanwin',
  'Mengenal nun sukun dan tanwin, lalu menentukan hukum bacaan Izhar, Idgham, Iqlab, atau Ikhfa dari huruf yang mengikuti; konseptual saja; tanpa audio.',
  80,
  'in_review'
)
on conflict (position) do update set
  title = excluded.title,
  description = excluded.description,
  passing_score = excluded.passing_score,
  status = 'in_review',
  updated_at = now();

-- Level 5 is NOT touched here: no Level 5 content, no status change, no
-- mutation of Level 5 or any future level. (Verification may READ that Level 5
-- is currently draft, but migration 008 never forces or changes it.)

-- ============================================================================
-- LEVEL 4 LESSONS (exactly 7, required=true, positions 1-7, in_review)
-- ============================================================================

-- ---------- Lesson 1 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 4),
  1,
  'Mengenal Nun Sukun dan Tanwin',
  'mengenal-nun-sukun-dan-tanwin',
  true,
  $lesson$Tujuan belajar
Kamu dapat mengenali nun sukun dan tanwin, lalu menjelaskan bahwa hukum bacaan ditentukan oleh huruf yang muncul setelahnya.

Nun sukun
Nun sukun atau nun mati adalah huruf nun yang memiliki tanda sukun, ditulis `نْ`. Tanda sukun berarti huruf tersebut tidak memiliki harakat vokal (tidak dibaca dengan -a, -i, atau -u). Contoh bentuk penulisan: nun biasa dengan harakat `نَ`, `نِ`, `نُ`, berbeda dengan nun sukun `نْ`. Pada hukum bacaan nun sukun/tanwin, yang penting bukan harakat nun itu sendiri, melainkan huruf yang berikutnya.

Tanwin
Tanwin adalah tanda tambahan di akhir kata yang menghasilkan bunyi tambahan. Ada tiga bentuk tanwin:
- Fathatain `ً` → bunyi sederhana `-an`.
- Kasratain `ٍ` → bunyi sederhana `-in`.
- Dammatain `ٌ` → bunyi sederhana `-un`.

Bunyi sederhana `-an`, `-in`, `-un` ini adalah penyederhanaan pemula. Pada hukum tajwid, apa yang tetap menentukan adalah huruf yang muncul setelah nun sukun atau tanwin, bukan nama bentuk tanwinnya. Suara akhir tanwin juga tergantung huruf berikutnya sesuai kaidah bacaan, namun pengenalan rule utamanya tetap melihat huruf berikutnya.

Huruf setelahnya menentukan hukum bacaan
Baik `نْ` maupun ketiga bentuk tanwin, cara menentukan hukumnya sama: periksa huruf yang muncul tepat setelah nun sukun atau tanwin. Huruf ini disebut huruf pemicu.

Model mental pemula
`nun sukun / tanwin`
→ periksa huruf berikutnya
→ tentukan hukum bacaan

Empat keluarga besar hukum (tanpa menghafal daftar huruf sekarang)
Ada empat keluarga besar hukum nun sukun dan tanwin: Izhar, Idgham, Iqlab, dan Ikhfa. Idgham kemudian terbagi menjadi Idgham Bighunnah dan Idgham Bila Ghunnah, sehingga pada peta pembelajaran Level 4 keduanya dibedakan. Pada level ini hanya dikenalkan namanya; daftar hurufnya dibahas di pelajaran berikutnya:
- Izhar
- Idgham (termasuk Idgham Bighunnah dan Idgham Bila Ghunnah)
- Iqlab
- Ikhfa

Contoh pemula (bentuk, bukan klaim hafalan)
- `نْ` nun sukun.
- `ً`, `ٍ`, `ٌ` tiga bentuk tanwin.
- `نَ`, `نِ`, `نُ` nun berharakat, bukan nun sukun.
- `سَمِيعٌ عَلِيمٌ` mengandung tanwin dammatain pada `سَمِيعٌ`.
- `سَبْعًا` mengandung fathatain; `يَوْمَئِذٍ` mengandung kasratain.

Catatan
Materi ini konseptual. Tidak ada audio; ini identifikasi hukum, bukan penilaian kualitas membaca.

Sumber
Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama Republik Indonesia — Pedoman Membaca Mushaf Al-Qur'an Isyarat
https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf$lesson$,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama Republik Indonesia' || E'\n' || 'Pedoman Membaca Mushaf Al-Qur''an Isyarat' || E'\n' || 'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  'in_review',
  'Mengenal nun sukun `نْ`, tiga bentuk tanwin `ً ٍ ٌ` dengan bunyi sederhana -an/-in/-un, dan empat keluarga besar hukum; model `nun sukun / tanwin → periksa huruf berikutnya → tentukan hukum bacaan`.',
  '["Mengenali nun sukun `نْ`","Mengenali tiga bentuk tanwin: fathatain `ً`, kasratain `ٍ`, dammatain `ٌ`","Mengenali bunyi sederhana tanwin `-an`, `-in`, `-un`","Memahami bahwa huruf setelah nun sukun/tanwin menentukan hukum bacaan","Menyebutkan empat keluarga besar hukum: Izhar, Idgham, Iqlab, Ikhfa; Idgham terbagi Idgham Bighunnah dan Idgham Bila Ghunnah","Memahami materi konseptual dan tanpa audio"]'::jsonb,
  'Pedoman Membaca Mushaf Al-Qur''an Isyarat',
  'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  '["nun sukun `نْ`","fathatain `ً` → -an","kasratain `ٍ` → -in","dammatain `ٌ` → -un","nun sukun / tanwin → periksa huruf berikutnya → tentukan hukum bacaan","empat keluarga besar hukum: Izhar, Idgham, Iqlab, Ikhfa; Idgham terbagi dua"]'::jsonb,
  '["Sebutkan tiga bentuk tanwin dan bunyi sederhananya","Bedakan nun sukun `نْ` dengan `نَ`, `نِ`, `نُ`","Jelaskan apa yang diperiksa setelah menemukan nun sukun atau tanwin","Sebutkan empat keluarga besar hukum pada Level 4","Jelaskan bahwa materi konseptual dan bukan penilaian kualitas membaca"]'::jsonb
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
  (select id from public.academy_levels where position = 4),
  2,
  'Izhar Halqi',
  'izhar-halqi',
  true,
  $lesson$Tujuan belajar
Kamu dapat mengenali hukum Izhar Halqi pada nun sukun dan tanwin.

Pengertian Izhar
Izhar berarti dibaca jelas. Pada konteks nun sukun dan tanwin, Izhar Halqi terjadi ketika nun sukun atau tanwin bertemu salah satu huruf `ء ه ع ح غ خ`, maka nun sukun atau tanwin tersebut dibaca jelas tanpa digabung ke huruf berikutnya.

Enam huruf halqi
Enam huruf pemicu Izhar disebut huruf halqi. Huruf halqi adalah huruf yang tempat keluarnya dasarnya berada pada rongga tenggorokan/leher. Untuk level pemula, cukup kenali kumpulan enam huruf `ء ه ع ح غ خ` sebagai pemicu Izhar, tanpa membahas teknis bacaan lanjutan.

Cara mengenali
`نْ / tanwin`
→ periksa huruf berikutnya
→ jika huruf berikutnya salah satu dari `ء ه ع ح غ خ`
→ hukumnya Izhar (Izhar Halqi)

Contoh terverifikasi dari sumber resmi LPMQ
- `مَنْ آمَنَ`
  Bagian nun sukun: `نْ` pada `مَنْ`. Huruf berikutnya adalah `آ`/`ء` (alif madda berasal dari hamzah `ء`, termasuk huruf halqi `ء`). Hukum Izhar.
- `مِنْهُمْ`
  Bagian nun sukun: `نْ` pada `مِنْ`. Huruf berikutnya adalah `ه`. Hukum Izhar.
- `مَنْ خَفَّتْ`
  Bagian nun sukun: `نْ` pada `مَنْ`. Huruf berikutnya adalah `خ`. Hukum Izhar.
- `مِنْ غَيْرِ`
  Bagian nun sukun: `نْ` pada `مِنْ`. Huruf berikutnya adalah `غ`. Hukum Izhar.
- `سَمِيعٌ عَلِيمٌ`
  Bagian tanwin dammatain `ٌ` pada `سَمِيعٌ`. Huruf berikutnya adalah `ع`. Hukum Izhar.

Pada setiap contoh, pisahkan dua hal: (1) bagian `نْ` atau tanwin, dan (2) huruf pemicu yang muncul tepat setelahnya.

Catatan
Konseptual saja; tanpa audio. Tidak perlu menghafal contoh; cukup kenali huruf pemicu.

Sumber
Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama Republik Indonesia — Pedoman Membaca Mushaf Al-Qur'an Isyarat
https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf$lesson$,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama Republik Indonesia' || E'\n' || 'Pedoman Membaca Mushaf Al-Qur''an Isyarat' || E'\n' || 'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  'in_review',
  'Izhar = dibaca jelas; nun sukun/tanwin + `ء ه ع ح غ خ` (huruf halqi) → Izhar Halqi; strategi `نْ / tanwin → periksa huruf berikutnya`.',
  '["Mengenali Izhar = dibaca jelas","Mengenali huruf pemicu `ء ه ع ح غ خ` (huruf halqi)","Menjelaskan kedudukan huruf halqi secara pemula","Mengenali Izhar Halqi pada nun sukun dan tanwin","Mengenali strategi `نْ / tanwin → periksa huruf berikutnya → Izhar`","Membedakan bagian `نْ`/tanwin dan huruf pemicu pada contoh"]'::jsonb,
  'Pedoman Membaca Mushaf Al-Qur''an Isyarat',
  'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  '["`مَنْ آمَنَ` → `ء` → Izhar","`مِنْهُمْ` → `ه` → Izhar","`مَنْ خَفَّتْ` → `خ` → Izhar","`مِنْ غَيْرِ` → `غ` → Izhar","`سَمِيعٌ عَلِيمٌ` → `ع` → Izhar","huruf halqi `ء ه ع ح غ خ`"]'::jsonb,
  '["Temukan `نْ`/tanwin pada contoh","Tentukan huruf pemicu yang muncul sesudahnya","Cocokkan dengan `ء ه ع ح غ خ`","Jelaskan mengapa hukumnya Izhar","Sebutkan mana `نْ`/tanwin dan mana huruf pemicunya"]'::jsonb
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
  (select id from public.academy_levels where position = 4),
  3,
  'Idgham Bighunnah',
  'idgham-bighunnah',
  true,
  $lesson$Tujuan belajar
Kamu dapat mengenali hukum Idgham Bighunnah pada nun sukun dan tanwin.

Pengertian Idgham
Idgham berarti melebur atau memasukkan bunyi ke huruf berikutnya. Pada konteks ini, nun sukun atau tanwin tidak tetap terpisah seperti pada Izhar, melainkan masuk ke huruf setelahnya.

Bighunnah
Bighunnah berarti disertai ghunnah atau dengung. Pada Idgham Bighunnah, penggabungan bunyi ke huruf berikutnya disertai ghunnah.

Huruf pemicu
Huruf-huruf Idgham Bighunnah adalah `ي ن م و`. Mnemonic sederhana: `ينمو`. Keempat huruf ini disebut kelompok idgham bighunnah.

- Nun sukun atau tanwin bertemu `ي` → Idgham Bighunnah.
- Nun sukun atau tanwin bertemu `ن` → Idgham Bighunnah.
- Nun sukun atau tanwin bertemu `م` → Idgham Bighunnah.
- Nun sukun atau tanwin bertemu `و` → Idgham Bighunnah.

Cara mengenali
`نْ / tanwin`
→ periksa huruf berikutnya
→ jika huruf berikutnya `ي`, `ن`, `م`, atau `و`
→ hukumnya Idgham Bighunnah

Contoh terverifikasi dari sumber resmi LPMQ
- `أَنْ يُوصَلَ`
  Bagian nun sukun `نْ`. Huruf berikutnya `ي`. Idgham Bighunnah.
- `مِنْ وَلِيٍّ`
  Bagian nun sukun `نْ`. Huruf berikutnya `و`. Idgham Bighunnah.
- `عَذَابٌ مُهِينٌ`
  Bagian tanwin dammatain `ٌ`. Huruf berikutnya `م`. Idgham Bighunnah.
- `مِنْ نَفْسٍ`
  Bagian nun sukun `نْ`. Huruf berikutnya `ن`. Idgham Bighunnah.

Penjelasan
Pada Idgham Bighunnah, bunyi nun sukun/tanwin tidak tetap berdiri sendiri; ia melebur ke huruf berikutnya dengan ghunnah. Penjelasan ini konseptual.

Catatan pengecualian pemula (tidak masuk kuis)
Aturan Idgham ini digunakan ketika pertemuan terjadi antarkata. Pada beberapa kata tertentu ketika nun sukun dan huruf berikutnya berada dalam satu kata, seperti `دُنْيَا` dan `بُنْيَانٌ`, nun sukun dibaca jelas dan tidak diidghamkan. Pengecualian ini cukup dikenali pada level ini dan tidak masuk kuis.

Catatan
Level ini hanya mengajarkan identifikasi hukum; tanpa audio; bukan penilaian kualitas membaca.

Sumber
Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama Republik Indonesia — Pedoman Membaca Mushaf Al-Qur'an Isyarat
https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf$lesson$,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama Republik Indonesia' || E'\n' || 'Pedoman Membaca Mushaf Al-Qur''an Isyarat' || E'\n' || 'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  'in_review',
  'Idgham = melebur/memasukkan bunyi ke huruf berikutnya; Bighunnah = disertai ghunnah/dengung; huruf `ي ن م و`; mnemonic `ينمو`.',
  '["Mengenali Idgham = melebur/memasukkan bunyi ke huruf berikutnya","Mengenali Bighunnah = disertai ghunnah/dengung","Mengenali huruf pemicu `ي ن م و`","Mengenali mnemonic `ينمو`","Mengenali Idgham Bighunnah pada nun sukun dan tanwin","Menjelaskan penggabungan bunyi secara konseptual"]'::jsonb,
  'Pedoman Membaca Mushaf Al-Qur''an Isyarat',
  'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  '["`أَنْ يُوصَلَ` → `ي` → Idgham Bighunnah","`مِنْ وَلِيٍّ` → `و` → Idgham Bighunnah","`عَذَابٌ مُهِينٌ` → `م` → Idgham Bighunnah","`مِنْ نَفْسٍ` → `ن` → Idgham Bighunnah","huruf `ي ن م و`; mnemonic `ينمو`"]'::jsonb,
  '["Temukan `نْ`/tanwin","Tentukan huruf berikutnya","Cocokkan dengan `ي ن م و`","Jelaskan Idgham Bighunnah","Jelaskan ghunnah secara konseptual"]'::jsonb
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
  (select id from public.academy_levels where position = 4),
  4,
  'Idgham Bila Ghunnah',
  'idgham-bila-ghunnah',
  true,
  $lesson$Tujuan belajar
Kamu dapat mengenali hukum Idgham Bila Ghunnah dan membedakannya dari Idgham Bighunnah.

Masih Idgham
Idgham Bila Ghunnah tetap bagian dari Idgham: nun sukun atau tanwin melebur atau masuk ke huruf berikutnya.

Bila Ghunnah
Bila Ghunnah berarti tanpa dengung. Penggabungan bunyi terjadi tanpa ghunnah, berbeda dari Idgham Bighunnah.

Huruf pemicu
Huruf-huruf Idgham Bila Ghunnah adalah `ل ر`.

- Nun sukun atau tanwin bertemu `ل` → Idgham Bila Ghunnah.
- Nun sukun atau tanwin bertemu `ر` → Idgham Bila Ghunnah.

Cara mengenali
`نْ / tanwin`
→ periksa huruf berikutnya
→ jika huruf berikutnya `ل` atau `ر`
→ hukumnya Idgham Bila Ghunnah

Contoh terverifikasi dari sumber resmi LPMQ
- `مِنْ رِزْقٍ`
  Bagian nun sukun `نْ`. Huruf berikutnya `ر`. Idgham Bila Ghunnah.
- `خَيْرٌ لَكُمْ`
  Bagian tanwin dammatain `ٌ`. Huruf berikutnya `ل`. Idgham Bila Ghunnah.

Perbandingan penting
- Idgham Bighunnah
  - huruf `ي ن م و`
  - melebur dengan ghunnah
  - mnemonic `ينمو`
- Idgham Bila Ghunnah
  - huruf `ل ر`
  - melebur tanpa ghunnah

Kedua bagian tetap termasuk Idgham; yang membedakan adalah (a) kelompok huruf pemicu dan (b) ada/tidaknya ghunnah. Jangan hanya menghafal huruf; pahami perbedaannya.

Catatan
Konseptual saja; tanpa audio.

Sumber
Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama Republik Indonesia — Pedoman Membaca Mushaf Al-Qur'an Isyarat
https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf$lesson$,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama Republik Indonesia' || E'\n' || 'Pedoman Membaca Mushaf Al-Qur''an Isyarat' || E'\n' || 'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  'in_review',
  'Idgham Bila Ghunnah (masih Idgham; tanpa dengung); huruf `ل ر`; bandingkan Bighunnah `ي ن م و` (dengan ghunnah) vs Bila Ghunnah `ل ر` (tanpa ghunnah).',
  '["Mengenali Idgham Bila Ghunnah sebagai bagian Idgham","Mengenali Bila Ghunnah = tanpa dengung","Mengenali huruf pemicu `ل ر`","Mengenali Idgham Bila Ghunnah pada nun sukun dan tanwin","Membedakan Bighunnah `ي ن م و` (dengan ghunnah) vs Bila Ghunnah `ل ر` (tanpa ghunnah)","Menjelaskan perbedaan kelompok huruf, bukan hanya menghafal"]'::jsonb,
  'Pedoman Membaca Mushaf Al-Qur''an Isyarat',
  'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  '["`مِنْ رِزْقٍ` → `ر` → Idgham Bila Ghunnah","`خَيْرٌ لَكُمْ` → `ل` → Idgham Bila Ghunnah","Bighunnah `ي ن م و` dengan ghunnah","Bila Ghunnah `ل ر` tanpa ghunnah"]'::jsonb,
  '["Temukan `نْ`/tanwin","Tentukan huruf berikutnya `ل`/`ر`","Jelaskan Idgham Bila Ghunnah","Bandingkan dengan Bighunnah `ي ن م و`","Jelaskan perbedaan ghunnah secara konseptual"]'::jsonb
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
  (select id from public.academy_levels where position = 4),
  5,
  'Iqlab',
  'iqlab',
  true,
  $lesson$Tujuan belajar
Kamu dapat mengenali hukum Iqlab pada nun sukun dan tanwin.

Kapan Iqlab terjadi
Ketika nun sukun atau tanwin bertemu huruf `ب`, hukumnya Iqlab.

Iqlab secara sederhana
Iqlab berarti perubahan. Bunyi nun sukun/tanwin diubah mendekati bunyi mim dan disertai ghunnah menurut kaidah tajwid. Untuk mengenali rule, yang perlu diperiksa adalah huruf pemicu `ب`; penjelasan ini konseptual.

Recognition shortcut
`nun sukun / tanwin + ب`
→ Iqlab

Satu huruf pemicu
Huruf pemicu Iqlab hanya satu, yaitu `ب`. Karena itu Iqlab relatif mudah dikenali: ketika `نْ` atau tanwin tepat diikuti `ب`, pilih Iqlab. Pada sumber Quranic, huruf `ب` berikutnya tetap dibaca sebagai `ب`; yang berubah adalah bunyi nun/tanwin menurut kaidah, bukan mengubah huruf `ب` menjadi huruf lain dalam tulisan.

Contoh terverifikasi dari sumber resmi LPMQ
- `مِنْ بَعْدِ`
  Nun sukun `نْ`, huruf berikutnya `ب`. Iqlab.
- `سَمِيعٌ بَصِيرٌ`
  Tanwin dammatain `ٌ` pada `سَمِيعٌ`, huruf berikutnya `ب`. Iqlab. (contoh tanwin + ب; tanwin fathatain/kasratain + ب juga Iqlab bila `ب` mengikuti tanwin)

Catatan
Tidak perlu audio; identifikasi rule, bukan penilaian kualitas membaca. Cukup lihat `ب` setelah nun sukun/tanwin.

Sumber
Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama Republik Indonesia — Pedoman Membaca Mushaf Al-Qur'an Isyarat
https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf$lesson$,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama Republik Indonesia' || E'\n' || 'Pedoman Membaca Mushaf Al-Qur''an Isyarat' || E'\n' || 'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  'in_review',
  'Iqlab terjadi saat nun sukun/tanwin bertemu `ب`; bunyi mendekati mim + ghunnah menurut tajwid; `nun sukun / tanwin + ب → Iqlab`; trigger hanya `ب`.',
  '["Mengenali Iqlab pada nun sukun dan tanwin","Mengenali huruf pemicu `ب`","Mengenali recognition shortcut `nun sukun / tanwin + ب → Iqlab`","Mengenali bunyi mendekati mim disertai ghunnah secara konseptual","Mengenali bahwa trigger hanya satu huruf `ب`","Menjelaskan materi konseptual tanpa audio"]'::jsonb,
  'Pedoman Membaca Mushaf Al-Qur''an Isyarat',
  'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  '["`مِنْ بَعْدِ` → `ب` → Iqlab","`سَمِيعٌ بَصِيرٌ` → `ب` setelah tanwin `ٌ` → Iqlab","trigger hanya `ب`","nun sukun / tanwin + ب → Iqlab"]'::jsonb,
  '["Temukan `نْ`/tanwin","Periksa apakah huruf berikutnya `ب`","Jika ya, pilih Iqlab","Jelaskan mengapa trigger hanya `ب`","Jelaskan konsep"]'::jsonb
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
  (select id from public.academy_levels where position = 4),
  6,
  'Ikhfa Haqiqi',
  'ikhfa-haqiqi',
  true,
  $lesson$Tujuan belajar
Kamu dapat mengenali hukum Ikhfa Haqiqi dan menggunakan strategi eliminasi untuk menentukan rule.

Pengertian Ikhfa
Ikhfa berarti disembunyikan atau samar. Ikhfa adalah bacaan yang berada di antara dibaca jelas (Izhar) dan melebur penuh (Idgham), disertai ghunnah menurut kaidah tajwid. Penjelasan ini konseptual; tanpa audio.

Huruf Ikhfa (15 huruf)
Huruf-huruf Ikhfa:
`ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك`

Total `15` huruf. Kamu tidak harus langsung menghafal semua 15; cukup kenali pembagian kelompok dan gunakan strategi eliminasi.

Strategi recognition / eliminasi
`nun sukun / tanwin`
→ periksa huruf berikutnya

Periksa kelompok:
- Izhar: `ء ه ع ح غ خ`
- Idgham: `ي ن م و ل ر`
- Iqlab: `ب`

Jika huruf berikutnya bukan salah satu dari Izhar, Idgham, atau Iqlab, dan termasuk:
`ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك`
→ Ikhfa.

Karena ada 28 huruf hijaiyah, pembagian konseptualnya adalah 6 huruf Izhar + 4 huruf Idgham Bighunnah + 2 huruf Idgham Bila Ghunnah + 1 huruf Iqlab + 15 huruf Ikhfa.

Contoh terverifikasi dari sumber resmi LPMQ
- `يَنْقُضُونَ`
  Nun sukun `نْ`, huruf berikutnya `ق`. `ق` termasuk 15 huruf Ikhfa. Ikhfa.
- `مِنْكُمْ`
  Nun sukun `نْ`, huruf berikutnya `ك`. `ك` termasuk 15 huruf Ikhfa. Ikhfa.
- `يَوْمَئِذٍ تُحَدِّثُ`
  Kasratain `ٍ`, huruf berikutnya `ت`. `ت` termasuk 15 huruf Ikhfa. Ikhfa.
- `سَبْعًا شِدَادًا`
  Fathatain `ً`, huruf berikutnya `ش`. `ش` termasuk 15 huruf Ikhfa. Ikhfa.

Catatan
Konseptual saja; tanpa audio. Tidak perlu menghafal semua 15 huruf sekaligus; pahami dan gunakan eliminasi.

Sumber
Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama Republik Indonesia — Pedoman Membaca Mushaf Al-Qur'an Isyarat
https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf$lesson$,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama Republik Indonesia' || E'\n' || 'Pedoman Membaca Mushaf Al-Qur''an Isyarat' || E'\n' || 'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  'in_review',
  'Ikhfa = disembunyikan/samar antara jelas dan melebur + ghunnah; 15 huruf `ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك`; strategi eliminasi terhadap Izhar/Idgham/Iqlab.',
  '["Mengenali Ikhfa = disembunyikan/samar","Mengenali bunyi antara Izhar dan Idgham + ghunnah secara konseptual","Mengenali 15 huruf Ikhfa `ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك`","Mengenali total `15` huruf Ikhfa","Menggunakan strategi recognition/eliminasi setelah memeriksa Izhar, Idgham, Iqlab","Mengenali contoh `يَنْقُضُونَ`, `مِنْكُمْ`, `يَوْمَئِذٍ تُحَدِّثُ`, `سَبْعًا شِدَادًا`"]'::jsonb,
  'Pedoman Membaca Mushaf Al-Qur''an Isyarat',
  'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  '["`يَنْقُضُونَ` → `ق` → Ikhfa","`مِنْكُمْ` → `ك` → Ikhfa","`يَوْمَئِذٍ تُحَدِّثُ` → `ت` → Ikhfa","`سَبْعًا شِدَادًا` → `ش` → Ikhfa","15 huruf `ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك`","eliminasi: cek Izhar `ء ه ع ح غ خ`, Idgham `ي ن م و ل ر`, Iqlab `ب`"]'::jsonb,
  '["Temukan `نْ`/tanwin","Periksa huruf berikutnya","Cek apakah termasuk Izhar/Idgham/Iqlab","Jika termasuk 15 huruf Ikhfa, pilih Ikhfa","Sebutkan contoh huruf pemicu pada `يَنْقُضُونَ`, `مِنْكُمْ`, `يَوْمَئِذٍ تُحَدِّثُ`, `سَبْعًا شِدَادًا`"]'::jsonb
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
  (select id from public.academy_levels where position = 4),
  7,
  'Latihan Identifikasi Campuran',
  'latihan-identifikasi-campuran',
  true,
  $lesson$Tujuan belajar
Kamu dapat menggunakan satu algoritma untuk menentukan hukum bacaan pada berbagai contoh campuran, tanpa ada hukum baru.

Tidak ada hukum baru
Pelajaran ini menggabungkan seluruh materi Level 4. Tidak ada kaidah tambahan; tugasnya menentukan kelompok yang benar.

Algoritma keputusan
1. Cari `نْ` atau tanwin (`ً ٍ ٌ`).
2. Lihat huruf yang muncul tepat setelah `نْ` atau tanwin.
3. Cocokkan huruf itu dengan peta referensi berikut.

Peta referensi
- Izhar: `ء ه ع ح غ خ`
- Idgham Bighunnah: `ي ن م و`
- Idgham Bila Ghunnah: `ل ر`
- Iqlab: `ب`
- Ikhfa: `ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك`

Pengingat singkat
- Idgham Bighunnah `ي ن م و`, dengan ghunnah.
- Idgham Bila Ghunnah `ل ر`, tanpa ghunnah.
- Iqlab `ب`.
- Izhar 6 huruf halqi.
- Ikhfa 15 huruf sisanya.

Contoh campuran terverifikasi
- `مِنْهُمْ`
  → nun sukun `نْ`; huruf berikutnya `ه`; `ه` termasuk `ء ه ع ح غ خ`
  → Izhar.
- `أَنْ يُوصَلَ`
  → nun sukun `نْ`; huruf berikutnya `ي`; `ي` termasuk `ي ن م و`
  → Idgham Bighunnah.
- `مِنْ رِزْقٍ`
  → nun sukun `نْ`; huruf berikutnya `ر`; `ر` termasuk `ل ر`
  → Idgham Bila Ghunnah.
- `مِنْ بَعْدِ`
  → nun sukun `نْ`; huruf berikutnya `ب`; `ب`
  → Iqlab.
- `مِنْكُمْ`
  → nun sukun `نْ`; huruf berikutnya `ك`; `ك` termasuk 15 huruf Ikhfa
  → Ikhfa.

Contoh tambahan terverifikasi (gunakan algoritma yang sama)
- `مَنْ آمَنَ` → `ء`/`آ` → Izhar.
- `مَنْ خَفَّتْ` → `خ` → Izhar.
- `مِنْ غَيْرِ` → `غ` → Izhar.
- `سَمِيعٌ عَلِيمٌ` → `ع` → Izhar.
- `مِنْ وَلِيٍّ` → `و` → Idgham Bighunnah.
- `عَذَابٌ مُهِينٌ` → `م` → Idgham Bighunnah.
- `مِنْ نَفْسٍ` → `ن` → Idgham Bighunnah.
- `خَيْرٌ لَكُمْ` → `ل` → Idgham Bila Ghunnah.
- `سَمِيعٌ بَصِيرٌ` → `ب` → Iqlab.
- `يَنْقُضُونَ` → `ق` → Ikhfa.
- `يَوْمَئِذٍ تُحَدِّثُ` → `ت` → Ikhfa.
- `سَبْعًا شِدَادًا` → `ش` → Ikhfa.

Cara memakai sebagai review sebelum kuis
- Jangan menghafal huruf saja; pahami kelompoknya.
- Selalu mulai dari menemukan `نْ`/tanwin, lalu lihat huruf berikutnya.
- Gunakan eliminasi: cek Izhar → Idgham → Iqlab → sisanya Ikhfa.
- Kuis resmi Level 4 dikerjakan terpisah dan dinilai server; kunci jawaban tidak dibuka.

Catatan
Konseptual saja; tanpa audio; bukan penilaian kualitas membaca.

Sumber
Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama Republik Indonesia — Pedoman Membaca Mushaf Al-Qur'an Isyarat
https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf$lesson$,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama Republik Indonesia' || E'\n' || 'Pedoman Membaca Mushaf Al-Qur''an Isyarat' || E'\n' || 'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  'in_review',
  'Review campuran; algoritma `cari نْ/tanwin → lihat huruf berikutnya → cocokkan`; peta referensi; contoh `مِنْهُمْ`→Izhar, `أَنْ يُوصَلَ`→Idgham Bighunnah, `مِنْ رِزْقٍ`→Idgham Bila Ghunnah, `مِنْ بَعْدِ`→Iqlab, `مِنْكُمْ`→Ikhfa.',
  '["Menggunakan algoritma `cari نْ/tanwin → lihat huruf berikutnya → cocokkan`","Menyebutkan peta referensi lengkap","Mengenali contoh campuran terverifikasi","Menggunakan eliminasi, bukan hanya menghafal","Memakai pelajaran sebagai review komprehensif sebelum kuis","Menegaskan tidak ada hukum baru"]'::jsonb,
  'Pedoman Membaca Mushaf Al-Qur''an Isyarat',
  'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  '["`مِنْهُمْ` → Izhar","`أَنْ يُوصَلَ` → Idgham Bighunnah","`مِنْ رِزْقٍ` → Idgham Bila Ghunnah","`مِنْ بَعْدِ` → Iqlab","`مِنْكُمْ` → Ikhfa","peta: Izhar `ء ه ع ح غ خ`; `ي ن م و`; `ل ر`; `ب`; `ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك`"]'::jsonb,
  '["Cari `نْ`/tanwin","Lihat huruf berikutnya","Cocokkan kelompok","Jelaskan alasan pemilihan","Ulangi dengan contoh campuran terverifikasi"]'::jsonb
on conflict (level_id, position) do update set
  title = excluded.title, slug = excluded.slug, required = excluded.required,
  content = excluded.content, source = excluded.source, status = excluded.status,
  short_description = excluded.short_description, learning_objectives = excluded.learning_objectives,
  source_title = excluded.source_title, source_url = excluded.source_url,
  examples = excluded.examples, exercises = excluded.exercises, updated_at = now();

-- ============================================================================
-- KUIS LEVEL 4 — exactly one quiz, version 1
-- title 'Kuis Akhir Level 4 — Nun Sukun dan Tanwin'; 10 MCQ; 4 options;
-- exactly 1 correct; explanation per question; passing_score=80; in_review.
-- NOTE: `quiz_options.is_correct` is SECRET; no client grant; server scoring.
-- ============================================================================

insert into public.quizzes (level_id, title, version, passing_score, status)
select
  (select id from public.academy_levels where position = 4),
  'Kuis Akhir Level 4 — Nun Sukun dan Tanwin',
  1,
  80,
  'in_review'
on conflict (level_id, version) do update set
  title = excluded.title,
  passing_score = excluded.passing_score,
  status = excluded.status,
  updated_at = now();

-- Insert/update the 10 questions; preserve exact concepts; keep no answer key here.
with q as (
  select id as quiz_id
  from public.quizzes
  where level_id = (select id from public.academy_levels where position = 4)
  and version = 1
),
questions(position, prompt, explanation) as (
  values
    -- 1. Nun sukun
    (1,
     'Manakah yang merupakan nun sukun?',
     'Nun sukun adalah huruf nun yang memiliki tanda sukun.'),
    -- 2. Tanwin
    (2,
     'Manakah yang termasuk tiga bentuk tanwin?',
     'Tanwin terdiri dari fathatain, kasratain, dan dammatain.'),
    -- 3. Izhar
    (3,
     'Nun sukun atau tanwin bertemu salah satu huruf ء ه ع ح غ خ menghasilkan hukum...',
     'Enam huruf ء ه ع ح غ خ merupakan huruf Izhar Halqi.'),
    -- 4. Idgham Bighunnah
    (4,
     'Kelompok huruf Idgham Bighunnah adalah...',
     'Idgham Bighunnah terjadi saat nun sukun atau tanwin bertemu ي ن م و.'),
    -- 5. Idgham Bila Ghunnah
    (5,
     'Nun sukun atau tanwin bertemu ل atau ر termasuk...',
     'ل dan ر merupakan huruf Idgham Bila Ghunnah.'),
    -- 6. Perbandingan Idgham
    (6,
     'Perbedaan utama Idgham Bighunnah dan Idgham Bila Ghunnah adalah...',
     'Idgham Bighunnah disertai ghunnah, sedangkan Idgham Bila Ghunnah tidak; kelompok huruf keduanya juga berbeda.'),
    -- 7. Iqlab
    (7,
     'Jika nun sukun atau tanwin bertemu huruf ب, hukumnya adalah...',
     'Huruf ب merupakan pemicu hukum Iqlab pada nun sukun atau tanwin.'),
    -- 8. Ikhfa
    (8,
     'Manakah yang merupakan kelompok huruf Ikhfa?',
     'Ikhfa memiliki 15 huruf: ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك.'),
    -- 9. Identifikasi Iqlab (verified LPMQ example `مِنْ بَعْدِ`)
    (9,
     'Pada bacaan مِنْ بَعْدِ, nun sukun bertemu huruf ب. Hukum bacaannya adalah...',
     'Nun sukun bertemu ب menghasilkan hukum Iqlab.'),
    -- 10. Identifikasi Ikhfa (verified LPMQ example `مِنْكُمْ`)
    (10,
     'Pada bacaan مِنْكُمْ, huruf setelah nun sukun adalah ك. Hukum bacaannya adalah...',
     'ك termasuk salah satu dari 15 huruf Ikhfa.')
)
insert into public.quiz_questions (quiz_id, position, prompt, explanation)
select q.quiz_id, questions.position, questions.prompt, questions.explanation
from q
cross join questions
on conflict (quiz_id, position) do update set
  prompt = excluded.prompt,
  explanation = excluded.explanation,
  updated_at = now();

-- Safe option reset/reinsert (same pattern as migration 007):
-- delete options for THIS quiz's questions ONLY; insert exactly 4 each (1 correct).
delete from public.quiz_options
where question_id in (
  select qq.id
  from public.quiz_questions qq
  where qq.quiz_id = (
    select id from public.quizzes
    where level_id = (select id from public.academy_levels where position = 4)
    and version = 1
  )
);

with q as (
  select id as quiz_id
  from public.quizzes
  where level_id = (select id from public.academy_levels where position = 4)
  and version = 1
),
opts(position, option_text, is_correct) as (
  values
    -- Q1 nun sukun
    (1, 'نَ', false),
    (1, 'نْ', true),
    (1, 'نُ', false),
    (1, 'نِ', false),

    -- Q2 tanwin (fathatain, kasratain, dammatain)
    (2, 'َ ِ ُ', false),
    (2, 'ْ ّ ٰ', false),
    (2, 'ً ٍ ٌ', true),
    (2, 'ا و ي', false),

    -- Q3 Izhar (huruf halqi)
    (3, 'Iqlab', false),
    (3, 'Ikhfa', false),
    (3, 'Izhar', true),
    (3, 'Idgham Bighunnah', false),

    -- Q4 Idgham Bighunnah letters
    (4, 'ي ن م و', true),
    (4, 'ل ر', false),
    (4, 'ء ه ع ح', false),
    (4, 'ق ك ف ب', false),

    -- Q5 Idgham Bila Ghunnah letters
    (5, 'Izhar', false),
    (5, 'Iqlab', false),
    (5, 'Idgham Bighunnah', false),
    (5, 'Idgham Bila Ghunnah', true),

    -- Q6 comparison of Idgham types
    (6, 'Bighunnah menggunakan ghunnah, sedangkan Bila Ghunnah tidak.', true),
    (6, 'Bila Ghunnah hanya terjadi pada tanwin.', false),
    (6, 'Bighunnah hanya terjadi pada nun sukun.', false),
    (6, 'Keduanya mempunyai kelompok huruf yang sama.', false),

    -- Q7 Iqlab trigger `ب`
    (7, 'Izhar', false),
    (7, 'Iqlab', true),
    (7, 'Ikhfa', false),
    (7, 'Idgham Bila Ghunnah', false),

    -- Q8 Ikhfa letters (15)
    (8, 'ي ن م و', false),
    (8, 'ء ه ع ح غ خ', false),
    (8, 'ل ر', false),
    (8, 'ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك', true),

    -- Q9 identification: `مِنْ بَعْدِ` -> Iqlab
    (9, 'Iqlab', true),
    (9, 'Izhar', false),
    (9, 'Idgham Bighunnah', false),
    (9, 'Ikhfa', false),

    -- Q10 identification: `مِنْكُمْ` -> Ikhfa
    (10, 'Izhar', false),
    (10, 'Ikhfa', true),
    (10, 'Iqlab', false),
    (10, 'Idgham Bila Ghunnah', false)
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
-- VERIFICATION NOTES (run manually after migration; not executed here)
-- ============================================================================
-- Level 4 in_review; position=4; title 'Nun Sukun dan Tanwin'; passing_score=80;
--   Level 5 draft; other levels untouched; nothing published.
--   select position,title,passing_score,status from public.academy_levels order by position;
-- exactly 7 Level 4 lessons; positions 1-7; required=true; status='in_review';
--   metadata + official source populated; valid UTF-8 Arabic:
--   select l.position,l.title,l.slug,l.required,l.status,l.source_title,l.source_url,
--          length(l.short_description), jsonb_array_length(l.learning_objectives),
--          jsonb_array_length(l.examples), jsonb_array_length(l.exercises), length(l.content), length(l.source)
--   from public.academy_lessons l join public.academy_levels v on v.id=l.level_id
--   where v.position=4 order by l.position;
-- Kuis Level 4 v1 'Kuis Akhir Level 4 — Nun Sukun dan Tanwin', 10 soal, 4 opsi,
--   tepat 1 benar, passing 80, in_review, explanation per question, no key client:
--   select q.title,q.version,q.passing_score,q.status,count(distinct qq.id)
--   from public.quizzes q left join public.quiz_questions qq on qq.quiz_id=q.id
--   where q.level_id=(select id from public.academy_levels where position=4) group by q.id;
--   select qq.position, count(o.id) options, sum((o.is_correct)::int) correct
--   from public.quiz_questions qq join public.quiz_options o on o.question_id=qq.id
--   where qq.quiz_id=(select id from public.quizzes
--                     where level_id=(select id from public.academy_levels where position=4) and version=1)
--   group by qq.position order by qq.position;
-- No stub or example-domain source; no invented Quran/hadith; conceptual only.
-- Answer key NOT exposed; scoring server-side; NOTHING published automatically.
-- Safe re-apply: run migration again; no duplicate rows; no user data touched.

-- ============================================================================
-- END: migration 008 is additive; migrations 001-007 untouched; no publish.
-- ============================================================================
