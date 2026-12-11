This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Jadwal Salat

Jadwal dari [EQuran.id](https://equran.id/apidev/shalat) menampilkan lima salat wajib, Syuruq dari kolom terbit, dan Dhuha dari kolom dhuha. Hitung mundur mengikuti waktu salat wajib berikutnya dan zona kabupaten/kota yang dipilih. Lokasi dapat disimpan pada akun atau di browser untuk pengunjung.

## Pengingat baca Al-Qur’an

Perangkat yang memilih **Aktifkan pengingat** menerima maksimal satu notifikasi per hari pukul 09.00 WIB (UTC+7), selama browser dan sistem mengizinkan. Ketuk notifikasi untuk membuka daftar surah. Pengingat tersedia untuk tamu dan pengguna yang sudah login.

1. Di proyek Supabase produksi, jalankan isi [migrasi 016](supabase/migrations/016_retire_prayer_notifications.sql) jika belum diterapkan, lalu isi [migrasi 017](supabase/migrations/017_quran_daily_reminder.sql). Jalankan lewat SQL Editor atau alur migrasi yang sudah dipakai proyek.
2. Di Vercel → Settings → Environment Variables → Production, isi variabel berikut. Jika perlu membuat pasangan kunci, jalankan `npx web-push generate-vapid-keys`. Simpan pasangan yang sama untuk deploy berikutnya.

   | Variabel | Nilai |
   | --- | --- |
   | `NEXT_PUBLIC_QURAN_VAPID_PUBLIC_KEY` | Public Key VAPID |
   | `QURAN_VAPID_PRIVATE_KEY` | Private Key dari pasangan yang sama |
   | `QURAN_VAPID_SUBJECT` | Email pengelola, dengan awalan `mailto:` |
   | `QURAN_CRON_SECRET` | String acak, misalnya output `node -p "require('node:crypto').randomBytes(32).toString('hex')"` |
   | `SUPABASE_SERVICE_ROLE_KEY` | Service role key Supabase produksi yang dipakai server |

3. Deploy perubahan. Di Supabase → Integrations → Cron, aktifkan `pg_cron`. Di **Vault**, simpan `sobatquran_quran_origin` dengan nilai `https://projek-sobat-quran.vercel.app` dan `sobatquran_quran_cron_secret` dengan nilai `QURAN_CRON_SECRET` yang sama persis. Lalu jalankan isi [skrip cron Al-Qur’an](supabase/setup-quran-reminder-cron.sql) di SQL Editor.
4. Cek riwayat job `sobatquran-daily-quran-reminder` dan log Vercel pukul 09.00 WIB. Putaran 09.05 dan 09.10 WIB hanya mencoba perangkat yang belum diproses atau mendapat penolakan sementara. Vercel menghitung `sent` saat layanan push menerima pesan. Pastikan tampil di satu perangkat yang sudah mengaktifkan pengingat. Di iPhone dan iPad, buka aplikasi dari ikon di Layar Utama sebelum mengaktifkannya.
