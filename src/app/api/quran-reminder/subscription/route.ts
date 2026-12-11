import { QURAN_REMINDER_TABLE, quranReminderTimesSchema, quranSubscriptionSchema } from "@/lib/quran-reminder";
import { createQuranReminderClient } from "@/lib/supabase/quran-reminders";

const subscriptionWithTimes = quranSubscriptionSchema.extend({ times: quranReminderTimesSchema.optional() });

async function updateSubscription(request: Request, method: "PUT" | "POST" | "PATCH" | "DELETE") {
  const parsed = subscriptionWithTimes.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const { endpoint, keys, times } = parsed.data;
  if (method === "PATCH" && !times) return new Response(null, { status: 400 });

  const db = createQuranReminderClient();
  if (!db) return new Response(null, { status: 503 });

  const credentials = { endpoint, ...keys };
  const devices = db.from(QURAN_REMINDER_TABLE);

  if (method === "DELETE") {
    const { error } = await devices.delete().match(credentials);
    return new Response(null, { status: error ? 503 : 204 });
  }

  if (method === "PUT" || method === "POST") {
    const { error } = await devices.upsert(credentials, { onConflict: "endpoint", ignoreDuplicates: true });
    if (error || method === "PUT") return new Response(null, { status: error ? 503 : 204 });
  }

  const columns = "first_reminder_minute,second_reminder_minute";
  const { data, error } = method === "PATCH" && times
    ? await devices.update({ first_reminder_minute: times[0], second_reminder_minute: times[1] })
      .match(credentials).select(columns).maybeSingle()
    : await devices.select(columns).match(credentials).maybeSingle();
  if (error) return new Response(null, { status: 503 });
  if (!data) return new Response(null, { status: 404 });
  return Response.json({ times: [data.first_reminder_minute, data.second_reminder_minute] });
}

export function PUT(request: Request) {
  return updateSubscription(request, "PUT");
}

export function POST(request: Request) {
  return updateSubscription(request, "POST");
}

export function PATCH(request: Request) {
  return updateSubscription(request, "PATCH");
}

export function DELETE(request: Request) {
  return updateSubscription(request, "DELETE");
}
