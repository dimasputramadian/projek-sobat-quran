import type {
  NextPrayerInfo,
  PrayerScheduleDay,
  PrayerTimeItem,
} from "@/types/prayer";

// Satu sumber kebenaran waktu salat. Indonesia tidak punya DST, tapi kita
// tetap pakai Intl + IANA timezone (bukan offset hardcoded) supaya benar &
// konsisten. Semua fungsi pure (tak membaca jam sistem sendiri; `now` wajib
// diberikan) agar aman dipakai di SSR + client + test.

// Default reminder selaras PRD + DB (prayer_preferences.reminder_minutes
// default 60, check 5..180).
export const DEFAULT_REMINDER_MINUTES = 60;

export const FIVE_PRAYER_FIELDS = [
  { name: "Subuh", field: "subuh" },
  { name: "Zuhur", field: "dzuhur" },
  { name: "Asar", field: "ashar" },
  { name: "Magrib", field: "maghrib" },
  { name: "Isya", field: "isya" },
] as const;

export const DAILY_PRAYER_FIELDS = [
  FIVE_PRAYER_FIELDS[0],
  { name: "Syuruq", field: "terbit", description: "Matahari terbit" },
  { name: "Dhuha", field: "dhuha", description: "Waktu salat sunnah Dhuha" },
  ...FIVE_PRAYER_FIELDS.slice(1),
] as const;

// ---- Zona waktu wilayah Indonesia ----
// Satu regex dipakai baik server maupun client. `provinsi` dari EQuran.id.
const WIT_RE = /papua|maluku/i;
const WITA_RE =
  /bali|nusa\s+tenggara|sulawesi|gorontalo|kalimantan\s+(selatan|timur|utara)/i;

export function getTimezoneForProvinsi(provinsi: string): string {
  const name = provinsi.trim();
  if (WIT_RE.test(name)) return "Asia/Jayapura";
  if (WITA_RE.test(name)) return "Asia/Makassar";
  return "Asia/Jakarta";
}

// ---- Komponen tanggal/jam dalam zona waktu (Intl) ----
export interface ZonedParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number; // 0-23
  minute: number;
  second: number;
}

const zonedFormatterCache = new Map<string, Intl.DateTimeFormat>();

function getZonedFormatter(timezone: string): Intl.DateTimeFormat {
  let fmt = zonedFormatterCache.get(timezone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    zonedFormatterCache.set(timezone, fmt);
  }
  return fmt;
}

export function getZonedParts(date: Date, timezone: string): ZonedParts {
  const parts = getZonedFormatter(timezone).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes, fallback: number) => {
    const raw = parts.find((p) => p.type === type)?.value;
    const n = raw === undefined ? NaN : Number(raw);
    return Number.isFinite(n) ? n : fallback;
  };
  return {
    year: get("year", date.getUTCFullYear()),
    month: get("month", date.getUTCMonth() + 1),
    day: get("day", date.getUTCDate()),
    hour: get("hour", date.getUTCHours()),
    minute: get("minute", date.getUTCMinutes()),
    second: get("second", date.getUTCSeconds()),
  };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

// `YYYY-MM-DD` dalam zona waktu. Dipakai untuk mencocokkan `tanggal_lengkap`.
export function getDateKey(date: Date, timezone: string): string {
  const p = getZonedParts(date, timezone);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}

// `YYYY-MM` dalam zona waktu (untuk bulan/tahun request & tanggal).
export function getMonthKey(date: Date, timezone: string): string {
  const p = getZonedParts(date, timezone);
  return `${p.year}-${pad2(p.month)}`;
}

// Tanggal kalender berikutnya (UTC-safe; naive midnight UTC + 1 hari).
export function getTomorrowDate(dateKey: string): string {
  const ts = Date.parse(`${dateKey}T00:00:00Z`) + 86400000;
  return new Date(ts).toISOString().slice(0, 10);
}

// ---- Parsing waktu salat HH:mm di tanggal + zona -> timestamp aktual ----
export const PRAYER_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function parsePrayerTime(
  dateKey: string,
  hhmm: string,
  timezone: string
): Date {
  if (!PRAYER_TIME_PATTERN.test(hhmm)) return new Date(NaN);

  // Tebak UTC, lalu koreksi offset zona dari hasil formatToParts. Ini
  // menghindari hardcoded offset & benar untuk zona apa pun.
  const utcGuess = Date.parse(`${dateKey}T${hhmm}:00Z`);
  if (!Number.isFinite(utcGuess)) return new Date(NaN);
  const p = getZonedParts(new Date(utcGuess), timezone);
  const representedAsUtc = Date.UTC(
    p.year,
    p.month - 1,
    p.day,
    p.hour,
    p.minute,
    p.second
  );
  const offset = representedAsUtc - utcGuess;
  return new Date(utcGuess - offset);
}

export function parseTimeToDate(
  baseDate: Date,
  hhmm: string,
  timezone: string
): Date {
  return parsePrayerTime(getDateKey(baseDate, timezone), hhmm, timezone);
}

// ---- Cari jadwal hari (tanggal lengkap, tanpa fallback ke hari lain) ----
export function findDaySchedule(
  jadwal: PrayerScheduleDay[],
  date: Date,
  timezone: string
): PrayerScheduleDay | null {
  const dateKey = getDateKey(date, timezone);
  return jadwal.find((item) => item.tanggal_lengkap === dateKey) ?? null;
}

export function findDayScheduleByKey(
  jadwal: PrayerScheduleDay[],
  dateKey: string
): PrayerScheduleDay | null {
  return jadwal.find((item) => item.tanggal_lengkap === dateKey) ?? null;
}

// ---- Lima waktu salat wajib ----
export function getFivePrayersFromDay(day: PrayerScheduleDay): PrayerTimeItem[] {
  return FIVE_PRAYER_FIELDS.map(({ name, field }) => ({
    name,
    time: day[field],
  }));
}

// ---- Waktu salat berikutnya ----
export function getNextPrayerInfo(
  jadwal: PrayerScheduleDay[],
  now: Date,
  timezone: string,
  reminderMinutes = DEFAULT_REMINDER_MINUTES
): NextPrayerInfo | null {
  const todayKey = getDateKey(now, timezone);
  const tomorrowKey = getTomorrowDate(todayKey);

  const todaySchedule = findDayScheduleByKey(jadwal, todayKey);
  const tomorrowSchedule = findDayScheduleByKey(jadwal, tomorrowKey);

  if (!todaySchedule) return null;

  const currentMs = now.getTime();
  const currentSecond = Math.floor(currentMs / 1000) * 1000;
  const reminderMs = Math.max(0, reminderMinutes) * 60 * 1000;

  const candidates = [
    { dateKey: todayKey, day: todaySchedule, isTomorrow: false },
    { dateKey: tomorrowKey, day: tomorrowSchedule, isTomorrow: true },
  ];

  let nextPrayer: NextPrayerInfo | null = null;

  for (const candidate of candidates) {
    if (!candidate.day) continue;
    for (const prayer of getFivePrayersFromDay(candidate.day)) {
      const targetDate = parsePrayerTime(
        candidate.dateKey,
        prayer.time,
        timezone
      );
      const targetMs = targetDate.getTime();
      if (!Number.isFinite(targetMs)) continue;
      if (targetMs < currentSecond) continue; // sudah lewat
      if (nextPrayer && targetMs >= nextPrayer.targetDate.getTime()) continue;

      nextPrayer = {
        name: prayer.name,
        time: prayer.time,
        targetDate,
        remainingSeconds: Math.max(0, Math.ceil((targetMs - currentMs) / 1000)),
        isTomorrow: candidate.isTomorrow,
        isWithinReminder: targetMs - currentMs <= reminderMs,
      };
    }
  }

  return nextPrayer;
}

// ---- Format countdown HH:mm:ss ----
export function formatCountdown(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds)
    ? Math.max(0, Math.ceil(totalSeconds))
    : 0;
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [hours, minutes, seconds].map((v) => String(v).padStart(2, "0")).join(":");
}
