create table public.hadith_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null default 'hadithshare' check (provider = 'hadithshare'),
  hadith_id integer not null check (hadith_id > 0),
  hadith_slug text not null check (length(hadith_slug) between 1 and 200),
  created_at timestamptz not null default now(),
  unique (user_id, provider, hadith_id)
);
create index hadith_bookmarks_user_created_idx on public.hadith_bookmarks (user_id, created_at desc);
alter table public.hadith_bookmarks enable row level security;
create policy "Users can view own hadith bookmarks" on public.hadith_bookmarks for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert own hadith bookmarks" on public.hadith_bookmarks for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can delete own hadith bookmarks" on public.hadith_bookmarks for delete to authenticated using (auth.uid() = user_id);
