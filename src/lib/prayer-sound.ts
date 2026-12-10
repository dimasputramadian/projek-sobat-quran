import { isReminderEligible, prayerPushSchema } from "./prayer-reminders";

export const PRAYER_SOUND_KEY = "sobat-quran-prayer-sound-enabled";
export const PRAYER_SOUND_URL = "/audio/notif-solat.mp3";
const PLAYED_KEY = "sobat-quran-played-prayer-reminders";
const played = new Map<string, number>();
let audio: HTMLAudioElement | undefined;
let pending = false;
let fallbackSound = true;
let unsavedSound: boolean | undefined;

export function isPrayerSoundEnabled() {
  if (unsavedSound !== undefined) return unsavedSound;
  try {
    return localStorage.getItem(PRAYER_SOUND_KEY) !== "false";
  } catch {
    return fallbackSound;
  }
}

export function setPrayerSoundEnabled(enabled: boolean) {
  let saved = true;
  try {
    localStorage.setItem(PRAYER_SOUND_KEY, String(enabled));
  } catch {
    // Keep the device preference for this page when storage is unavailable.
    saved = false;
  }
  fallbackSound = enabled;
  unsavedSound = saved ? undefined : enabled;
  if (!enabled) audio?.pause();
  return saved;
}

export async function playPrayerSound() {
  try {
    audio ??= new Audio(PRAYER_SOUND_URL);
    if (!audio.paused) return true;
    if (pending) return false;
    pending = true;
    audio.loop = false;
    audio.currentTime = 0;
    try {
      await audio.play();
      return true;
    } finally {
      pending = false;
    }
  } catch {
    // Browsers may block playback before a user gesture.
    return false;
  }
}

export async function handlePrayerSound(payload: unknown, userId: string) {
  const parsed = prayerPushSchema.safeParse(payload);
  if (!parsed.success || parsed.data.userId !== userId) return;

  const reminder = parsed.data;
  const playOnce = async () => {
    const now = Date.now();
    if (document.visibilityState !== "visible" || !isPrayerSoundEnabled() ||
        !isReminderEligible(reminder, now)) return;
    if (!markPlayed(reminder.key, reminder.expiresAt, now)) return;
    await playPrayerSound();
  };

  try {
    if (navigator.locks) await navigator.locks.request("sobat-quran-prayer-sound", playOnce);
    else await playOnce();
  } catch {
    // The notification remains visible even when media APIs are unavailable.
  }
}

function markPlayed(key: string, expiresAt: number, now: number) {
  for (const [savedKey, expiry] of played) {
    if (expiry <= now) played.delete(savedKey);
  }
  if (played.has(key)) return false;
  played.set(key, expiresAt);
  try {
    // Retain only an opaque occurrence ID, including across tabs or reloads.
    const prior = JSON.parse(localStorage.getItem(PLAYED_KEY) ?? "{}") as Record<string, number>;
    if (prior[key] > now) return false;
    const active = Object.fromEntries(Object.entries(prior).filter(([, expiry]) => expiry > now));
    localStorage.setItem(PLAYED_KEY, JSON.stringify({ ...active, [key]: expiresAt }));
  } catch {
    // The in-memory record still deduplicates this page.
  }
  return true;
}
