-- ============================================================================
-- Migration: Hero Image Display Settings (Fit Mode, Focus Position, Bg Color, Overlay)
-- Safe & idempotent: adds hero_images table and columns with safe defaults.
-- ============================================================================

create table if not exists public.hero_images (
  id text primary key,
  slide_index integer not null default 0,
  image_url text not null default '',
  fit_mode text not null default 'contain',
  object_position text not null default 'center center',
  bg_color text not null default '#020617',
  blurred_fill boolean not null default false,
  overlay_opacity integer not null default 55,
  updated_at timestamptz not null default now()
);

alter table public.hero_images add column if not exists slide_index integer not null default 0;
alter table public.hero_images add column if not exists image_url text not null default '';
alter table public.hero_images add column if not exists fit_mode text not null default 'contain';
alter table public.hero_images add column if not exists object_position text not null default 'center center';
alter table public.hero_images add column if not exists bg_color text not null default '#020617';
alter table public.hero_images add column if not exists blurred_fill boolean not null default false;
alter table public.hero_images add column if not exists overlay_opacity integer not null default 55;
alter table public.hero_images add column if not exists updated_at timestamptz not null default now();

grant select, insert, update, delete on public.hero_images to anon, authenticated;
alter table public.hero_images disable row level security;

do $rt$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'hero_images'
  ) then
    alter publication supabase_realtime add table public.hero_images;
  end if;
end $rt$;
