alter table public.quran_reminder_devices
  add column first_reminder_minute smallint not null default 540,
  add column second_reminder_minute smallint not null default 1200,
  add column second_last_attempted_on date,
  add constraint quran_reminder_schedule_check check (
    first_reminder_minute >= 0
    and second_reminder_minute < 1440
    and first_reminder_minute < second_reminder_minute
    and first_reminder_minute % 5 = 0
    and second_reminder_minute % 5 = 0
  );

create index quran_reminder_first_minute_idx
  on public.quran_reminder_devices (first_reminder_minute);

create index quran_reminder_second_minute_idx
  on public.quran_reminder_devices (second_reminder_minute);
