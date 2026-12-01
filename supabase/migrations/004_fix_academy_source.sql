begin;

alter table public.academy_lessons
drop constraint if exists academy_lessons_published_requires_source;

alter table public.academy_lessons
add constraint academy_lessons_published_requires_source
check (
  status <> 'published'
  or (
    source is not null
    and length(btrim(source)) >= 8
    and source !~* '(
      placeholder
      |todo
      |tbd
      |dummy
      |lorem ipsum
      |lorem
      |example\.com
      |source-hadith
      |https?://example\.
      |\.{3}
      |xxx
      |sumber\s*\?
      |(^|[^a-z])n/?a([^a-z]|$)
    )'
  )
);

commit;