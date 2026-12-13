import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import type { SupabaseClient } from "@supabase/supabase-js";
import webPush from "web-push";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getQuranReminderWindows, quranReminderTimesSchema, quranSubscriptionSchema } from "./quran-reminder";
import { runQuranReminderScheduler } from "./quran-reminder-scheduler";

const morning = new Date("2026-12-12T09:00:00+07:00");
const evening = new Date("2026-12-12T20:00:00+07:00");
const device = {
  id: "device",
  endpoint: "https://fcm.googleapis.com/fcm/send/example",
  p256dh: "A".repeat(87),
  auth: "B".repeat(22),
};
const vapid = { publicKey: "public", privateKey: "private", subject: "mailto:test@example.com" };

function createMemoryDatabase(schedules = [{ first: 540, second: 1200 }]): SupabaseClient {
  type Row = Record<string, string | number | null>;
  const rows: Row[] = schedules.map(({ first, second }, index) => ({
    ...device,
    id: String(index),
    endpoint: device.endpoint + index,
    first_reminder_minute: first,
    second_reminder_minute: second,
    last_attempted_on: null,
    second_last_attempted_on: null,
  }));

  function query(changes?: Row) {
    const filters: ((row: Row) => boolean)[] = [];
    let start = 0;
    let end = Number.POSITIVE_INFINITY;
    const execute = () => {
      const matches = rows.filter((row) => filters.every((filter) => filter(row))).slice(start, end);
      return { data: matches.map((row) => ({ ...Object.assign(row, changes) })), error: null };
    };
    const chain = {
      eq: (column: string, value: Row[string]) => {
        filters.push((row) => row[column] === value);
        return chain;
      },
      in: (column: string, values: number[]) => {
        filters.push((row) => values.includes(Number(row[column])));
        return chain;
      },
      or: (expression: string) => {
        const [column, , date] = expression.split(",")[1].split(".");
        filters.push((row) => row[column] === null || String(row[column]) < date);
        return chain;
      },
      order: () => chain,
      limit: () => chain,
      range: (from: number, to: number) => {
        start = from;
        end = to + 1;
        return chain;
      },
      select: () => chain,
      is: (column: string, value: null) => chain.eq(column, value),
      returns: async () => execute(),
      maybeSingle: async () => ({ data: execute().data[0] ?? null, error: null }),
      then: (resolve: (result: ReturnType<typeof execute>) => unknown) => resolve(execute()),
    };
    return chain;
  }

  const table = {
    select: () => query(),
    update: (changes: Row) => query(changes),
  };
  return { from: () => table } as unknown as SupabaseClient;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("daily Quran reminder", () => {
  it("opens the send window at 09:00 WIB and expires it at 09:15 WIB", () => {
    expect(getQuranReminderWindows(new Date(morning.getTime() - 1)).map(({ minute }) => minute)).not.toContain(540);
    expect(getQuranReminderWindows(morning)[0]).toEqual({
      date: "2026-12-12",
      minute: 540,
      expiresAt: Date.parse("2026-12-12T09:15:00+07:00"),
    });
    expect(getQuranReminderWindows(new Date("2026-12-12T09:15:00+07:00")).map(({ minute }) => minute)).not.toContain(540);
  });

  it("validates, sorts and rejects duplicate schedule times", () => {
    expect(quranReminderTimesSchema.parse([1200, 540])).toEqual([540, 1200]);
    for (const times of [[540, 540], [541, 1200], [-5, 540], [540, 1440], [540]]) {
      expect(quranReminderTimesSchema.safeParse(times).success).toBe(false);
    }
  });

  it("keeps late-night retries on their WIB date after midnight", () => {
    const midnight = new Date("2026-12-13T00:00:00+07:00");
    expect(getQuranReminderWindows(midnight).map(({ minute, date }) => [minute, date])).toEqual([
      [0, "2026-12-13"],
      [1435, "2026-12-12"],
      [1430, "2026-12-12"],
    ]);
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
    const runs = await Promise.all([
      runQuranReminderScheduler(db, vapid),
      runQuranReminderScheduler(db, vapid),
    ]);
    expect(runs.reduce((count, run) => count + run.sent, 0)).toBe(1);
    expect((await runQuranReminderScheduler(db, vapid)).sent).toBe(0);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0]?.[2]?.TTL).toBe(900);
  });

  it("explains an empty result outside the configured WIB schedule", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-12T23:25:00+07:00"));
    const send = vi.spyOn(webPush, "sendNotification");
    expect(await runQuranReminderScheduler(createMemoryDatabase(), vapid)).toEqual({
      subscriptionsFound: 1,
      enabledReminders: 1,
      eligibleNow: 0,
      skippedByTime: 1,
      alreadySent: 0,
      sent: 0,
      errors: 0,
      paused: false,
    });
    expect(send).not.toHaveBeenCalled();
  });

  it("distinguishes due subscriptions from deduped reminders", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(morning);
    const send = vi.spyOn(webPush, "sendNotification").mockResolvedValue({ statusCode: 201, body: "", headers: {} });
    const db = createMemoryDatabase();
    const first = await runQuranReminderScheduler(db, vapid);
    expect(first).toMatchObject({ subscriptionsFound: 1, enabledReminders: 1, eligibleNow: 1,
      skippedByTime: 0, alreadySent: 0, sent: 1 });
    const second = await runQuranReminderScheduler(db, vapid);
    expect(second).toMatchObject({ subscriptionsFound: 1, enabledReminders: 1, eligibleNow: 0,
      skippedByTime: 0, alreadySent: 1, sent: 0 });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("sends both slots independently and respects different device schedules", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const send = vi.spyOn(webPush, "sendNotification").mockResolvedValue({ statusCode: 201, body: "", headers: {} });
    const db = createMemoryDatabase([{ first: 540, second: 1200 }, { first: 545, second: 1260 }]);

    vi.setSystemTime(morning);
    expect((await runQuranReminderScheduler(db, vapid)).sent).toBe(1);
    vi.setSystemTime(new Date("2026-12-12T09:05:00+07:00"));
    expect((await runQuranReminderScheduler(db, vapid)).sent).toBe(1);
    vi.setSystemTime(evening);
    expect((await runQuranReminderScheduler(db, vapid)).sent).toBe(1);
    expect((await runQuranReminderScheduler(db, vapid)).sent).toBe(0);

    expect(send.mock.calls.map(([subscription, , options]) => [subscription.endpoint, options?.topic])).toEqual([
      [device.endpoint + "0", "quran-2026-12-12"],
      [device.endpoint + "1", "quran-2026-12-12"],
      [device.endpoint + "0", "quran-2026-12-12-2"],
    ]);
  });

  it("retries a temporary rejection and keeps the claim after an ambiguous timeout", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(morning);
    const send = vi.spyOn(webPush, "sendNotification")
      .mockRejectedValueOnce({ statusCode: 429 })
      .mockRejectedValueOnce(new Error("timeout"));
    const db = createMemoryDatabase();
    expect((await runQuranReminderScheduler(db, vapid)).errors).toBe(1);
    expect((await runQuranReminderScheduler(db, vapid)).errors).toBe(1);
    expect((await runQuranReminderScheduler(db, vapid)).errors).toBe(0);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("shows the Quran message and opens the Quran reader from the notification", async () => {
    const events = new Map<string, (event: unknown) => void>();
    const showNotification = vi.fn().mockResolvedValue(undefined);
    const openWindow = vi.fn().mockResolvedValue(undefined);
    const hiddenPage = { url: "https://example.test/dashboard", visibilityState: "hidden", postMessage: vi.fn() };
    const visiblePage = { url: "https://example.test/settings", visibilityState: "visible", postMessage: vi.fn() };
    runInNewContext(readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8"), {
      URL,
      Date,
      self: {
        location: { href: "https://example.test/sw.js" },
        registration: { showNotification },
        clients: { matchAll: async () => [hiddenPage, visiblePage], openWindow },
        addEventListener: (name: string, handler: (event: unknown) => void) => events.set(name, handler),
      },
    });
    const promises: Promise<unknown>[] = [];
    const waitUntil = (promise: Promise<unknown>) => promises.push(promise);
    const payload = { type: "quran-daily-reminder", date: "2026-12-12", expiresAt: Date.now() + 1000 };
    events.get("push")?.({ data: { json: () => ({ ...payload, expiresAt: Date.now() - 1000 }) }, waitUntil });
    expect(showNotification).not.toHaveBeenCalled();
    expect(visiblePage.postMessage).not.toHaveBeenCalled();
    events.get("push")?.({ data: { json: () => payload }, waitUntil });
    events.get("push")?.({ data: { json: () => ({ ...payload, slot: 2 }) }, waitUntil });
    const close = vi.fn();
    events.get("notificationclick")?.({ notification: { data: { type: payload.type }, close }, waitUntil });
    await Promise.all(promises);
    expect(showNotification).toHaveBeenCalledTimes(2);
    expect(showNotification.mock.calls.map(([, options]) => options.tag)).toEqual([
      "quran-reminder-2026-12-12",
      "quran-reminder-2026-12-12-2",
    ]);
    expect(showNotification).toHaveBeenCalledWith("Sudah baca Al-Qur’an hari ini?", expect.objectContaining({
      body: "Jangan lupa baca Al-Qur’an yaa.",
    }));
    expect(visiblePage.postMessage).toHaveBeenCalledTimes(2);
    expect(visiblePage.postMessage).toHaveBeenCalledWith({ type: "quran-reminder-sound" });
    expect(hiddenPage.postMessage).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalledOnce();
    expect(openWindow).toHaveBeenCalledWith("/quran");
  });
});
