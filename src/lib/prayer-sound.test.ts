import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handlePrayerSound, isPrayerSoundEnabled, playPrayerSound, setPrayerSoundEnabled } from "./prayer-sound";
import { buildPrayerReminders } from "./prayer-reminders";

const userId = "718b3706-995a-40d0-afa2-314dbda8e065";
const reminder = buildPrayerReminders({
  user_id: userId, provinsi: "Bali", kabkota: "Kota Denpasar",
  prayer_reminder_enabled: false, dhuha_reminder_enabled: true,
}, "c30d7d07-f8cc-438f-8ca8-91718a9a982d", {
  tanggal: 10, tanggal_lengkap: "2026-12-10", hari: "Kamis",
  imsak: "04:10", subuh: "04:20", terbit: "05:50", dhuha: "06:15",
  dzuhur: "12:00", ashar: "15:15", maghrib: "17:55", isya: "19:05",
})[0];

const play = vi.fn<() => Promise<void>>();
const pause = vi.fn();
const construct = vi.fn();
const doc = { visibilityState: "visible" };

beforeEach(() => {
  const storage = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  vi.stubGlobal("document", doc);
  vi.stubGlobal("navigator", {});
  vi.stubGlobal("Audio", class {
    paused = true;
    play = play;
    pause = pause;
    constructor(url: string) { construct(url); }
  });
  vi.useFakeTimers();
  vi.setSystemTime(reminder.at + 60_000);
  play.mockReset().mockResolvedValue(undefined);
  doc.visibilityState = "visible";
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("foreground prayer audio", () => {
  it("plays the correct asset once, even when the occurrence is delivered twice", async () => {
    await handlePrayerSound(reminder, userId);
    await handlePrayerSound(reminder, userId);
    expect(construct).toHaveBeenCalledExactlyOnceWith("/audio/notif-solat.mp3");
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("skips disabled sound, hidden/expired events, other accounts and unrelated notifications", async () => {
    const event = { ...reminder, key: "skip" };
    setPrayerSoundEnabled(false);
    await handlePrayerSound(event, userId);
    setPrayerSoundEnabled(true);
    doc.visibilityState = "hidden";
    await handlePrayerSound(event, userId);
    doc.visibilityState = "visible";
    await handlePrayerSound(event, "logged-out");
    await handlePrayerSound({ ...event, prayer: "terbit" }, userId);
    await handlePrayerSound({ ...event, type: "other" }, userId);
    vi.setSystemTime(event.expiresAt);
    await handlePrayerSound(event, userId);
    expect(play).not.toHaveBeenCalled();
  });

  it("handles autoplay rejection and prevents overlapping rapid test clicks", async () => {
    let finish: (reason: Error) => void = () => {};
    play.mockImplementationOnce(() => new Promise((_, reject) => { finish = reject; }));
    const calls = Promise.all([playPrayerSound(), playPrayerSound(), playPrayerSound()]);
    finish(new Error("Autoplay disabled"));
    await expect(calls).resolves.toEqual([false, false, false]);
    expect(play).toHaveBeenCalledTimes(1);
    await expect(playPrayerSound()).resolves.toBe(true);
    expect(play).toHaveBeenCalledTimes(2);
  });

  it("keeps the temporary sound choice when storage can read but cannot write", () => {
    vi.spyOn(localStorage, "setItem").mockImplementationOnce(() => { throw new Error("Storage full"); });

    expect(setPrayerSoundEnabled(false)).toBe(false);
    expect(isPrayerSoundEnabled()).toBe(false);
    expect(setPrayerSoundEnabled(true)).toBe(true);
    expect(isPrayerSoundEnabled()).toBe(true);
  });
});
