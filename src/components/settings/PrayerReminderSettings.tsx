"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import type { PrayerPreference } from "@/types/database";
import { disablePrayerPush, enablePrayerPush, supportsPrayerPush } from "@/lib/push-device";
import { isPrayerSoundEnabled, playPrayerSound, setPrayerSoundEnabled } from "@/lib/prayer-sound";

type Flag = "prayer_reminder_enabled" | "dhuha_reminder_enabled";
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
  const [status, setStatus] = useState("");
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  async function activateDevice() {
    if (!supportsPrayerPush() || !publicKey) {
      throw new Error("Notifikasi push belum tersedia di perangkat ini.");
    }
    const permission = Notification.permission === "default"
      ? await Notification.requestPermission()
      : Notification.permission;
    if (permission !== "granted") throw new Error("Izinkan notifikasi di pengaturan browser.");
    await enablePrayerPush(publicKey);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setStatus("");
    try {
      await action();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Gagal menyimpan pengaturan.");
    } finally {
      setBusy(false);
    }
  }

  function updateFlag(flag: Flag, enabled: boolean) {
    void run(async () => {
      if (enabled) await activateDevice();
      const response = await fetch("/api/prayer-preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [flag]: enabled }),
      });
      if (!response.ok) throw new Error("Gagal menyimpan pengaturan pengingat.");
      setFlags((current) => ({ ...current, [flag]: enabled }));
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
          <input type="checkbox" checked={flags[flag]} disabled={busy || !preference}
            onChange={(event) => updateFlag(flag, event.target.checked)} />
        </label>
      ))}
      {preference && (flags.prayer_reminder_enabled || flags.dhuha_reminder_enabled) && (
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={busy} className="rounded-xl border px-3 py-2 text-xs font-semibold"
            onClick={() => void run(async () => {
              await activateDevice();
              setStatus("Notifikasi aktif di perangkat ini.");
            })}>Aktifkan di perangkat ini</button>
          <button type="button" disabled={busy} className="rounded-xl border px-3 py-2 text-xs font-semibold"
            onClick={() => void run(async () => {
              await disablePrayerPush();
              setStatus("Notifikasi nonaktif di perangkat ini.");
            })}>Nonaktifkan di perangkat ini</button>
        </div>
      )}
      <label className="flex items-center justify-between gap-4 border-t border-border pt-4">
        <span>
          <span className="block text-sm font-semibold">Suara Pengingat Salat</span>
          <span className="text-xs text-muted-foreground">Putar suara saat pengingat ibadah muncul ketika SobatQuran sedang dibuka.</span>
        </span>
        <input type="checkbox" checked={sound ?? storedSound} onChange={(event) => {
          setPrayerSoundEnabled(event.target.checked);
          setSound(event.target.checked);
        }} />
      </label>
      <button type="button" className="rounded-xl border px-3 py-2 text-xs font-semibold"
        onClick={() => void playPrayerSound()}>Tes Suara</button>
      {status && <p role="status" className="text-xs text-muted-foreground">{status}</p>}
    </section>
  );
}
