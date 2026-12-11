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


## Pengingat salat

Jadwal memakai [EQuran.id](https://equran.id/apidev/shalat). Syuruq memakai kolom `terbit` dan Dhuha memakai kolom `dhuha`. Lokasi tersimpan di `prayer_preferences`. H-1 salat wajib dan pengingat Dhuha memakai satu pemeriksa jadwal dan satu service worker. H-1 berakhir tepat saat salat dimulai. Jendela Dhuha berlangsung 10 menit sejak awal Dhuha untuk memberi dua kesempatan pada interval Cron lima menit. Kedua pengingat perlu diaktifkan dari Pengaturan.

### Setup lingkungan uji

1. Terapkan migrasi `014_prayer_reminders.sql` dan `015_prayer_preferences_permissions.sql` pada proyek Supabase uji. Gunakan URL, anon key, dan service role key proyek uji.
2. Buat key VAPID dengan `npx web-push generate-vapid-keys`. Isi variabel pada `.env.example` di konfigurasi lingkungan uji. Simpan `VAPID_PRIVATE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, dan `CRON_SECRET` di server. Hanya public key VAPID dibaca browser.
3. Jalankan `npm run build` lalu `npm start`. Gunakan localhost atau HTTPS untuk service worker dan Web Push.
4. Konfigurasikan satu Cron yang mengirim GET ke `/api/cron/prayer-reminders` setiap lima menit (`*/5 * * * *`) dengan header `Authorization: Bearer <CRON_SECRET>`. Untuk UAT manual jalankan endpoint yang sama dengan header tersebut. Jadwal dapat dipasang di penyedia Cron yang mendukung interval ini. Jika memakai Vercel Cron, periksa [batas interval paket](https://vercel.com/docs/cron-jobs/usage-and-pricing). Respons berisi jumlah push yang diterima provider dan jumlah kegagalan. Respons 503 dapat dicoba lagi selama jendela masih terbuka.
5. Masuk dan simpan lokasi pada **Jadwal Salat**. Periksa urutan jadwal, label Syuruq/Dhuha, dan countdown salat wajib. Ulangi dengan satu kota di masing-masing WIB, WITA, dan WIT.
6. Buka **Pengaturan**, aktifkan **Pengingat Waktu Salat** dan izinkan browser. Jalankan Cron dua kali antara H-1 dan waktu salat, lalu sekali setelah batas akhir. Periksa satu notifikasi per perangkat. Ubah kota, simpan, lalu periksa waktu yang baru. Aktifkan **Pengingat Dhuha** untuk menguji jendela awal Dhuha secara terpisah.
7. Uji tab terlihat dengan **Tes Suara** dan pengingat yang masuk. Ulangi dengan suara dimatikan, aplikasi di latar belakang, dan aplikasi ditutup dengan sesi masih aktif. Klik notifikasi untuk memfokuskan jendela atau membuka `/prayer`. Periksa juga izin ditolak dan logout. Browser atau OS mengontrol suara notifikasi latar belakang. Pembatasan autoplay dapat memblokir MP3 di tab yang belum menerima interaksi.

Dedupe memakai klaim unik di Supabase sebelum mengirim push. Penolakan HTTP sementara dapat dicoba ulang sebelum kedaluwarsa. Koneksi putus atau timeout tanpa status HTTP diperlakukan sebagai hasil ambigu dan klaimnya disimpan agar perangkat tidak menerima pengiriman ganda. Status 404/410 menghapus langganan perangkat yang kedaluwarsa.

### Cron di localhost

Isi `CRON_SECRET` di `.env.local` sebelum menyalakan server. Jalankan `npm run dev`, lalu jalankan `npm run reminders:local` di terminal kedua. Jika server memakai port lain, misalnya 3100, jalankan `npm run reminders:local -- 3100`. Biarkan kedua proses berjalan. Perintah ini memakai proyek Supabase server lokal dan memeriksa pengingat yang jatuh tempo untuk semua perangkat terdaftar di proyek tersebut.

### Pengingat produksi di Vercel

1. Terapkan migrasi 014 dan 015 di Supabase produksi. Di Vercel, pastikan Production memiliki `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, dan `CRON_SECRET`. Pertahankan pasangan VAPID yang sudah dipakai perangkat terdaftar. Deploy ulang jika variabel berubah.
2. Untuk Vercel Hobby, aktifkan Supabase Cron lalu buat dua secret di Supabase Vault. Isi `sobatquran_prayer_cron_origin` dengan origin HTTPS produksi yang bisa diakses publik, misalnya `https://projek-sobat-quran.vercel.app`. Isi `sobatquran_prayer_cron_secret` dengan nilai `CRON_SECRET` dari Vercel Production. [Supabase Cron](https://supabase.com/docs/guides/cron/install) · [Supabase Vault](https://supabase.com/docs/guides/database/vault)
3. Jalankan [skrip konfigurasi cron](supabase/setup-prayer-reminder-cron.sql) di SQL Editor produksi. Job `sobatquran-prayer-reminders` memanggil Vercel setiap lima menit. Cek **Integrations → Cron → History** dan log route di Vercel. HTTP 200 dengan `sent: 0` berarti tidak ada push baru pada putaran itu. Gunakan satu penjadwal produksi.
4. Di tiap HP, buka aplikasi produksi, login, simpan kota di **Jadwal Salat**, lalu aktifkan **Pengingat Waktu Salat** di **Pengaturan** dan izinkan notifikasi. Di iPhone, buka lewat ikon Sobat Quran di Layar Utama saat mengaktifkannya. Uji di satu HP dalam jendela pengingat dan cek toast notifikasi sistem.
