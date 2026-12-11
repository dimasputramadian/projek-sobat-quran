import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import type { SupabaseClient } from "@supabase/supabase-js";
import webPush from "web-push";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getQuranReminderWindow, quranSubscriptionSchema } from "./quran-reminder";
import { runQuranReminderScheduler } from "./quran-reminder-scheduler";

const morning = new Date("2026-12-12T09:00:00+07:00");
const device = {
  id: "device",
  endpoint: "https://fcm.googleapis.com/fcm/send/example",
  p256dh: "A".repeat(87),
  auth: "B".repeat(22),
};
const vapid = { publicKey: "public", privateKey: "private", subject: "mailto:test@example.com" };

function createMemoryDatabase(): SupabaseClient {
  let lastAttemptedOn: string | null = null;
  const list = {
    or: () => list,
    order: () => list,
    limit: () => list,
    returns: async () => ({ data: lastAttemptedOn ? [] : [device], error: null }),
  };
  return {
    from: () => ({
      select: () => list,
      update: ({ last_attempted_on }: { last_attempted_on: string | null }) => {
        const update = {
          eq: () => update,
          or: () => update,
          select: () => update,
          maybeSingle: async () => {
            if (lastAttemptedOn) return { data: null, error: null };
            lastAttemptedOn = last_attempted_on;
            return { data: { id: device.id }, error: null };
          },
          then: (resolve: (result: { error: null }) => unknown) => {
            lastAttemptedOn = last_attempted_on;
            return resolve({ error: null });
          },
        };
        return update;
      },
    }),
  } as unknown as SupabaseClient;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("daily Quran reminder", () => {
  it("opens the send window at 09:00 WIB and expires it at 09:15 WIB", () => {
    expect(getQuranReminderWindow(new Date(morning.getTime() - 1))).toBeNull();
    expect(getQuranReminderWindow(morning)).toEqual({
      date: "2026-12-12",
      expiresAt: Date.parse("2026-12-12T09:15:00+07:00"),
    });
    expect(getQuranReminderWindow(new Date("2026-12-12T09:15:00+07:00"))).toBeNull();
  });

  it("accepts browser push endpoints and rejects other request destinations", () => {
    const keys = { p256dh: device.p256dh, auth: device.auth };
    for (const endpoint of [device.endpoint, "https://web.push.apple.com/example"]) {
      expect(quranSubscriptionSchema.safeParse({ endpoint, keys }).success).toBe(true);
    }
    for (const endpoint of ["https://fcm.googleapis.com.example.com/x", "http://fcm.googleapis.com/x"]) {
      expect(quranSubscriptionSchema.safeParse({ endpoint, keys }).success).toBe(false);
    }
  });

  it("sends once across concurrent jobs and later retries", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(morning);
    const send = vi.spyOn(webPush, "sendNotification").mockResolvedValue({ statusCode: 201, body: "", headers: {} });
    const db = createMemoryDatabase();
    const window = getQuranReminderWindow(morning)!;
    const runs = await Promise.all([
      runQuranReminderScheduler(db, vapid, window),
      runQuranReminderScheduler(db, vapid, window),
    ]);
    expect(runs.reduce((count, run) => count + run.sent, 0)).toBe(1);
    expect((await runQuranReminderScheduler(db, vapid, window)).sent).toBe(0);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0]?.[2]?.TTL).toBe(900);
  });

  it("retries a temporary rejection and keeps the claim after an ambiguous timeout", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(morning);
    const send = vi.spyOn(webPush, "sendNotification")
      .mockRejectedValueOnce({ statusCode: 429 })
      .mockRejectedValueOnce(new Error("timeout"));
    const db = createMemoryDatabase();
    const window = getQuranReminderWindow(morning)!;

    expect((await runQuranReminderScheduler(db, vapid, window)).errors).toBe(1);
    expect((await runQuranReminderScheduler(db, vapid, window)).errors).toBe(1);
    expect((await runQuranReminderScheduler(db, vapid, window)).errors).toBe(0);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("shows the Quran message and opens the Quran reader from the notification", async () => {
    const events = new Map<string, (event: unknown) => void>();
    const showNotification = vi.fn().mockResolvedValue(undefined);
    const openWindow = vi.fn().mockResolvedValue(undefined);
    runInNewContext(readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8"), {
      URL,
      Date,
      self: {
        location: { href: "https://example.test/sw.js" },
        registration: { showNotification },
        clients: { matchAll: async () => [], openWindow },
        addEventListener: (name: string, handler: (event: unknown) => void) => events.set(name, handler),
      },
    });
    const promises: Promise<unknown>[] = [];
    const waitUntil = (promise: Promise<unknown>) => promises.push(promise);
    const payload = { type: "quran-daily-reminder", date: "2026-12-12", expiresAt: Date.now() + 1000 };
    events.get("push")?.({ data: { json: () => ({ ...payload, expiresAt: Date.now() - 1000 }) }, waitUntil });
    expect(showNotification).not.toHaveBeenCalled();
    events.get("push")?.({ data: { json: () => payload }, waitUntil });
    const close = vi.fn();
    events.get("notificationclick")?.({ notification: { data: { type: payload.type }, close }, waitUntil });
    await Promise.all(promises);
    expect(showNotification).toHaveBeenCalledOnce();
    expect(showNotification).toHaveBeenCalledWith("Sudah baca Al-Qur’an hari ini?", expect.objectContaining({
      body: "Jangan lupa baca Al-Qur’an yaa.",
    }));
    expect(close).toHaveBeenCalledOnce();
    expect(openWindow).toHaveBeenCalledWith("/quran");
  });
});
