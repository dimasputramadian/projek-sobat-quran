import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  row: { first_reminder_minute: 540, second_reminder_minute: 1200,
    last_attempted_on: "2026-12-12", second_last_attempted_on: "2026-12-12" } as Record<string, number | string | null>,
}));
vi.mock("@/lib/supabase/quran-reminders", () => ({
  createQuranReminderClient: () => ({
    from: () => ({
      select: () => ({ match: () => ({ maybeSingle: async () => ({ data: { ...state.row }, error: null }) }) }),
      update: (changes: Record<string, number | null>) => {
        const query = {
          match: () => query,
          eq: () => query,
          select: () => ({ maybeSingle: async () => {
            Object.assign(state.row, changes);
            return { data: { ...state.row }, error: null };
          } }),
        };
        return query;
      },
    }),
  }),
}));
import { PATCH } from "./route";

const subscription = {
  endpoint: "https://fcm.googleapis.com/fcm/send/example",
  keys: { p256dh: "A".repeat(87), auth: "B".repeat(22) },
};

beforeEach(() => {
  state.row = { first_reminder_minute: 540, second_reminder_minute: 1200,
    last_attempted_on: "2026-12-12", second_last_attempted_on: "2026-12-12" };
});

describe("changing the device schedule", () => {
  it("clears only the changed slot's old date claim", async () => {
    const response = await PATCH(new Request("https://example.test/api/quran-reminder/subscription", {
      method: "PATCH", body: JSON.stringify({ ...subscription, times: [545, 1200] }),
    }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ times: [545, 1200] });
    expect(state.row.last_attempted_on).toBeNull();
    expect(state.row.second_last_attempted_on).toBe("2026-12-12");
  });

  it("keeps dedupe when the schedule has not changed", async () => {
    const response = await PATCH(new Request("https://example.test/api/quran-reminder/subscription", {
      method: "PATCH", body: JSON.stringify({ ...subscription, times: [540, 1200] }),
    }));
    expect(response.status).toBe(200);
    expect(state.row.last_attempted_on).toBe("2026-12-12");
  });
});
