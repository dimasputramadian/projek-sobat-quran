import type {
  NextPrayerInfo,
  PrayerScheduleDay,
  PrayerTimeItem,
} from "@/types/prayer";

// Zona waktu wilayah Indonesia.
export function getTimezoneForProvinsi(
  provinsi: string
): string {
  const name = provinsi.toLowerCase();

  if (/papua|maluku/.test(name)) {
    return "Asia/Jayapura";
  }

  if (
    /bali|nusa tenggara|sulawesi|gorontalo|kalimantan\s+(timur|utara|selatan)/.test(name)
  ) {
    return "Asia/Makassar";
  }

  return "Asia/Jakarta";
}

// Date menyimpan waktu aktual, bukan jam lokal palsu.
// Panggil dari effect atau event handler.
// Wajib menyediakan `now` agar tidak ada nilai tidak stabil di SSR.
export function getCurrentTimeInTimezone(
  timezone: string,
  now: Date
): Date {
  void timezone;
  return new Date(now.getTime());
}

// Mendapatkan komponen tanggal sesuai zona waktu.
function getZonedParts(
  date: Date,
  timezone: string
) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  return Object.fromEntries(
    formatter.formatToParts(date).map(
      (part) => [part.type, part.value]
    )
  );
}

function getDateKey(
  date: Date,
  timezone: string
): string {
  const parts = getZonedParts(date, timezone);

  return `${parts.year}-${parts.month}-${parts.day}`;
}

// Mendapatkan tanggal kalender berikutnya.
function getTomorrowDate(dateKey: string): string {
  const timestamp =
    Date.parse(`${dateKey}T00:00:00Z`) + 86400000;

  return new Date(timestamp)
    .toISOString()
    .slice(0, 10);
}

// Mengubah jadwal HH:mm menjadi timestamp aktual.
function parsePrayerTime(
  dateKey: string,
  hhmm: string,
  timezone: string
): Date {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hhmm)) {
    return new Date(NaN);
  }

  const utcGuess = Date.parse(
    `${dateKey}T${hhmm}:00Z`
  );

  const parts = getZonedParts(
    new Date(utcGuess),
    timezone
  );

  const representedTime = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second)
  );

  const timezoneOffset = representedTime - utcGuess;

  return new Date(utcGuess - timezoneOffset);
}

export function parseTimeToDate(
  baseDate: Date,
  hhmm: string,
  timezone: string
): Date {
  const dateKey = getDateKey(baseDate, timezone);

  return parsePrayerTime(dateKey, hhmm, timezone);
}

// Cari jadwal menggunakan tanggal lengkap.
// Jangan menggunakan tanggal hari lain sebagai fallback.
export function findDaySchedule(
  jadwal: PrayerScheduleDay[],
  date: Date,
  timezone: string
): PrayerScheduleDay | null {
  const dateKey = getDateKey(date, timezone);

  return (
    jadwal.find(
      (item) => item.tanggal_lengkap === dateKey
    ) ?? null
  );
}

// Daftar lima waktu salat wajib.
export function getFivePrayersFromDay(
  day: PrayerScheduleDay
): PrayerTimeItem[] {
  return [
    { name: "Subuh", time: day.subuh },
    { name: "Dzuhur", time: day.dzuhur },
    { name: "Ashar", time: day.ashar },
    { name: "Maghrib", time: day.maghrib },
    { name: "Isya", time: day.isya },
  ];
}

// Menentukan waktu salat berikutnya.
export function getNextPrayerInfo(
  jadwal: PrayerScheduleDay[],
  now: Date,
  timezone: string,
  reminderMinutes = 30
): NextPrayerInfo | null {
  const todayKey = getDateKey(now, timezone);

  const tomorrowKey = getTomorrowDate(todayKey);

  const todaySchedule = jadwal.find(
    (day) => day.tanggal_lengkap === todayKey
  );

  const tomorrowSchedule = jadwal.find(
    (day) => day.tanggal_lengkap === tomorrowKey
  );

  if (!todaySchedule) return null;

  const currentTimestamp = now.getTime();

  const currentSecond =
    Math.floor(currentTimestamp / 1000) * 1000;

  const candidates = [
    {
      dateKey: todayKey,
      day: todaySchedule,
      isTomorrow: false,
    },
    {
      dateKey: tomorrowKey,
      day: tomorrowSchedule,
      isTomorrow: true,
    },
  ];

  let nextPrayer: NextPrayerInfo | null = null;

  for (const candidate of candidates) {
    if (!candidate.day) continue;

    const prayers = getFivePrayersFromDay(
      candidate.day
    );

    for (const prayer of prayers) {
      const targetDate = parsePrayerTime(
        candidate.dateKey,
        prayer.time,
        timezone
      );

      const targetTimestamp = targetDate.getTime();

      if (!Number.isFinite(targetTimestamp)) {
        continue;
      }

      // Abaikan salat yang waktunya sudah lewat.
      if (targetTimestamp < currentSecond) {
        continue;
      }

      if (
        nextPrayer &&
        targetTimestamp >= nextPrayer.targetDate.getTime()
      ) {
        continue;
      }

      const remainingSeconds = Math.max(
        0,
        Math.ceil(
          (targetTimestamp - currentTimestamp) / 1000
        )
      );

      nextPrayer = {
        name: prayer.name,
        time: prayer.time,
        targetDate,
        remainingSeconds,
        isTomorrow: candidate.isTomorrow,
        isWithinReminder:
          remainingSeconds <=
          Math.max(0, reminderMinutes) * 60,
      };
    }
  }

  return nextPrayer;
}

// Format countdown HH:mm:ss.
export function formatCountdown(
  totalSeconds: number
): string {
  const safe = Number.isFinite(totalSeconds)
    ? Math.max(0, Math.ceil(totalSeconds))
    : 0;

  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}