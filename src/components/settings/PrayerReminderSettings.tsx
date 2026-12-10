"use client";

import Link from "next/link";
import { CircleAlert, CircleCheck } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { PrayerPreference } from "@/types/database";
import { enablePrayerPush, getPushRegistration, supportsPrayerPush } from "@/lib/push-device";
import { isPrayerSoundEnabled, playPrayerSound, setPrayerSoundEnabled } from "@/lib/prayer-sound";

type Flag = "prayer_reminder_enabled" | "dhuha_reminder_enabled";
type Feedback = { kind: "success" | "error"; message: string };
const preferences: { flag: Flag; label: string; description: string }[] = [
  {
    flag: "prayer_reminder_enabled",
    label: "Pengingat Waktu Salat",
    description: "Dapatkan notifikasi 1 jam sebelum waktu salat wajib.",
  },
  {
    flag: "dhuha_reminder_enabled",
    label: "Pengingat Dhuha",
    description: "Dapatkan pengingat saat waktu Dhuha dimulai.",
  },
];
const listenForStorage = (listener: () => void) => {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
};

export function PrayerReminderSettings({ preference }: { preference: PrayerPreference | null }) {
  const [flags, setFlags] = useState({
    prayer_reminder_enabled: preference?.prayer_reminder_enabled === true,
    dhuha_reminder_enabled: preference?.dhuha_reminder_enabled === true,
  });
  const storedSound = useSyncExternalStore(listenForStorage, isPrayerSoundEnabled, () => true);
  const [sound, setSound] = useState<boolean>();
  const [busy, setBusy] = useState(false);
  const [deviceActive, setDeviceActive] = useState<boolean | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const hasLocation = Boolean(preference);
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    if (!hasLocation) return;
    let cancelled = false;
    getPushRegistration()
      .then((registration) => registration?.pushManager.getSubscription())
      .then((subscription) => Boolean(subscription) && Notification.permission === "granted")
      .catch(() => false)
      .then((active) => {
        if (!cancelled) setDeviceActive(active);
      });
    return () => { cancelled = true; };
  }, [hasLocation]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), feedback.kind === "error" ? 6500 : 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  async function activateDevice() {
    if (!supportsPrayerPush()) {
      throw new Error("Browser ini belum mendukung notifikasi push untuk SobatQuran.");
    }
    if (!publicKey) {
      throw new Error("Notifikasi push belum dikonfigurasi di SobatQuran.");
    }
    const permission = Notification.permission === "default"
      ? await Notification.requestPermission()
      : Notification.permission;
    if (permission !== "granted") throw new Error("Izinkan notifikasi di pengaturan browser.");
    await enablePrayerPush(publicKey);
  }

  async function run(action: () => Promise<string>) {
    setBusy(true);
    setFeedback(null);
    try {
      setFeedback({ kind: "success", message: await action() });
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "Gagal menyimpan pengaturan." });
    } finally {
      setBusy(false);
    }
  }

  function updateFlag(flag: Flag, label: string, enabled: boolean) {
    void run(async () => {
      if (enabled) {
        await activateDevice();
        setDeviceActive(true);
      }
      if (flags[flag] !== enabled) {
        const response = await fetch("/api/prayer-preferences", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ [flag]: enabled }),
        });
        if (response.status === 401) throw new Error("Masuk kembali untuk menyimpan pengaturan pengingat.");
        if (!response.ok) throw new Error("Gagal menyimpan pengaturan pengingat.");
        setFlags((current) => ({ ...current, [flag]: enabled }));
      }
      return enabled ? `${label} aktif di perangkat ini.` : `${label} dimatikan untuk akunmu.`;
    });
  }

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-6">
      <h2 className="text-base font-bold">Pengingat Salat</h2>
      {!preference && (
        <Link className="text-sm font-semibold text-emerald-700 dark:text-emerald-400" href="/prayer">
          Simpan lokasi di Jadwal Salat untuk mengaktifkan pengingat.
        </Link>
      )}
      {preferences.map(({ flag, label, description }) => (
        <label key={flag} className="flex items-center justify-between gap-4">
          <span>
            <span className="block text-sm font-semibold">{label}</span>
            <span className="text-xs text-muted-foreground">{description}</span>
          </span>
          <input type="checkbox" checked={deviceActive === true && flags[flag]}
            disabled={busy || !hasLocation || deviceActive === null}
            onChange={(event) => updateFlag(flag, label, event.target.checked)} />
        </label>
      ))}
      <label className="flex items-center justify-between gap-4 border-t border-border pt-4">
        <span>
          <span className="block text-sm font-semibold">Suara Pengingat Salat</span>
          <span className="text-xs text-muted-foreground">Putar suara saat pengingat ibadah muncul ketika SobatQuran sedang dibuka.</span>
        </span>
        <input type="checkbox" disabled={busy} checked={sound ?? storedSound} onChange={(event) => {
          const enabled = event.target.checked;
          const saved = setPrayerSoundEnabled(enabled);
          setSound(enabled);
          setFeedback(saved
            ? { kind: "success", message: enabled ? "Suara pengingat dinyalakan." : "Suara pengingat dimatikan." }
            : { kind: "error", message: "Pengaturan suara berlaku sementara karena browser gagal menyimpannya." });
        }} />
      </label>
      <button type="button" disabled={busy} className="rounded-xl border px-3 py-2 text-xs font-semibold disabled:opacity-60"
        onClick={() => void run(async () => {
          if (!await playPrayerSound()) throw new Error("Suara pengingat gagal diputar. Coba lagi.");
          return "Suara pengingat diputar.";
        })}>Tes Suara</button>
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 md:bottom-6 md:justify-end md:px-6">
        {feedback && (
          <p className="flex w-fit max-w-sm items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium text-foreground shadow-lg">
            {feedback.kind === "success"
              ? <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              : <CircleAlert aria-hidden="true" className="size-4 shrink-0 text-red-600 dark:text-red-400" />}
            {feedback.message}
          </p>
        )}
      </div>
    </section>
  );
}
