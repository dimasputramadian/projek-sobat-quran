/* Sobat Quran service worker.
 *
 * Tujuan PWA: aset publik cepat + offline fallback. SENGAJA tidak menyimpan
 * halaman private, sesi, API pribadi, atau audio besar. `/api/*` (termasuk
 * data user) selalu network. Konten Al-Qur'an publik di-cache oleh Next
 * server-side; SW ini hanya cache aset statis + shell.
 */

const VERSION = "v1";
const STATIC_CACHE = `sq-static-${VERSION}`;
const PAGE_CACHE = `sq-pages-${VERSION}`;
const OFFLINE_URL = "/offline.html";

const PRECACHE = [
  OFFLINE_URL,
  "/manifest.json",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/maskable-512x512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !key.endsWith(VERSION))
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

// Jangan sentuh API/data pribadi/auth/audio. Selalu network untuk ini.
function isNetworkOnly(url) {
  return (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/auth/") ||
    url.pathname.startsWith("/_next/data/") ||
    /\.mp3$/i.test(url.pathname)
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (!isSameOrigin(url)) return; // audio CDN equran.id, dll: lewati
  if (isNetworkOnly(url)) return;

  // Navigasi halaman: network-first, fallback ke cache, lalu offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Hanya cache halaman publik non-auth; jangan cache private.
          if (
            response.ok &&
            !url.pathname.startsWith("/settings") &&
            !url.pathname.startsWith("/login") &&
            !url.pathname.startsWith("/register") &&
            !url.pathname.startsWith("/forgot-password") &&
            !url.pathname.startsWith("/reset-password") &&
            !url.pathname.startsWith("/dashboard")
          ) {
            const copy = response.clone();
            caches.open(PAGE_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const offline = await caches.match(OFFLINE_URL);
          return offline || Response.error();
        })
    );
    return;
  }

  // Aset statis: cache-first, update di background (stale-while-revalidate).
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(STATIC_CACHE).then((cache) =>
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
