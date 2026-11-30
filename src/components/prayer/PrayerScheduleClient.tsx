"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Loader2,
  MapPin,
  RefreshCw,
} from "lucide-react";
import {
  LOCAL_PREF_KEY,
  PrayerReminderWidget,
  type PrayerPrefState,
} from "@/components/prayer/PrayerReminderWidget";
import type { PrayerScheduleData } from "@/types/prayer";

type PrayerPref = {
  provinsi: string;
  kabkota: string;
  reminderMinutes: number;
};

type ScheduleResult = {
  key: string;
  data: PrayerScheduleData | null;
  error: string | null;
};

const DEFAULT_PREF: PrayerPref = {
  provinsi: "DKI Jakarta",
  kabkota: "Kota Jakarta",
  reminderMinutes: 30,
};

function normalizePref(input?: Partial<PrayerPrefState> | null): PrayerPref {
  return {
    provinsi:
      typeof input?.provinsi === "string" && input.provinsi
        ? input.provinsi
        : DEFAULT_PREF.provinsi,
    kabkota:
      typeof input?.kabkota === "string" && input.kabkota
        ? input.kabkota
        : DEFAULT_PREF.kabkota,
    reminderMinutes:
      typeof input?.reminderMinutes === "number" &&
      Number.isFinite(input.reminderMinutes)
        ? Math.max(0, input.reminderMinutes)
        : DEFAULT_PREF.reminderMinutes,
  };
}

function errorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof Error) || !err.message) return fallback;
  if (/failed to fetch|networkerror|load failed/i.test(err.message)) {
    return fallback;
  }
  return err.message;
}

export function PrayerScheduleClient({
  isAuthenticated,
  initialPref,
}: {
  isAuthenticated: boolean;
  initialPref?: Partial<PrayerPrefState>;
}) {
  const [pref, setPref] = useState<PrayerPref>(() => normalizePref(initialPref));
  const [prefHydrated, setPrefHydrated] = useState(isAuthenticated);

  const [provinces, setProvinces] = useState<string[]>([]);
  const [provincesLoading, setProvincesLoading] = useState(true);
  const [provincesError, setProvincesError] = useState<string | null>(null);
  const [provincesRetry, setProvincesRetry] = useState(0);

  const [cities, setCities] = useState<string[]>([]);
  const [citiesLoading, setCitiesLoading] = useState(true);
  const [citiesError, setCitiesError] = useState<string | null>(null);
  const [citiesRetry, setCitiesRetry] = useState(0);

  const [calendar, setCalendar] = useState<{
    bulan: number;
    tahun: number;
    todayKey: string;
  } | null>(null);
  const [scheduleResult, setScheduleResult] = useState<ScheduleResult | null>(
    null
  );
  const [scheduleRetry, setScheduleRetry] = useState(0);

  // Guests keep their selected city in localStorage. Auth members get the
  // value from Supabase on the server, then updates are persisted below.
  // setTimeout keeps the localStorage read out of the effect body so React
  // does not warn about cascading state updates.
  useEffect(() => {
    if (isAuthenticated) return;

    const timer = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(LOCAL_PREF_KEY);
        const parsed = raw
          ? (JSON.parse(raw) as Partial<PrayerPrefState> | null)
          : null;
        if (parsed?.provinsi && parsed?.kabkota) {
          setPref(normalizePref(parsed));
        }
      } catch {
        // Ignore malformed localStorage; keep the default location.
      } finally {
        setPrefHydrated(true);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [isAuthenticated]);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/equran/provinces", { signal: controller.signal })
      .then(async (res) => {
        const json = (await res.json().catch(() => ({}))) as {
          data?: unknown;
          error?: string;
        };
        if (!res.ok || !Array.isArray(json.data)) {
          throw new Error(json.error || "Gagal memuat daftar provinsi.");
        }
        return json.data as string[];
      })
      .then((data) => {
        if (!controller.signal.aborted) setProvinces(data);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setProvincesError(errorMessage(err, "Gagal memuat daftar provinsi."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setProvincesLoading(false);
      });

    return () => controller.abort();
  }, [provincesRetry]);

  useEffect(() => {
    if (!pref.provinsi) return;

    const controller = new AbortController();

    fetch("/api/equran/kabkota", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provinsi: pref.provinsi }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const json = (await res.json().catch(() => ({}))) as {
          data?: unknown;
          error?: string;
        };
        if (!res.ok || !Array.isArray(json.data)) {
          throw new Error(json.error || "Gagal memuat daftar kabupaten/kota.");
        }
        return json.data as string[];
      })
      .then((data) => {
        if (!controller.signal.aborted) setCities(data);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setCitiesError(
            errorMessage(err, "Gagal memuat daftar kabupaten/kota.")
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setCitiesLoading(false);
      });

    return () => controller.abort();
  }, [pref.provinsi, citiesRetry]);

  // If the stored city is not in the new province, use the first city without
  // writing state during an effect. The resolved value is also what the
  // schedule request and the reminder widget use.
  const resolvedKabkota = useMemo(() => {
    if (cities.length === 0) return pref.kabkota;
    if (pref.kabkota && cities.includes(pref.kabkota)) return pref.kabkota;
    return cities[0];
  }, [cities, pref.kabkota]);

  const resolvedPref = useMemo(
    () => ({ ...pref, kabkota: resolvedKabkota }),
    [pref, resolvedKabkota]
  );

  // Save location for guests and members. The widget reads the same values
  // through prefOverride so it updates immediately without a full reload.
  useEffect(() => {
    if (!prefHydrated || !resolvedPref.kabkota) return;

    try {
      localStorage.setItem(LOCAL_PREF_KEY, JSON.stringify(resolvedPref));
    } catch {
      // localStorage may be unavailable (private mode); request still works.
    }

    if (!isAuthenticated) return;

    const controller = new AbortController();
    fetch("/api/prayer-preferences", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provinsi: resolvedPref.provinsi,
        kabkota: resolvedPref.kabkota,
        reminder_minutes: resolvedPref.reminderMinutes,
      }),
      signal: controller.signal,
    }).catch(() => {
      // A failed preference update must not block the schedule itself.
    });

    return () => controller.abort();
  }, [resolvedPref, prefHydrated, isAuthenticated]);

  // Read the browser clock only after mount. Never read Date.now()/new Date()
  // directly in render, because that would make the prerendered output unstable.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const timer = window.setTimeout(() => {
      const now = new Date();
      const todayKey = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
      ].join("-");

      setCalendar({
        bulan: now.getMonth() + 1,
        tahun: now.getFullYear(),
        todayKey,
      });
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const scheduleRequestKey = calendar
    ? JSON.stringify([
        resolvedPref.provinsi,
        resolvedPref.kabkota,
        calendar.bulan,
        calendar.tahun,
        scheduleRetry,
      ])
    : "";

  const scheduleLoading =
    !calendar || scheduleResult?.key !== scheduleRequestKey;
  const schedule =
    scheduleResult?.key === scheduleRequestKey ? scheduleResult.data : null;
  const scheduleError =
    scheduleResult?.key === scheduleRequestKey ? scheduleResult.error : null;

  useEffect(() => {
    if (
      !calendar ||
      !scheduleRequestKey ||
      !resolvedPref.provinsi ||
      !resolvedPref.kabkota
    ) {
      return;
    }

    const controller = new AbortController();
    const key = scheduleRequestKey;

    fetch("/api/equran/schedule", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provinsi: resolvedPref.provinsi,
        kabkota: resolvedPref.kabkota,
        bulan: calendar.bulan,
        tahun: calendar.tahun,
      }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const json = (await res.json().catch(() => ({}))) as {
          data?: PrayerScheduleData;
          error?: string;
        };
        if (!res.ok || !json.data) {
          throw new Error(json.error || "Gagal memuat jadwal salat.");
        }
        return json.data;
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setScheduleResult({ key, data, error: null });
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setScheduleResult({
            key,
            data: null,
            error: errorMessage(err, "Gagal memuat jadwal salat."),
          });
        }
      });

    return () => controller.abort();
  }, [
    calendar,
    resolvedPref.provinsi,
    resolvedPref.kabkota,
    scheduleRequestKey,
  ]);

  const provinceOptions = useMemo(() => {
    if (provinces.includes(resolvedPref.provinsi)) return provinces;
    return [resolvedPref.provinsi, ...provinces].filter(Boolean);
  }, [provinces, resolvedPref.provinsi]);

  const cityOptions = useMemo(() => {
    const base = cities.length
      ? cities
      : resolvedPref.kabkota
        ? [resolvedPref.kabkota]
        : [];
    if (base.includes(resolvedPref.kabkota)) return base;
    return [resolvedPref.kabkota, ...base].filter(Boolean);
  }, [cities, resolvedPref.kabkota]);

  const resetScheduleUi = () => {
    setScheduleResult(null);
  };

  const handleProvinceChange = (provinsi: string) => {
    setCities([]);
    setCitiesLoading(true);
    setCitiesError(null);
    resetScheduleUi();
    setPref((prev) => ({ ...prev, provinsi, kabkota: "" }));
  };

  const handleCityChange = (kabkota: string) => {
    resetScheduleUi();
    setPref((prev) => ({ ...prev, kabkota }));
  };

  const retryProvinces = () => {
    setProvincesLoading(true);
    setProvincesError(null);
    setProvincesRetry((value) => value + 1);
  };

  const retryCities = () => {
    setCitiesLoading(true);
    setCitiesError(null);
    setCitiesRetry((value) => value + 1);
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-extrabold tracking-tight">Jadwal Salat</h1>
        <p className="text-sm text-muted-foreground">
          Jadwal salat resmi per kabupaten/kota dari EQuran.id, lengkap dengan
          hitung mundur ke waktu salat berikutnya.
        </p>
      </header>

      <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold">
          <MapPin className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
          Pilih Lokasi
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-muted-foreground">
              Provinsi
            </span>
            <select
              value={resolvedPref.provinsi}
              onChange={(event) => handleProvinceChange(event.target.value)}
              disabled={provincesLoading}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 disabled:opacity-60"
            >
              {provinceOptions.map((province) => (
                <option key={province} value={province}>
                  {province}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-muted-foreground">
              Kabupaten/Kota
            </span>
            <select
              value={resolvedPref.kabkota}
              onChange={(event) => handleCityChange(event.target.value)}
              disabled={citiesLoading || cityOptions.length === 0}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 disabled:opacity-60"
            >
              {cityOptions.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </label>
        </div>

        {provincesLoading && (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Memuat daftar provinsi...
          </p>
        )}
        {citiesLoading && !provincesLoading && (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Memuat daftar kabupaten/kota...
          </p>
        )}

        {provincesError && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {provincesError}
            </span>
            <button
              type="button"
              onClick={retryProvinces}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-2.5 py-1.5 font-semibold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Coba lagi
            </button>
          </div>
        )}

        {citiesError && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {citiesError}
            </span>
            <button
              type="button"
              onClick={retryCities}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-2.5 py-1.5 font-semibold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Coba lagi
            </button>
          </div>
        )}
      </section>

      {resolvedPref.kabkota ? (
        <PrayerReminderWidget
          isAuthenticated={isAuthenticated}
          prefOverride={resolvedPref}
          initialSchedule={schedule}
          scheduleReady={!scheduleLoading}
        />
      ) : (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-10 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Memuat jadwal salat...
        </div>
      )}

      <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold">
            <CalendarDays className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            Jadwal Sebulan
          </div>
          <p className="text-xs text-muted-foreground">
            {resolvedPref.kabkota}, {resolvedPref.provinsi}
            {schedule ? ` · ${schedule.bulan_nama} ${schedule.tahun}` : ""}
          </p>
        </div>

        {scheduleLoading && (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-muted/30 px-4 py-10 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Memuat jadwal salat...
          </div>
        )}

        {!scheduleLoading && scheduleError && (
          <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
            <p className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {scheduleError}
            </p>
            <button
              type="button"
              onClick={() => setScheduleRetry((value) => value + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-3 py-1.5 font-semibold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Coba lagi
            </button>
          </div>
        )}

        {!scheduleLoading && !scheduleError && schedule && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="px-2 py-2 font-semibold">Tanggal</th>
                  <th className="px-2 py-2 font-semibold">Subuh</th>
                  <th className="px-2 py-2 font-semibold">Dzuhur</th>
                  <th className="px-2 py-2 font-semibold">Ashar</th>
                  <th className="px-2 py-2 font-semibold">Maghrib</th>
                  <th className="px-2 py-2 font-semibold">Isya</th>
                </tr>
              </thead>
              <tbody>
                {schedule.jadwal.map((day) => {
                  const isToday = calendar?.todayKey === day.tanggal_lengkap;
                  return (
                    <tr
                      key={`${day.tanggal_lengkap}-${day.tanggal}`}
                      className={`border-b border-border/60 last:border-0 ${
                        isToday
                          ? "bg-emerald-50 font-semibold text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200"
                          : ""
                      }`}
                    >
                      <td className="whitespace-nowrap px-2 py-2">
                        {isToday ? "Hari ini · " : ""}
                        {day.hari}, {day.tanggal}
                      </td>
                      <td className="px-2 py-2 tabular-nums">{day.subuh}</td>
                      <td className="px-2 py-2 tabular-nums">{day.dzuhur}</td>
                      <td className="px-2 py-2 tabular-nums">{day.ashar}</td>
                      <td className="px-2 py-2 tabular-nums">{day.maghrib}</td>
                      <td className="px-2 py-2 tabular-nums">{day.isya}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-center text-xs text-muted-foreground">
        Sumber jadwal salat:{" "}
        <a
          href="https://equran.id"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
        >
          EQuran.id
        </a>
      </p>
    </div>
  );
}
