"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";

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

async function saveSubscription(subscription: PushSubscription, method: "PUT" | "DELETE") {
  const response = await fetch(SUBSCRIPTION_URL, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(subscription.toJSON()),
  });
  if (!response.ok) throw new Error("Penyimpanan perangkat gagal");
}

export function QuranReminderCard() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [available, setAvailable] = useState(false);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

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
        const saved = registered && existing
          ? await saveSubscription(existing, "PUT").then(() => true, () => false)
          : false;
        if (cancelled) return;
        setSubscription(existing);
        setActive(saved);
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
        setActive(false);
        await saveSubscription(subscription, "DELETE").catch(() => undefined);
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
        setSubscription(null);
      }

      // Calling subscribe from the click lets the browser request permission for this device.
      const next = existing ?? await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: key,
      });
      try {
        await saveSubscription(next, "PUT");
      } catch (error) {
        if (!existing) await next.unsubscribe().catch(() => undefined);
        throw error;
      }

      setSubscription(next);
      setActive(true);
      setMessage("Pengingat aktif di perangkat ini.");
    } catch {
      setMessage(Notification.permission === "denied"
        ? "Izinkan notifikasi Sobat Quran di pengaturan browser atau perangkat, lalu coba lagi."
        : "Pengingat belum bisa diperbarui. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  if (!VAPID_PUBLIC_KEY) return null;

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            <Bell aria-hidden="true" className="size-4" />
          </span>
          <div>
            <p className="text-sm font-bold">Pengingat baca Al-Qur’an</p>
            <p className="text-xs text-muted-foreground">Setiap hari pukul 09.00 WIB</p>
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
      {message && <p role="status" className="mt-2 text-xs text-muted-foreground">{message}</p>}
    </div>
  );
}
