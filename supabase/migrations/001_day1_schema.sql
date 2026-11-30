-- Sobat Quran - Day 1 Database Schema & RLS Policies
-- Jalankan migration ini di Supabase SQL Editor (atau via Supabase CLI)

-- 1. Extensions
create extension if not exists pgcrypto;

-- 2. Helper function untuk updated_at otomatis
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 3. Tabel profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  username text unique,
  avatar_id text not null default 'avatar-1',
  role text not null default 'member' check (role in ('member', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger on_profiles_updated
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Cegah pengguna biasa mengubah role mereka sendiri
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if current_setting('request.jwt.claim.role', true) is distinct from 'service_role' then
      raise exception 'Role cannot be changed by user';
    end if;
  end if;
  return new;
end;
$$;

create trigger on_profiles_prevent_role_change
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- Buat profil otomatis saat user baru mendaftar
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_id, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'avatar_id', 'avatar-1'),
    'member'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. Tabel bookmarks
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  surah_number integer not null check (surah_number between 1 and 114),
  surah_name text not null,
  ayah_number integer not null check (ayah_number >= 1),
  ayah_text text,
  created_at timestamptz not null default now(),
  unique (user_id, surah_number, ayah_number)
);

create index if not exists idx_bookmarks_user_created
  on public.bookmarks (user_id, created_at desc);

-- 5. Tabel reading_progress
create table if not exists public.reading_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  surah_number integer not null check (surah_number between 1 and 114),
  surah_name text not null,
  ayah_number integer not null check (ayah_number >= 1),
  updated_at timestamptz not null default now()
);

create trigger on_reading_progress_updated
  before update on public.reading_progress
  for each row execute function public.handle_updated_at();

-- 6. Tabel prayer_preferences
create table if not exists public.prayer_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  provinsi text not null default 'DKI Jakarta',
  kabkota text not null default 'Kota Jakarta',
  reminder_minutes integer not null default 60 check (reminder_minutes between 5 and 180),
  updated_at timestamptz not null default now()
);

create trigger on_prayer_preferences_updated
  before update on public.prayer_preferences
  for each row execute function public.handle_updated_at();

-- 7. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.bookmarks enable row level security;
alter table public.reading_progress enable row level security;
alter table public.prayer_preferences enable row level security;

-- Policies: profiles
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id and role = 'member');

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Policies: bookmarks
create policy "Users can view own bookmarks"
  on public.bookmarks for select
  using (auth.uid() = user_id);

create policy "Users can insert own bookmarks"
  on public.bookmarks for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own bookmarks"
  on public.bookmarks for delete
  using (auth.uid() = user_id);

-- Policies: reading_progress
create policy "Users can view own reading progress"
  on public.reading_progress for select
  using (auth.uid() = user_id);

create policy "Users can upsert own reading progress"
  on public.reading_progress for insert
  with check (auth.uid() = user_id);

create policy "Users can update own reading progress"
  on public.reading_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Policies: prayer_preferences
create policy "Users can view own prayer preferences"
  on public.prayer_preferences for select
  using (auth.uid() = user_id);

create policy "Users can insert own prayer preferences"
  on public.prayer_preferences for insert
  with check (auth.uid() = user_id);

create policy "Users can update own prayer preferences"
  on public.prayer_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
