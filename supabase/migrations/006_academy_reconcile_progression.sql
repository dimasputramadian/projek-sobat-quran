-- ============================================================================
-- SobatQuran Day 2 — Academy progression reconciliation (ADDITIVE)
-- File: supabase/migrations/006_academy_reconcile_progression.sql
--
-- Fixes progression persistence gap WITHOUT changing schema, WITHOUT weakening
-- any access control, WITHOUT a second unlock formula, WITHOUT touching
-- Level 1/2/3 content or migrations 001-005.
--
-- Root cause:
--   `public.submit_quiz_attempt` calls `public.academy_try_complete_level`
--   only on the FRESH-submit path. Its `alreadySubmitted` replay branch returns
--   early. `academy_try_complete_level` is `security definer` + revoked from
--   `authenticated`. So existing test data that already has all required
--   published lessons completed + a `completed` attempt with `score >=
--   quizzes.passing_score` + matching `quiz_version`, but is missing
--   `user_level_progress.completed_at` (Level 1) / next-level `unlocked_at`
--   (Level 2), is never reconciled. UI can show "Lulus"/score from
--   `quiz_attempts`, but `academy_level_unlocked` reads `user_level_progress`.
--
-- Fix: expose ONE reconciliation entrypoint that REUSES the existing
-- `public.academy_try_complete_level` (single source of truth; no second
-- formula; no access weakening; caller can only reconcile SELF for published
-- levels; every original precondition still checked inside
-- `academy_try_complete_level`), callable by `authenticated`, plus a one-time
-- idempotent backfill that re-runs `academy_try_complete_level` for existing
-- users/levels. Completion stays MONOTONIC (never cleared on failed retake).
-- Passing threshold remains `quizzes.passing_score` (no hardcoded threshold).
-- ============================================================================

begin;

-- Reconcile caller's progress for one published level; reuses existing fn.
create or replace function public.academy_reconcile_level(p_level_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null or p_level_id is null then return; end if;
  perform public.academy_try_complete_level(v_user, p_level_id);
end;
$$;
revoke all on function public.academy_reconcile_level(uuid) from public, anon;
grant execute on function public.academy_reconcile_level(uuid) to authenticated;

-- Reconcile caller's progress across ALL published levels; reuses existing fn.
create or replace function public.academy_reconcile_progress()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_level_id uuid;
begin
  if v_user is null then return; end if;
  for v_level_id in
    select id from public.academy_levels where status = 'published' order by position
  loop
    perform public.academy_try_complete_level(v_user, v_level_id);
  end loop;
end;
$$;
revoke all on function public.academy_reconcile_progress() from public, anon;
grant execute on function public.academy_reconcile_progress() to authenticated;

-- ----------------------------------------------------------------------------
-- One-time idempotent backfill for EXISTING data.
-- Re-runs `academy_try_complete_level` for every (user, level) with any
-- lesson-completion or completed-quiz activity. Safe to re-run; only fills
-- missing rows; never removes/locks anything; no duplicate XP (ledger unique).
-- ----------------------------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select distinct a.user_id, q.level_id
      from public.quiz_attempts a
      join public.quizzes q on q.id = a.quiz_id
      where a.status = 'completed'
    union
    select distinct p.user_id, l.level_id
      from public.user_academy_lesson_progress p
      join public.academy_lessons l on l.id = p.lesson_id
    union
    select distinct up.user_id, up.level_id
      from public.user_level_progress up
  loop
    perform public.academy_try_complete_level(r.user_id, r.level_id);
  end loop;
end $$;

commit;

-- ============================================================================
-- END: additive reconciliation; migrations 001-005 untouched; no access change.
-- ============================================================================
