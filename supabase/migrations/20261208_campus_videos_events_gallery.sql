-- ============================================================================
-- Migration: Three Dedicated Media & Event Gallery Tables
--   1. public.campus_videos       (Overall Campus Showcase Videos + Likes)
--   2. public.latest_event_videos (Latest Events Video Carousel · YouTube Embed)
--   3. public.event_galleries     (Event-based Campus Photo Gallery Albums)
-- Safe to rerun multiple times in Supabase Dashboard -> SQL Editor.
-- ============================================================================

create table if not exists public.campus_videos (
  id text primary key,
  title text not null,
  subtitle text not null default '',
  video_url text not null,
  likes_count integer not null default 0,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.latest_event_videos (
  id text primary key,
  badge_label text not null default 'LATEST CELEBRATION',
  title text not null,
  youtube_url text not null,
  description text not null default '',
  event_date text not null default '',
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.event_galleries (
  id text primary key,
  title text not null,
  category text not null default 'Annual Day',
  event_date text not null default '',
  description text not null default '',
  photos jsonb not null default '[]'::jsonb,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.campus_videos to anon, authenticated;
grant select, insert, update, delete on public.latest_event_videos to anon, authenticated;
grant select, insert, update, delete on public.event_galleries to anon, authenticated;

alter table public.campus_videos disable row level security;
alter table public.latest_event_videos disable row level security;
alter table public.event_galleries disable row level security;

create index if not exists idx_campus_videos_order on public.campus_videos (display_order asc);
create index if not exists idx_latest_event_videos_order on public.latest_event_videos (display_order asc);
create index if not exists idx_event_galleries_order on public.event_galleries (display_order asc);

do $rt_media$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'campus_videos'
  ) then
    alter publication supabase_realtime add table public.campus_videos;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'latest_event_videos'
  ) then
    alter publication supabase_realtime add table public.latest_event_videos;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'event_galleries'
  ) then
    alter publication supabase_realtime add table public.event_galleries;
  end if;
end $rt_media$;
