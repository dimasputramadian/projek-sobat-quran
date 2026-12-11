"use client";

import { type FormEvent, useEffect, useState } from "react";
import { Bell } from "lucide-react";
import {
  DEFAULT_QURAN_REMINDER_TIMES,
  formatQuranReminderTime,
  QURAN_REMINDER_INTERVAL,
} from "@/lib/quran-reminder-schedule";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_QURAN_VAPID_PUBLIC_KEY;
const SUBSCRIPTION_URL = "/api/quran-reminder/subscription";

function readKey(publicKey: string) {
  return Uint8Array.from(atob(publicKey.replace(/-/g, "+").replace(/_/g, "/")),
    (character) => character.charCodeAt(0));
}

function usesKey(subscription: PushSubscription | null, publicKey: Uint8Array) {
  const installed = subscription?.options.applicationServerKey;
  return installed?.byteLength === publicKey.length &&
    new Uint8Array(installed).every((byte, index) => byte === publicKey[index]);
}

async function subscriptionRequest(
  subscription: PushSubscription,
  method: "POST" | "PATCH" | "DELETE",
  times?: [number, number],
) {
  const response = await fetch(SUBSCRIPTION_URL, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...subscription.toJSON(), times }),
  });
  if (!response.ok) throw new Error("Penyimpanan perangkat gagal");
  return response;
}

async function syncSchedule(subscription: PushSubscription, times?: [number, number]) {
  const response = await subscriptionRequest(subscription, times ? "PATCH" : "POST", times);
  const schedule: { times: [number, number] } = await response.json();
  return schedule.times;
}

function timeInputValue(minute: number) {
  return formatQuranReminderTime(minute).replace(".", ":");
}

function minutesFromInput(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function QuranReminderCard({ editTimes = false }: { editTimes?: boolean }) {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [available, setAvailable] = useState(false);
  const [times, setTimes] = useState<[number, number] | null>(null);
  const [draft, setDraft] = useState<[string, string] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const active = times !== null;

  useEffect(() => {
    const publicKey = VAPID_PUBLIC_KEY;
    if (!publicKey) return;

    let cancelled = false;
    const timeout = window.setTimeout(() => {
      setMessage("Pengingat belum siap. Muat ulang jika tombol masih nonaktif.");
    }, 10_000);
    const initialize = window.setTimeout(() => {
      const isAppleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const standalone = window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;

      if (isAppleMobile && !standalone) {
        window.clearTimeout(timeout);
        setMessage("Di iPhone atau iPad, pasang dan buka Sobat Quran dari Layar Utama.");
        return;
      }
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        window.clearTimeout(timeout);
        setMessage("Browser ini belum mendukung pengingat.");
        return;
      }
      setAvailable(true);

      void navigator.serviceWorker.ready.then(async (worker) => {
        const existing = await worker.pushManager.getSubscription();
        const registered = Notification.permission === "granted" && usesKey(existing, readKey(publicKey));
        const saved = registered && existing ? await syncSchedule(existing).catch(() => null) : null;
        if (cancelled) return;
        setSubscription(existing);
        setTimes(saved);
        setRegistration(worker);
        setMessage(registered && !saved ? "Perangkat belum tersimpan. Coba aktifkan pengingat lagi." : "");
      }).catch(() => {
        if (!cancelled) setMessage("Pengingat belum bisa disiapkan. Muat ulang lalu coba lagi.");
      }).finally(() => window.clearTimeout(timeout));
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(initialize);
      window.clearTimeout(timeout);
    };
  }, []);

  async function toggleReminder() {
    const publicKey = VAPID_PUBLIC_KEY;
    if (!registration || !publicKey || busy) return;
    setBusy(true);
    setMessage("");

    try {
      if (active && subscription) {
        if (!await subscription.unsubscribe()) throw new Error("Langganan masih aktif");
        setSubscription(null);
        setTimes(null);
        setDraft(null);
        await subscriptionRequest(subscription, "DELETE").catch(() => undefined);
        setMessage("Pengingat dimatikan di perangkat ini.");
        return;
      }

      if (Notification.permission === "denied") {
        setMessage("Izinkan notifikasi Sobat Quran di pengaturan browser atau perangkat, lalu coba lagi.");
        return;
      }

      const key = readKey(publicKey);
      const existing = usesKey(subscription, key) ? subscription : null;
      if (subscription && !existing) {
        if (!await subscription.unsubscribe()) throw new Error("Langganan lama masih aktif");
        // The browser no longer owns this push endpoint; remove its old row.
        await subscriptionRequest(subscription, "DELETE");
        setSubscription(null);
      }

      // Calling subscribe from the click lets the browser request permission for this device.
      const next = existing ?? await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: key,
      });
      try {
        setTimes(await syncSchedule(next));
      } catch (error) {
        if (!existing) await next.unsubscribe().catch(() => undefined);
        throw error;
      }

      setSubscription(next);
      setMessage("Pengingat aktif di perangkat ini.");
    } catch {
      setMessage(Notification.permission === "denied"
        ? "Izinkan notifikasi Sobat Quran di pengaturan browser atau perangkat, lalu coba lagi."
        : "Pengingat belum bisa diperbarui. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function saveTimes(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!subscription || !draft || busy) return;
    const first = minutesFromInput(draft[0]);
    const second = minutesFromInput(draft[1]);
    if (first === second) {
      setMessage("Pilih dua jam pengingat yang berbeda.");
      return;
    }

    setBusy(true);
    setMessage("");
    try {
      setTimes(await syncSchedule(subscription, [first, second]));
      setDraft(null);
      setMessage("Jam pengingat disimpan di perangkat ini.");
    } catch {
      setMessage("Jam pengingat belum tersimpan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function testReminder() {
    if (!subscription || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/quran-reminder/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });
      if (response.status === 410) {
        await subscription.unsubscribe();
        setSubscription(null);
        setTimes(null);
        setMessage("Subscription lama sudah kedaluwarsa. Aktifkan pengingat lagi di perangkat ini.");
      } else if (response.ok) {
        setMessage("Push uji diterima layanan browser. Periksa notifikasi perangkat ini.");
      } else {
        setMessage("Push uji gagal. Pastikan sudah login dan izin notifikasi aktif.");
      }
    } catch {
      setMessage("Push uji gagal. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  if (!VAPID_PUBLIC_KEY) return null;
  const [first, second] = times ?? DEFAULT_QURAN_REMINDER_TIMES;
  const inputs = draft ?? [timeInputValue(first), timeInputValue(second)];

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            <Bell aria-hidden="true" className="size-4" />
          </span>
          <div>
            <p className="text-sm font-bold">Pengingat baca Al-Qur’an</p>
            <p className="text-xs text-muted-foreground">
              Setiap hari pukul {formatQuranReminderTime(first)} dan {formatQuranReminderTime(second)} WIB
            </p>
          </div>
        </div>
        {available && (
          <button
            type="button"
            onClick={() => void toggleReminder()}
            disabled={!registration || busy}
            className="rounded-lg border border-border px-3 py-2 text-xs font-semibold transition hover:bg-muted disabled:opacity-50"
          >
            {busy ? "Menyimpan…" : active ? "Matikan pengingat" : "Aktifkan pengingat"}
          </button>
        )}
      </div>
      {editTimes && active && (
        <form onSubmit={saveTimes} className="mt-4 flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-xs font-semibold">
            Pengingat pertama (WIB)
            <input
              type="time"
              step={QURAN_REMINDER_INTERVAL * 60}
              required
              value={inputs[0]}
              onChange={(event) => setDraft([event.currentTarget.value, inputs[1]])}
              disabled={busy}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            Pengingat kedua (WIB)
            <input
              type="time"
              step={QURAN_REMINDER_INTERVAL * 60}
              required
              value={inputs[1]}
              onChange={(event) => setDraft([inputs[0], event.currentTarget.value])}
              disabled={busy}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={busy || !draft}
            className="rounded-lg border border-border px-3 py-2 text-xs font-semibold transition hover:bg-muted disabled:opacity-50"
          >
            Simpan
          </button>
          <p className="w-full text-xs text-muted-foreground">
            Pilih menit kelipatan lima. Pengaturan berlaku di perangkat ini.
          </p>
        </form>
      )}
      {editTimes && active && (
        <button type="button" onClick={() => void testReminder()} disabled={busy}
          className="mt-3 rounded-lg border border-border px-3 py-2 text-xs font-semibold transition hover:bg-muted disabled:opacity-50">
          Kirim notifikasi uji ke perangkat ini
        </button>
      )}
      {message && <p role="status" className="mt-2 text-xs text-muted-foreground">{message}</p>}
    </div>
  );
}
