import { webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

const source = readFileSync("public/sw.js", "utf8");
const now = Date.parse("2026-12-10T09:57:00Z");
const reminder = {
  type: "prayer-reminder",
  key: "some-occurrence",
  prayer: "maghrib",
  title: "Magrib 1 jam lagi",
  body: "Salat Magrib akan tiba dalam 1 jam. Yuk mulai bersiap.",
  expiresAt: now + 30_000,
};

function worker(windows: object[] = [], valid = true, script = "/sw.js") {
  const listeners = new Map<string, (event: object) => void>();
  const openWindow = vi.fn();
  const display = vi.fn();
  const existing = vi.fn().mockResolvedValue([]);
  const fetch = vi.fn().mockResolvedValue({ ok: valid, json: async () => reminder });
  const claim = vi.fn();
  const skipWaiting = vi.fn();
  const caches = { open: vi.fn(), keys: vi.fn() };
  vm.runInNewContext(source, {
    self: {
      location: new URL(script, "https://example.test"),
      addEventListener: (type: string, listener: (event: object) => void) => listeners.set(type, listener),
      clients: { matchAll: async () => windows, openWindow, claim },
      registration: { showNotification: display, getNotifications: existing },
      skipWaiting,
    },
    caches, fetch, URL, TextEncoder, crypto: webcrypto, Date: { now: () => now },
  });

  async function dispatch(type: string, event: object) {
    let result: Promise<void> | undefined;
    listeners.get(type)?.({ ...event, waitUntil: (task: Promise<void>) => { result = task; } });
    await result;
  }
  return {
    openWindow, display, existing, fetch, dispatch, caches, claim, skipWaiting,
    push: (value = reminder) => dispatch("push", { data: { json: () => value } }),
    click: () => dispatch("notificationclick", {
      notification: { data: { type: "prayer-reminder" }, close: vi.fn() },
    }),
  };
}

describe("prayer service worker", () => {
  it("handles push without caching or intercepting requests in development mode", async () => {
    const sw = worker([], true, "/sw.js?push-only=1");
    const respondWith = vi.fn();
    await sw.dispatch("install", {});
    await sw.dispatch("activate", {});
    await sw.dispatch("fetch", {
      request: { method: "GET", url: "https://example.test/_next/static/app.js" },
      respondWith,
    });
    await sw.push();

    expect(sw.skipWaiting).toHaveBeenCalledOnce();
    expect(sw.claim).toHaveBeenCalledOnce();
    expect(sw.caches.open).not.toHaveBeenCalled();
    expect(sw.caches.keys).not.toHaveBeenCalled();
    expect(respondWith).not.toHaveBeenCalled();
    expect(sw.display).toHaveBeenCalledOnce();
  });

  it("shows a silent notification and sends the sound event to one visible tab", async () => {
    const other = { visibilityState: "visible", postMessage: vi.fn() };
    const focused = { focused: true, visibilityState: "visible", postMessage: vi.fn() };
    const sw = worker([other, focused]);
    await sw.push();
    expect(sw.display).toHaveBeenCalledWith(reminder.title, expect.objectContaining({ silent: true }));
    expect(focused.postMessage).toHaveBeenCalledTimes(1);
    expect(other.postMessage).not.toHaveBeenCalled();
    sw.existing.mockResolvedValueOnce([{}]);
    await sw.push();
    expect(focused.postMessage).toHaveBeenCalledTimes(1);
  });

  it("uses normal Web Push for hidden windows and closed apps", async () => {
    const hidden = { visibilityState: "hidden", postMessage: vi.fn() };
    for (const windows of [[hidden], []]) {
      const sw = worker(windows);
      await sw.push();
      expect(sw.display).toHaveBeenCalledTimes(1);
      expect(sw.display.mock.calls[0][1]).not.toHaveProperty("silent");
    }
    expect(hidden.postMessage).not.toHaveBeenCalled();
  });

  it("skips stale, logged-out and expired events", async () => {
    const stale = worker([], false);
    await stale.push();
    expect(stale.fetch).toHaveBeenCalledTimes(1);
    expect(stale.display).not.toHaveBeenCalled();
    const expired = worker();
    await expired.push({ ...reminder, expiresAt: now });
    expect(expired.fetch).not.toHaveBeenCalled();
    expect(expired.display).not.toHaveBeenCalled();
  });

  it("focuses an existing window or opens the prayer page", async () => {
    const focus = vi.fn();
    const visible = worker([{ url: "https://example.test/settings", focus }]);
    await visible.click();
    expect(focus).toHaveBeenCalledTimes(1);
    expect(visible.openWindow).not.toHaveBeenCalled();
    const closed = worker();
    await closed.click();
    expect(closed.openWindow).toHaveBeenCalledWith("/prayer");
  });
});
