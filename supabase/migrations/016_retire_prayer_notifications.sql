-- Stop the old job if it was installed in this database.
do $$
begin
  if to_regclass('cron.job') is not null then
    execute 'select cron.unschedule(jobid)
      from cron.job where jobname = $1'
      using 'sobatquran-prayer-reminders';
  end if;
end;
$$;

-- Retain migration history and restrict access to inactive subscriptions.
revoke select, insert, delete on public.push_subscriptions from authenticated;
