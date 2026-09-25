-- Kidz Corner: initial schema, one table per entity in data/*.json.
--
-- HOW TO APPLY:
--   Option A (Supabase CLI, once the project is linked):
--     supabase link --project-ref <your-project-ref>
--     supabase db push
--   Option B (no CLI): open the Supabase dashboard for this project,
--     go to SQL Editor > New query, paste this whole file, and run it.
--     Safe to re-run — every statement below is idempotent
--     (CREATE TABLE IF NOT EXISTS, DROP POLICY IF EXISTS before CREATE POLICY).
--
-- This file only defines the schema. It does not insert any data — see
-- scripts/migrate-to-supabase.ts for the one-time data copy from
-- data/*.json, run separately and only when you're ready.
--
-- Column types mirror src/lib/schema.ts's zod schemas field-for-field:
-- a zod `z.string().nullable()` is a nullable TEXT column, `z.number().int()`
-- is INTEGER, `z.boolean()` is BOOLEAN, and an array-of-objects field
-- (opening_hours, about_highlights, featured_activities) is JSONB, since
-- the app only ever reads/writes those as one opaque structured blob and
-- never queries into their sub-fields. A plain array-of-strings field
-- (inclusions, themes, decorations, food_options, entertainment, addons)
-- is a native Postgres TEXT[] instead, which is both a closer type match
-- and something supabase-js maps to/from a plain JS string array for free.
--
-- Every `id` column is TEXT, not a native `uuid`, because the existing
-- seed data (see src/lib/repo/seed-data.ts) uses human-readable ids like
-- "cat-lego" for toy categories, not UUIDs — a `uuid` column would reject
-- that data outright. New rows created after the Supabase migration can
-- still use a real UUID string (crypto.randomUUID()), since TEXT accepts
-- both forms identically to how the JSON store already treats ids as
-- opaque strings.

-- ============================================================
-- settings — a single row, enforced by the id=1 check constraint
-- ============================================================
create table if not exists settings (
  id integer primary key default 1 check (id = 1),
  business_name text not null,
  tagline text not null,
  logo_url text,
  whatsapp_number text not null,
  phone text not null,
  email text,
  address text not null,
  maps_embed_url text,
  directions_url text,
  landmarks text,
  parking_info text,
  opening_hours jsonb not null default '[]',
  instagram_url text,
  facebook_url text,
  tiktok_url text,
  hero_headline text not null,
  hero_subtext text not null,
  hero_image_url text,
  about_text text not null,
  about_image_url text,
  about_highlights jsonb not null default '[]',
  featured_activities jsonb not null default '[]',
  seo_title_home text,
  seo_description_home text
);

-- ============================================================
-- toy_categories
-- ============================================================
create table if not exists toy_categories (
  id text primary key,
  name text not null,
  slug text not null unique,
  sort_order integer not null default 0
);

-- ============================================================
-- toys
-- ============================================================
create table if not exists toys (
  id text primary key,
  name text not null,
  slug text not null unique,
  category_id text not null references toy_categories(id),
  image_url text,
  price integer not null default 0 check (price >= 0),
  age_range text not null,
  description text not null,
  in_stock boolean not null default true,
  featured boolean not null default false,
  is_sample boolean not null default false,
  sort_order integer not null default 0
);

create index if not exists toys_category_id_idx on toys(category_id);

-- ============================================================
-- play_pricing ("group" is a reserved word — always double-quoted)
-- ============================================================
create table if not exists play_pricing (
  id text primary key,
  "group" text not null,
  group_description text not null,
  label text not null,
  price integer not null check (price >= 0),
  sort_order integer not null default 0
);

-- ============================================================
-- party_packages
-- ============================================================
create table if not exists party_packages (
  id text primary key,
  name text not null,
  price integer check (price is null or price >= 0),
  max_children integer check (max_children is null or max_children > 0),
  inclusions text[] not null default '{}',
  themes text[] not null default '{}',
  decorations text[] not null default '{}',
  food_options text[] not null default '{}',
  entertainment text[] not null default '{}',
  addons text[] not null default '{}',
  sort_order integer not null default 0
);

-- ============================================================
-- events (no sort_order — matches src/lib/schema.ts's EventSchema exactly)
-- ============================================================
create table if not exists events (
  id text primary key,
  title text not null,
  event_date text not null,
  start_time text not null,
  description text not null,
  price integer check (price is null or price >= 0),
  image_url text,
  is_published boolean not null default false
);

-- ============================================================
-- gallery_images
-- ============================================================
create table if not exists gallery_images (
  id text primary key,
  image_url text,
  caption text,
  category text,
  sort_order integer not null default 0
);

-- ============================================================
-- reviews (no sort_order — matches ReviewSchema exactly)
-- ============================================================
create table if not exists reviews (
  id text primary key,
  author text not null,
  text text not null,
  rating integer not null check (rating >= 1 and rating <= 5),
  is_published boolean not null default false
);

-- ============================================================
-- Row Level Security: public can SELECT everything (the public site
-- reads without auth, exactly as the JSON store has no access control
-- at all today); INSERT/UPDATE/DELETE gets no policy for anon/authenticated
-- at all, so RLS default-denies writes for those roles once enabled.
-- The service role key (used server-side only, by the admin backend)
-- bypasses RLS entirely regardless of policies — the explicit
-- service_role policies below exist for clarity/documentation, not
-- because they're load-bearing.
-- ============================================================

do $$
declare
  t text;
begin
  for t in select unnest(array[
    'settings', 'toy_categories', 'toys', 'play_pricing',
    'party_packages', 'events', 'gallery_images', 'reviews'
  ])
  loop
    execute format('alter table %I enable row level security;', t);

    execute format('drop policy if exists %I on %I;', t || '_public_select', t);
    execute format(
      'create policy %I on %I for select to public using (true);',
      t || '_public_select', t
    );

    execute format('drop policy if exists %I on %I;', t || '_service_role_insert', t);
    execute format(
      'create policy %I on %I for insert to service_role with check (true);',
      t || '_service_role_insert', t
    );
    execute format('drop policy if exists %I on %I;', t || '_service_role_update', t);
    execute format(
      'create policy %I on %I for update to service_role using (true) with check (true);',
      t || '_service_role_update', t
    );
    execute format('drop policy if exists %I on %I;', t || '_service_role_delete', t);
    execute format(
      'create policy %I on %I for delete to service_role using (true);',
      t || '_service_role_delete', t
    );
  end loop;
end $$;
