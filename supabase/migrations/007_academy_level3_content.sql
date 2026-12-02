-- ============================================================================
-- SobatQuran Day 2 — Quran Academy LEVEL 3 content (ADDITIVE)
-- File: supabase/migrations/007_academy_level3_content.sql
--
-- Level 3: Sifat Huruf
--   position=3, passing_score=80, status='in_review'
--   7 lessons (required=true, positions 1-7, status='in_review')
--   1 quiz version 1 (10 multiple-choice, 4 options, exactly 1 correct,
--     passing_score=80, status='in_review', explanation per question,
--     title 'Kuis Akhir Level 3 — Sifat Huruf')
--
-- REUSES existing generic engine (migrations 002-006). No schema change,
-- no engine redesign, no frontend change, NOTHING published automatically.
--
-- - Does NOT modify migrations 001-006.
-- - Does NOT touch any Day-1 table/data.
-- - Does NOT modify Level 1, Level 2, or Levels 4-8; Level 4 stays 'draft'.
-- - Idempotent where practical: insert on conflict do update; options reset
--   (delete + reinsert) for this quiz's questions; uses existing Level 3 row
--   by position if already present; does not delete other level data.
-- - Answer key `quiz_options.is_correct` stays SECRET (no new GRANT); scoring
--   remains server-side via SECURITY DEFINER RPC; never exposed client-side.
-- - Original/paraphrase bahasa Indonesia sederhana; NO long copying; NO invented
--   Quran verse; NO invented hadith; NO fake citation; NO claim that a text quiz
--   can determine pronunciation correctness; conceptual identification only;
--   no audio required; suitable for beginner/teen; preserves religious accuracy.
-- - Avoids overlap with Level 2 (Makharijul Huruf) where practical (sifat vs
--   makhraj distinguished) and Level 4 Nun Sukun/Tanwin (not turned into
--   full advanced tajwid manual). Arabic text is valid UTF-8.
--
-- SOURCES (official, real, traceable; nothing fabricated):
--   PRIMARY official source:
--     Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama RI
--     Pedoman/Panduan Membaca Mushaf Al-Qur'an Isyarat
--       https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf
--     Panduan Belajar Membaca Mushaf Al-Qur'an (Isyarat) - Versi PDF Website
--       https://quran.kemenag.go.id/assets/files/Panduan-Belajar-Membaca-Mushaf-Al-Quran-Isyarat-Versi-PDF-Website.pdf
--   SUPPORTING official source:
--     Kementerian Agama RI — Al-Qur'an Hadis Kelas III MI
--       https://cms2025.kemenag.go.id/storage/files/Alquran%20Hadis%20Kelas%203.pdf
-- ============================================================================

begin;

-- ============================================================================
-- LEVEL 3 (use existing row by position; nothing published automatically)
-- ============================================================================
insert into public.academy_levels (position, title, description, passing_score, status)
values (
  3,
  'Sifat Huruf',
  'Mengenal karakter/keadaan bunyi huruf hijaiyah (sifat huruf) secara konseptual, membedakan sifat dari makhraj, tanpa evaluasi pelafalan.',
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
-- LEVEL 3 LESSONS (7, required=true, positions 1-7, in_review)
-- ============================================================================

-- ---------- Lesson 1 ----------
insert into public.academy_lessons (
  level_id, position, title, slug, required, content, source, status,
  short_description, learning_objectives, source_title, source_url, examples, exercises
)
select
  (select id from public.academy_levels where position = 3),
  1,
  'Mengenal Sifat Huruf',
  'mengenal-sifat-huruf',
  true,
  $lesson$Tujuan belajar
Kamu dapat menjelaskan apa itu sifat huruf, membedakan sifat dari makhraj, dan memberi contoh huruf dengan lebih dari satu sifat, secara konseptual.

Pengertian sifat huruf
Sifat huruf adalah karakter atau keadaan bunyi huruf ketika diucapkan. Sifat menunjukkan bagaimana karakter bunyi ketika keluar, misalnya berhembus, tertahan, mengalir, terangkat lidah, menempel langit-langit, berpantul, atau karakter bunyi seperti desis/siulan, sesuai pengenalan pada level ini.

Perbedaan makhraj dan sifat
- Makhraj = dari mana bunyi huruf keluar.
- Sifat = bagaimana karakter bunyi huruf ketika keluar.

Makhraj (Level 2) menjawab tempat keluar; sifat huruf menjawab kualitas/keadaan bunyi. Keduanya saling melengkapi, tetapi tidak sama. Contoh pada level ini bersifat pengenalan konsep, bukan penilaian pelafalan.

Satu huruf dapat memiliki lebih dari satu sifat
Satu huruf hijaiyah bisa memiliki beberapa sifat sekaligus. Jadi tidak hanya satu label per huruf. Pada level ini cukup kenali bahwa sifat dapat bertumpuk.

Contoh `س`
`س` dapat memiliki beberapa sifat secara konseptual, misalnya:
- hams (napas lebih mengalir/berhembus);
- rakhawah (suara lebih mengalir);
- istifal (pangkal lidah tidak terangkat seperti isti'la);
- infitah (ruang lidah/langit-langit lebih terbuka);
- safir (karakter bunyi seperti desis/siulan).

Fokus conceptual only
- Level ini latihan identifikasi teori dari teks, bukan penilaian pelafalan.
- Tidak ada klaim "bacaan kamu benar", tidak ada penilaian tafkhim/makhraj pengguna.
- Tidak perlu audio untuk mengerjakan materi atau kuis.
- Bentuk Arab huruf saja dipakai sebagai contoh, bukan ayat/hadis baru.

Catatan
Pengenalan sifat huruf bersifat konseptual; detail sifat lanjutan dan penerapan pada hukum tajwid berikutnya dipelajari secara bertahap.

Sumber
Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama RI — Pedoman/Panduan Membaca Mushaf Al-Qur'an Isyarat
https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf$lesson$,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama RI' || E'\n' || 'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  'in_review',
  'Pengertian sifat huruf, beda makhraj vs sifat, satu huruf bisa punya banyak sifat; contoh `س`; konseptual, bukan evaluasi pelafalan.',
  '["Menjelaskan sifat huruf (karakter/keadaan bunyi ketika diucapkan)","Membedakan makhraj (dari mana bunyi keluar) dan sifat (bagaimana karakter bunyinya)","Menyebutkan satu huruf dapat memiliki lebih dari satu sifat","Memberi contoh `س` dengan hams, rakhawah, istifal, infitah, safir","Memahami konseptual, bukan penilaian pelafalan/tafkhim"]'::jsonb,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama RI',
  'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  '["sifat huruf = karakter/keadaan bunyi","makhraj vs sifat","`س` contoh multi-sifat","konseptual, no audio"]'::jsonb,
  '["Bedakan makhraj dan sifat dengan bahasa sendiri","Jelaskan satu huruf bisa punya banyak sifat","Sebutkan contoh `س`","Jelaskan tidak ada penilaian pelafalan"]'::jsonb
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
  (select id from public.academy_levels where position = 3),
  2,
  'Hams dan Jahr',
  'hams-dan-jahr',
  true,
  $lesson$Tujuan belajar
Kamu dapat menjelaskan hams dan jahr, memberi contoh hurufnya, dan menegaskan bahwa hams/jahr berkaitan dengan aliran napas/bunyi, bukan makhraj.

Hams
Hams (الهمس) berarti aliran napas lebih mengalir/berhembus. Pada huruf hams, udara yang keluar tidak terlalu tertahan sepenuhnya, sehingga ada terdengar aliran napas. Contoh pada level ini: `ث س ف ه`.

Jahr
Jahr (الجهر) berarti napas lebih tertahan. Pada sifat jahr, aliran napas lebih tertahan dibandingkan hams. Contoh pada level ini: `د ط م ل`.

Perbedaan hams dan jahr
- Hams = aliran napas lebih mengalir/berhembus.
- Jahr = napas lebih tertahan.
- Keduanya tentang aliran napas/bunyi, bukan tentang tempat keluar huruf (makhraj).
- Sebuah huruf tetap punya makhrajnya sendiri; hams/jahr adalah sifat tambahan.
- Penjelasan ini konseptual; tidak ada penilaian pelafalan pengguna dan tidak perlu audio.

Perbandingan sederhana
- Contoh hams: `ث س ف ه`.
- Contoh jahr: `د ط م ل`.
- Bandingkan secara teks; jangan menyimpulkan bacaan pengguna benar hanya karena menghafal daftar.

Latihan singkat (konseptual)
1. Sebutkan pengertian hams.
2. Sebutkan pengertian jahr.
3. Sebutkan contoh hams: `ث س ف ه`.
4. Sebutkan contoh jahr: `د ط م ل`.
5. Bedakan hams/jahr (napas) dengan makhraj (tempat keluar).
6. Pilih satu huruf hams dan satu huruf jahr dari contoh.

Sumber
Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama RI — Pedoman/Panduan Membaca Mushaf Al-Qur'an Isyarat
https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf$lesson$,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama RI' || E'\n' || 'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  'in_review',
  'Hams (napas lebih mengalir) `ث س ف ه`; Jahr (napas lebih tertahan) `د ط م ل`; berkaitan airflow/napas, bukan makhraj.',
  '["Menjelaskan hams (aliran napas lebih mengalir/berhembus)","Menjelaskan jahr (napas lebih tertahan)","Memberi contoh hams `ث س ف ه` dan jahr `د ط م ل`","Menegaskan hams/jahr tentang napas/bunyi, bukan makhraj","Membandingkan hams vs jahr dengan latihan konseptual"]'::jsonb,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama RI',
  'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  '["hams `ث س ف ه`","jahr `د ط م ل`","napas vs makhraj"]'::jsonb,
  '["Sebutkan hams/jahr","Cocokkan contoh huruf","Bedakan dengan makhraj","Latihan pilih hams vs jahr"]'::jsonb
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
  (select id from public.academy_levels where position = 3),
  3,
  'Syiddah, Tawassut, dan Rakhawah',
  'syiddah-tawassut-dan-rakhawah',
  true,
  $lesson$Tujuan belajar
Kamu dapat membedakan syiddah, tawassut/bainiyah, dan rakhawah, memberi contoh, dan membedakan sifat ini dari hams/jahr.

Syiddah (suara tertahan)
Syiddah (الشدة) adalah suara tertahan. Pada huruf syiddah, aliran suara terhenti/tidak mengalir penuh pada titik pembentukan huruf karena lidah/penghalang menutup. Contoh pada level ini: `د ط ج`.

Tawassut / Bainiyah (pertengahan)
Tawassut (التوسط), disebut juga bainiyah (البينية), adalah keadaan pertengahan antara syiddah dan rakhawah. Tidak sekeras syiddah dan tidak mengalir selepas rakhawah. Contoh pada level ini: `م ل`.

Rakhawah (suara lebih mengalir)
Rakhawah (الرخاوة) adalah suara lebih mengalir. Tidak ada penutup keras pada titik pembentukan huruf seperti syiddah; bunyi lebih lembut. Contoh pada level ini: `س ف ض و`.

Perbedaan dengan hams/jahr
- Hams/jahr = aliran napas/breath (udara lebih mengalir vs lebih tertahan).
- Syiddah/tawassut/rakhawah = sound flow / aliran suara (tertahan vs pertengahan vs mengalir).
- Kedua pengelompokan ini bisa berlapis pada satu huruf; jangan mencampur keduanya.
- Konseptual saja; tidak ada penilaian pelafalan; tidak perlu audio.

Perbandingan sederhana
- Syiddah `د ط ج`.
- Tawassut/Bainiyah `م ل`.
- Rakhawah `س ف ض و`.
Bandingkan contoh, jangan menyimpulkan pengucapan pengguna benar.

Latihan singkat (konseptual)
1. Bedakan syiddah, tawassut, rakhawah.
2. Contoh syiddah `د ط ج`.
3. Contoh tawassut `م ل`.
4. Contoh rakhawah `س ف ض و`.
5. Bedakan hams/jahr (napas) dari syiddah/tawassut/rakhawah (aliran suara).
6. Sebutkan bahwa satu huruf bisa punya beberapa sifat.

Sumber
Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama RI — Pedoman/Panduan Membaca Mushaf Al-Qur'an Isyarat
https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf$lesson$,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama RI' || E'\n' || 'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  'in_review',
  'Syiddah `د ط ج`, Tawassut/Bainiyah `م ل`, Rakhawah `س ف ض و`; aliran suara, beda dari hams/jahr napas.',
  '["Menjelaskan syiddah (suara tertahan) `د ط ج`","Menjelaskan tawassut/bainiyah (pertengahan) `م ل`","Menjelaskan rakhawah (suara lebih mengalir) `س ف ض و`","Membedakan aliran suara vs hams/jahr napas","Latihan bandingkan konseptual"]'::jsonb,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama RI',
  'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  '["syiddah `د ط ج`","tawassut `م ل`","rakhawah `س ف ض و`","sound flow vs napas"]'::jsonb,
  '["Bedakan tiga sifat","Cocokkan contoh","Bedakan dengan hams/jahr","Latihan konseptual"]'::jsonb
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
  (select id from public.academy_levels where position = 3),
  4,
  'Isti‘la dan Istifal',
  'istila-dan-istifal',
  true,
  $lesson$Tujuan belajar
Kamu dapat menjelaskan isti'la dan istifal secara sederhana, memberi contoh, dan tidak mengklaim aplikasi bisa menilai tafkhim/pelafalan.

Isti‘la (الاستعلاء)
Isti'la berarti pangkal lidah terangkat ke arah langit-langit. Pada huruf isti'la, bagian pangkal lidah naik lebih tinggi dibanding kelompok lainnya. Contoh pada level ini: `ط ض`. Huruf isti'la pada penyederhanaan: `خ ص ض غ ط ق ظ`.

Istifal (الاستفال)
Istifal berarti pangkal lidah tidak terangkat seperti isti'la. Lidah lebih rendah/terbuka; bukan keadaan pangkal lidah terangkat. Contoh pada level ini: `س ف م ل`.

Penjelasan sederhana
- Isti'la = pangkal lidah terangkat ke arah langit-langit.
- Istifal = pangkal lidah tidak terangkat seperti isti'la.
- Ini sifat karakter bunyi, bukan pengganti penjelasan makhraj; makhraj dipelajari Level 2.
- Penilaian pengucapan/tafkhim pengguna tidak dapat dipastikan dari teks; aplikasi tidak mengklaim bacaan kamu benar; tidak perlu audio.

Perbandingan
- Contoh isti'la `ط ض`.
- Contoh istifal `س ف م ل`.
- Satu huruf bisa juga punya sifat lain; tidak hanya satu label.

Latihan singkat (konseptual)
1. Sebutkan pengertian isti'la.
2. Sebutkan pengertian istifal.
3. Contoh isti'la `ط ض`.
4. Contoh istifal `س ف م ل`.
5. Bedakan isti'la/istifal dari makhraj.
6. Jelaskan aplikasi tidak menilai tafkhim/pelafalan pengguna.

Sumber
Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama RI — Pedoman/Panduan Membaca Mushaf Al-Qur'an Isyarat
https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf$lesson$,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama RI' || E'\n' || 'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  'in_review',
  'Isti''la (pangkal lidah terangkat; `ط ض`) vs Istifal (tidak terangkat; `س ف م ل`); konseptual; tidak menilai tafkhim/pelafalan.',
  '["Menjelaskan isti''la (pangkal lidah terangkat ke langit-langit) `ط ض`","Menjelaskan istifal (pangkal lidah tidak terangkat seperti isti''la) `س ف م ل`","Membedakan sifat vs makhraj","Tidak mengklaim penilaian tafkhim/pelafalan pengguna"]'::jsonb,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama RI',
  'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  '["isti''la `ط ض`","istifal `س ف م ل`","no pronunciation judgement"]'::jsonb,
  '["Bedakan isti''la vs istifal","Cocokkan contoh","Jelaskan tidak menilai pelafalan"]'::jsonb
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
  (select id from public.academy_levels where position = 3),
  5,
  'Itbaq dan Infitah',
  'itbaq-dan-infitah',
  true,
  $lesson$Tujuan belajar
Kamu dapat menjelaskan itbaq dan infitah secara sederhana, memberi contoh, dan menunjukkan satu huruf dapat memiliki lebih dari satu sifat.

Itbaq (الإطباق)
Itbaq berarti sebagian besar permukaan lidah mendekat atau bertemu dengan langit-langit. Contoh pada level ini: `ط ض`. `ط` dan `ض` contoh huruf itbaq.

Infitah (الانفتاح)
Infitah berarti ruang lidah/langit-langit lebih terbuka; permukaan lidah tidak menutup penuh seperti itbaq. Contoh pada level ini: `س د ف ل`.

Satu huruf dapat memiliki lebih dari satu sifat
Itbaq/infitah adalah satu aspek; huruf yang sama bisa punya aspek lain seperti hams/jahr, syiddah/rakhawah, isti'la/istifal, qalqalah, safir, dan sebagainya. Jadi jangan memaksa satu label tunggal per huruf.

Perbandingan `ط` dan `س`
`ط`
→ jahr (napas lebih tertahan)
→ syiddah (suara tertahan)
→ isti‘la (pangkal lidah terangkat)
→ itbaq (sebagian besar lidah menempel langit-langit)
→ qalqalah (pantulan pada kondisi yang tepat)
(dan bentuk/sifat lain tidak dibahas mendalam di level ini)

`س`
→ hams (napas lebih mengalir)
→ rakhawah (suara lebih mengalir)
→ istifal (pangkal lidah tidak terangkat seperti isti'la)
→ infitah (ruang lidah/langit-langit lebih terbuka)
→ safir (karakter bunyi seperti desis/siulan)
(dan bentuk/sifat lain tidak dibahas mendalam di level ini)

Catatan
Konseptual saja; tidak ada penilaian pelafalan/tafkhim; tidak perlu audio. Detail lanjutan dipelajari bertahap.

Sumber
Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama RI — Pedoman/Panduan Membaca Mushaf Al-Qur'an Isyarat
https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf$lesson$,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama RI' || E'\n' || 'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  'in_review',
  'Itbaq (lidah menempel langit-langit; `ط ض`) vs Infitah (ruang terbuka; `س د ف ل`); satu huruf bisa multi-sifat.',
  '["Menjelaskan itbaq (sebagian besar lidah mendekat/bertemu langit-langit) `ط ض`","Menjelaskan infitah (ruang lidah/langit-langit lebih terbuka) `س د ف ل`","Menunjukkan satu huruf dapat memiliki lebih dari satu sifat","Perbandingan `ط` vs `س`"]'::jsonb,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama RI',
  'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  '["itbaq `ط ض`","infitah `س د ف ل`","`ط` multi-sifat","`س` multi-sifat"]'::jsonb,
  '["Bedakan itbaq vs infitah","Cocokkan contoh","Jelaskan multi-sifat","Bandingkan `ط` dan `س`"]'::jsonb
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
  (select id from public.academy_levels where position = 3),
  6,
  'Mengenal Beberapa Sifat Khas Huruf',
  'mengenal-beberapa-sifat-khas-huruf',
  true,
  $lesson$Tujuan belajar
Kamu dapat mengenali beberapa sifat khas huruf secara konseptual, tanpa teknis berlebihan, tanpa audio, dan tanpa penilaian pelafalan.

Qalqalah (قلقلة)
Qalqalah = pantulan suara pada huruf tertentu ketika berada dalam kondisi yang sesuai. Pada penyederhanaan level pemula, kenali konsepnya dan hurufnya, bukan kondisi penerapan lanjutan. Huruf qalqalah: `ق ط ب ج د`. (Kedalaman kondisi qalqalah tidak dibahas mendalam di level ini.)

Safir (صفير)
Safir = karakter bunyi seperti desis/siulan. Contoh pada level ini: `س`. Konsepnya dikenali tanpa menuntut pendengaran audio atau penilaian pelafalan.

Istitalah (استطالة)
Istitalah adalah perpanjangan pada sifat pada huruf tertentu. Contoh pada level ini: `ض`. Konsepnya dikenali secara teori.

Tafasysyi (تفشي)
Tafasysyi → sifat penyebaran bunyi; contoh utama: ش. Tidak masuk teknis artikulasi lanjutan. Cukup kenali nama konsep pada level ini.

Catatan
- Tidak perlu audio; identifikasi teori dari teks.
- Tidak ada klaim aplikasi bisa menilai pelafalan benar.
- Jangan masuk hukum tajwid lanjutan (termasuk Level 4 Nun Sukun/Tanwin); sifat khas di sini pengenalan singkat.

Sumber
Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama RI — Pedoman/Panduan Membaca Mushaf Al-Qur'an Isyarat
https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf$lesson$,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama RI' || E'\n' || 'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  'in_review',
  'Sifat khas: Qalqalah `ق ط ب ج د`, Safir `س`, Istitalah `ض`, Tafasysyi → sifat penyebaran bunyi; contoh utama ش; konseptual; no audio; no pronunciation judgement.',
  '["Mengenali qalqalah (pantulan pada huruf tertentu kondisi tepat) `ق ط ب ج د`","Mengenali safir `س`","Mengenali istitalah `ض`","Mengenali tafasysyi (sifat penyebaran bunyi; contoh utama ش)","Tanpa teknis berlebihan/no audio/no pronunciation judgement"]'::jsonb,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama RI',
  'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  '["qalqalah `ق ط ب ج د`","safir `س`","istitalah `ض`","tafasysyi ش"]'::jsonb,
  '["Sebutkan huruf qalqalah","Kenali safir","Kenali istitalah","Kenali tafasysyi ش"]'::jsonb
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
  (select id from public.academy_levels where position = 3),
  7,
  'Latihan Identifikasi Sifat Huruf',
  'latihan-identifikasi-sifat-huruf',
  true,
  $lesson$Tujuan belajar
Kamu dapat meninjau semua sifat yang dipelajari dan mencocokkan huruf dengan sifatnya secara konseptual.

Review sifat huruf
1. Hams vs Jahr
   - hams = aliran napas lebih mengalir/berhembus; contoh `ث س ف ه`.
   - jahr = napas lebih tertahan; contoh `د ط م ل`.
   - napas, bukan makhraj.
2. Syiddah vs Tawassut vs Rakhawah
   - syiddah = suara tertahan `د ط ج`.
   - tawassut/bainiyah = pertengahan `م ل`.
   - rakhawah = suara lebih mengalir `س ف ض و`.
   - aliran suara, beda dari hams/jahr.
3. Isti‘la vs Istifal
   - isti'la = pangkal lidah terangkat `ط ض`.
   - istifal = pangkal lidah tidak terangkat `س ف م ل`.
4. Itbaq vs Infitah
   - itbaq = sebagian besar lidah menempel langit-langit `ط ض`.
   - infitah = ruang terbuka `س د ف ل`.
5. Qalqalah
   - pantulan pada huruf tertentu kondisi tepat `ق ط ب ج د`.
6. Safir
   - karakter bunyi seperti desis/siulan `س`.
7. Istitalah
   - perpanjangan sifat `ض`.
8. Tafasysyi → sifat penyebaran bunyi; contoh utama ش.
9. Perbedaan makhraj vs sifat
   - makhraj = dari mana bunyi keluar (Level 2).
   - sifat = karakter/keadaan bunyinya.
   - satu huruf bisa punya banyak sifat.

Review contoh `ط` dan `س`
`ط`
→ jahr
→ syiddah
→ isti‘la
→ itbaq
→ qalqalah

`س`
→ hams
→ rakhawah
→ istifal
→ infitah
→ safir

Latihan identifikasi (konseptual)
1. Bedakan hams vs jahr.
2. Bedakan syiddah vs tawassut vs rakhawah.
3. Bedakan isti'la vs istifal.
4. Bedakan itbaq vs infitah.
5. Sebutkan huruf qalqalah `ق ط ب ج د`.
6. Kenali safir `س`.
7. Kenali istitalah `ض`.
8. Kenali tafasysyi `ش`.
9. Bedakan makhraj vs sifat.
10. Cocokkan `ط` dan `س` dengan sifatnya seperti di atas.

Catatan
Konseptual; tidak perlu audio; tidak ada penilaian pelafalan; kuis resmi Level 3 dikerjakan terpisah & dinilai server; kunci jawaban tidak dibuka untuk peserta. Level 4 (Nun Sukun/Tanwin) tidak dibahas.

Sumber
Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama RI — Pedoman/Panduan Membaca Mushaf Al-Qur'an Isyarat
https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf$lesson$,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama RI' || E'\n' || 'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  'in_review',
  'Review hams/jahr, syiddah/tawassut/rakhawah, isti''la/istifal, itbaq/infitah, qalqalah, safir, istitalah, tafasysyi `ش`, makhraj vs sifat; contoh `ط` `س`.',
  '["Meninjau semua sifat","Mencocokkan huruf dengan sifat","Bandingkan konsep","`ط` multi-sifat","`س` multi-sifat","Makhraj vs sifat","Tanpa audio/penilaian pelafalan"]'::jsonb,
  'Lajnah Pentashihan Mushaf Al-Qur''an, Kementerian Agama RI',
  'https://quran.kemenag.go.id/assets/files/Pedoman-Membaca-Mushaf-Al-Quran-Isyarat.pdf',
  '["`ط`: jahr, syiddah, isti''la, itbaq, qalqalah","`س`: hams, rakhawah, istifal, infitah, safir","qalqalah `ق ط ب ج د`"]'::jsonb,
  '["Review semua sifat","Cocokkan huruf-sifat","Bandingkan `ط` dan `س`","Jelaskan makhraj vs sifat"]'::jsonb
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
-- KUIS LEVEL 3 — 1 quiz version 1
-- title 'Kuis Akhir Level 3 — Sifat Huruf'; 10 MCQ; 4 options; 1 correct;
-- passing_score=80; status='in_review'; explanation per question; no key client.
-- ============================================================================

insert into public.quizzes (level_id, title, version, passing_score, status)
select
  (select id from public.academy_levels where position = 3),
  'Kuis Akhir Level 3 — Sifat Huruf',
  1,
  80,
  'in_review'
on conflict (level_id, version) do update set
  title = excluded.title,
  passing_score = excluded.passing_score,
  status = excluded.status,
  updated_at = now();

-- 10 questions; conceptual only; no audio; unambiguous.
with q as (
  select id as quiz_id
  from public.quizzes
  where level_id = (select id from public.academy_levels where position = 3)
  and version = 1
),
questions(position, prompt, explanation) as (
  values
    -- 1. difference between makhraj and sifat
    (1,
     'Perbedaan yang tepat antara makhraj dan sifat huruf adalah',
     'Makhraj = dari mana bunyi huruf keluar; sifat = karakter/keadaan bunyi ketika keluar.'),
    -- 2. Hams concept
    (2,
     'Hams berkaitan terutama dengan apa?',
     'Hams = aliran napas lebih mengalir/berhembus; bukan tempat keluar huruf.'),
    -- 3. Jahr concept
    (3,
     'Jahr berkaitan terutama dengan apa?',
     'Jahr = napas lebih tertahan dibanding hams; bukan tempat keluar huruf.'),
    -- 4. Syiddah / Tawassut / Rakhawah
    (4,
     'Sifat yang menunjukkan suara tertahan adalah?',
     'Syiddah = suara tertahan; tawassut/bainiyah pertengahan; rakhawah suara lebih mengalir.'),
    -- 5. Isti'la
    (5,
     'Isti‘la menunjukkan apa?',
     'Isti''la = pangkal lidah terangkat ke arah langit-langit.'),
    -- 6. Istifal
    (6,
     'Istifal menunjukkan apa?',
     'Istifal = pangkal lidah tidak terangkat seperti isti''la.'),
    -- 7. Itbaq / Infitah
    (7,
     'Perbedaan itbaq dan infitah yang tepat adalah?',
     'Itbaq = sebagian besar lidah mendekat/bertemu langit-langit; infitah = ruang lidah/langit-langit lebih terbuka.'),
    -- 8. Qalqalah letters
    (8,
     'Kelompok huruf qalqalah yang benar adalah?',
     'Huruf qalqalah `ق ط ب ج د`.'),
    -- 9. Safir / Istitalah / Tafasysyi / sifat khas
    (9,
     'Sifat khas yang benar adalah? (Safir, Istitalah, Tafasysyi, Qalqalah)',
     'Safir → `س`; Istitalah → `ض`; Tafasysyi → `ش`; Qalqalah → `ق ط ب ج د`; tanpa audio/penilaian pelafalan.'),
    -- 10. mixed identification using `ط` and/or `س`
    (10,
     'Perbedaan sifat `ط` dan `س` yang tepat adalah?',
     '`ط`: jahr, syiddah, isti''la, itbaq, qalqalah. `س`: hams, rakhawah, istifal, infitah, safir.')
)
insert into public.quiz_questions (quiz_id, position, prompt, explanation)
select q.quiz_id, questions.position, questions.prompt, questions.explanation
from q
cross join questions
on conflict (quiz_id, position) do update set
  prompt = excluded.prompt,
  explanation = excluded.explanation,
  updated_at = now();

-- Reset options for THIS quiz's questions only; insert exactly 4 each (1 correct).
delete from public.quiz_options
where question_id in (
  select qq.id
  from public.quiz_questions qq
  where qq.quiz_id = (
    select id from public.quizzes
    where level_id = (select id from public.academy_levels where position = 3)
    and version = 1
  )
);

with q as (
  select id as quiz_id
  from public.quizzes
  where level_id = (select id from public.academy_levels where position = 3)
  and version = 1
),
opts(position, option_text, is_correct) as (
  values
    -- Q1 difference makhraj vs sifat
    (1, 'Makhraj = dari mana bunyi keluar; sifat = karakter/keadaan bunyi ketika keluar', true),
    (1, 'Makhraj = karakter bunyi; sifat = dari mana bunyi keluar', false),
    (1, 'Makhraj dan sifat adalah hal yang sama', false),
    (1, 'Makhraj = tanda harakat; sifat = bentuk huruf', false),

    -- Q2 Hams concept
    (2, 'Aliran napas lebih mengalir/berhembus', true),
    (2, 'Napas lebih tertahan', false),
    (2, 'Tempat keluar huruf', false),
    (2, 'Pangkal lidah terangkat', false),

    -- Q3 Jahr concept
    (3, 'Napas lebih tertahan dibanding hams', true),
    (3, 'Aliran napas lebih mengalir/berhembus', false),
    (3, 'Ruang lidah lebih terbuka', false),
    (3, 'Pantulan pada huruf tertentu', false),

    -- Q4 sound flow
    (4, 'Syiddah = suara tertahan', true),
    (4, 'Syiddah = suara lebih mengalir', false),
    (4, 'Syiddah = pertengahan', false),
    (4, 'Syiddah = napas lebih mengalir', false),

    -- Q5 Isti'la
    (5, 'Pangkal lidah terangkat ke arah langit-langit', true),
    (5, 'Pangkal lidah tidak terangkat seperti isti''la', false),
    (5, 'Sebagian besar lidah menempel langit-langit', false),
    (5, 'Ruang lidah lebih terbuka', false),

    -- Q6 Istifal
    (6, 'Pangkal lidah tidak terangkat seperti isti''la', true),
    (6, 'Pangkal lidah terangkat ke arah langit-langit', false),
    (6, 'Sebagian besar lidah menempel langit-langit', false),
    (6, 'Napas lebih tertahan', false),

    -- Q7 Itbaq / Infitah
    (7, 'Itbaq = lidah menempel langit-langit; infitah = ruang terbuka', true),
    (7, 'Itbaq = ruang terbuka; infitah = lidah menempel langit-langit', false),
    (7, 'Keduanya sama', false),
    (7, 'Itbaq = napas; infitah = suara tertahan', false),

    -- Q8 Qalqalah letters
    (8, 'ق ط ب ج د', true),
    (8, 'ث س ف ه', false),
    (8, 'د ط م ل', false),
    (8, 'س د ف ل', false),

    -- Q9 sifat khas
    (9, 'Safir → `س`; Istitalah → `ض`; Tafasysyi → `ش`; Qalqalah → `ق ط ب ج د`', true),
    (9, 'Safir → `د`; Istitalah → `س`; Tafasysyi → `ب`; Qalqalah → `ث س ف ه`', false),
    (9, 'Tidak ada sifat khas; semua huruf sama', false),
    (9, 'Safir = kedua bibir, istitalah = rongga hidung', false),

    -- Q10 mixed identification `ط` and `س`
    (10, '`ط`: jahr, syiddah, isti''la, itbaq, qalqalah; `س`: hams, rakhawah, istifal, infitah, safir', true),
    (10, '`ط`: hams, rakhawah, istifal, infitah, safir; `س`: jahr, syiddah, isti''la, itbaq, qalqalah', false),
    (10, '`ط` dan `س` punya sifat yang sama persis', false),
    (10, '`ط` = kedua bibir; `س` = rongga hidung', false)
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
-- Level 3 in_review; Level 4 draft; Levels 1-2 untouched:
--   select position,title,passing_score,status from public.academy_levels order by position;
-- 7 lessons required in_review positions 1-7 with required metadata + official source:
--   select l.position,l.title,l.slug,l.required,l.status,l.source_title,l.source_url,
--          length(l.short_description) sd, jsonb_array_length(l.learning_objectives) lo,
--          jsonb_array_length(l.examples) ex, jsonb_array_length(l.exercises) exr, length(l.content) ct, length(l.source) src
--   from public.academy_lessons l join public.academy_levels v on v.id=l.level_id
--   where v.position=3 order by l.position;
-- No stub or fake source; no example domain; no invented verse/hadith; no pronunciation claim.
-- Kuis v1 'Kuis Akhir Level 3 — Sifat Huruf', 10 soal, 4 opsi, tepat 1 benar, passing 80, in_review, explanation:
--   select q.title,q.version,q.passing_score,q.status,count(distinct qq.id) questions
--   from public.quizzes q left join public.quiz_questions qq on qq.quiz_id=q.id
--   where q.level_id=(select id from public.academy_levels where position=3) group by q.id;
--   select qq.position, count(o.id) options, sum((o.is_correct)::int) correct, count(qq.explanation) has_explanation
--   from public.quiz_questions qq join public.quiz_options o on o.question_id=qq.id
--   where qq.quiz_id=(select id from public.quizzes where level_id=(select id from public.academy_levels where position=3) and version=1)
--   group by qq.position order by qq.position;
-- Answer key NOT exposed; scoring server-side; NOTHING published automatically.

-- ============================================================================
-- END: migration 007 is additive; migrations 001-006 untouched; no publish.
-- ============================================================================
