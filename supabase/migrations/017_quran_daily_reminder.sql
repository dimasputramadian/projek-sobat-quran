create table public.quran_reminder_devices (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  last_attempted_on date
);

alter table public.quran_reminder_devices enable row level security;
revoke all on table public.quran_reminder_devices from public, anon, authenticated;
grant select, insert, update, delete on table public.quran_reminder_devices to service_role;
