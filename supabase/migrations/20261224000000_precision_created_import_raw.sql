-- Run once in Supabase Dashboard > SQL Editor.
-- Replaces the single date_precision column with one per date,
-- and adds created_at and import_raw (original Excel row values).

alter table games drop column date_precision;

alter table games
  add column started_precision text check (started_precision in ('month','day')),
  add column finished_precision text check (finished_precision in ('month','day')),
  add column created_at timestamptz not null default now(),
  add column import_raw jsonb;
