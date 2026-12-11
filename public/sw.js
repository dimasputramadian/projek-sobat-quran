/* Sobat Quran service worker.
 *
 * Tujuan:
 * - cache aset statis
 * - offline fallback
 * - tidak menyimpan halaman private / admin / auth / API
 */

const VERSION = "v3";
const DEV_MODE = new URL(self.location.href).searchParams.has("dev");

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
  if (DEV_MODE) {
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
  event.waitUntil(activateWorker());
});

async function activateWorker() {
  // Retire subscriptions left by older installs.
  const pushManager = self.registration.pushManager;
  if (pushManager) {
    await pushManager.getSubscription()
      .then((subscription) => subscription?.unsubscribe())
      .catch(() => undefined);
  }

  if (!DEV_MODE) {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => /^(sq-static-|sq-pages-)/.test(key) && key !== STATIC_CACHE && key !== PAGE_CACHE)
      .map((key) => caches.delete(key)));
  }
  await self.clients.claim();
}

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
  if (DEV_MODE) return;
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
