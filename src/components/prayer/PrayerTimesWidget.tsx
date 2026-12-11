"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, Clock, MapPin, RefreshCw, Sunrise } from "lucide-react";
import type { PrayerScheduleData } from "@/types/prayer";
import {
  MORNING_PRAYER_FIELDS,
  FIVE_PRAYER_FIELDS,
  getNextPrayerInfo,
  formatCountdown,
  getDateKey,
  getTimezoneForProvinsi,
  getTomorrowDate,
} from "@/lib/prayer";

export const LOCAL_PREF_KEY = "sobat-quran-prayer-pref";

type PrayerDay = NonNullable<PrayerScheduleData["jadwal"]>[number];
type CalendarDay = { date: string; day: PrayerDay };
type ScheduleResult = {
  key: string;
  days: CalendarDay[];
  error: string | null;
  nextMonthError?: string;
};

export interface PrayerLocation {
  provinsi: string;
  kabkota: string;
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

export function PrayerTimesWidget({
  initialPref,
  prefOverride,
  isAuthenticated,
  initialSchedule,
}: {
  initialPref?: Partial<PrayerLocation>;
  prefOverride?: Partial<PrayerLocation>;
  isAuthenticated: boolean;
  /** Schedule already fetched by the parent (e.g. /prayer), reused to avoid a duplicate request. */
  initialSchedule?: PrayerScheduleData | null;
}) {
  // All Hooks are unconditional and placed before every return.
  const now = useNow();
  const [guestPref, setGuestPref] = useState<Partial<PrayerLocation> | null | undefined>(undefined);
  const [result, setResult] = useState<ScheduleResult | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (isAuthenticated) return;
    const readPref = () => {
      try {
        const raw = localStorage.getItem(LOCAL_PREF_KEY);
        const parsed = raw ? JSON.parse(raw) as Partial<PrayerLocation> | null : null;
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

  const today = now === null ? "" : getDateKey(new Date(now), zonaWaktu);
  const month = today.slice(0, 7);
  const tomorrowMonth = today ? getTomorrowDate(today).slice(0, 7) : "";
  const followingMonth = tomorrowMonth !== month ? tomorrowMonth : "";
  const ready = now !== null && (isAuthenticated || guestPref !== undefined);
  const requestKey = JSON.stringify([provinsi, kabkota, month, followingMonth, retry]);
  const inheritedKey = initialSchedule
    ? `${initialSchedule.tahun}-${String(initialSchedule.bulan).padStart(2, "0")}`
    : "";

  useEffect(() => {
    if (!ready || !month) return;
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
    initialSchedule,
    inheritedKey,
  ]);

  // No Hooks below this line. Derive name, time and countdown together from
  // the same current timestamp on every tick, so they never become stale.
  const loading = !ready || result?.key !== requestKey;
  const current = loading ? null : result;
  const days = current?.days;
  const todaySchedule = useMemo(
    () => days?.find((entry) => entry.date === today)?.day,
    [days, today]
  );
  const scheduleDays = useMemo(
    () => days?.map(({ date, day }) => ({ ...day, tanggal_lengkap: date })),
    [days]
  );
  const nextPrayerInfo = useMemo(
    () =>
      scheduleDays && now !== null
        ? getNextPrayerInfo(scheduleDays, new Date(now), zonaWaktu)
        : null,
    [scheduleDays, now, zonaWaktu]
  );
  const error = current?.error || (!todaySchedule ? "Data jadwal hari ini belum tersedia." : null);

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

  if (error || !todaySchedule) {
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


  const dateLabel = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeZone: "UTC",
  }).format(new Date(today + "T12:00:00Z"));
  const timezoneLabel = zonaWaktu === "Asia/Jayapura" ? "WIT" : zonaWaktu === "Asia/Makassar" ? "WITA" : "WIB";

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="bg-emerald-900 px-4 py-5 text-white sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-100">
          <p className="flex items-center gap-2">
            <MapPin aria-hidden="true" className="size-4 shrink-0" />
            {kabkota}, {provinsi}
          </p>
          <p>{dateLabel} ? {timezoneLabel}</p>
        </div>

        {nextPrayerInfo ? (
          <div className="mt-5 flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-emerald-100">
                {nextPrayerInfo.isTomorrow ? "Salat berikutnya ? besok" : "Salat berikutnya"}
              </p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {nextPrayerInfo.name} <span className="whitespace-nowrap tabular-nums text-emerald-200">{nextPrayerInfo.time}</span>
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="flex items-center justify-end gap-1 text-xs text-emerald-100">
                <Clock aria-hidden="true" className="size-3.5" />
                Hitung mundur
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums sm:text-3xl">
                {formatCountdown(nextPrayerInfo.remainingSeconds)}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>{current?.nextMonthError || "Jadwal salat berikutnya belum tersedia."}</span>
            <button type="button" className="underline" onClick={() => setRetry((value) => value + 1)}>
              Coba lagi
            </button>
          </div>
        )}
      </div>

      <div className="space-y-5 px-4 py-5 sm:px-6">
        <section aria-label="Salat wajib hari ini">
          <h2 className="mb-3 text-sm font-bold">Salat wajib hari ini</h2>
          <dl className="grid grid-cols-5 gap-1.5 sm:gap-3">
            {FIVE_PRAYER_FIELDS.map(({ field, name }) => {
              const isNext = nextPrayerInfo?.name === name && !nextPrayerInfo.isTomorrow;

              return (
                <div key={field} className={
                  "min-w-0 rounded-xl border px-1 py-2.5 text-center sm:px-3 " +
                  (isNext
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100"
                    : "border-border bg-background")
                }>
                  <dt className="text-[11px] sm:text-xs">{name}</dt>
                  <dd className="mt-1 text-sm font-bold tabular-nums sm:text-lg">{todaySchedule[field] || "?"}</dd>
                </div>
              );
            })}
          </dl>
        </section>

        {prefOverride && (
          <section aria-label="Syuruq dan Dhuha">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold">
              <Sunrise aria-hidden="true" className="size-4 text-amber-600 dark:text-amber-400" />
              Syuruq dan Dhuha
            </h2>
            <dl className="grid grid-cols-2 gap-2 sm:gap-3">
              {MORNING_PRAYER_FIELDS.map(({ field, name, description }) => (
                <div key={field} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-border bg-background px-3 py-2.5 sm:px-4">
                  <dt>
                    <span className="block text-sm font-semibold">{name}</span>
                    <span className="block text-[11px] text-muted-foreground sm:text-xs">{description}</span>
                  </dt>
                  <dd className="text-base font-bold tabular-nums sm:text-lg">{todaySchedule[field] || "?"}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
    </div>
  );
}
