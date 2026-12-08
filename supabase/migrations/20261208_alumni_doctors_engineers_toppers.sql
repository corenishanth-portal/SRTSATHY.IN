-- ============================================================================
-- Migration: Create Three Dedicated Alumni & Recent 5 Years Toppers Tables
-- Tables:
--   1. public.alumni_doctors       (Doctors of SRT with photo, marks, degree & college, top_priority)
--   2. public.alumni_engineers     (Engineers of SRT with photo, marks, degree & college, top_priority)
--   3. public.recent_toppers       (Recent 5 Years + Future Years Toppers with photo, marks, degree & college)
-- Safe to rerun multiple times in Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. Doctors of SRT Table
create table if not exists public.alumni_doctors (
  id text primary key,
  name text not null,
  photo text not null default '',
  marks text not null default '',
  degree_and_college text not null default '',
  description text not null default '',
  passing_year text not null default '',
  top_priority boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Engineers of SRT Table
create table if not exists public.alumni_engineers (
  id text primary key,
  name text not null,
  photo text not null default '',
  marks text not null default '',
  degree_and_college text not null default '',
  description text not null default '',
  passing_year text not null default '',
  top_priority boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Recent 5 Years Toppers Table
create table if not exists public.recent_toppers (
  id text primary key,
  academic_year text not null,
  grade text not null default 'Class XII (Higher Secondary)',
  name text not null,
  photo text not null default '',
  marks text not null default '',
  degree_and_college text not null default '',
  description text not null default '',
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Ensure full read/write access & RLS disabled (matching existing school tables)
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on public.alumni_doctors to anon, authenticated;
grant select, insert, update, delete on public.alumni_engineers to anon, authenticated;
grant select, insert, update, delete on public.recent_toppers to anon, authenticated;

alter table public.alumni_doctors disable row level security;
alter table public.alumni_engineers disable row level security;
alter table public.recent_toppers disable row level security;

create index if not exists idx_alumni_doctors_priority on public.alumni_doctors (top_priority desc, display_order asc);
create index if not exists idx_alumni_engineers_priority on public.alumni_engineers (top_priority desc, display_order asc);
create index if not exists idx_recent_toppers_year on public.recent_toppers (academic_year desc, display_order asc);

-- Enable Realtime on all 3 tables idempotently
do $rt_alumni$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'alumni_doctors'
  ) then
    alter publication supabase_realtime add table public.alumni_doctors;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'alumni_engineers'
  ) then
    alter publication supabase_realtime add table public.alumni_engineers;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'recent_toppers'
  ) then
    alter publication supabase_realtime add table public.recent_toppers;
  end if;
end $rt_alumni$;
