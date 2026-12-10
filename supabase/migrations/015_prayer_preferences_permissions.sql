-- The location upsert needs table grants in addition to the existing own-row policies.
alter table public.prayer_preferences enable row level security;
grant select, insert, update on table public.prayer_preferences to authenticated;

-- The reminder scheduler reads preferences when looking up registered devices.
grant select on table public.prayer_preferences to service_role;
