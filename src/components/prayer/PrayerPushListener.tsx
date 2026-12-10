"use client";

import { useEffect } from "react";
import { handlePrayerSound } from "@/lib/prayer-sound";

export function PrayerPushListener({ userId }: { userId: string }) {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const onMessage = (event: MessageEvent) => {
      if (event.source !== navigator.serviceWorker.controller ||
          event.data?.type !== "sobatquran:prayer-push") return;
      void handlePrayerSound(event.data.reminder, userId);
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [userId]);

  return null;
}
