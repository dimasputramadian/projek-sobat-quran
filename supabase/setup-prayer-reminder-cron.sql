-- Jalankan di SQL Editor produksi setelah Supabase Cron dan secret Vault siap.
create extension if not exists http with schema extensions;

select cron.schedule(
  'sobatquran-prayer-reminders',
  '*/5 * * * *',
  $job$
    do $run$
    declare
      origin text;
      secret text;
      response_status integer;
    begin
      select decrypted_secret into strict origin
      from vault.decrypted_secrets where name = 'sobatquran_prayer_cron_origin';

      select decrypted_secret into strict secret
      from vault.decrypted_secrets where name = 'sobatquran_prayer_cron_secret';

      if origin is null or origin !~ '^https://[a-zA-Z0-9.-]+/?$'
        or secret is null or btrim(secret) = '' then
        raise exception 'Origin HTTPS atau secret cron pengingat belum valid';
      end if;

      perform set_config('http.curlopt_timeout_ms', '65000', true);
      select status into response_status
      from extensions.http((
        'GET',
        rtrim(origin, '/') || '/api/cron/prayer-reminders',
        array[extensions.http_header('Authorization', 'Bearer ' || secret)],
        null,
        null
      )::extensions.http_request);

      if response_status is distinct from 200 then
        raise exception 'Endpoint cron pengingat mengembalikan HTTP %', response_status;
      end if;
    end;
    $run$;
  $job$
);
