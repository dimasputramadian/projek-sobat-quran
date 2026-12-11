import webPush from "web-push";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ user: true, registered: true, deleted: false }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: async () => ({
    data: { user: state.user ? { id: "user" } : null }, error: null,
  }) } }),
}));
vi.mock("@/lib/supabase/quran-reminders", () => ({
  createQuranReminderClient: () => ({ from: () => ({
    select: () => ({ match: () => ({ maybeSingle: async () => ({
      data: state.registered ? { id: "device" } : null, error: null,
    }) }) }),
    delete: () => ({ match: async () => { state.deleted = true; return { error: null }; } }),
  }) }),
}));
import { POST } from "./route";

const subscription = {
  endpoint: "https://fcm.googleapis.com/fcm/send/example",
  keys: { p256dh: "A".repeat(87), auth: "B".repeat(22) },
};
const request = (origin = "https://example.test") => new Request("https://example.test/api/quran-reminder/test", {
  method: "POST", headers: { origin }, body: JSON.stringify(subscription),
});

beforeEach(() => {
  state.user = true;
  state.registered = true;
  state.deleted = false;
  vi.stubEnv("NEXT_PUBLIC_QURAN_VAPID_PUBLIC_KEY", "public");
  vi.stubEnv("QURAN_VAPID_PRIVATE_KEY", "private");
  vi.stubEnv("QURAN_VAPID_SUBJECT", "mailto:test@example.com");
  vi.restoreAllMocks();
});

describe("test push to current browser", () => {
  it("rejects a missing login or cross-origin request", async () => {
    state.user = false;
    expect((await POST(request())).status).toBe(401);
    state.user = true;
    expect((await POST(request("https://other.test"))).status).toBe(403);
  });

  it("requires an exact registered subscription", async () => {
    state.registered = false;
    expect((await POST(request())).status).toBe(404);
  });

  it("sends a test without modifying the schedule and removes a confirmed expired row", async () => {
    const send = vi.spyOn(webPush, "sendNotification").mockResolvedValueOnce({ statusCode: 201, body: "", headers: {} })
      .mockRejectedValueOnce({ statusCode: 410 });
    expect((await POST(request())).status).toBe(200);
    expect(JSON.parse(String(send.mock.calls[0]?.[1])).test).toBe(true);
    expect((await POST(request())).status).toBe(410);
    expect(state.deleted).toBe(true);
  });
});
