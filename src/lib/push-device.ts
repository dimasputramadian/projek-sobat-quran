export function supportsPrayerPush() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export async function getPushRegistration() {
  if (!supportsPrayerPush()) return undefined;
  return navigator.serviceWorker.getRegistration("/");
}

export function registerServiceWorker() {
  const script = process.env.NODE_ENV === "development" ? "/sw.js?push-only=1" : "/sw.js";
  return navigator.serviceWorker.register(script, { scope: "/" });
}

async function getActivePushRegistration() {
  const workers = navigator.serviceWorker;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      registerServiceWorker().then((registration) => registration.active ? registration : workers.ready),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error("Service worker activation timed out")), 8000);
      }),
    ]);
  } catch {
    throw new Error("Layanan notifikasi belum siap. Muat ulang halaman lalu coba lagi.");
  } finally {
    clearTimeout(timeout);
  }
}

async function updateSubscription(method: "PUT" | "DELETE", data: unknown) {
  const response = await fetch("/api/push-subscriptions", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return response;
}

export async function enablePrayerPush(publicKey: string) {
  const registration = await getActivePushRegistration();
  const existing = await registration.pushManager.getSubscription();
  const key = Uint8Array.from(atob(publicKey.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));
  const existingKey = existing?.options.applicationServerKey;
  const keyChanged = existingKey && (
    existingKey.byteLength !== key.byteLength ||
    !new Uint8Array(existingKey).every((byte, index) => byte === key[index])
  );
  if (keyChanged) await disablePrayerPush();
  const subscribe = () => registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key,
  });
  const subscription = (keyChanged ? null : existing) ?? await subscribe();
  let saved = await updateSubscription("PUT", subscription.toJSON());
  if (saved.ok) return;
  // A browser profile can retain a subscription from a previous account.
  if (saved.status === 409 && await subscription.unsubscribe()) {
    const replacement = await subscribe();
    saved = await updateSubscription("PUT", replacement.toJSON());
    if (saved.ok) return;
  }
  if (saved.status === 401) throw new Error("Masuk kembali untuk mengaktifkan notifikasi.");
  if (saved.status === 503) throw new Error("Server belum bisa menyimpan perangkat untuk notifikasi. Coba lagi nanti.");
  throw new Error("Gagal mengaktifkan pengingat di perangkat ini.");
}

export async function disablePrayerPush() {
  const registration = await getPushRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  try {
    const response = await updateSubscription("DELETE", subscription.endpoint);
    if (!response.ok) throw new Error("Gagal menghapus langganan pengingat.");
  } catch (error) {
    // Browser unsubscribe also invalidates delivery if the API is unreachable.
    if (!await subscription.unsubscribe()) throw error;
    return;
  }
  await subscription.unsubscribe();
}
