alter table public.prayer_preferences
  add column prayer_reminder_enabled boolean not null default false,
  add column dhuha_reminder_enabled boolean not null default false;

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.prayer_preferences(user_id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  unique (id, user_id)
);

create index push_subscriptions_user_idx on public.push_subscriptions(user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public, anon, authenticated;
grant select, insert, delete on public.push_subscriptions to authenticated;
grant select, insert, update, delete on public.push_subscriptions to service_role;

create policy "Read own push subscriptions" on public.push_subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Register own push subscriptions" on public.push_subscriptions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Delete own push subscriptions" on public.push_subscriptions
  for delete to authenticated using ((select auth.uid()) = user_id);

-- A committed claim is the dedupe record. Keep ambiguous outcomes claimed.
create table public.prayer_reminder_deliveries (
  user_id uuid not null,
  subscription_id uuid not null,
  prayer text not null check (prayer in ('subuh','dzuhur','ashar','maghrib','isya','dhuha')),
  prayer_date date not null,
  prayer_at timestamptz not null,
  reminder_type text not null check (reminder_type in ('1h','dhuha-start')),
  expires_at timestamptz not null,
  primary key (user_id, subscription_id, prayer, prayer_date, prayer_at, reminder_type),
  foreign key (subscription_id, user_id) references public.push_subscriptions(id, user_id) on delete cascade
);

create index prayer_reminder_deliveries_expiry_idx on public.prayer_reminder_deliveries(expires_at);
alter table public.prayer_reminder_deliveries enable row level security;
revoke all on public.prayer_reminder_deliveries from public, anon, authenticated;
grant select, insert, delete on public.prayer_reminder_deliveries to service_role;
