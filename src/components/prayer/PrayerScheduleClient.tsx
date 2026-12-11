"use client";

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
  PrayerTimesWidget,
  type PrayerLocation,
} from "@/components/prayer/PrayerTimesWidget";
import type { PrayerScheduleData } from "@/types/prayer";
import {
  DAILY_PRAYER_FIELDS,
  getDateKey,
  getTimezoneForProvinsi,
  getZonedParts,
} from "@/lib/prayer";

type ScheduleResult = {
  key: string;
  data: PrayerScheduleData | null;
  error: string | null;
};

const DEFAULT_PREF: PrayerLocation = {
  provinsi: "DKI Jakarta",
  kabkota: "Kota Jakarta",
};

function normalizePref(input?: Partial<PrayerLocation> | null): PrayerLocation {
  return {
    provinsi:
      typeof input?.provinsi === "string" && input.provinsi
        ? input.provinsi
        : DEFAULT_PREF.provinsi,
    kabkota:
      typeof input?.kabkota === "string" && input.kabkota
        ? input.kabkota
        : DEFAULT_PREF.kabkota,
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
  initialPref?: Partial<PrayerLocation>;
}) {
  const [pref, setPref] = useState<PrayerLocation>(() => normalizePref(initialPref));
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

  // Guests keep their selected city in localStorage. Signed-in users load
  // their saved location from Supabase.
  // setTimeout keeps the localStorage read out of the effect body so React
  // does not warn about cascading state updates.
  useEffect(() => {
    if (isAuthenticated) return;

    const timer = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(LOCAL_PREF_KEY);
        const parsed = raw
          ? (JSON.parse(raw) as Partial<PrayerLocation> | null)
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
  // schedule request and the schedule summary use.
  const resolvedKabkota = useMemo(() => {
    if (cities.length === 0) return pref.kabkota;
    if (pref.kabkota && cities.includes(pref.kabkota)) return pref.kabkota;
    return cities[0];
  }, [cities, pref.kabkota]);

  const tz = getTimezoneForProvinsi(pref.provinsi);
  const resolvedPref = useMemo(() => ({
    ...pref, kabkota: resolvedKabkota,
  }), [pref, resolvedKabkota]);

  const locationKey = JSON.stringify([resolvedPref.provinsi, resolvedPref.kabkota]);
  const [savedLocation, setSavedLocation] = useState(() =>
    initialPref?.provinsi && initialPref.kabkota
      ? JSON.stringify([initialPref.provinsi, initialPref.kabkota])
      : ""
  );
  const [savingLocation, setSavingLocation] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");

  useEffect(() => {
    if (!prefHydrated || isAuthenticated || !resolvedPref.kabkota) return;
    try {
      localStorage.setItem(LOCAL_PREF_KEY, JSON.stringify(resolvedPref));
    } catch {
      // The schedule remains available without localStorage.
    }
  }, [prefHydrated, isAuthenticated, resolvedPref]);

  async function saveLocation() {
    setSavingLocation(true);
    setSaveStatus("");
    try {
      const response = await fetch("/api/prayer-preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provinsi: resolvedPref.provinsi,
          kabkota: resolvedPref.kabkota,
        }),
      });
      if (response.status === 401) {
        setSaveStatus("Masuk kembali untuk menyimpan lokasi jadwal salat.");
        return;
      }
      if (!response.ok) {
        const result = await response.json().catch(() => null) as { error?: unknown } | null;
        setSaveStatus(typeof result?.error === "string" ? result.error : "Gagal menyimpan lokasi jadwal salat. Coba lagi.");
        return;
      }
      setSavedLocation(locationKey);
      setSaveStatus("Lokasi disimpan.");
    } catch {
      setSaveStatus("Gagal menyimpan lokasi jadwal salat. Coba lagi.");
    } finally {
      setSavingLocation(false);
    }
  }

  useEffect(() => {
    const updateCalendar = () => {
      const now = new Date();
      const todayKey = getDateKey(now, tz);
      const { month, year } = getZonedParts(now, tz);
      setCalendar((previous) => previous?.todayKey === todayKey
        ? previous
        : { bulan: month, tahun: year, todayKey });
    };
    const first = window.setTimeout(updateCalendar, 0);
    const timer = window.setInterval(updateCalendar, 1000);
    document.addEventListener("visibilitychange", updateCalendar);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", updateCalendar);
    };
  }, [tz]);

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
      !prefHydrated ||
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
    prefHydrated,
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
    setSaveStatus("");
    setCities([]);
    setCitiesLoading(true);
    setCitiesError(null);
    resetScheduleUi();
    setPref((prev) => ({ ...prev, provinsi, kabkota: "" }));
  };

  const handleCityChange = (kabkota: string) => {
    setSaveStatus("");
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
    <div className="mx-auto min-w-0 max-w-5xl space-y-5 sm:space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Jadwal Salat</h1>
      </header>

      <section aria-labelledby="prayer-location" className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <h2 id="prayer-location" className="flex items-center gap-2 text-sm font-bold">
          <MapPin aria-hidden="true" className="size-4 text-emerald-700 dark:text-emerald-400" />
          Lokasi jadwal
        </h2>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-muted-foreground">
              Provinsi
            </span>
            <select
              value={resolvedPref.provinsi}
              onChange={(event) => handleProvinceChange(event.target.value)}
              disabled={provincesLoading || savingLocation}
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
              disabled={citiesLoading || savingLocation || cityOptions.length === 0}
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

        {isAuthenticated && (savedLocation !== locationKey || saveStatus) && (
          <div className="flex flex-wrap items-center gap-3">
            {savedLocation !== locationKey && (
              <button
                type="button"
                onClick={() => void saveLocation()}
                disabled={!resolvedPref.kabkota || citiesLoading || savingLocation || !cities.includes(resolvedPref.kabkota)}
                className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
              >
                {savingLocation ? "Menyimpan?" : "Simpan lokasi"}
              </button>
            )}
            {saveStatus && <p role="status" className="text-sm text-muted-foreground">{saveStatus}</p>}
          </div>
        )}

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

      {schedule && (
        <PrayerTimesWidget
          isAuthenticated={isAuthenticated}
          prefOverride={resolvedPref}
          initialSchedule={schedule}
        />
      )}

      <section aria-labelledby="monthly-prayers" className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="monthly-prayers" className="flex items-center gap-2 text-sm font-bold">
            <CalendarDays aria-hidden="true" className="size-4 text-emerald-700 dark:text-emerald-400" />
            Jadwal sebulan
          </h2>
          {schedule && <p className="text-sm text-muted-foreground">{schedule.bulan_nama} {schedule.tahun}</p>}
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
          <div className="overflow-x-auto rounded-xl border border-border" role="region" aria-labelledby="monthly-prayers" tabIndex={0}>
            <table className="w-full min-w-[34rem] border-separate border-spacing-0 text-center text-xs sm:text-sm">
              <thead>
                <tr className="bg-muted text-muted-foreground">
                  <th scope="col" className="sticky left-0 z-10 bg-muted px-3 py-3 text-left font-semibold">Tanggal</th>
                  {DAILY_PRAYER_FIELDS.map((item) => (
                    <th key={item.field} scope="col" className="px-2 py-3 font-semibold">
                      {item.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {schedule.jadwal.map((day) => {
                  const isToday = calendar?.todayKey === day.tanggal_lengkap;
                  return (
                    <tr
                      key={`${day.tanggal_lengkap}-${day.tanggal}`}
                      className={isToday ? "bg-emerald-50 font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200" : "bg-card"}
                    >
                      <th scope="row" className={"sticky left-0 z-10 whitespace-nowrap border-t border-border px-3 py-2.5 text-left font-medium " + (isToday ? "bg-emerald-50 dark:bg-emerald-950" : "bg-card")}>
                        {day.hari}, {day.tanggal}
                        {isToday && <span className="block text-[11px]">Hari ini</span>}
                      </th>
                      {DAILY_PRAYER_FIELDS.map(({ field }) => (
                        <td key={field} className="border-t border-border px-2 py-2.5 tabular-nums">{day[field] ?? "?"}</td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-center text-xs text-muted-foreground">
        Sumber jadwal{" ? "}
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
