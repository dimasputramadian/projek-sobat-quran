-- ============================================================================
-- Sobat Quran — Day 2 Quran Academy Schema Migration (ADDITIVE)
-- ============================================================================
-- Target PostgreSQL roles on Supabase: ONLY `anon` and `authenticated`.
-- There is NO `admin` / `member` PostgreSQL role. Application authorization
-- uses `public.profiles.role` ('member' | 'admin') checked inside RLS policies
-- via `public.is_admin()`, evaluated for `auth.uid()`.
--
-- Security model:
--   * RLS enabled on every new table; least-privilege policies; explicit GRANTs.
--   * Published content only for `anon`/`authenticated`; drafts only for admins.
--   * Quiz answer key `quiz_options.is_correct` is NOT granted to
--     `anon`/`authenticated`; scoring happens in SECURITY DEFINER functions.
--   * No client (member/admin via PostgREST) may insert/update/delete
--     progress, XP ledger, streaks, achievements, level unlock, or quiz score.
--     All sensitive mutations go through SECURITY DEFINER RPC functions that
--     run in a single transaction, verify `auth.uid()`, and are idempotent.
--   * NOTHING in Day 1 is dropped, renamed, or modified. This migration is
--     purely additive. Run once, in a controlled Supabase SQL Editor session.
-- ============================================================================

-- 1. Extensions ---------------------------------------------------------------
create extension if not exists pgcrypto;

-- 2. Helper: updated_at trigger (reuse Day-1 helper if present; do not alter it)
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 3. Helpers: application role from public.profiles.role ----------------------
-- Application role is NOT a PostgreSQL role. Guest = not authenticated.
create or replace function public.app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.role from public.profiles p where p.id = auth.uid()),
    case when auth.uid() is null then 'guest' else 'member' end
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.app_role() = 'admin';
$$;

revoke all on function public.app_role() from public;
revoke all on function public.is_admin() from public;
grant execute on function public.app_role() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ============================================================================
-- CONTENT TABLES (16 Academy tables total; admin-managed, member-readable)
-- ============================================================================

-- 1/16 academy_levels ---------------------------------------------------------
create table if not exists public.academy_levels (
  id uuid primary key default gen_random_uuid(),
  position integer not null unique check (position >= 1),
  title text not null check (length(btrim(title)) > 0),
  description text not null default '',
  passing_score integer not null default 80 check (passing_score between 80 and 100),
  status text not null default 'draft' check (status in ('draft', 'in_review', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2/16 teachers ---------------------------------------------------------------
create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0),
  attribution text,
  review_credentials text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3/16 academy_lessons --------------------------------------------------------
create table if not exists public.academy_lessons (
  id uuid primary key default gen_random_uuid(),
  level_id uuid not null references public.academy_levels(id) on delete cascade,
  position integer not null check (position >= 1),
  title text not null default '',
  required boolean not null default true,
  content text not null check (length(btrim(content)) > 0),
  source text,
  teacher_id uuid references public.teachers(id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'in_review', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (level_id, position),
  -- Published materi must have a real, non-placeholder, traceable source.
  constraint academy_lessons_published_requires_source check (
    status <> 'published'
    or (
      source is not null
      and length(btrim(source)) >= 8
      and source !~* '(placeholder|todo|tbd|n/?a|dummy|lorem ipsum|lorem|example\.com|source-hadith|https?://example\.|\.\.\.|xxx|sumber\s*\?)'
    )
  )
);

-- 4/16 quizzes ----------------------------------------------------------------
create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  level_id uuid not null references public.academy_levels(id) on delete cascade,
  title text not null default '',
  version integer not null default 1 check (version >= 1),
  passing_score integer not null default 80 check (passing_score between 80 and 100),
  status text not null default 'draft' check (status in ('draft', 'in_review', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (level_id, version)
);

-- 5/16 quiz_questions ---------------------------------------------------------
create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  position integer not null check (position >= 1),
  prompt text not null check (length(btrim(prompt)) > 0),
  explanation text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (quiz_id, position)
);

-- 6/16 quiz_options -----------------------------------------------------------
create table if not exists public.quiz_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.quiz_questions(id) on delete cascade,
  option_text text not null check (length(btrim(option_text)) > 0),
  is_correct boolean not null default false, -- SECRET KEY: not granted to anon/authenticated
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- PER-USER TABLES (RLS own-row; NO client writes; server/definer-only mutation)
-- ============================================================================

-- 7/16 user_academy_lesson_progress -------------------------------------------
create table if not exists public.user_academy_lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.academy_lessons(id) on delete cascade,
  completed_at timestamptz not null default now(),
  unique (user_id, lesson_id)
);

-- 8/16 quiz_attempts ----------------------------------------------------------
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  quiz_version integer not null default 1 check (quiz_version >= 1),
  score integer check (score is null or score between 0 and 100), -- server-set only
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  constraint quiz_attempts_score_requires_completed check (
    (status = 'completed' and score is not null) or (status = 'in_progress' and score is null)
  ),
  constraint quiz_attempts_submitted_at_requires_completed check (
    (status = 'completed' and submitted_at is not null) or (status = 'in_progress' and submitted_at is null)
  )
);

-- 9/16 quiz_attempt_answers ---------------------------------------------------
create table if not exists public.quiz_attempt_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.quiz_attempts(id) on delete cascade,
  question_id uuid not null references public.quiz_questions(id) on delete cascade,
  selected_option_id uuid references public.quiz_options(id) on delete set null,
  snapshot_json jsonb not null default '{}'::jsonb, -- question/option snapshot + is_correct result
  created_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);

-- 10/16 user_level_progress ---------------------------------------------------
create table if not exists public.user_level_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  level_id uuid not null references public.academy_levels(id) on delete cascade,
  unlocked_at timestamptz,
  completed_at timestamptz,
  unique (user_id, level_id),
  constraint user_level_progress_completed_requires_unlocked check (
    completed_at is null or unlocked_at is not null
  )
);

-- 11/16 xp_transactions -------------------------------------------------------
create table if not exists public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_key text not null check (length(btrim(event_key)) > 0),
  amount integer not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (user_id, event_key) -- REQUIRED: idempotent reward ledger
);

-- 12/16 user_streaks ----------------------------------------------------------
create table if not exists public.user_streaks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  last_activity_date date,
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  timezone text not null default 'Asia/Jakarta',
  constraint user_streaks_longest_gte_current check (longest_streak >= current_streak)
);

-- 13/16 achievements ----------------------------------------------------------
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (length(btrim(code)) > 0),
  title text not null check (length(btrim(title)) > 0),
  rule text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 14/16 user_achievements -----------------------------------------------------
create table if not exists public.user_achievements (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id uuid not null references public.achievements(id) on delete cascade,
  earned_at timestamptz not null default now(),
  unique (user_id, achievement_id)
);

-- 15/16 daily_challenges ------------------------------------------------------
create table if not exists public.daily_challenges (
  id uuid primary key default gen_random_uuid(),
  date date not null unique,
  rule text not null default '',
  reward integer not null default 15 check (reward >= 0),
  status text not null default 'active' check (status in ('active', 'archived', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 16/16 user_daily_challenges -------------------------------------------------
create table if not exists public.user_daily_challenges (
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_id uuid not null references public.daily_challenges(id) on delete cascade,
  challenge_date date not null,
  completed_at timestamptz not null default now(),
  unique (user_id, challenge_id, challenge_date)
);

-- (teachers table is created before academy_lessons; FK ordering is safe.)

-- ============================================================================
-- updated_at triggers
-- ============================================================================
drop trigger if exists on_academy_levels_updated on public.academy_levels;
create trigger on_academy_levels_updated before update on public.academy_levels
  for each row execute function public.handle_updated_at();

drop trigger if exists on_academy_lessons_updated on public.academy_lessons;
create trigger on_academy_lessons_updated before update on public.academy_lessons
  for each row execute function public.handle_updated_at();

drop trigger if exists on_teachers_updated on public.teachers;
create trigger on_teachers_updated before update on public.teachers
  for each row execute function public.handle_updated_at();

drop trigger if exists on_quizzes_updated on public.quizzes;
create trigger on_quizzes_updated before update on public.quizzes
  for each row execute function public.handle_updated_at();

drop trigger if exists on_quiz_questions_updated on public.quiz_questions;
create trigger on_quiz_questions_updated before update on public.quiz_questions
  for each row execute function public.handle_updated_at();

drop trigger if exists on_quiz_options_updated on public.quiz_options;
create trigger on_quiz_options_updated before update on public.quiz_options
  for each row execute function public.handle_updated_at();

drop trigger if exists on_achievements_updated on public.achievements;
create trigger on_achievements_updated before update on public.achievements
  for each row execute function public.handle_updated_at();

drop trigger if exists on_daily_challenges_updated on public.daily_challenges;
create trigger on_daily_challenges_updated before update on public.daily_challenges
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- INDEXES (FKs, user_id, activity time, publish status, ordering)
-- ============================================================================
create index if not exists idx_academy_levels_status_position
  on public.academy_levels (status, position);
create index if not exists idx_academy_lessons_level_position
  on public.academy_lessons (level_id, position);
create index if not exists idx_academy_lessons_level_required_status
  on public.academy_lessons (level_id, required, status);
create index if not exists idx_academy_lessons_status on public.academy_lessons (status);
create index if not exists idx_academy_lessons_teacher_id on public.academy_lessons (teacher_id);
create index if not exists idx_quizzes_level_status on public.quizzes (level_id, status);
create index if not exists idx_quiz_questions_quiz_position on public.quiz_questions (quiz_id, position);
create index if not exists idx_quiz_options_question on public.quiz_options (question_id);

create index if not exists idx_user_academy_lesson_progress_user on public.user_academy_lesson_progress (user_id, lesson_id);
create index if not exists idx_user_academy_lesson_progress_lesson on public.user_academy_lesson_progress (lesson_id);
create index if not exists idx_user_academy_lesson_progress_completed on public.user_academy_lesson_progress (completed_at desc);

create index if not exists idx_quiz_attempts_user_started on public.quiz_attempts (user_id, started_at desc);
create index if not exists idx_quiz_attempts_quiz_started on public.quiz_attempts (quiz_id, started_at desc);
create index if not exists idx_quiz_attempts_user_quiz_status on public.quiz_attempts (user_id, quiz_id, status);
create index if not exists idx_quiz_attempts_submitted on public.quiz_attempts (submitted_at desc);

create index if not exists idx_quiz_attempt_answers_attempt on public.quiz_attempt_answers (attempt_id, question_id);
create index if not exists idx_quiz_attempt_answers_question on public.quiz_attempt_answers (question_id);
create index if not exists idx_quiz_attempt_answers_selected_option on public.quiz_attempt_answers (selected_option_id);

create index if not exists idx_user_level_progress_user on public.user_level_progress (user_id, level_id);
create index if not exists idx_user_level_progress_level on public.user_level_progress (level_id);
create index if not exists idx_user_level_progress_unlocked on public.user_level_progress (user_id, unlocked_at);
create index if not exists idx_user_level_progress_completed on public.user_level_progress (user_id, completed_at);

create index if not exists idx_xp_transactions_user_created on public.xp_transactions (user_id, created_at desc);
create index if not exists idx_xp_transactions_event_key on public.xp_transactions (user_id, event_key);

create index if not exists idx_user_achievements_user on public.user_achievements (user_id, achievement_id);
create index if not exists idx_user_achievements_achievement on public.user_achievements (achievement_id);
create index if not exists idx_user_achievements_earned on public.user_achievements (earned_at desc);

create index if not exists idx_daily_challenges_date_status on public.daily_challenges (date, status);
create index if not exists idx_user_daily_challenges_user_date on public.user_daily_challenges (user_id, challenge_date);
create index if not exists idx_user_daily_challenges_challenge on public.user_daily_challenges (challenge_id, challenge_date);
create index if not exists idx_user_daily_challenges_user_challenge_date on public.user_daily_challenges (user_id, challenge_id, challenge_date);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
alter table public.academy_levels enable row level security;
alter table public.academy_lessons enable row level security;
alter table public.teachers enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_options enable row level security;
alter table public.user_academy_lesson_progress enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.quiz_attempt_answers enable row level security;
alter table public.user_level_progress enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.user_streaks enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.daily_challenges enable row level security;
alter table public.user_daily_challenges enable row level security;

-- ---- academy_levels ---------------------------------------------------------
drop policy if exists "Published levels readable" on public.academy_levels;
drop policy if exists "Admins manage levels" on public.academy_levels;
create policy "Published levels readable" on public.academy_levels for select
  using (status = 'published' or public.is_admin());
create policy "Admins manage levels" on public.academy_levels for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---- academy_lessons --------------------------------------------------------
drop policy if exists "Published lessons readable" on public.academy_lessons;
drop policy if exists "Admins manage lessons" on public.academy_lessons;
create policy "Published lessons readable" on public.academy_lessons for select
  using (
    public.is_admin()
    or (
      status = 'published'
      and exists (
        select 1 from public.academy_levels l
        where l.id = level_id and l.status = 'published'
      )
    )
  );
create policy "Admins manage lessons" on public.academy_lessons for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---- teachers ---------------------------------------------------------------
drop policy if exists "Teachers readable" on public.teachers;
drop policy if exists "Admins manage teachers" on public.teachers;
create policy "Teachers readable" on public.teachers for select using (true);
create policy "Admins manage teachers" on public.teachers for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---- quizzes ----------------------------------------------------------------
drop policy if exists "Published quizzes readable" on public.quizzes;
drop policy if exists "Admins manage quizzes" on public.quizzes;
create policy "Published quizzes readable" on public.quizzes for select
  using (
    public.is_admin()
    or (
      status = 'published'
      and exists (
        select 1 from public.academy_levels l
        where l.id = level_id and l.status = 'published'
      )
    )
  );
create policy "Admins manage quizzes" on public.quizzes for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---- quiz_questions ---------------------------------------------------------
drop policy if exists "Published questions readable" on public.quiz_questions;
drop policy if exists "Admins manage questions" on public.quiz_questions;
create policy "Published questions readable" on public.quiz_questions for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.quizzes q
      join public.academy_levels l on l.id = q.level_id
      where q.id = quiz_id and q.status = 'published' and l.status = 'published'
    )
  );
create policy "Admins manage questions" on public.quiz_questions for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---- quiz_options (answer key protected) ------------------------------------
drop policy if exists "Published options readable" on public.quiz_options;
drop policy if exists "Admins manage options" on public.quiz_options;
create policy "Published options readable" on public.quiz_options for select
  using (
    public.is_admin()
    or exists (
      select 1
      from public.quiz_questions qq
      join public.quizzes q on q.id = qq.quiz_id
      join public.academy_levels l on l.id = q.level_id
      where qq.id = question_id and q.status = 'published' and l.status = 'published'
    )
  );
create policy "Admins manage options" on public.quiz_options for all
  to authenticated using (public.is_admin()) with check (public.is_admin());
-- NOTE: column-level GRANT below hides `is_correct` from anon/authenticated SELECT.

-- ---- user_academy_lesson_progress (own rows only; no client writes) ---------
drop policy if exists "Own lesson progress readable" on public.user_academy_lesson_progress;
drop policy if exists "Admins read lesson progress" on public.user_academy_lesson_progress;
create policy "Own lesson progress readable" on public.user_academy_lesson_progress for select
  to authenticated using (auth.uid() = user_id);
create policy "Admins read lesson progress" on public.user_academy_lesson_progress for select
  to authenticated using (public.is_admin());

-- ---- quiz_attempts (own rows only; no client writes; score server-set) ------
drop policy if exists "Own attempts readable" on public.quiz_attempts;
drop policy if exists "Admins read attempts" on public.quiz_attempts;
create policy "Own attempts readable" on public.quiz_attempts for select
  to authenticated using (auth.uid() = user_id);
create policy "Admins read attempts" on public.quiz_attempts for select
  to authenticated using (public.is_admin());

-- ---- quiz_attempt_answers (own rows only; no client writes) -----------------
drop policy if exists "Own answers readable" on public.quiz_attempt_answers;
drop policy if exists "Admins read answers" on public.quiz_attempt_answers;
create policy "Own answers readable" on public.quiz_attempt_answers for select
  to authenticated using (
    exists (select 1 from public.quiz_attempts a where a.id = attempt_id and a.user_id = auth.uid())
  );
create policy "Admins read answers" on public.quiz_attempt_answers for select
  to authenticated using (public.is_admin());

-- ---- user_level_progress (own rows only; no client writes) ------------------
drop policy if exists "Own level progress readable" on public.user_level_progress;
drop policy if exists "Admins read level progress" on public.user_level_progress;
create policy "Own level progress readable" on public.user_level_progress for select
  to authenticated using (auth.uid() = user_id);
create policy "Admins read level progress" on public.user_level_progress for select
  to authenticated using (public.is_admin());

-- ---- xp_transactions (own rows only; NO client insert/update/delete) --------
drop policy if exists "Own XP readable" on public.xp_transactions;
drop policy if exists "Admins read XP" on public.xp_transactions;
create policy "Own XP readable" on public.xp_transactions for select
  to authenticated using (auth.uid() = user_id);
create policy "Admins read XP" on public.xp_transactions for select
  to authenticated using (public.is_admin());

-- ---- user_streaks (own row only; no client writes) --------------------------
drop policy if exists "Own streak readable" on public.user_streaks;
drop policy if exists "Admins read streaks" on public.user_streaks;
create policy "Own streak readable" on public.user_streaks for select
  to authenticated using (auth.uid() = user_id);
create policy "Admins read streaks" on public.user_streaks for select
  to authenticated using (public.is_admin());

-- ---- achievements -----------------------------------------------------------
drop policy if exists "Achievements readable" on public.achievements;
drop policy if exists "Admins manage achievements" on public.achievements;
create policy "Achievements readable" on public.achievements for select using (true);
create policy "Admins manage achievements" on public.achievements for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---- user_achievements (own rows only; no client writes) --------------------
drop policy if exists "Own achievements readable" on public.user_achievements;
drop policy if exists "Admins read user achievements" on public.user_achievements;
create policy "Own achievements readable" on public.user_achievements for select
  to authenticated using (auth.uid() = user_id);
create policy "Admins read user achievements" on public.user_achievements for select
  to authenticated using (public.is_admin());

-- ---- daily_challenges -------------------------------------------------------
drop policy if exists "Active challenges readable" on public.daily_challenges;
drop policy if exists "Admins manage challenges" on public.daily_challenges;
create policy "Active challenges readable" on public.daily_challenges for select
  using (status = 'active' or public.is_admin());
create policy "Admins manage challenges" on public.daily_challenges for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---- user_daily_challenges (own rows only; no client writes) ----------------
drop policy if exists "Own challenges readable" on public.user_daily_challenges;
drop policy if exists "Admins read user challenges" on public.user_daily_challenges;
create policy "Own challenges readable" on public.user_daily_challenges for select
  to authenticated using (auth.uid() = user_id);
create policy "Admins read user challenges" on public.user_daily_challenges for select
  to authenticated using (public.is_admin());

-- ============================================================================
-- GRANTS (only `anon` / `authenticated`; NO admin/member DB role)
-- ============================================================================
grant usage on schema public to anon, authenticated;

-- Content tables
grant select on public.academy_levels to anon, authenticated;
grant insert, update, delete on public.academy_levels to authenticated;

grant select on public.academy_lessons to anon, authenticated;
grant insert, update, delete on public.academy_lessons to authenticated;

grant select on public.teachers to anon, authenticated;
grant insert, update, delete on public.teachers to authenticated;

grant select on public.quizzes to anon, authenticated;
grant insert, update, delete on public.quizzes to authenticated;

grant select on public.quiz_questions to anon, authenticated;
grant insert, update, delete on public.quiz_questions to authenticated;

-- Answer key protection: exclude `is_correct` from SELECT grants.
revoke all on public.quiz_options from anon, authenticated;
grant select (id, question_id, option_text, created_at, updated_at) on public.quiz_options to anon, authenticated;
grant insert, update, delete on public.quiz_options to authenticated; -- writes allowed; RLS restricts to admin; key not SELECTable

grant select on public.achievements to anon, authenticated;
grant insert, update, delete on public.achievements to authenticated;

grant select on public.daily_challenges to anon, authenticated;
grant insert, update, delete on public.daily_challenges to authenticated;

-- Per-user tables: READ own (RLS); NO client write privileges at all.
grant select on public.user_academy_lesson_progress to authenticated;
grant select on public.quiz_attempts to authenticated;
grant select on public.quiz_attempt_answers to authenticated;
grant select on public.user_level_progress to authenticated;
grant select on public.xp_transactions to authenticated;
grant select on public.user_streaks to authenticated;
grant select on public.user_achievements to authenticated;
grant select on public.user_daily_challenges to authenticated;

revoke insert, update, delete on public.user_academy_lesson_progress from anon, authenticated;
revoke insert, update, delete on public.quiz_attempts from anon, authenticated;
revoke insert, update, delete on public.quiz_attempt_answers from anon, authenticated;
revoke insert, update, delete on public.user_level_progress from anon, authenticated;
revoke insert, update, delete on public.xp_transactions from anon, authenticated;
revoke insert, update, delete on public.user_streaks from anon, authenticated;
revoke insert, update, delete on public.user_achievements from anon, authenticated;
revoke insert, update, delete on public.user_daily_challenges from anon, authenticated;

-- Nothing for `anon` on per-user tables.
revoke all on public.user_academy_lesson_progress from anon;
revoke all on public.quiz_attempts from anon;
revoke all on public.quiz_attempt_answers from anon;
revoke all on public.user_level_progress from anon;
revoke all on public.xp_transactions from anon;
revoke all on public.user_streaks from anon;
revoke all on public.user_achievements from anon;
revoke all on public.user_daily_challenges from anon;

-- ============================================================================
-- SERVER-SIDE, TRANSACTIONAL, IDEMPOTENT REWARD ENGINE (SECURITY DEFINER)
-- ============================================================================
-- Internal helpers (NOT callable by clients; revoked from anon/authenticated).
-- Callers below are SECURITY DEFINER and run as table owner, inside a single
-- PostgreSQL transaction per RPC call. Safe search_path. No EXECUTE for public.

-- ---- XP ledger insert (idempotent) ------------------------------------------
create or replace function public.academy_award_xp(
  p_user_id uuid,
  p_event_key text,
  p_amount integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user_id is null or p_event_key is null or btrim(p_event_key) = '' or coalesce(p_amount, 0) <= 0 then
    return;
  end if;
  insert into public.xp_transactions (user_id, event_key, amount)
  values (p_user_id, p_event_key, p_amount)
  on conflict (user_id, event_key) do nothing; -- no duplicate rewards
end;
$$;
revoke all on function public.academy_award_xp(uuid, text, integer) from public, anon, authenticated;

-- ---- Streak update (once per local date) ------------------------------------
create or replace function public.academy_touch_streak(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tz text;
  v_today date;
  v_last date;
  v_current integer;
  v_longest integer;
begin
  if p_user_id is null then return; end if;

  insert into public.user_streaks (user_id, last_activity_date, current_streak, longest_streak, timezone)
  values (p_user_id, null, 0, 0, 'Asia/Jakarta')
  on conflict (user_id) do nothing;

  select timezone, last_activity_date, current_streak, longest_streak
    into v_tz, v_last, v_current, v_longest
  from public.user_streaks where user_id = p_user_id
  for update;

  v_tz := coalesce(nullif(btrim(v_tz), ''), 'Asia/Jakarta');
  v_today := (now() at time zone v_tz)::date;

  if v_last = v_today then
    return; -- already counted today; no double count
  elsif v_last = v_today - 1 then
    v_current := v_current + 1;
  else
    v_current := 1; -- missed a day (or first activity): restart at 1
  end if;

  v_longest := greatest(v_longest, v_current);

  update public.user_streaks
    set last_activity_date = v_today,
        current_streak = v_current,
        longest_streak = v_longest
  where user_id = p_user_id;
end;
$$;
revoke all on function public.academy_touch_streak(uuid) from public, anon, authenticated;

-- ---- Achievement evaluation (max one per user per achievement) --------------
create or replace function public.academy_grant_achievements(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lessons_done integer;
  v_levels_done integer;
  v_streak integer;
begin
  if p_user_id is null then return; end if;

  select count(*) into v_lessons_done from public.user_academy_lesson_progress where user_id = p_user_id;
  select count(*) into v_levels_done from public.user_level_progress where user_id = p_user_id and completed_at is not null;
  select coalesce((select current_streak from public.user_streaks where user_id = p_user_id), 0) into v_streak;

  insert into public.user_achievements (user_id, achievement_id)
  select p_user_id, a.id from public.achievements a where a.code = 'langkah_pertama' and v_lessons_done >= 1
  on conflict (user_id, achievement_id) do nothing;

  insert into public.user_achievements (user_id, achievement_id)
  select p_user_id, a.id from public.achievements a where a.code = 'pencapaian_pertama' and v_levels_done >= 1
  on conflict (user_id, achievement_id) do nothing;

  insert into public.user_achievements (user_id, achievement_id)
  select p_user_id, a.id from public.achievements a where a.code = 'konsisten_belajar' and v_streak >= 3
  on conflict (user_id, achievement_id) do nothing;

  insert into public.user_achievements (user_id, achievement_id)
  select p_user_id, a.id from public.achievements a where a.code = 'sepekan_bersama_quran' and v_streak >= 7
  on conflict (user_id, achievement_id) do nothing;

  insert into public.user_achievements (user_id, achievement_id)
  select p_user_id, a.id from public.achievements a where a.code = 'penjelajah_ilmu' and v_levels_done >= 4
  on conflict (user_id, achievement_id) do nothing;

  insert into public.user_achievements (user_id, achievement_id)
  select p_user_id, a.id from public.achievements a where a.code = 'perjalanan_tuntas' and v_levels_done >= 8
  on conflict (user_id, achievement_id) do nothing;
end;
$$;
revoke all on function public.academy_grant_achievements(uuid) from public, anon, authenticated;

-- ---- Level unlock / completion (atomic + idempotent) ------------------------
create or replace function public.academy_try_complete_level(p_user_id uuid, p_level_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_level record;
  v_required_total integer;
  v_required_done integer;
  v_quiz_ok boolean;
  v_already boolean;
  v_next_level uuid;
  v_first_position integer;
begin
  if p_user_id is null or p_level_id is null then return; end if;

  select * into v_level from public.academy_levels where id = p_level_id;
  if v_level.id is null or v_level.status <> 'published' then return; end if;

  -- Level must be unlocked (first published level always available).
  select min(position) into v_first_position from public.academy_levels where status = 'published';
  if v_level.position <> v_first_position then
    if not exists (
      select 1 from public.user_level_progress
      where user_id = p_user_id and level_id = p_level_id and unlocked_at is not null
    ) then
      return; -- locked; cannot complete
    end if;
  end if;

  -- All required PUBLISHED lessons must be completed.
  select count(*) into v_required_total
  from public.academy_lessons
  where level_id = p_level_id and required = true and status = 'published';

  if v_required_total = 0 then return; end if; -- no verified materi => cannot complete

  select count(*) into v_required_done
  from public.academy_lessons l
  join public.user_academy_lesson_progress p on p.lesson_id = l.id and p.user_id = p_user_id
  where l.level_id = p_level_id and l.required = true and l.status = 'published';

  if v_required_done < v_required_total then return; end if;

  -- Must have a published quiz with valid questions and a passing attempt.
  select exists (
    select 1
    from public.quizzes q
    where q.level_id = p_level_id
      and q.status = 'published'
      and (select count(*) from public.quiz_questions qq where qq.quiz_id = q.id) > 0
      and not exists (
        select 1
        from public.quiz_questions qq
        where qq.quiz_id = q.id
          and (select count(*) from public.quiz_options o
               where o.question_id = qq.id and o.is_correct) <> 1  -- every question needs exactly one correct option
      )
      and exists (
        select 1 from public.quiz_attempts a
        where a.user_id = p_user_id and a.quiz_id = q.id
          and a.status = 'completed' and a.score >= q.passing_score
          and a.quiz_version = q.version
      )
  ) into v_quiz_ok;

  if not v_quiz_ok then return; end if;

  select coalesce((select completed_at is not null from public.user_level_progress
       where user_id = p_user_id and level_id = p_level_id), false) into v_already;

  -- Idempotent unlock row for current level.
  insert into public.user_level_progress (user_id, level_id, unlocked_at)
  values (p_user_id, p_level_id, now())
  on conflict (user_id, level_id) do update
    set unlocked_at = coalesce(public.user_level_progress.unlocked_at, excluded.unlocked_at);

  if not v_already then
    update public.user_level_progress
      set completed_at = now()
    where user_id = p_user_id and level_id = p_level_id and completed_at is null;

    -- +25 XP once per level (ledger unique key).
    perform public.academy_award_xp(p_user_id, 'level:' || p_level_id::text, 25);
  end if;

  -- Unlock next published level (atomic + idempotent).
  select id into v_next_level
  from public.academy_levels
  where status = 'published' and position > v_level.position
  order by position asc
  limit 1;

  if v_next_level is not null then
    insert into public.user_level_progress (user_id, level_id, unlocked_at)
    values (p_user_id, v_next_level, now())
    on conflict (user_id, level_id) do update
      set unlocked_at = coalesce(public.user_level_progress.unlocked_at, excluded.unlocked_at);
  end if;

  perform public.academy_grant_achievements(p_user_id);
end;
$$;
revoke all on function public.academy_try_complete_level(uuid, uuid) from public, anon, authenticated;

-- ---- Unlock check for lesson/quiz access ------------------------------------
create or replace function public.academy_level_unlocked(p_user_id uuid, p_level_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when p_user_id is null then false
    when not exists (select 1 from public.academy_levels where id = p_level_id and status = 'published') then false
    when (select position from public.academy_levels where id = p_level_id)
         = (select min(position) from public.academy_levels where status = 'published') then true
    else exists (
      select 1 from public.user_level_progress
      where user_id = p_user_id and level_id = p_level_id and unlocked_at is not null
    )
  end;
$$;
revoke all on function public.academy_level_unlocked(uuid, uuid) from public, anon, authenticated;
grant execute on function public.academy_level_unlocked(uuid, uuid) to authenticated;

-- ============================================================================
-- PUBLIC RPC: complete_lesson (member; server-enforced; transactional; idempotent)
-- ============================================================================
create or replace function public.complete_lesson(p_lesson_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_lesson record;
  v_inserted boolean;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_lesson_id is null then
    raise exception 'lesson id required' using errcode = '22023';
  end if;

  select l.*, lv.status as level_status into v_lesson
  from public.academy_lessons l
  join public.academy_levels lv on lv.id = l.level_id
  where l.id = p_lesson_id;

  if v_lesson.id is null then
    raise exception 'lesson not found' using errcode = 'P0002';
  end if;
  if v_lesson.status <> 'published' or v_lesson.level_status <> 'published' then
    raise exception 'lesson not published' using errcode = 'P0002';
  end if;

  -- Server-enforced sequential unlock.
  if not public.academy_level_unlocked(v_user, v_lesson.level_id) then
    raise exception 'level locked' using errcode = '42501';
  end if;

  insert into public.user_academy_lesson_progress (user_id, lesson_id, completed_at)
  values (v_user, p_lesson_id, now())
  on conflict (user_id, lesson_id) do nothing;

  v_inserted := found; -- true only if a new row was inserted

  if v_inserted then
    perform public.academy_touch_streak(v_user);
    if v_lesson.required then
      perform public.academy_award_xp(v_user, 'lesson:' || p_lesson_id::text, 10); -- +10 once per user/lesson
    end if;
  end if;

  perform public.academy_try_complete_level(v_user, v_lesson.level_id);
  perform public.academy_grant_achievements(v_user);

  return jsonb_build_object(
    'success', true,
    'alreadyCompleted', not v_inserted,
    'lessonId', p_lesson_id,
    'completedAt', (select completed_at from public.user_academy_lesson_progress
                    where user_id = v_user and lesson_id = p_lesson_id),
    'xpAwarded', case when v_inserted and v_lesson.required then 10 else 0 end,
    'levelCompleted', coalesce((select completed_at is not null from public.user_level_progress
                                where user_id = v_user and level_id = v_lesson.level_id), false)
  );
end;
$$;
revoke all on function public.complete_lesson(uuid) from public, anon;
grant execute on function public.complete_lesson(uuid) to authenticated;

-- ============================================================================
-- PUBLIC RPC: start_quiz_attempt (member; server-enforced unlock; no key leak)
-- ============================================================================
create or replace function public.start_quiz_attempt(p_quiz_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_quiz record;
  v_attempt_id uuid;
  v_total integer;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_quiz_id is null then
    raise exception 'quiz id required' using errcode = '22023';
  end if;

  select q.*, lv.status as level_status into v_quiz
  from public.quizzes q
  join public.academy_levels lv on lv.id = q.level_id
  where q.id = p_quiz_id;

  if v_quiz.id is null then raise exception 'quiz not found' using errcode = 'P0002'; end if;
  if v_quiz.status <> 'published' or v_quiz.level_status <> 'published' then
    raise exception 'quiz not published' using errcode = 'P0002';
  end if;
  if not public.academy_level_unlocked(v_user, v_quiz.level_id) then
    raise exception 'level locked' using errcode = '42501';
  end if;

  select count(*) into v_total from public.quiz_questions where quiz_id = p_quiz_id;
  if v_total = 0 then raise exception 'quiz has no valid questions' using errcode = 'P0002'; end if;

  -- Reuse an existing in_progress attempt for this quiz+version (idempotent start).
  select id into v_attempt_id
  from public.quiz_attempts
  where user_id = v_user and quiz_id = p_quiz_id and status = 'in_progress'
    and quiz_version = v_quiz.version
  order by started_at desc limit 1
  for update;

  if v_attempt_id is not null then return v_attempt_id; end if;

  insert into public.quiz_attempts (user_id, quiz_id, quiz_version, status, started_at)
  values (v_user, p_quiz_id, v_quiz.version, 'in_progress', now())
  returning id into v_attempt_id;

  return v_attempt_id;
end;
$$;
revoke all on function public.start_quiz_attempt(uuid) from public, anon;
grant execute on function public.start_quiz_attempt(uuid) to authenticated;

-- ============================================================================
-- PUBLIC RPC: submit_quiz_attempt (SERVER SCORING; transactional; idempotent)
-- ============================================================================
-- p_selected_options: jsonb array of {"questionId": uuid, "optionId": uuid}
--   (also accepts {"question_id","option_id"}). Score/XP/role/user_id in the
--   payload are IGNORED. Server re-reads the answer key, computes score,
--   snapshots answers, updates progress + rewards atomically. Replays return
--   the stored result; concurrent submits are serialized with row locks.
create or replace function public.submit_quiz_attempt(
  p_attempt_id uuid,
  p_selected_options jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_attempt record;
  v_quiz record;
  v_level record;
  v_total integer := 0;
  v_correct integer := 0;
  v_score integer := 0;
  v_passed boolean := false;
  v_passing integer := 80;
  v_selected jsonb := coalesce(p_selected_options, '[]'::jsonb);
  v_q record;
  v_sel_option uuid;
  v_is_correct boolean;
  v_correct_option uuid;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_attempt_id is null then
    raise exception 'attempt id required' using errcode = '22023';
  end if;
  if jsonb_typeof(v_selected) <> 'array' then
    raise exception 'selected options must be an array' using errcode = '22023';
  end if;

  -- Lock attempt row; serialize concurrent submits.
  select * into v_attempt from public.quiz_attempts where id = p_attempt_id for update;
  if v_attempt.id is null then raise exception 'attempt not found' using errcode = 'P0002'; end if;
  if v_attempt.user_id <> v_user then raise exception 'forbidden' using errcode = '42501'; end if;

  select * into v_quiz from public.quizzes where id = v_attempt.quiz_id;
  select * into v_level from public.academy_levels where id = v_quiz.level_id;
  v_passing := greatest(80, coalesce(v_quiz.passing_score, 80));

  -- Idempotent replay: already-submitted attempt returns stored result, no dup rewards.
  if v_attempt.status = 'completed' then
    return jsonb_build_object(
      'success', true, 'alreadySubmitted', true,
      'score', v_attempt.score, 'passingScore', v_passing,
      'passed', v_attempt.score >= v_passing,
      'totalQuestions', (select count(*) from public.quiz_attempt_answers where attempt_id = p_attempt_id),
      'correctAnswers', (select count(*) from public.quiz_attempt_answers
                         where attempt_id = p_attempt_id and (snapshot_json->>'is_correct')::boolean)
    );
  end if;

  -- Require published quiz + level + unlocked level.
  if v_quiz.status <> 'published' or v_level.status <> 'published' then
    raise exception 'quiz not published' using errcode = 'P0002';
  end if;
  if not public.academy_level_unlocked(v_user, v_quiz.level_id) then
    raise exception 'level locked' using errcode = '42501';
  end if;

  -- Validate against the real, current quiz version.
  if v_attempt.quiz_version <> v_quiz.version then
    raise exception 'quiz version changed; start a new attempt' using errcode = 'P0002';
  end if;

  select count(*) into v_total from public.quiz_questions where quiz_id = v_quiz.id;
  if v_total = 0 then raise exception 'quiz has no valid questions' using errcode = 'P0002'; end if;

  -- Score on server from the private answer key. Only questions belonging to
  -- THIS quiz count; selections referencing other questions/options are ignored;
  -- unanswered questions count as incorrect. Denominator = total valid questions.
  for v_q in
    select qq.id as question_id, qq.position, qq.prompt, qq.explanation
    from public.quiz_questions qq
    where qq.quiz_id = v_quiz.id
    order by qq.position asc
  loop
    v_sel_option := null;
    v_is_correct := false;
    v_correct_option := null;

    -- extract selected option for this question (supports questionId/question_id keys)
    begin
      select (elem->>'optionId')::uuid into v_sel_option
      from jsonb_array_elements(v_selected) elem
      where coalesce(elem->>'questionId', elem->>'question_id') = v_q.question_id::text
      limit 1;
    exception when others then
      v_sel_option := null;
    end;
    begin
      if v_sel_option is null then
        select (elem->>'option_id')::uuid into v_sel_option
        from jsonb_array_elements(v_selected) elem
        where coalesce(elem->>'questionId', elem->>'question_id') = v_q.question_id::text
        limit 1;
      end if;
    exception when others then
      v_sel_option := null;
    end;

    -- selected option must belong to this question; else treat as no answer
    if v_sel_option is not null and not exists (
      select 1 from public.quiz_options o where o.id = v_sel_option and o.question_id = v_q.question_id
    ) then
      v_sel_option := null;
    end if;

    select o.id into v_correct_option
    from public.quiz_options o
    where o.question_id = v_q.question_id and o.is_correct = true
    order by o.created_at asc limit 1;

    v_is_correct := (v_sel_option is not null and v_correct_option is not null and v_sel_option = v_correct_option);
    if v_is_correct then v_correct := v_correct + 1; end if;

    -- snapshot answer history (immutable record; survives later quiz edits)
    insert into public.quiz_attempt_answers (attempt_id, question_id, selected_option_id, snapshot_json)
    values (
      p_attempt_id,
      v_q.question_id,
      v_sel_option,
      jsonb_build_object(
        'question_id', v_q.question_id,
        'question_text', v_q.prompt,
        'explanation', v_q.explanation,
        'selected_option_id', v_sel_option,
        'correct_option_id', v_correct_option,
        'is_correct', v_is_correct,
        'quiz_version', v_attempt.quiz_version
      )
    )
    on conflict (attempt_id, question_id) do update set
      selected_option_id = excluded.selected_option_id,
      snapshot_json = excluded.snapshot_json;
  end loop;

  v_score := case when v_total > 0 then round((v_correct::numeric / v_total::numeric) * 100)::integer else 0 end;
  v_score := greatest(0, least(100, v_score)); -- clamp 0..100
  v_passed := v_score >= v_passing;            -- ratio check on raw numbers

  -- Server-side atomic update; member cannot set score/status directly.
  update public.quiz_attempts
    set status = 'completed', score = v_score, submitted_at = now()
  where id = p_attempt_id and status = 'in_progress';

  if not found then
    raise exception 'attempt already submitted' using errcode = '42501';
  end if;

  perform public.academy_touch_streak(v_user);
  perform public.academy_try_complete_level(v_user, v_quiz.level_id);
  perform public.academy_grant_achievements(v_user);

  return jsonb_build_object(
    'success', true, 'alreadySubmitted', false,
    'score', v_score, 'passingScore', v_passing, 'passed', v_passed,
    'totalQuestions', v_total, 'correctAnswers', v_correct,
    'explanationAvailable', true,
    'levelCompleted', coalesce((select completed_at is not null from public.user_level_progress
                                where user_id = v_user and level_id = v_quiz.level_id), false)
  );
end;
$$;
revoke all on function public.submit_quiz_attempt(uuid, jsonb) from public, anon;
grant execute on function public.submit_quiz_attempt(uuid, jsonb) to authenticated;

-- ============================================================================
-- PUBLIC RPC: complete_daily_challenge (once per user/challenge/date; +XP once)
-- ============================================================================
create or replace function public.complete_daily_challenge(p_challenge_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_chal record;
  v_tz text;
  v_today date;
  v_inserted boolean;
begin
  if v_user is null then raise exception 'not authenticated' using errcode = '28000'; end if;

  select * into v_chal from public.daily_challenges where id = p_challenge_id;
  if v_chal.id is null then raise exception 'challenge not found' using errcode = 'P0002'; end if;
  if v_chal.status <> 'active' then raise exception 'challenge not active' using errcode = 'P0002'; end if;

  select coalesce(nullif(btrim(timezone), ''), 'Asia/Jakarta') into v_tz
    from public.user_streaks where user_id = v_user;
  v_tz := coalesce(v_tz, 'Asia/Jakarta');
  v_today := (now() at time zone v_tz)::date;

  -- Challenge must belong to today (per its own date) and be completable.
  if v_chal.date <> v_today then raise exception 'challenge not active today' using errcode = 'P0002'; end if;

  insert into public.user_daily_challenges (user_id, challenge_id, challenge_date, completed_at)
  values (v_user, p_challenge_id, v_chal.date, now())
  on conflict (user_id, challenge_id, challenge_date) do nothing;

  v_inserted := found;

  if v_inserted then
    perform public.academy_award_xp(v_user, 'daily:' || p_challenge_id::text || ':' || v_chal.date::text, greatest(0, coalesce(v_chal.reward, 15)));
    perform public.academy_touch_streak(v_user);
    perform public.academy_grant_achievements(v_user);
  end if;

  return jsonb_build_object('success', true, 'alreadyCompleted', not v_inserted, 'rewarded', v_inserted and coalesce(v_chal.reward, 15) > 0);
end;
$$;
revoke all on function public.complete_daily_challenge(uuid) from public, anon;
grant execute on function public.complete_daily_challenge(uuid) to authenticated;

-- ============================================================================
-- ADMIN RPC: read answer key (admins only; members cannot read is_correct)
-- ============================================================================
create or replace function public.admin_get_answer_keys(p_question_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('option_id', o.id, 'is_correct', o.is_correct) order by o.created_at)
    from public.quiz_options o where o.question_id = p_question_id
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.admin_get_answer_keys(uuid) from public, anon;
grant execute on function public.admin_get_answer_keys(uuid) to authenticated;

-- ============================================================================
-- SAFETY: prevent client role escalation on profiles (re-affirm Day-1 trigger)
-- Day-1 `prevent_role_escalation` already blocks role changes; do not alter it.
-- ============================================================================

-- ============================================================================
-- SEEDS (no fabricated content; nothing published without verified source)
-- ============================================================================
-- 8 sequential Academy levels as DRAFT. No fabricated lessons, teachers,
-- quizzes, or answers are seeded. Admins publish only after adding verified
-- materi with a real traceable source. Members see honest empty states until
-- then. NOTE: level 1 auto-unlocks once published.
insert into public.academy_levels (position, title, description, status)
values
  (1, 'Huruf Hijaiyah', 'Mengenal huruf dan bentuk/harakat dasar sesuai materi yang ditinjau', 'draft'),
  (2, 'Makharijul Huruf', 'Mengenal tempat keluarnya huruf dan kelompok makhraj', 'draft'),
  (3, 'Sifat Huruf', 'Mengenal karakteristik dasar huruf beserta contoh yang benar', 'draft'),
  (4, 'Nun Sukun dan Tanwin', 'Mengidentifikasi hukum nun sukun/tanwin dari contoh bacaan', 'draft'),
  (5, 'Mim Sukun', 'Mengidentifikasi hukum mim sukun dari contoh bacaan', 'draft'),
  (6, 'Mad', 'Mengenal jenis mad yang dipilih dalam kurikulum dan aturan dasar panjang bacaan', 'draft'),
  (7, 'Tajwid Lanjutan', 'Mengintegrasikan identifikasi beberapa kaidah tajwid dan contoh bacaan', 'draft'),
  (8, 'Praktik Membaca', 'Latihan penerapan/identifikasi teori dengan contoh bacaan terverifikasi', 'draft')
on conflict (position) do nothing;

-- Achievement definitions (not content claims; criteria from PRD §8.2).
insert into public.achievements (code, title, rule)
values
  ('langkah_pertama', 'Langkah Pertama', 'Menyelesaikan 1 materi'),
  ('pencapaian_pertama', 'Pencapaian Pertama', 'Menyelesaikan 1 level'),
  ('konsisten_belajar', 'Konsisten Belajar', 'Streak 3 hari'),
  ('sepekan_bersama_quran', 'Sepekan Bersama Quran', 'Streak 7 hari'),
  ('penjelajah_ilmu', 'Penjelajah Ilmu', 'Menyelesaikan 4 level'),
  ('perjalanan_tuntas', 'Perjalanan Tuntas', 'Menyelesaikan 8 level')
on conflict (code) do nothing;

-- No daily-challenge rows are seeded: a challenge must be completable with
-- actually-available verified content (admin creates it when content exists).

-- ============================================================================
-- END: migration is additive; no Day-1 table/column/data is modified.
-- ============================================================================
