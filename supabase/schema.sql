-- ============================================================================
-- SRT School Portal – Supabase Database, Storage & Auth RLS Setup
-- Run this entire script once in your Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. School Config Table (single-row JSONB document with id = 'main')
create table if not exists public.school_config (
  id text primary key default 'main',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Contact / Admission Enquiries Table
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

-- 3. Online Admission Applications Table
create table if not exists public.admission_applications (
  id text primary key,
  reference_id text not null,
  admission_number text not null,
  roll_number text not null,
  student_name text not null,
  batch text not null,
  gender text not null,
  date_of_birth text not null,
  class_and_section text not null,
  residence_type text not null,
  parent_name text not null,
  parent_phone text not null,
  parent_date_of_birth text not null,
  address text not null,
  user_id text not null,
  password text not null,
  google_mail_id text not null default '',
  confirmed boolean not null default true,
  status text not null check (status in ('Pending', 'Approved', 'Rejected')),
  submitted_at text not null,
  reviewed_at text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Table Grants for Supabase anon & authenticated roles (required alongside RLS)
-- ============================================================================

grant usage on schema public to anon, authenticated;

grant select on public.school_config to anon, authenticated;
grant insert, update on public.school_config to authenticated;

grant insert on public.enquiries to anon, authenticated;
grant select, delete on public.enquiries to authenticated;

grant select, insert on public.admission_applications to anon, authenticated;
grant update, delete on public.admission_applications to authenticated;

-- ============================================================================
-- Row Level Security (RLS)
-- Public visitors can read school_config and submit enquiries / admissions.
-- Only authenticated Supabase Admin users can edit config, manage admissions,
-- or read/delete enquiries & applications.
-- ============================================================================

alter table public.school_config enable row level security;
alter table public.enquiries enable row level security;
alter table public.admission_applications enable row level security;

-- school_config policies
drop policy if exists "Public can read school_config" on public.school_config;
create policy "Public can read school_config"
  on public.school_config for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert school_config" on public.school_config;
create policy "Admins can insert school_config"
  on public.school_config for insert
  to authenticated
  with check (true);

drop policy if exists "Admins can update school_config" on public.school_config;
create policy "Admins can update school_config"
  on public.school_config for update
  to authenticated
  using (true)
  with check (true);

-- enquiries policies
drop policy if exists "Public can submit enquiries" on public.enquiries;
create policy "Public can submit enquiries"
  on public.enquiries for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Admins can read enquiries" on public.enquiries;
create policy "Admins can read enquiries"
  on public.enquiries for select
  to authenticated
  using (true);

drop policy if exists "Admins can delete enquiries" on public.enquiries;
create policy "Admins can delete enquiries"
  on public.enquiries for delete
  to authenticated
  using (true);

-- admission_applications policies
drop policy if exists "Public can submit admission applications" on public.admission_applications;
create policy "Public can submit admission applications"
  on public.admission_applications for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Public can read admission numbers for auto-ordering" on public.admission_applications;
create policy "Public can read admission numbers for auto-ordering"
  on public.admission_applications for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can update admission applications" on public.admission_applications;
create policy "Admins can update admission applications"
  on public.admission_applications for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admins can delete admission applications" on public.admission_applications;
create policy "Admins can delete admission applications"
  on public.admission_applications for delete
  to authenticated
  using (true);

-- ============================================================================
-- Supabase Storage Bucket for School Images (logo, hero, gallery, ads, etc.)
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('school-assets', 'school-assets', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can view school-assets" on storage.objects;
create policy "Public can view school-assets"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'school-assets');

drop policy if exists "Admins can upload school-assets" on storage.objects;
create policy "Admins can upload school-assets"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'school-assets');

drop policy if exists "Admins can update school-assets" on storage.objects;
create policy "Admins can update school-assets"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'school-assets');

drop policy if exists "Admins can delete school-assets" on storage.objects;
create policy "Admins can delete school-assets"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'school-assets');

-- ============================================================================
-- Enable Realtime for live Admin -> Public Website synchronization
-- ============================================================================

alter publication supabase_realtime add table public.school_config;
alter publication supabase_realtime add table public.enquiries;
alter publication supabase_realtime add table public.admission_applications;
