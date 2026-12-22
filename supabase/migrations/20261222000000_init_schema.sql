-- Quiz Coach initial schema
-- Run this in the Supabase Dashboard -> SQL Editor (or with `supabase db push`).

create extension if not exists pgcrypto;

-- ── Tables ───────────────────────────────────────────────────────────────────

create table if not exists public.study_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  content text not null,
  topic text,
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  note_id uuid not null references public.study_notes (id) on delete cascade,
  title text not null,
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  created_at timestamptz not null default now()
);

create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  position integer not null,
  question_text text not null,
  answer_key text not null,
  hint text,
  created_at timestamptz not null default now()
);

create table if not exists public.quiz_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  score integer not null default 0,
  total_questions integer not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.session_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.quiz_sessions (id) on delete cascade,
  question_id uuid not null references public.quiz_questions (id) on delete cascade,
  user_answer text not null,
  is_correct boolean not null default false,
  feedback text,
  answered_at timestamptz not null default now()
);

create index if not exists study_notes_user_id_idx on public.study_notes (user_id);
create index if not exists quizzes_user_id_idx on public.quizzes (user_id);
create index if not exists quizzes_note_id_idx on public.quizzes (note_id);
create index if not exists quiz_questions_quiz_id_idx on public.quiz_questions (quiz_id);
create index if not exists quiz_sessions_user_id_idx on public.quiz_sessions (user_id);
create index if not exists quiz_sessions_quiz_id_idx on public.quiz_sessions (quiz_id);
create index if not exists session_answers_session_id_idx on public.session_answers (session_id);

-- Keep updated_at fresh on study_notes
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists study_notes_set_updated_at on public.study_notes;
create trigger study_notes_set_updated_at
  before update on public.study_notes
  for each row execute function public.set_updated_at();

-- ── Row Level Security ───────────────────────────────────────────────────────

alter table public.study_notes enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_sessions enable row level security;
alter table public.session_answers enable row level security;

-- study_notes: owner only
drop policy if exists "Users manage own study notes" on public.study_notes;
create policy "Users manage own study notes"
  on public.study_notes
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- quizzes: owner only
drop policy if exists "Users manage own quizzes" on public.quizzes;
create policy "Users manage own quizzes"
  on public.quizzes
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.study_notes n
      where n.id = note_id and n.user_id = (select auth.uid())
    )
  );

-- quiz_questions: reached through the owning quiz
drop policy if exists "Users manage questions of own quizzes" on public.quiz_questions;
create policy "Users manage questions of own quizzes"
  on public.quiz_questions
  for all
  to authenticated
  using (
    exists (
      select 1 from public.quizzes q
      where q.id = quiz_id and q.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.quizzes q
      where q.id = quiz_id and q.user_id = (select auth.uid())
    )
  );

-- quiz_sessions: owner only
drop policy if exists "Users manage own quiz sessions" on public.quiz_sessions;
create policy "Users manage own quiz sessions"
  on public.quiz_sessions
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.quizzes q
      where q.id = quiz_id and q.user_id = (select auth.uid())
    )
  );

-- session_answers: reached through the owning session
drop policy if exists "Users manage answers of own sessions" on public.session_answers;
create policy "Users manage answers of own sessions"
  on public.session_answers
  for all
  to authenticated
  using (
    exists (
      select 1 from public.quiz_sessions s
      where s.id = session_id and s.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.quiz_sessions s
      where s.id = session_id and s.user_id = (select auth.uid())
    )
  );

-- ── Grants ───────────────────────────────────────────────────────────────────

grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.study_notes,
  public.quizzes,
  public.quiz_questions,
  public.quiz_sessions,
  public.session_answers
to authenticated;

-- ── Refresh PostgREST schema cache ───────────────────────────────────────────

notify pgrst, 'reload schema';
