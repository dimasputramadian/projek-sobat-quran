import webPush from "web-push";
import { QURAN_REMINDER_TABLE, quranSubscriptionSchema } from "@/lib/quran-reminder";
import { createQuranReminderClient } from "@/lib/supabase/quran-reminders";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  // A browser request must come from this site and an authenticated session.
  if (request.headers.get("origin") !== new URL(request.url).origin) return new Response(null, { status: 403 });
  const auth = await createClient();
  if (!auth) return new Response(null, { status: 503 });
  const { data: { user }, error: authError } = await auth.auth.getUser();
  if (authError || !user) return new Response(null, { status: 401 });

  const parsed = quranSubscriptionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const db = createQuranReminderClient();
  const publicKey = process.env.NEXT_PUBLIC_QURAN_VAPID_PUBLIC_KEY;
  const privateKey = process.env.QURAN_VAPID_PRIVATE_KEY;
  const subject = process.env.QURAN_VAPID_SUBJECT;
  if (!db || !publicKey || !privateKey || !subject) return new Response(null, { status: 503 });

  const { endpoint, keys } = parsed.data;
  const credentials = { endpoint, ...keys };
  const { data: device, error } = await db.from(QURAN_REMINDER_TABLE)
    .select("id").match(credentials).maybeSingle();
  if (error) return new Response(null, { status: 503 });
  if (!device) return new Response(null, { status: 404 });

  try {
    const now = Date.now();
    const date = new Date(now + 7 * 60 * 60_000).toISOString().slice(0, 10);
    await webPush.sendNotification(parsed.data, JSON.stringify({
      type: "quran-daily-reminder", date, test: true, expiresAt: now + 60_000,
    }), { vapidDetails: { publicKey, privateKey, subject }, TTL: 60, timeout: 6000 });
    return Response.json({ accepted: true });
  } catch (pushError) {
    const status = typeof pushError === "object" && pushError && "statusCode" in pushError
      ? pushError.statusCode : undefined;
    if (status === 404 || status === 410) {
      const { error: deleteError } = await db.from(QURAN_REMINDER_TABLE).delete().match(credentials);
      if (deleteError) return new Response(null, { status: 503 });
      return new Response(null, { status: 410 });
    }
    return new Response(null, { status: 503 });
  }
}
