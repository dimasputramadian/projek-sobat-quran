import nextEnv from "@next/env";
import { setTimeout as delay } from "node:timers/promises";

nextEnv.loadEnvConfig(process.cwd(), true);

const port = Number(process.argv[2] ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("Gunakan nomor port antara 1 dan 65535.");
  process.exit(1);
}

const secret = process.env.CRON_SECRET;
if (!secret) {
  console.error("Isi CRON_SECRET di .env.local sebelum menjalankan cron lokal.");
  process.exit(1);
}

const url = `http://localhost:${port}/api/cron/prayer-reminders`;
const interval = 5 * 60_000;
console.log(`Cron pengingat aktif di localhost:${port} setiap 5 menit.`);

while (true) {
  const startedAt = Date.now();
  try {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${secret}` },
      redirect: "error",
      signal: AbortSignal.timeout(65_000),
    });
    const result = await response.json().catch(() => null);
    const status = `${new Date().toLocaleTimeString()} HTTP ${response.status}`;
    if (typeof result?.sent === "number" && typeof result.errors === "number") {
      console.log(`${status} · push diterima ${result.sent} · gagal ${result.errors}`);
    } else {
      console.log(status);
    }
  } catch {
    console.error(`Cron gagal menghubungi server localhost:${port}. Pastikan aplikasi berjalan.`);
  }
  await delay(Math.max(0, interval - (Date.now() - startedAt)));
}
