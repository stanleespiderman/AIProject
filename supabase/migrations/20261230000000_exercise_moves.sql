-- Which exercises a user already knew ('known') and which they learned with the app ('learned').
-- Unmarked = new to them. Run once in the Supabase SQL editor, after 20261017000000_init.sql.
-- Run this BEFORE deploying the feature: signing out clears the local copy, so without the
-- table a signed-in user's marks would be lost.

create table public.exercise_moves (
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise_id text not null check (char_length(exercise_id) between 1 and 80),
  status text not null check (status in ('known', 'learned')),
  updated_at timestamptz not null default now(),
  primary key (user_id, exercise_id)
);

alter table public.exercise_moves enable row level security;

create policy "moves: own rows" on public.exercise_moves
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
