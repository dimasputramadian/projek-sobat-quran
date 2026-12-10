export function supportsPrayerPush() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export async function getPushRegistration() {
  if (!supportsPrayerPush()) return undefined;
  return navigator.serviceWorker.getRegistration("/");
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
  const registration = await getPushRegistration();
  if (!registration?.active) throw new Error("Muat ulang halaman sebelum mengaktifkan notifikasi.");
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
  const saved = await updateSubscription("PUT", subscription.toJSON());
  if (saved.ok) return;
  // A browser profile can retain a subscription from a previous account.
  if (saved.status === 409 && await subscription.unsubscribe()) {
    const replacement = await subscribe();
    if ((await updateSubscription("PUT", replacement.toJSON())).ok) return;
  }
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
