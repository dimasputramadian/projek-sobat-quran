import { QURAN_REMINDER_TABLE, quranSubscriptionSchema } from "@/lib/quran-reminder";
import { createQuranReminderClient } from "@/lib/supabase/quran-reminders";

async function updateSubscription(request: Request, remove: boolean) {
  const parsed = quranSubscriptionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });

  const db = createQuranReminderClient();
  if (!db) return new Response(null, { status: 503 });

  const { endpoint, keys } = parsed.data;
  const devices = db.from(QURAN_REMINDER_TABLE);
  const { error } = remove
    ? await devices.delete().eq("endpoint", endpoint).eq("auth", keys.auth)
    : await devices.upsert({ endpoint, ...keys }, { onConflict: "endpoint", ignoreDuplicates: true });

  return new Response(null, { status: error ? 503 : 204 });
}

export function PUT(request: Request) {
  return updateSubscription(request, false);
}

export function DELETE(request: Request) {
  return updateSubscription(request, true);
}
