-- Run once in Supabase Dashboard > SQL Editor.
-- Lets the fun rating store quarter points (e.g. 8.25, 8.75). Existing ratings are kept as they are.
alter table games alter column fun_rating type numeric(4,2);
