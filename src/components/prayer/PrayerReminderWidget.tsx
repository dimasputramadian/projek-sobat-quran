"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useState } from "react";
import { AlertCircle, Bell, Clock, MapPin, RefreshCw } from "lucide-react";
import type { PrayerScheduleData } from "@/types/prayer";

export const LOCAL_PREF_KEY = "sobat-quran-prayer-pref";
const PRAYERS = [
  ["Subuh", "subuh"],
  ["Dzuhur", "dzuhur"],
  ["Ashar", "ashar"],
  ["Maghrib", "maghrib"],
  ["Isya", "isya"],
] as const;

type PrayerDay = NonNullable<PrayerScheduleData["jadwal"]>[number];
type Timezone = "Asia/Jakarta" | "Asia/Makassar" | "Asia/Jayapura";
type CalendarDay = { date: string; day: PrayerDay };
type ScheduleResult = {
  key: string;
  days: CalendarDay[];
  error: string | null;
  nextMonthError?: string;
};

export interface PrayerPrefState {
  provinsi: string;
  kabkota: string;
  zonaWaktu: string;
  bulan: number;
  tahun: number;
  reminderMinutes: number;
}

// Modern Indonesian civil time uses fixed offsets (WIB/WITA/WIT).
function getTimezoneForProvinsi(provinsi: string): Timezone {
  if (/papua|maluku/i.test(provinsi)) return "Asia/Jayapura";
  if (/bali|nusa tenggara|sulawesi|gorontalo|kalimantan\s+(selatan|timur|utara)/i.test(provinsi)) {
    return "Asia/Makassar";
  }
  return "Asia/Jakarta";
}

function timezoneOffset(zone: Timezone): number {
  if (zone === "Asia/Jayapura") return 9;
  if (zone === "Asia/Makassar") return 8;
  return 7;
}

// Convert a real epoch timestamp to the calendar date in the selected zone.
function localDate(now: number, zone: Timezone): string {
  return new Date(now + timezoneOffset(zone) * 3600000)
    .toISOString()
    .slice(0, 10);
}

function nextDate(date: string): string {
  return new Date(Date.parse(date + "T00:00:00Z") + 86400000)
    .toISOString()
    .slice(0, 10);
}

function prayerTimestamp(date: string, time: unknown, zone: Timezone): number {
  if (typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    return Number.NaN;
  }
  const offset = String(timezoneOffset(zone)).padStart(2, "0");
  return Date.parse(date + "T" + time + ":00+" + offset + ":00");
}

function getNextPrayer(days: CalendarDay[], today: string, now: number, zone: Timezone) {
  let result: { name: string; time: string; timestamp: number; remainingSeconds: number } | null = null;
  const currentSecond = Math.floor(now / 1000) * 1000;
  for (const entry of days) {
    if (entry.date !== today && entry.date !== nextDate(today)) continue;
    for (const [name, field] of PRAYERS) {
      const time = entry.day[field];
      const timestamp = prayerTimestamp(entry.date, time, zone);
      if (!Number.isFinite(timestamp) || timestamp < currentSecond) continue;
      if (!result || timestamp < result.timestamp) {
        result = {
          name,
          time: String(time),
          timestamp,
          remainingSeconds: Math.max(0, Math.ceil((timestamp - now) / 1000)),
        };
      }
    }
  }
  return result;
}

function formatCountdown(seconds: number): string {
  const value = Math.max(0, Math.ceil(seconds));
  return [Math.floor(value / 3600), Math.floor((value % 3600) / 60), value % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

// Start with a stable null value during render/prerender. The real clock is
// only read after mount, inside an effect, so Date.now() is never called while
// the component is being prerendered.
function useNow() {
  const [now, setNow] = useState<number | null>(null);

  // Only read Date.now() on the client after mount. This effect runs after
  // the initial render, so Date.now() is never called during SSR/prerender.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const tick = () => setNow(Date.now());
    const firstTick = window.setTimeout(tick, 0);
    // Skip ticks while the tab is hidden; visibilitychange wakes it up again.
    const timer = window.setInterval(() => {
      if (!document.hidden) tick();
    }, 1000);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearTimeout(firstTick);
      window.clearInterval(timer);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  return now;
}

// Keep the API contract from the original widget. Month/year always follow
// the selected city's calendar, not a stale preference or server timezone.
function scheduleErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof Error) || !err.message) return fallback;
  if (/failed to fetch|networkerror|load failed/i.test(err.message)) {
    return fallback;
  }
  return err.message;
}

function toCalendarDays(
  data: PrayerScheduleData,
  month: string
): CalendarDay[] {
  const days: CalendarDay[] = [];
  for (const day of data.jadwal ?? []) {
    const rawDate = day.tanggal_lengkap;
    // Older responses may have only the day number: use the requested month,
    // never a different day's schedule as a fallback.
    const date =
      typeof rawDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
        ? rawDate
        : month + "-" + String(day.tanggal).padStart(2, "0");
    if (!date.startsWith(month + "-")) continue;
    const dateMs = Date.parse(date + "T00:00:00Z");
    if (
      !Number.isFinite(dateMs) ||
      new Date(dateMs).toISOString().slice(0, 10) !== date
    ) {
      continue;
    }
    days.push({ date, day });
  }
  return days;
}

async function loadMonth(
  provinsi: string,
  kabkota: string,
  month: string,
  signal: AbortSignal
): Promise<CalendarDay[]> {
  const [tahun, bulan] = month.split("-").map(Number);
  const res = await fetch("/api/equran/schedule", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ provinsi, kabkota, bulan, tahun }),
    signal,
  });
  const json = (await res.json()) as {
    data?: PrayerScheduleData;
    error?: string;
  };
  if (!res.ok || !Array.isArray(json.data?.jadwal) || !json.data.jadwal.length) {
    throw new Error(json.error || "Gagal memuat jadwal salat");
  }
  const days = toCalendarDays(json.data, month);
  if (!days.length) {
    throw new Error("Data jadwal untuk bulan ini belum tersedia.");
  }
  return days;
}

export function PrayerReminderWidget({
  initialPref,
  prefOverride,
  isAuthenticated,
  initialSchedule,
  scheduleReady,
}: {
  initialPref?: Partial<PrayerPrefState>;
  prefOverride?: Partial<PrayerPrefState>;
  isAuthenticated: boolean;
  /** Schedule already fetched by the parent (e.g. /prayer), reused to avoid a duplicate request. */
  initialSchedule?: PrayerScheduleData | null;
  /** When the parent owns the fetch, wait for it before falling back to our own. */
  scheduleReady?: boolean;
}) {
  // All Hooks are unconditional and placed before every return.
  const now = useNow();
  const [guestPref, setGuestPref] = useState<Partial<PrayerPrefState> | null | undefined>(undefined);
  const [result, setResult] = useState<ScheduleResult | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (isAuthenticated) return;
    const readPref = () => {
      try {
        const raw = localStorage.getItem(LOCAL_PREF_KEY);
        const parsed = raw ? JSON.parse(raw) as Partial<PrayerPrefState> | null : null;
        setGuestPref(
          typeof parsed?.provinsi === "string" && parsed.provinsi &&
          typeof parsed?.kabkota === "string" && parsed.kabkota ? parsed : null
        );
      } catch {
        setGuestPref(null);
      }
    };
    const firstRead = window.setTimeout(readPref, 0);
    window.addEventListener("storage", readPref);
    window.addEventListener("focus", readPref);
    return () => {
      window.clearTimeout(firstRead);
      window.removeEventListener("storage", readPref);
      window.removeEventListener("focus", readPref);
    };
  }, [isAuthenticated]);

  const source =
    prefOverride ?? (isAuthenticated ? initialPref : guestPref ?? initialPref);
  const provinsi = source?.provinsi || "DKI Jakarta";
  const kabkota = source?.kabkota || "Kota Jakarta";
  const zonaWaktu = getTimezoneForProvinsi(provinsi);
  const requestedReminder = source?.reminderMinutes;
  const reminderMinutes = typeof requestedReminder === "number" && Number.isFinite(requestedReminder)
    ? Math.max(0, requestedReminder)
    : 30;

  const today = now === null ? "" : localDate(now, zonaWaktu);
  const month = today.slice(0, 7);
  const tomorrowMonth = today ? nextDate(today).slice(0, 7) : "";
  const followingMonth = tomorrowMonth !== month ? tomorrowMonth : "";
  const ready = now !== null && (isAuthenticated || guestPref !== undefined);
  const requestKey = JSON.stringify([provinsi, kabkota, month, followingMonth, retry]);
  const ownsScheduleFetch = initialSchedule !== undefined;
  const inheritedKey = initialSchedule
    ? `${initialSchedule.tahun}-${String(initialSchedule.bulan).padStart(2, "0")}`
    : "";

  useEffect(() => {
    if (!ready || !month) return;
    // /prayer already fetches this month; reuse it instead of sending a second
    // identical POST to the same endpoint.
    if (ownsScheduleFetch && !scheduleReady) return;
    const controller = new AbortController();

    const inheritedDays =
      initialSchedule &&
      (inheritedKey === month || inheritedKey === followingMonth)
        ? toCalendarDays(initialSchedule, inheritedKey)
        : null;

    async function fetchSchedule() {
      try {
        let days = inheritedKey === month ? inheritedDays : null;
        if (!days?.length) {
          days = await loadMonth(provinsi, kabkota, month, controller.signal);
        }
        let followingDays =
          inheritedKey === followingMonth && inheritedDays?.length
            ? inheritedDays
            : null;
        let nextMonthError: string | undefined;
        if (followingMonth && !followingDays) {
          try {
            followingDays = await loadMonth(
              provinsi,
              kabkota,
              followingMonth,
              controller.signal
            );
          } catch (err) {
            if (controller.signal.aborted) return;
            nextMonthError = scheduleErrorMessage(
              err,
              "Jadwal bulan berikutnya belum tersedia."
            );
            followingDays = [];
          }
        }
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            days: [...days, ...(followingDays ?? [])],
            error: null,
            nextMonthError,
          });
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            days: [],
            error: scheduleErrorMessage(err, "Gagal memuat jadwal salat."),
          });
        }
      }
    }

    void fetchSchedule();
    return () => controller.abort();
  }, [
    ready,
    provinsi,
    kabkota,
    month,
    followingMonth,
    requestKey,
    ownsScheduleFetch,
    scheduleReady,
    initialSchedule,
    inheritedKey,
  ]);

  // No Hooks below this line. Derive name, time and countdown together from
  // the same current timestamp on every tick, so they never become stale.
  const loading = !ready || result?.key !== requestKey;
  const current = loading ? null : result;
  const todaySchedule = current?.days.find((entry) => entry.date === today)?.day;
  const fivePrayers = todaySchedule
    ? PRAYERS.map(([name, field]) => ({ name, time: todaySchedule[field] || "-" }))
    : [];
  const nextPrayerInfo = current && now !== null && todaySchedule
    ? getNextPrayer(current.days, today, now, zonaWaktu)
    : null;
  const error = current?.error || (!todaySchedule
    ? "Data jadwal hari ini belum tersedia."
    : !nextPrayerInfo
      ? current?.nextMonthError || "Jadwal salat berikutnya belum tersedia."
      : null);
  const pref = { provinsi, kabkota, reminderMinutes };

  if (loading) {
    return (
      <div className="rounded-2xl border border-border p-5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          Memuat jadwal salat...
        </div>
        <div className="animate-pulse space-y-3" aria-hidden="true">
          <div className="h-4 w-36 rounded bg-muted" />
          <div className="h-8 w-44 rounded bg-muted" />
          <div className="h-3 w-52 rounded bg-muted" />
        </div>
      </div>
    );
  }

  if (error || !nextPrayerInfo) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50/70 p-5 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200 space-y-3">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-semibold">
              Jadwal salat tidak dapat dimuat
            </p>
            <p className="text-xs opacity-90">
              {error || "Data jadwal hari ini belum tersedia."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setRetry((value) => value + 1)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 transition"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Coba Lagi
        </button>
      </div>
    );
  }

  const { name: nextPrayerName, time: nextPrayerTime, remainingSeconds } = nextPrayerInfo;

  return (
    <div
      className={`rounded-2xl border p-5 transition ${
        remainingSeconds <= pref.reminderMinutes * 60 &&
        remainingSeconds > 0
          ? "border-amber-300 bg-amber-50/80 dark:border-amber-700/60 dark:bg-amber-950/30"
          : "border-border bg-card"}
      `}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
          <span>
            {pref.kabkota}, {pref.provinsi}
          </span>
        </div>
      </div>

      {remainingSeconds > 0 && (
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {remainingSeconds <= pref.reminderMinutes * 60 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  <Bell className="h-3 w-3" />
                  Menuju {nextPrayerName} (&le;{
                    Math.ceil(remainingSeconds / 60)
                  } mnt)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <Clock className="h-3.5 w-3.5" />
                  Salat Berikutnya
                </span>
            )}
            </div>
            <p className="text-2xl font-extrabold tracking-tight">
              {nextPrayerName}{" "}
              <span className="text-emerald-700 dark:text-emerald-400">
                {nextPrayerTime}
              </span>
            </p>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
              Hitung Mundur
            </p>
            <p
              className="font-mono text-2xl font-bold tabular-nums text-foreground"
              aria-live="off"
            >
              {formatCountdown(remainingSeconds)}
            </p>
          </div>
        </div>
      )}

      {remainingSeconds <= 0 && (
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-1 rounded-full bg-green-500 px-2.5 py-0.5 text-[11px] font-bold text-white">
              <Bell className="h-3 w-3" />
              Waktunya {nextPrayerName}!
            </div>
            <p className="text-2xl font-extrabold tracking-tight">
              {nextPrayerName}{" "}
              <span className="text-emerald-700 dark:text-emerald-400">
                {nextPrayerTime}
              </span>
            </p>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
              Sudah waktunya
            </p>
            <p
              className="font-mono text-2xl font-bold tabular-nums text-foreground"
              aria-live="off"
            >
              00:00
            </p>
          </div>
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {fivePrayers.map((item) => {
          return (
            <div
              key={item.name}
              className="rounded-xl border p-3 text-center">
              <p className="text-xs font-medium text-muted-foreground">
                {item.name}
              </p>
              <p className="mt-1 text-base font-bold tabular-nums">
                {item.time}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}