import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runPrayerReminderScheduler } from "./prayer-reminder-scheduler";

const mocks = vi.hoisted(() => ({
  fetchSchedule: vi.fn(),
  sendNotification: vi.fn(),
}));
vi.mock("./equran", () => ({ fetchCurrentPrayerSchedule: mocks.fetchSchedule }));
vi.mock("web-push", () => ({ default: { sendNotification: mocks.sendNotification } }));

const pref = {
  user_id: "718b3706-995a-40d0-afa2-314dbda8e065",
  provinsi: "DKI Jakarta", kabkota: "Kota Jakarta",
  prayer_reminder_enabled: true, dhuha_reminder_enabled: false,
};
const device = {
  id: "c30d7d07-f8cc-438f-8ca8-91718a9a982d",
  endpoint: "https://fcm.googleapis.com/fcm/send/device",
  p256dh: "A".repeat(87), auth: "A".repeat(22),
  prayer_preferences: pref,
};
const day = {
  tanggal_lengkap: "2026-12-10", subuh: "04:20", terbit: "05:50", dhuha: "06:15",
  dzuhur: "12:00", ashar: "15:15", maghrib: "17:55", isya: "19:05",
};

function mockDb() {
  const claims = new Set<string>();
  let subscribed = true;
  const current = { ...pref };
  const keyOf = ({ expires_at, ...key }: Record<string, unknown>) => {
    void expires_at;
    return JSON.stringify(key);
  };
  const db = {
    from: (table: string) => {
      if (table === "prayer_reminder_deliveries") {
        return {
          async insert(claim: Record<string, unknown>) {
            const key = keyOf(claim);
            if (claims.has(key)) return { error: { code: "23505" } };
            claims.add(key);
            return { error: null };
          },
          delete: () => ({
            match: async (claim: Record<string, unknown>) => {
              claims.delete(keyOf(claim));
              return { error: null };
            },
            lt: async () => ({ error: null }),
          }),
        };
      }

      const query = {
        select: () => query,
        or: () => query,
        limit: () => query,
        order: () => query,
        eq: () => query,
        returns: async () => ({ data: subscribed ? [device] : [], error: null }),
        maybeSingle: async () => ({ data: subscribed ? { prayer_preferences: current } : null, error: null }),
        delete: () => ({
          eq: async () => {
            subscribed = false;
            claims.clear();
            return { error: null };
          },
        }),
      };
      return query;
    },
  };
  const run = () => runPrayerReminderScheduler(db as unknown as SupabaseClient, {
    subject: "mailto:test@example.test", publicKey: "public", privateKey: "private",
  });
  return { run, claims, current };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-10T16:57:00+07:00"));
  mocks.fetchSchedule.mockReset().mockResolvedValue({ jadwal: [day] });
  mocks.sendNotification.mockReset().mockResolvedValue({ statusCode: 201 });
});
afterEach(() => vi.useRealTimers());

describe("Cron prayer delivery", () => {
  it("claims once across concurrent and sequential ticks", async () => {
    const { run, claims } = mockDb();
    await Promise.all([run(), run()]);
    vi.setSystemTime(new Date("2026-12-10T17:02:00+07:00"));
    await run();
    expect(mocks.sendNotification).toHaveBeenCalledTimes(1);
    expect(claims.size).toBe(1);
  });

  it("retries an explicit temporary rejection only before expiry", async () => {
    const { run } = mockDb();
    mocks.sendNotification.mockRejectedValueOnce({ statusCode: 429 });
    expect(await run()).toEqual({ sent: 0, errors: 1 });
    vi.setSystemTime(new Date("2026-12-10T17:54:00+07:00"));
    expect(await run()).toEqual({ sent: 1, errors: 0 });
    vi.setSystemTime(new Date("2026-12-10T17:55:00+07:00"));
    expect(await run()).toEqual({ sent: 0, errors: 0 });
    expect(mocks.sendNotification).toHaveBeenCalledTimes(2);
  });

  it("retains a claim when the provider response is ambiguous", async () => {
    const { run } = mockDb();
    mocks.sendNotification.mockRejectedValueOnce(new Error("Timed out"));
    await run();
    await run();
    expect(mocks.sendNotification).toHaveBeenCalledTimes(1);
  });

  it("removes an expired subscription", async () => {
    const { run, claims } = mockDb();
    mocks.sendNotification.mockRejectedValueOnce({ statusCode: 410 });
    await run();
    await run();
    expect(mocks.sendNotification).toHaveBeenCalledTimes(1);
    expect(claims.size).toBe(0);
  });

  it("does not deliver an old location after a concurrent save", async () => {
    const { run, claims, current } = mockDb();
    current.kabkota = "Kota Jakarta Selatan";
    await run();
    expect(mocks.sendNotification).not.toHaveBeenCalled();
    expect(claims.size).toBe(0);
  });

  it("fails closed when the schedule provider is temporarily unavailable", async () => {
    const { run, claims } = mockDb();
    mocks.fetchSchedule.mockRejectedValueOnce(new Error("Unavailable"));
    expect(await run()).toEqual({ sent: 0, errors: 1 });
    expect(claims.size).toBe(0);
    expect(mocks.sendNotification).not.toHaveBeenCalled();
    expect(await run()).toEqual({ sent: 1, errors: 0 });
  });
});
