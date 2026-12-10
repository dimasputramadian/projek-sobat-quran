/* Sobat Quran service worker.
 *
 * Tujuan:
 * - cache aset statis
 * - offline fallback
 * - tidak menyimpan halaman private / admin / auth / API
 */

const VERSION = "v2";
const PUSH_ONLY = new URL(self.location.href).searchParams.has("push-only");

const STATIC_CACHE = `sq-static-${VERSION}`;
const PAGE_CACHE = `sq-pages-${VERSION}`;
const OFFLINE_URL = "/offline.html";

const PRECACHE = [
  OFFLINE_URL,
  "/manifest.json",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  if (PUSH_ONLY) {
    event.waitUntil(self.skipWaiting());
    return;
  }
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  if (PUSH_ONLY) {
    event.waitUntil(self.clients.claim());
    return;
  }
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key !== STATIC_CACHE &&
                key !== PAGE_CACHE
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/fonts/") ||
    /\.(?:css|js|mjs|woff2?|ttf|otf|png|jpg|jpeg|svg|webp|ico|json)$/i.test(
      url.pathname
    )
  );
}

function isNetworkOnly(url) {
  return (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/auth/") ||
    url.pathname.startsWith("/admin") ||
    url.pathname.startsWith("/dashboard") ||
    url.pathname.startsWith("/settings") ||
    url.pathname.startsWith("/login") ||
    url.pathname.startsWith("/register") ||
    url.pathname.startsWith("/forgot-password") ||
    url.pathname.startsWith("/reset-password") ||
    url.pathname.startsWith("/_next/data/") ||
    /\.mp3$/i.test(url.pathname)
  );
}

function isPublicCacheablePage(url) {
  return (
    url.pathname === "/" ||
    url.pathname === "/quran" ||
    url.pathname.startsWith("/quran/") ||
    url.pathname === "/prayer"
  );
}

self.addEventListener("fetch", (event) => {
  if (PUSH_ONLY) return;
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  if (!isSameOrigin(url)) {
    return;
  }

  if (isNetworkOnly(url)) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (
            response.ok &&
            isPublicCacheablePage(url)
          ) {
            const copy = response.clone();

            caches
              .open(PAGE_CACHE)
              .then((cache) =>
                cache.put(request, copy)
              );
          }

          return response;
        })
        .catch(async () => {
          const cached =
            await caches.match(request);

          if (cached) {
            return cached;
          }

          const offline =
            await caches.match(OFFLINE_URL);

          return offline || Response.error();
        })
    );

    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();

              caches
                .open(STATIC_CACHE)
                .then((cache) =>
                  cache.put(request, copy)
                );
            }

            return response;
          })
          .catch(() => cached);

        return cached || network;
      })
    );
  }
});

self.addEventListener("push", (event) => {
  event.waitUntil(showPrayerReminder(event));
});

async function showPrayerReminder(event) {
  try {
    const payload = event.data?.json();
    if (payload?.type !== "prayer-reminder" || !(Date.now() < payload.expiresAt)) return;

    // Recheck the signed-in account, saved location and current schedule before
    // displaying anything that may have waited in the push provider's queue.
    const response = await fetch("/api/prayer-reminders/validate", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) return;
    const reminder = await response.json();
    if (!(Date.now() < reminder.expiresAt)) return;

    const tag = reminder.key;
    const displayed = await self.registration.getNotifications({ tag });
    if (displayed.length || !(Date.now() < reminder.expiresAt)) return;
    const windows = await self.clients.matchAll({ type: "window" });
    const visible = windows.find((client) => client.focused && client.visibilityState === "visible") ??
      windows.find((client) => client.visibilityState === "visible");
    if (!(Date.now() < reminder.expiresAt)) return;
    await self.registration.showNotification(reminder.title, {
      body: reminder.body,
      icon: "/icons/icon-192x192.png",
      tag,
      ...(visible ? { silent: true } : {}),
      data: { type: "prayer-reminder" },
    });
    if (visible && Date.now() < reminder.expiresAt) {
      const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(reminder.key));
      const audioKey = Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
      visible.postMessage({ type: "sobatquran:prayer-push", reminder: { ...reminder, key: audioKey } });
    }
  } catch {
    // Malformed pushes and unavailable schedules fail closed.
  }
}

self.addEventListener("notificationclick", (event) => {
  if (event.notification.data?.type !== "prayer-reminder") return;
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = windows.find((client) => new URL(client.url).pathname === "/prayer") ?? windows[0];
    if (existing) {
      try {
        await existing.focus();
        return;
      } catch {
        // The window may have closed during the click.
      }
    }
    await self.clients.openWindow("/prayer");
  })());
});
