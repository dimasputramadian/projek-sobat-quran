-- ============================================================================
-- SobatQuran Day 2 — Quran Academy LEVEL 2 content (ADDITIVE)
-- File: supabase/migrations/005_academy_level2_content.sql
--
-- Level 2: Makharijul Huruf
--   position=2, passing_score=80, status='in_review'
--   7 lessons (required=true, positions 1-7, status='in_review')
--   1 quiz version 1 (10 multiple-choice, 4 options, exactly 1 correct,
--     passing_score=80, status='in_review', explanation per question)
--
-- REUSES existing generic engine (migration 002 + 003 + 004). No schema change,
-- no engine redesign, no frontend change, NOTHING published automatically.
--
-- - Does NOT modify migrations 001-004.
-- - Does NOT touch any Day-1 table/data.
-- - Does NOT modify Level 1 or Levels 3-8; Level 3 stays 'draft'.
-- - Idempotent where practical: insert on conflict do update; options
--   reset (delete + reinsert) for this quiz's questions.
-- - Answer key `quiz_options.is_correct` stays SECRET (no new GRANT); scoring
--   remains server-side via SECURITY DEFINER RPC; never exposed client-side.
-- - Original/paraphrase bahasa Indonesia sederhana; NO long copying; NO invented
--   Quran verse/hadith; NO fake citation; NO claim about correcting user
--   pronunciation/makhraj from text interaction; conceptual identification only;
--   avoids Level 3 (Sifat Huruf) and later Nun/Mim rules (Level 4/5).
-- - Arabic text is valid UTF-8.
--
-- SOURCES (official, real, traceable; nothing fabricated):
--   Primary:
--     1. Kementerian Agama RI — Al-Qur'an Hadis Kelas I MI
--        https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf
--     2. Kementerian Agama RI — Al-Qur'an Hadis Kelas III MI
--        https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf
--   Optional supporting official:
--     Kementerian Agama RI — Al-Qur'an Hadis Kelas VII MTs
--        https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%207.pdf
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- Source constants (official Kemenag sources only).
-- ----------------------------------------------------------------------------
-- Kelas I MI  : Alquran Hadis Kelas 1.pdf  (huruf hijaiyah dasar; rujukan huruf)
-- Kelas III MI: Alquran Hadis Kelas 3.pdf  (makharijul huruf; sumber utama)
-- Kelas VII MTs: Alquran Hadis Kelas 7.pdf (pendukung opsional; tajwid lanjutan)

-- ============================================================================
-- LEVEL 2
-- ============================================================================
insert into public.academy_levels (position, title, description, passing_score, status)
values (
  2,
  'Makharijul Huruf',
  'Mengenal tempat keluarnya huruf (makharijul huruf) dan 5 kelompok besar makhraj secara konseptual; identifikasi teori, bukan evaluasi suara.',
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
-- LEVEL 2 LESSONS (7, required=true, positions 1-7, in_review)
-- ============================================================================

-- ---------- Lesson 1 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 2),
  1,
  'Pengantar Makharijul Huruf',
  'pengantar-makharijul-huruf',
  true,
  $lesson$Tujuan belajar
Kamu dapat menjelaskan pengertian makharijul huruf, menyebutkan tujuan mempelajarinya, dan mengenali 5 kelompok besar makhraj.

Pengertian makharijul huruf
Makharijul huruf (tempat keluar huruf) adalah tempat keluarnya bunyi huruf hijaiyah ketika diucapkan. Kata "makhraj" berarti tempat keluar; kata "makharijul huruf" adalah bentuk jamak yang berarti tempat-tempat keluar huruf. Secara umum makhraj bukan tanda harakat dan bukan bentuk tulisan huruf; makhraj adalah tempat bunyi dihasilkan. Tempatnya dapat berupa rongga, saluran, ujung lidah, kedua bibir, atau rongga hidung, sesuai kelompoknya.

Tujuan mempelajari tempat keluar huruf
- Membedakan huruf yang sering tertukar karena salah satunya tempat keluarnya mirip atau berbeda.
- Membentuk dasar pengenalan tajwid: memahami dari mana bunyi setiap huruf berasal.
- Menjadi pijakan untuk memahami pelajaran lanjutan dengan benar, selangkah demi selangkah.
- Level ini hanya latihan identifikasi konsep. Aplikasi tidak mengklaim dapat menilai, memeriksa, atau membenarkan pelafalan atau makhraj pengguna dari interaksi teks.

5 kelompok besar makhraj
Menurut pengelompokan yang dipakai pada level pemula, makharijul huruf dibagi menjadi 5 kelompok besar:

1. al-Jauf — rongga mulut dan tenggorokan (rongga kosong); huruf madd terkait: Alif Madd ا, Wau Madd و, Yaa Madd ي.
2. al-Halq — tenggorokan.
3. al-Lisan — lidah.
4. asy-Syafatain — kedua bibir.
5. al-Khaisyum — rongga hidung.

Setiap huruf hijaiyah memiliki satu kelompok makhraj utama. Sebagian huruf dalam pembahasan tajwid lengkap memiliki catatan tambahan, tetapi pada level ini cukup kenali kelompok besarnya.

Catatan
Pengenalan kelompok makhraj bersifat konseptual. Tidak ada penilaian suara, tidak ada klaim "bacaan kamu benar", dan tidak ada audio yang harus didengar untuk mengerjakan materi atau kuis level ini.

Sumber
Kementerian Agama RI — Al-Qur'an Hadis Kelas III MI
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf

Rujukan huruf hijaiyah dasar (Kelas I MI):
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%201.pdf$lesson$,
  'Kementerian Agama RI — Al-Qur''an Hadis Kelas III MI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf',
  'in_review',
  'Pengertian makharijul huruf, tujuan mempelajarinya, dan pengenalan 5 kelompok besar makhraj.',
  '["Menjelaskan pengertian makharijul huruf (tempat keluarnya bunyi huruf hijaiyah ketika diucapkan)","Menyebutkan tujuan mempelajari tempat keluar huruf","Mengenali 5 kelompok besar makhraj: al-Jauf, al-Halq, al-Lisan, asy-Syafatain, al-Khaisyum","Memahami bahwa level ini konseptual, bukan evaluasi pelafalan"]'::jsonb,
  'Kementerian Agama RI — Al-Qur''an Hadis Kelas III MI',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf',
  '["al-Jauf","al-Halq","al-Lisan","asy-Syafatain","al-Khaisyum","makharijul huruf = tempat keluarnya bunyi huruf hijaiyah ketika diucapkan"]'::jsonb,
  '["Sebutkan pengertian makharijul huruf dengan bahasa sendiri","Sebutkan tujuan mempelajari tempat keluar huruf","Sebutkan 5 kelompok besar makhraj","Bedakan makhraj dari harakat dan bentuk huruf"]'::jsonb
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
  (select id from public.academy_levels where position = 2),
  2,
  'Al-Jauf — Rongga Mulut dan Tenggorokan',
  'al-jauf-rongga-mulut-dan-tenggorokan',
  true,
  $lesson$Tujuan belajar
Kamu dapat menjelaskan pengertian al-Jauf, membedakan huruf madd (Alif Madd, Wau Madd, Yaa Madd), dan tidak mengira setiap و atau ي selalu berasal dari al-Jauf, dengan fokus identifikasi teori, bukan evaluasi suara.

Pengertian al-Jauf
Al-Jauf berarti rongga kosong. Sebagai kelompok makhraj, al-Jauf adalah rongga di dalam mulut dan tenggorokan yang menjadi tempat keluar huruf. Dalam penyederhanaan pemula, al-Jauf sering disebut rongga mulut. Kelompok ini pertama dan bersifat "rongga": bunyi tidak berasal dari menekan lidah atau bibir ke palatum, melainkan dari udara yang keluar melalui rongga tersebut.

Huruf madd yang terkait dengan al-Jauf
Ada tiga huruf madd yang berasal dari al-Jauf ketika membentuk madd. Sebutan resminya:

- Alif Madd (ا): alif yang membentuk madd → al-Jauf.
- Wau Madd (و): waw yang membentuk madd → al-Jauf.
- Yaa Madd (ي): ya yang membentuk madd → al-Jauf.

Pada pembahasan madd, ketiga huruf ini disebut huruf madd karena memperpanjang bunyi sebelumnya dan pada keadaan madd berasal dari rongga al-Jauf. Contoh sederhana bentuk huruf saja (bukan ayat dan bukan penilaian pelafalan): ا، و، ي (dalam bentuk maddnya). Huruf madd al-Jauf ini adalah `ا و ي` dalam keadaan madd.

Catatan dua konteks (jangan mengira setiap و atau ي selalu al-Jauf)
Sebagian huruf punya lebih dari satu makhraj tergantung keadaan. Untuk و dan ي, bedakan keadaan madd dari keadaan non-madd/ordinary:

- Wau Madd (و madd/sukun pembentuk madd) → al-Jauf. Waw non-madd/ordinary (و berharakat atau bukan huruf madd) → asy-Syafatain. Jadi bukan setiap و selalu al-Jauf.
- Yaa Madd (ي madd pembentuk madd) → al-Jauf. Yaa non-madd/ordinary (ي berharakat atau bukan huruf madd) → al-Lisan (middle tongue / tengah lidah). Jadi bukan setiap ي selalu al-Jauf.

Catatan pemula
- Level ini hanya meminta kamu mengenali secara teori bahwa Alif Madd, Wau Madd, Yaa Madd terkait dengan al-Jauf, sekaligus tidak mengira setiap و/ي selalu al-Jauf.
- Tidak ada penilaian ketepatan pengucapan atau makhraj pengguna; tidak ada klaim "bacaan kamu benar".
- Penjelasan dua konteks di atas bersifat pengantar; pembahasan sifat huruf (Level 3) dan aturan lanjutan tidak dibahas di sini.

Latihan singkat (konseptual)
1. Sebutkan pengertian al-Jauf.
2. Sebutkan tiga huruf madd yang terkait al-Jauf: Alif Madd, Wau Madd, Yaa Madd.
3. Bedakan Wau Madd (→ al-Jauf) dengan Wau non-madd/ordinary (waw) (→ asy-Syafatain); bedakan Yaa Madd (→ al-Jauf) dengan Yaa non-madd/ordinary (→ al-Lisan).
4. Bedakan huruf madd ا و ي (madd) dengan kelompok huruf tenggorokan seperti ء هـ ع ح غ خ.

Sumber
Kementerian Agama RI — Al-Qur'an Hadis Kelas III MI
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf$lesson$,
  'Kementerian Agama RI — Al-Qur''an Hadis Kelas III MI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf',
  'in_review',
  'Pengertian al-Jauf (rongga mulut dan tenggorokan); huruf madd terkait: Alif Madd ا, Wau Madd و, Yaa Madd ي; bedakan konteks madd vs non-madd/ordinary; identifikasi teori, bukan evaluasi suara.',
  '["Menjelaskan pengertian al-Jauf","Mengenali huruf madd Alif Madd, Wau Madd, Yaa Madd yang terkait al-Jauf","Tidak mengira setiap و/ي selalu al-Jauf","Memahami fokus identifikasi teori, bukan evaluasi suara","Membedakan al-Jauf dari kelompok makhraj lain"]'::jsonb,
  'Kementerian Agama RI — Al-Qur''an Hadis Kelas III MI',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf',
  '["al-Jauf = rongga kosong di mulut dan tenggorokan","Alif Madd ا → al-Jauf","Wau Madd و → al-Jauf","Yaa Madd ي → al-Jauf","Wau non-madd/ordinary (waw) → asy-Syafatain","Yaa non-madd/ordinary → al-Lisan (middle tongue / tengah lidah)","ا و ي sebagai huruf madd al-Jauf"]'::jsonb,
  '["Sebutkan pengertian al-Jauf","Sebutkan tiga huruf madd yang terkait al-Jauf","Bedakan Wau Madd vs Wau non-madd dan Yaa Madd vs Yaa non-madd","Bedakan al-Jauf dengan al-Halq","Jelaskan bahwa ini identifikasi teori, bukan penilaian suara"]'::jsonb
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
  (select id from public.academy_levels where position = 2),
  3,
  'Al-Halq — Tenggorokan',
  'al-halq-tenggorokan',
  true,
  $lesson$Tujuan belajar
Kamu dapat menjelaskan pengertian al-Halq, menyebutkan tiga bagian umum tenggorokan secara sederhana, dan mengenali contoh huruf tenggorokan.

Pengertian al-Halq
Al-Halq adalah tenggorokan, yaitu saluran di bagian belakang mulut yang menghubungkan rongga mulut dengan kerongkongan. Kelompok ini memuat huruf-huruf yang tempat keluarnya berada di tenggorokan. Jangan tertukar: al-Jauf adalah rongga kosong di mulut dan tenggorokan, sedangkan al-Halq khusus menekankan saluran tenggorokan.

Tiga bagian umum tenggorokan
Secara sederhana, tenggorokan dapat dibagi menjadi tiga tingkat kedalaman (dalam istilah tajwid lengkap sering disebut al-Aqsha, al-Wasath, dan al-Adna):

1. bagian paling dalam (kerongkongan atau pangkal tenggorokan);
2. bagian tengah;
3. bagian paling luar, yang mendekati mulut.

Pada level pemula, cukup kenali ada tiga tingkat kedalaman ini. Posisi pasti tiap huruf pada tingkat yang lebih lanjut, serta istilah Arabnya, tidak wajib dihafal di sini; yang penting kenali bahwa semuanya berada di tenggorokan.

Contoh kelompok huruf tenggorokan (al-Halq)
Kelompok huruf al-Halq memiliki enam huruf. Contoh sederhana berpasangan (bukan daftar penilaian, hanya pengenalan; pemisahan tiap huruf pada tingkat kedalaman yang tepat dipelajari lebih lanjut):

- ء هـ
- ع ح
- غ خ

Bentuk Arab huruf-hurufnya (saja, bukan ayat): ء، هـ، ع، ح، غ، خ. Semua ini tempat keluarnya dari tenggorokan; bedakan dengan huruf bibir (asy-Syafatain) dan huruf lidah (al-Lisan).

Catatan
- Jelaskan secara sederhana; tidak perlu masuk istilah teknis panjang.
- Tidak ada penilaian pelafalan atau makhraj pengguna; level ini identifikasi teori.
- Jangan mencampur dengan kelompok bibir atau lidah.

Latihan singkat (konseptual)
1. Sebutkan pengertian al-Halq.
2. Sebutkan tiga bagian umum tenggorokan.
3. Sebutkan contoh huruf tenggorokan: ء هـ / ع ح / غ خ.
4. Bedakan al-Halq dengan al-Jauf.

Sumber
Kementerian Agama RI — Al-Qur'an Hadis Kelas III MI
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf$lesson$,
  'Kementerian Agama RI — Al-Qur''an Hadis Kelas III MI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf',
  'in_review',
  'Pengertian al-Halq (tenggorokan), tiga bagian umum, dan contoh kelompok huruf ء هـ / ع ح / غ خ, dijelaskan sederhana.',
  '["Menjelaskan pengertian al-Halq","Menyebutkan tiga bagian umum tenggorokan secara sederhana","Mengenali contoh huruf tenggorokan: ء هـ / ع ح / غ خ","Membedakan al-Halq dari al-Jauf"]'::jsonb,
  'Kementerian Agama RI — Al-Qur''an Hadis Kelas III MI',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf',
  '["ء هـ","ع ح","غ خ","tiga bagian: paling dalam, tengah, paling luar"]'::jsonb,
  '["Sebutkan pengertian al-Halq","Sebutkan tiga bagian umum tenggorokan","Cocokkan huruf tenggorokan dengan contoh","Bedakan al-Halq dengan kelompok lain"]'::jsonb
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
  (select id from public.academy_levels where position = 2),
  4,
  'Al-Lisan — Lidah',
  'al-lisan-lidah',
  true,
  $lesson$Tujuan belajar
Kamu dapat menjelaskan bahwa al-Lisan (lidah) adalah kelompok makhraj dengan banyak huruf dan mengenali beberapa kelompok/contoh representatif tanpa materi terlalu teknis.

Pengertian al-Lisan
Al-Lisan adalah lidah. Sebagai kelompok makhraj, lidah adalah tempat keluar huruf yang banyaknya huruf lebih besar dibanding kelompok lain. Bunyi huruf dihasilkan ketika lidah berada pada posisi tertentu di dalam mulut, misalnya menyentuh atau mendekati gigi, langit-langit mulut, atau bagian lain; posisi persisnya dipelajari lebih lanjut.

Lidah sebagai kelompok makhraj dengan banyak huruf
Dari lima kelompok besar, al-Lisan memuat huruf terbanyak. Karena lidah bisa bergerak ke berbagai arah dan menempel di banyak tempat, ada banyak huruf yang berasal dari lidah. Jangan mengira satu posisi lidah untuk semua huruf; tiap huruf al-Lisan punya posisi sedikit berbeda, tetapi semua berada pada kelompok lidah.

Beberapa kelompok/contoh representatif (bukan daftar lengkap, bukan penilaian pelafalan)
Berikut beberapa huruf sebagai contoh representatif dari kelompok al-Lisan. Pengelompokan sederhana di bawah untuk pengenalan; pembagian persisnya dalam istilah tajwid lanjutan tidak wajib dihafal di level ini.

- contoh huruf lidah (sebagian): ن ل ر ز
- contoh huruf lidah (sebagian): س ش ص ض
- contoh huruf lidah (sebagian): ت د ط
- contoh huruf lidah (sebagian): ث ذ ظ
- contoh huruf lidah (sebagian, middle tongue / tengah lidah): ج ش ي
- contoh huruf lidah (sebagian): ق ك

Bentuk Arab huruf saja (bukan ayat): ن، ل، ر، ز، س، ش، ص، ض، ت، د، ط، ث، ذ، ظ، ج، ق، ك، ي.

Catatan
- Level ini tidak membuat materi terlalu teknis; cukup kenali lidah sebagai kelompok makhraj terbanyak dan contoh representatifnya.
- `ي` (ya) adalah contoh huruf lidah pada tengah lidah (kelompok ج ش ي). Catatan dua konteks: Yaa Madd (ي madd) → al-Jauf; Yaa non-madd/ordinary (ي berharakat atau bukan huruf madd) → al-Lisan. Jadi `ي` non-madd berasal dari al-Lisan; `ي` pada keadaan madd berasal dari al-Jauf.
- Sifat khusus huruf dan klasifikasi mendalam dipelajari pada level berikutnya; level ini tidak membahasnya.
- Tidak ada penilaian pelafalan atau makhraj pengguna; identifikasi teori saja.
- Bedakan huruf lidah dari huruf tenggorokan (al-Halq) dan huruf bibir (asy-Syafatain).

Latihan singkat (konseptual)
1. Sebutkan pengertian al-Lisan.
2. Jelaskan mengapa al-Lisan disebut kelompok makhraj dengan banyak huruf.
3. Sebutkan beberapa contoh huruf lidah yang representatif.
4. Bedakan al-Lisan dengan al-Halq dan asy-Syafatain.

Sumber
Kementerian Agama RI — Al-Qur'an Hadis Kelas III MI
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf$lesson$,
  'Kementerian Agama RI — Al-Qur''an Hadis Kelas III MI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf',
  'in_review',
  'Al-Lisan (lidah) sebagai kelompok makhraj dengan banyak huruf; beberapa contoh representatif, tidak terlalu teknis.',
  '["Menjelaskan pengertian al-Lisan","Memahami lidah sebagai kelompok makhraj dengan banyak huruf","Mengenali beberapa kelompok/contoh representatif huruf lidah","Membedakan al-Lisan dari al-Halq dan asy-Syafatain"]'::jsonb,
  'Kementerian Agama RI — Al-Qur''an Hadis Kelas III MI',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf',
  '["ن ل ر ز","س ش ص ض","ت د ط","ث ذ ظ","ج ش ي","ق ك","ي (ya) → al-Lisan non-madd; Yaa Madd → al-Jauf","al-Lisan = lidah"]'::jsonb,
  '["Sebutkan pengertian al-Lisan","Jelaskan mengapa lidah punya banyak huruf","Sebutkan contoh representatif huruf lidah","Bedakan al-Lisan dengan kelompok lain"]'::jsonb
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
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 2),
  5,
  'Asy-Syafatain — Kedua Bibir',
  'asy-syafatain-kedua-bibir',
  true,
  $lesson$Tujuan belajar
Kamu dapat menjelaskan pengertian asy-Syafatain, mengenali huruf yang melibatkan kedua bibir, dan menjelaskan posisi umum huruf ب م و dan ف secara sederhana sesuai sumber.

Pengertian asy-Syafatain
Asy-Syafatain berarti kedua bibir. Sebagai kelompok makhraj, asy-Syafatain adalah tempat keluar huruf yang melibatkan bibir bawah dan bibir atas. Bunyi dihasilkan ketika kedua bibir bertemu (menutup) atau dibentuk menyempit; posisi pastinya berbeda per huruf.

Huruf yang melibatkan kedua bibir
Kelompok asy-Syafatain memuat huruf bibir. Pada level pemula, contoh yang dikenalkan:

- ب (ba)
- م (mim)
- و (Wau non-madd/ordinary (waw))
- ف (fa)

Posisi umum sesuai sumber, dijelaskan sederhana
- ب (ba): kedua bibir bertemu lalu terbuka; bunyi keluar setelah bibir bertemu sebentar.
- م (mim): kedua bibir bertemu (menutup); posisi bibir sama seperti ب tetapi bunyinya berbeda. Sifat khusus huruf dipelajari level berikutnya; di sini cukup kenali posisi kedua bibir bertemu.
- و (Wau non-madd/ordinary (waw)): kedua bibir dibentuk membulat/menyempit membentuk lingkaran kecil lalu dibuka; bunyi keluar dari bibir yang dibulatkan. `و` pada kelompok asy-Syafatain ini merujuk Wau non-madd/ordinary (waw). Catatan dua konteks: Wau Madd (و madd pembentuk madd) → al-Jauf; Wau non-madd/ordinary (waw) → asy-Syafatain. Jadi bukan setiap و selalu asy-Syafatain, dan bukan setiap و selalu al-Jauf; pada level ini kenali keduanya tanpa masuk pembahasan lanjutan.
- ف (fa): bagian dalam bibir bawah bertemu dengan ujung gigi seri atas bagian depan (sebagian sumber menyebut posisi antara bibir dan gigi; dalam pengelompokan pemula huruf ف disebut huruf bibir); dijelaskan sederhana, tidak masuk klasifikasi teknis lanjutan.

Catatan
- Hanya pengenalan konseptual; tidak ada penilaian pelafalan atau makhraj pengguna; tidak ada klaim "bacaan kamu benar".
- Jangan mencampur asy-Syafatain dengan al-Khaisyum (rongga hidung); bibir berbeda dari hidung.
- Sifat khusus huruf dan aturan lanjutan dipelajari pada level berikutnya; level ini tidak membahasnya.

Latihan singkat (konseptual)
1. Sebutkan pengertian asy-Syafatain.
2. Sebutkan huruf bibir: ب م و ف (و = Wau non-madd/ordinary (waw)).
3. Jelaskan posisi umum ب, م, و, ف secara sederhana.
4. Bedakan asy-Syafatain dengan al-Khaisyum.

Sumber
Kementerian Agama RI — Al-Qur'an Hadis Kelas III MI
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf$lesson$,
  'Kementerian Agama RI — Al-Qur''an Hadis Kelas III MI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf',
  'in_review',
  'Asy-Syafatain (kedua bibir); huruf bibir ب م و ف dengan penjelasan posisi umum sederhana sesuai sumber.',
  '["Menjelaskan pengertian asy-Syafatain","Mengenali huruf yang melibatkan kedua bibir","Menjelaskan posisi umum ب م و ف secara sederhana sesuai sumber","Membedakan asy-Syafatain dari al-Khaisyum"]'::jsonb,
  'Kementerian Agama RI — Al-Qur''an Hadis Kelas III MI',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf',
  '["ب","م","و","ف","asy-Syafatain = kedua bibir"]'::jsonb,
  '["Sebutkan pengertian asy-Syafatain","Sebutkan huruf bibir ب م و ف","Jelaskan posisi umum tiap huruf sederhana","Bedakan asy-Syafatain dengan al-Khaisyum"]'::jsonb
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
  (select id from public.academy_levels where position = 2),
  6,
  'Al-Khaisyum — Rongga Hidung',
  'al-khaisyum-rongga-hidung',
  true,
  $lesson$Tujuan belajar
Kamu dapat menjelaskan pengertian al-Khaisyum dan menyebutkan hubungan dengan suara ghunnah secara pengantar, tanpa masuk pembahasan hukum nun/mim lanjutan.

Pengertian al-Khaisyum
Al-Khaisyum adalah rongga hidung. Sebagai kelompok makhraj, al-Khaisyum menunjukkan bahwa suara berkaitan dengan rongga hidung; bunyi tertentu dapat beresonansi atau berdenging melalui hidung. Bedakan al-Khaisyum dari empat kelompok lain yang berada di mulut dan tenggorokan.

Hubungan dengan suara ghunnah (pengantar)
Ghunnah adalah suara berdenging (bergetar) yang terasa pada rongga hidung. Pada pengantar level ini, cukup kenali bahwa suara ghunnah berkaitan dengan al-Khaisyum (rongga hidung); bunyinya terasa berdenging dari hidung, bukan sekadar keluar dari bibir, lidah, atau tenggorokan.

Pada level ini TIDAK dibahas aturan lengkap kapan ghunnah diterapkan. Hukum lanjutan, termasuk hukum nun sukun dan tanwin serta mim sukun, dipelajari pada level berikutnya. Sifat khusus huruf dipelajari pada level berikutnya; level ini tidak masuk pembahasan itu.

Catatan
- Jangan masuk terlalu jauh ke hukum nun/mim; level ini hanya pengantar al-Khaisyum dan ghunnah.
- Tidak ada penilaian pelafalan atau makhraj pengguna; identifikasi teori saja.
- Bedakan al-Khaisyum dengan asy-Syafatain: rongga hidung berbeda dari kedua bibir.

Latihan singkat (konseptual)
1. Sebutkan pengertian al-Khaisyum.
2. Jelaskan hubungan al-Khaisyum dengan suara ghunnah secara pengantar.
3. Bedakan al-Khaisyum dengan asy-Syafatain.
4. Sebutkan bahwa hukum lengkap nun/mim dipelajari level berikutnya.

Sumber
Kementerian Agama RI — Al-Qur'an Hadis Kelas III MI
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf$lesson$,
  'Kementerian Agama RI — Al-Qur''an Hadis Kelas III MI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf',
  'in_review',
  'Al-Khaisyum (rongga hidung); pengantar hubungan dengan suara ghunnah; tanpa pembahasan hukum nun/mim lanjutan.',
  '["Menjelaskan pengertian al-Khaisyum","Memahami hubungan al-Khaisyum dengan suara ghunnah secara pengantar","Membedakan al-Khaisyum dari asy-Syafatain","Menyadari hukum nun/mim lanjutan dipelajari level berikutnya"]'::jsonb,
  'Kementerian Agama RI — Al-Qur''an Hadis Kelas III MI',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf',
  '["al-Khaisyum = rongga hidung","ghunnah = suara berdenging rongga hidung (pengantar)"]'::jsonb,
  '["Sebutkan pengertian al-Khaisyum","Jelaskan hubungan dengan ghunnah secara pengantar","Bedakan al-Khaisyum dengan asy-Syafatain","Sebutkan batas lingkup level ini"]'::jsonb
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
  (select id from public.academy_levels where position = 2),
  7,
  'Latihan Identifikasi Kelompok Makhraj',
  'latihan-identifikasi-kelompok-makhraj',
  true,
  $lesson$Tujuan belajar
Kamu dapat mengulang 5 kelompok besar makhraj, mencocokkan huruf dengan kelompok makhrajnya, dan membandingkan kelompok-kelompok secara sederhana.

Review 5 kelompok besar
1. al-Jauf — rongga mulut dan tenggorokan; huruf madd terkait: Alif Madd ا, Wau Madd و, Yaa Madd ي. Bedakan konteks madd vs non-madd/ordinary (و non-madd/ordinary → asy-Syafatain; ي non-madd/ordinary → al-Lisan).
2. al-Halq — tenggorokan; contoh: ء هـ / ع ح / غ خ.
3. al-Lisan — lidah; kelompok makhraj dengan banyak huruf; contoh representatif: ن ل ر ز, س ش ص ض, ت د ط, ث ذ ظ, ج ش ي, ق ك. `ي` non-madd berasal dari al-Lisan; `ي` pada keadaan madd (Yaa Madd) berasal dari al-Jauf.
4. asy-Syafatain — kedua bibir; contoh: ب م و ف (و = Wau non-madd/ordinary (waw); Wau Madd → al-Jauf).
5. al-Khaisyum — rongga hidung; berkaitan dengan suara ghunnah (pengantar).

Latihan mencocokkan huruf dengan kelompok makhraj
Cocokkan huruf berikut dengan salah satu dari 5 kelompok, perhatikan catatan konteks pada tiap baris. Kunci jawaban latihan ini ditampilkan untuk belajar mandiri; kuis resmi Level 2 dikerjakan terpisah dan dinilai di server, tanpa kunci jawaban untuk peserta.

- ا (Alif Madd) → al-Jauf
- و (Wau Madd) → al-Jauf
- ي (Yaa Madd) → al-Jauf
- و (Wau non-madd/ordinary (waw)) → asy-Syafatain
- ي (Yaa non-madd/ordinary) → al-Lisan (middle tongue / tengah lidah)
- ء → al-Halq
- هـ → al-Halq
- ع → al-Halq
- ح → al-Halq
- غ → al-Halq
- خ → al-Halq
- ن → al-Lisan
- ل → al-Lisan
- ر → al-Lisan
- ز → al-Lisan
- س → al-Lisan
- ش → al-Lisan
- ص → al-Lisan
- ض → al-Lisan
- ت → al-Lisan
- د → al-Lisan
- ط → al-Lisan
- ث → al-Lisan
- ذ → al-Lisan
- ظ → al-Lisan
- ج → al-Lisan
- ق → al-Lisan
- ك → al-Lisan
- ب → asy-Syafatain
- م → asy-Syafatain
- ف → asy-Syafatain
Perbandingan sederhana antar kelompok
- al-Jauf vs al-Halq: rongga kosong vs saluran tenggorokan; huruf madd ا و ي (Alif Madd, Wau Madd, Yaa Madd) vs ء هـ ع ح غ خ. `و`/`ي` non-madd/ordinary tidak otomatis al-Jauf (`و`→asy-Syafatain, `ي`→al-Lisan).
- al-Halq vs al-Lisan: tenggorokan vs lidah; contoh tenggorokan ء هـ ع ح غ خ vs contoh lidah ن ل ر ز س ش ص ض dan lainnya (termasuk ج ش ي).
- al-Lisan vs asy-Syafatain: lidah vs kedua bibir; contoh lidah ن ل ر ز dan ج ش ي vs huruf bibir ب م و ف (`و` = Wau non-madd/ordinary (waw); Wau Madd → al-Jauf).
- asy-Syafatain vs al-Khaisyum: kedua bibir vs rongga hidung; contoh ب م و ف (`و` = Wau non-madd/ordinary (waw)) vs berkaitan dengan ghunnah.

Catatan
- Semua latihan di sini konseptual (teks); tidak ada audio yang harus didengar.
- Tidak ada penilaian pelafalan atau makhraj pengguna; aplikasi tidak mengklaim bacaan kamu benar.
- Catatan lanjutan singkat tentang huruf dengan lebih dari satu makhraj tidak mengubah kelompok utama pada level ini.
- Sifat huruf (Level 3) dan hukum nun/mim (level lanjutan) tidak dibahas di sini.

Sumber
Kementerian Agama RI — Al-Qur'an Hadis Kelas III MI
https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf$lesson$,
  'Kementerian Agama RI — Al-Qur''an Hadis Kelas III MI' || E'\n' || 'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf',
  'in_review',
  'Review 5 kelompok makhraj, latihan mencocokkan huruf dengan kelompok, dan perbandingan sederhana antar kelompok.',
  '["Mengulang 5 kelompok besar makhraj","Mencocokkan huruf dengan kelompok makhrajnya","Membandingkan kelompok secara sederhana","Memahami latihan konseptual, bukan evaluasi suara"]'::jsonb,
  'Kementerian Agama RI — Al-Qur''an Hadis Kelas III MI',
  'https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf',
  '["5 kelompok: al-Jauf, al-Halq, al-Lisan, asy-Syafatain, al-Khaisyum","contoh: ب م و ف, ء هـ ع ح غ خ, ن ل ر ز, ا و ي (madd)"]'::jsonb,
  '["Cocokkan huruf dengan kelompok makhraj","Bandingkan dua kelompok sederhana","Sebutkan ulang 5 kelompok besar","Jelaskan tidak ada penilaian pelafalan"]'::jsonb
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
-- KUIS LEVEL 2 — 1 quiz version 1
-- 10 multiple-choice, 4 options each, exactly 1 correct, passing_score=80,
-- status='in_review', explanation per question, conceptual only (no audio).
-- Answer key NOT exposed client-side (no GRANT on is_correct; server scoring).
-- ============================================================================

insert into public.quizzes (level_id, title, version, passing_score, status)
select
  (select id from public.academy_levels where position = 2),
  'Kuis Akhir Level 2 — Makharijul Huruf',
  1,
  80,
  'in_review'
on conflict (level_id, version) do update set
  title = excluded.title,
  passing_score = excluded.passing_score,
  status = excluded.status,
  updated_at = now();

-- 10 questions (review-5-groups distribution), conceptual only.
with q as (
  select id as quiz_id
  from public.quizzes
  where level_id = (select id from public.academy_levels where position = 2)
  and version = 1
),
questions(position, prompt, explanation) as (
  values
    -- 1. definition of makharijul huruf
    (1,
     'Apa yang dimaksud dengan makharijul huruf?',
     'Makharijul huruf adalah tempat keluarnya bunyi huruf hijaiyah ketika diucapkan; secara umum bukan harakat dan bukan bentuk tulisan.'),
    -- 2. number/name of major makhraj groups
    (2,
     'Berapa jumlah kelompok besar makharijul huruf dan apa saja namanya?',
     'Ada 5 kelompok besar: al-Jauf, al-Halq, al-Lisan, asy-Syafatain, dan al-Khaisyum.'),
    -- 3. al-Jauf
    (3,
     'Pengertian al-Jauf dan huruf madd yang terkait dengan al-Jauf adalah',
     'Al-Jauf adalah rongga kosong di dalam mulut dan tenggorokan; huruf madd terkait adalah Alif Madd ا, Wau Madd و, Yaa Madd ي (ا و ي dalam keadaan madd).'),
    -- 4. al-Halq
    (4,
     'Al-Halq (tempat keluar huruf tenggorokan) secara umum dibagi menjadi tiga bagian, yaitu',
     'Tiga bagian umum tenggorokan: bagian paling dalam, bagian tengah, dan bagian paling luar yang mendekati mulut.'),
    -- 5. identify a throat-letter group
    (5,
     'Kelompok huruf tenggorokan (al-Halq) yang benar adalah',
     'Huruf al-Halq (tenggorokan) adalah ء هـ ع ح غ خ; contoh sederhana berpasangan: ء هـ / ع ح / غ خ.'),
    -- 6. al-Lisan
    (6,
     'Pernyataan yang benar tentang al-Lisan adalah',
     'Al-Lisan (lidah) adalah kelompok makhraj dengan huruf terbanyak; contoh representatifnya antara lain ن ل ر ز س ش ص ض dan lainnya.'),
    -- 7. asy-Syafatain
    (7,
     'Asy-Syafatain berarti apa, dan tempat keluarnya melibatkan apa?',
     'Asy-Syafatain berarti kedua bibir; tempat keluarnya melibatkan bibir bawah dan bibir atas.'),
    -- 8. identify a lip-related letter/group
    (8,
     'Kelompok huruf bibir (asy-Syafatain) yang benar adalah (و di sini = Wau non-madd/ordinary (waw))',
     'Huruf bibir pada level ini adalah ب م و ف (ba, mim, non-madd/ordinary waw (Wau), fa); Wau Madd → al-Jauf.'),
    -- 9. al-Khaisyum / ghunnah introduction
    (9,
     'Al-Khaisyum berarti rongga hidung. Suara ghunnah secara pengantar berkaitan dengan',
     'Ghunnah adalah suara berdenging yang terasa pada rongga hidung; pada level ini hanya pengantar. Aturan lengkap hukum nun/mim dipelajari level berikutnya.'),
    -- 10. mixed identification/review
    (10,
     'Pada peninjauan sederhana kelima kelompok, pernyataan yang benar adalah',
     'ب huruf bibir (asy-Syafatain); ء هـ ع ح غ خ huruf tenggorokan (al-Halq); ا (Alif Madd) huruf madd terkait al-Jauf; contoh al-Lisan antara lain ن ل ر ز dan ج ش ي.')
)
insert into public.quiz_questions (quiz_id, position, prompt, explanation)
select q.quiz_id, questions.position, questions.prompt, questions.explanation
from q
cross join questions
on conflict (quiz_id, position) do update set
  prompt = excluded.prompt,
  explanation = excluded.explanation,
  updated_at = now();

-- Reset options for this quiz's questions, then insert exactly 4 each (1 correct).
delete from public.quiz_options
where question_id in (
  select qq.id
  from public.quiz_questions qq
  where qq.quiz_id = (
    select id from public.quizzes
    where level_id = (select id from public.academy_levels where position = 2)
    and version = 1
  )
);

with q as (
  select id as quiz_id
  from public.quizzes
  where level_id = (select id from public.academy_levels where position = 2)
  and version = 1
),
opts(position, option_text, is_correct) as (
  values
    -- Q1 definition of makharijul huruf
    (1, 'Tempat keluarnya bunyi huruf hijaiyah ketika diucapkan', true),
    (1, 'Jumlah huruf hijaiyah yang ada dalam Al-Qur''an', false),
    (1, 'Tanda harakat pada huruf', false),
    (1, 'Cara menulis huruf dari kanan ke kiri', false),

    -- Q2 number/name of major makhraj groups
    (2, '5 kelompok: al-Jauf, al-Halq, al-Lisan, asy-Syafatain, al-Khaisyum', true),
    (2, '3 kelompok: al-Jauf, al-Halq, al-Lisan', false),
    (2, '4 kelompok: al-Jauf, al-Halq, al-Lisan, asy-Syafatain', false),
    (2, '7 kelompok berdasarkan bentuk huruf', false),

    -- Q3 al-Jauf
    (3, 'Rongga kosong di dalam mulut dan tenggorokan; huruf madd terkait adalah Alif Madd ا, Wau Madd و, Yaa Madd ي (ا و ي dalam keadaan madd)', true),
    (3, 'Tenggorokan; contohnya ء هـ ع ح غ خ', false),
    (3, 'Lidah; contohnya ن ل ر ز', false),
    (3, 'Kedua bibir; contohnya ب م و ف (و = Wau non-madd/ordinary (waw))', false),

    -- Q4 al-Halq
    (4, 'Bagian paling dalam, bagian tengah, dan bagian paling luar tenggorokan', true),
    (4, 'Bibir atas, bibir bawah, dan gigi', false),
    (4, 'Lidah atas, lidah bawah, dan rongga hidung', false),
    (4, 'Rongga hidung, mulut, dan tenggorokan', false),

    -- Q5 identify a throat-letter group
    (5, 'ء هـ ع ح غ خ', true),
    (5, 'ب م و ف (و = Wau non-madd/ordinary (waw))', false),
    (5, 'ن ل ر ز', false),
    (5, 'ا و ي (huruf madd al-Jauf: Alif Madd, Wau Madd, Yaa Madd)', false),

    -- Q6 al-Lisan
    (6, 'Lidah adalah kelompok makhraj dengan banyak huruf; contohnya ن ل ر ز س ش ص ض dan lainnya; kelompok middle-tongue (middle tongue / tengah lidah) contoh ج ش ي (ي non-madd → al-Lisan)', true),
    (6, 'Lidah hanya memiliki satu huruf', false),
    (6, 'Semua huruf tenggorokan berasal dari lidah', false),
    (6, 'Lidah tidak pernah menyentuh bagian dalam mulut', false),

    -- Q7 asy-Syafatain
    (7, 'Kedua bibir (bibir bawah dan bibir atas)', true),
    (7, 'Rongga hidung', false),
    (7, 'Tenggorokan', false),
    (7, 'Gigi seri atas', false),

    -- Q8 identify a lip-related letter/group
    (8, 'ب م و ف (و = Wau non-madd/ordinary (waw))', true),
    (8, 'ء هـ ع ح غ خ', false),
    (8, 'ن ل ر ز', false),
    (8, 'ا و ي (huruf madd al-Jauf: Alif Madd, Wau Madd, Yaa Madd)', false),

    -- Q9 al-Khaisyum / ghunnah introduction
    (9, 'Getaran/rongga hidung; penggunaan aturannya pada huruf tertentu dipelajari level berikutnya', true),
    (9, 'Tenggorokan paling dalam', false),
    (9, 'Kedua bibir yang rapat bertemu', false),
    (9, 'Pangkal lidah', false),

    -- Q10 mixed identification/review
    (10, 'ب huruf bibir; ء هـ ع ح غ خ huruf tenggorokan; ا (Alif Madd) huruf madd terkait al-Jauf; ن ل ر ز dan ج ش ي contoh al-Lisan', true),
    (10, 'ب berasal dari tenggorokan; ن berasal dari bibir; ا berasal dari hidung', false),
    (10, 'ف berasal dari lidah; هـ berasal dari bibir; ح berasal dari kedua bibir', false),
    (10, 'Semua huruf berasal dari kedua bibir', false)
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
-- Level 2 in_review; Level 3 draft; Level 1 untouched:
--   select position,title,passing_score,status from public.academy_levels order by position;
-- 7 lessons required in_review positions 1-7 with required metadata + official source:
--   select position,title,slug,required,status,source_title,source_url,
--          length(short_description) sd, jsonb_array_length(learning_objectives) lo,
--          jsonb_array_length(examples) ex, jsonb_array_length(exercises) exr,
--          length(content) ct, length(source) src
--   from public.academy_lessons l join public.academy_levels v on v.id=l.level_id
--   where v.position=2 order by l.position;
-- No stub source text (no stub token, no fake hadith token, no example domain):
--   select count(*) from public.academy_lessons where source is null or length(btrim(source)) < 8;
-- Kuis 10 soal, 4 opsi, tepat 1 benar, passing 80, in_review, version 1:
--   select q.version,q.passing_score,q.status,count(distinct qq.id) questions
--   from public.quizzes q left join public.quiz_questions qq on qq.quiz_id=q.id
--   where q.level_id=(select id from public.academy_levels where position=2) group by q.id;
--   select qq.position, count(o.id) options, sum((o.is_correct)::int) correct, count(qq.explanation) has_explanation
--   from public.quiz_questions qq join public.quiz_options o on o.question_id=qq.id
--   where qq.quiz_id=(select id from public.quizzes where level_id=(select id from public.academy_levels where position=2) and version=1)
--   group by qq.position order by qq.position;
-- Answer key NOT exposed: schema 002/004 revoke all on quiz_options;
--   grant select(id,question_id,option_text,created_at,updated_at); is_correct readable only by
--   admin RPC admin_get_answer_keys / server scoring. NOTHING published automatically.

-- ============================================================================
-- END: migration 005 is additive; migrations 001-004 untouched; no publish.
-- ============================================================================
