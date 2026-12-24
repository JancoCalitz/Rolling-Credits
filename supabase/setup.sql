-- Run once in Supabase Dashboard > SQL Editor. Kept for reference; do not run twice.
--
-- 1. Columns: one date precision per date, created_at, and import_raw
--    (the original Excel row values, so nothing from the import is lost).
alter table games drop column date_precision;
alter table games
  add column started_precision text check (started_precision in ('month','day')),
  add column finished_precision text check (finished_precision in ('month','day')),
  add column created_at timestamptz not null default now(),
  add column import_raw jsonb;

-- 2. Open access: the app has no login, by the owner's choice.
--    Anyone with the site link can read and change the games.
alter table games
  alter column user_id drop not null,
  alter column user_id drop default;
drop policy "own games" on games;
grant select, insert, update, delete on games to anon;
create policy "open access" on games for all to anon, authenticated
  using (true) with check (true);
