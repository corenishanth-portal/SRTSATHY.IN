-- ============================================================================
-- SRT Universal School – Complete Idempotent Supabase Schema, Storage & Realtime
-- Safe to run multiple times in Supabase Dashboard -> SQL Editor (no 42710 errors).
-- ============================================================================

-- 1. School Config Table (single-row JSONB document with id = 'main')
create table if not exists public.school_config (
  id text primary key default 'main',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Contact Messages & Admission Enquiries Table (Auto-deleted after 20 days)
create table if not exists public.enquiries (
  reference_id text primary key,
  student_name text not null,
  parent_name text not null,
  phone text not null,
  email text not null default '',
  class_applying_for text not null,
  board_preference text not null default '',
  medium_preference text not null default '',
  message text not null default '',
  submitted_at text not null,
  created_at timestamptz not null default now()
);

-- 3. Online Admission Applications Table (Matches Student & Parent Registration Form)
create table if not exists public.admission_applications (
  id text primary key,
  reference_id text not null,
  admission_number text not null,
  roll_number text not null default 'N/A',
  student_name text not null,
  batch text not null default '2026–2027',
  gender text not null default 'Male',
  date_of_birth text not null,
  class_and_section text not null,
  residence_type text not null default 'Dayscholar',
  parent_name text not null,
  parent_phone text not null,
  parent_date_of_birth text not null default 'N/A',
  address text not null,
  user_id text not null default 'online-admission',
  password text not null default 'N/A',
  google_mail_id text not null default '',
  confirmed boolean not null default true,
  status text not null check (status in ('Pending', 'Approved', 'Rejected')),
  submitted_at text not null,
  reviewed_at text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Disable RLS on Tables & Grant Full Privileges to anon & authenticated
-- ============================================================================

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on public.school_config to anon, authenticated;
grant select, insert, update, delete on public.enquiries to anon, authenticated;
grant select, insert, update, delete on public.admission_applications to anon, authenticated;

alter table public.school_config disable row level security;
alter table public.enquiries disable row level security;
alter table public.admission_applications disable row level security;

-- ============================================================================
-- Supabase Storage Bucket & Open Policies for school-assets
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('school-assets', 'school-assets', true, 52428800, null)
on conflict (id) do update set
  public = true,
  file_size_limit = 52428800,
  allowed_mime_types = null;

do $storage_pol$
declare
  pol record;
begin
  for pol in
    select policyname
    from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and (policyname ilike '%school-assets%' or policyname ilike '%school assets%' or policyname ilike '%Allow all access%')
  loop
    execute format('drop policy if exists %I on storage.objects', pol.policyname);
  end loop;
end $storage_pol$;

create policy "Allow all access to school-assets"
  on storage.objects for all
  to public
  using (bucket_id = 'school-assets')
  with check (bucket_id = 'school-assets');

-- ============================================================================
-- Idempotent Realtime Publication (prevents ERROR 42710 if already added)
-- ============================================================================

do $rt$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'school_config'
  ) then
    alter publication supabase_realtime add table public.school_config;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'enquiries'
  ) then
    alter publication supabase_realtime add table public.enquiries;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'admission_applications'
  ) then
    alter publication supabase_realtime add table public.admission_applications;
  end if;
end $rt$;

-- ============================================================================
-- Auto-delete Enquiries / Messages older than 20 days
-- ============================================================================

create index if not exists idx_enquiries_created_at on public.enquiries (created_at);

create or replace function public.delete_expired_enquiries()
returns void
language sql
as $fn$
  delete from public.enquiries
  where created_at < now() - interval '20 days';
$fn$;

-- 4. Hero Images Settings Table (Synced alongside school_config.data.heroSlides)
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

do $rt_hero$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'hero_images'
  ) then
    alter publication supabase_realtime add table public.hero_images;
  end if;
end $rt_hero$;

-- ============================================================================
-- Official Sample Records (safe to rerun; skipped if already present)
-- ============================================================================

insert into public.enquiries (
  reference_id, student_name, parent_name, phone, email,
  class_applying_for, board_preference, medium_preference, message, submitted_at
)
values (
  'SRT-MSG-2026-001',
  'Arjun Karthik',
  'Karthik Subramanian',
  '+91 94433 23000',
  'admissions@srtuniversalschool.edu.in',
  'Admissions & Scholarship Desk',
  'Tamil Nadu State Board (Matriculation)',
  'English Medium',
  'Enquiry for Class I admission and school transport availability in Sathyamangalam.',
  '04 Dec 2026, 10:00 am'
)
on conflict (reference_id) do nothing;

insert into public.admission_applications (
  id, reference_id, admission_number, roll_number, student_name, batch,
  gender, date_of_birth, class_and_section, residence_type, parent_name,
  parent_phone, parent_date_of_birth, address, user_id, password,
  google_mail_id, confirmed, status, submitted_at
)
values (
  'adm-official-sample-001',
  'SRT-ADM-2026-001',
  'AD101',
  'N/A',
  'Harini Sundaram',
  '2026–2027',
  'Female',
  '2018-06-15',
  'Class II',
  'Dayscholar',
  'Sundaram Natarajan',
  '+91 94433 23000',
  'N/A',
  'SRT Gardens, SH-15, Mettupalayam Road, Sathyamangalam, Erode, TN 638402',
  'online-admission',
  'N/A',
  'parent@srtuniversalschool.edu.in',
  true,
  'Pending',
  '04 Dec 2026, 10:00 am'
)
on conflict (id) do nothing;

-- ============================================================================
-- 5. Alumni & Recent 5 Years Toppers Tables
--    - public.alumni_doctors
--    - public.alumni_engineers
--    - public.recent_toppers
-- ============================================================================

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

grant select, insert, update, delete on public.alumni_doctors to anon, authenticated;
grant select, insert, update, delete on public.alumni_engineers to anon, authenticated;
grant select, insert, update, delete on public.recent_toppers to anon, authenticated;

alter table public.alumni_doctors disable row level security;
alter table public.alumni_engineers disable row level security;
alter table public.recent_toppers disable row level security;

create index if not exists idx_alumni_doctors_priority on public.alumni_doctors (top_priority desc, display_order asc);
create index if not exists idx_alumni_engineers_priority on public.alumni_engineers (top_priority desc, display_order asc);
create index if not exists idx_recent_toppers_year on public.recent_toppers (academic_year desc, display_order asc);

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

-- ============================================================================
-- 6. Overall Campus Videos, Latest Event Videos & Event Photo Galleries
--    - public.campus_videos
--    - public.latest_event_videos
--    - public.event_galleries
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
