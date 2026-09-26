-- Kidz Corner: adds multi-image support to toys.
--
-- HOW TO APPLY: same as 001_init.sql — open the Supabase dashboard for
-- this project, go to SQL Editor > New query, paste this whole file, and
-- run it. Safe to re-run (ADD COLUMN IF NOT EXISTS).
--
-- This must be applied manually via the SQL Editor before the live site
-- can read/write toy_images — same limitation as 001_init.sql: there is
-- no way to run arbitrary DDL through the Supabase JS client or CLI
-- without the separate Postgres DB password.
--
-- toy_images holds ADDITIONAL photos beyond the existing `image_url`
-- column, which keeps its exact existing meaning (the shop grid/card
-- image). Same TEXT[] convention as party_packages' array columns in
-- 001_init.sql — order is array order, no per-item sort_order needed.
-- Defaulting to '{}' means every existing row reads as "just the one
-- photo" the moment this column appears, with no backfill required.

alter table toys add column if not exists toy_images text[] not null default '{}';
