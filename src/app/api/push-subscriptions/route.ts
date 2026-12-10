import { createClient } from "@/lib/supabase/server";
import { pushEndpointSchema, pushSubscriptionSchema } from "@/lib/push-subscriptions";

async function getContext() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  return user ? { supabase, user } : null;
}

export async function PUT(request: Request) {
  const ctx = await getContext();
  if (!ctx) return new Response(null, { status: 401 });
  const parsed = pushSubscriptionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const { endpoint, keys } = parsed.data;
  const { error } = await ctx.supabase.from("push_subscriptions").insert({
    user_id: ctx.user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth,
  });
  if (!error) return new Response(null, { status: 204 });
  if (error.code === "23505") {
    const { data } = await ctx.supabase.from("push_subscriptions").select("id")
      .eq("user_id", ctx.user.id).eq("endpoint", endpoint)
      .eq("p256dh", keys.p256dh).eq("auth", keys.auth).maybeSingle();
    return new Response(null, { status: data ? 204 : 409 });
  }
  return new Response(null, { status: 503 });
}

export async function DELETE(request: Request) {
  const ctx = await getContext();
  if (!ctx) return new Response(null, { status: 401 });
  const parsed = pushEndpointSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const { error } = await ctx.supabase.from("push_subscriptions").delete()
    .eq("user_id", ctx.user.id).eq("endpoint", parsed.data);
  return new Response(null, { status: error ? 503 : 204 });
}
