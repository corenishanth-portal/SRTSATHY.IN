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
-- Table Grants & Disable RLS on all tables (as requested)
-- ============================================================================

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on public.school_config to anon, authenticated;
grant select, insert, update, delete on public.enquiries to anon, authenticated;
grant select, insert, update, delete on public.admission_applications to anon, authenticated;

alter table public.school_config disable row level security;
alter table public.enquiries disable row level security;
alter table public.admission_applications disable row level security;

drop policy if exists "Public can read school_config" on public.school_config;
drop policy if exists "Admins can insert school_config" on public.school_config;
drop policy if exists "Admins can update school_config" on public.school_config;

drop policy if exists "Public can submit enquiries" on public.enquiries;
drop policy if exists "Admins can read enquiries" on public.enquiries;
drop policy if exists "Admins can delete enquiries" on public.enquiries;

drop policy if exists "Public can submit admission applications" on public.admission_applications;
drop policy if exists "Public can read admission numbers for auto-ordering" on public.admission_applications;
drop policy if exists "Admins can update admission applications" on public.admission_applications;
drop policy if exists "Admins can delete admission applications" on public.admission_applications;

-- ============================================================================
-- Supabase Storage Bucket for School Images (logo, hero, gallery, ads, etc.)
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('school-assets', 'school-assets', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can view school-assets" on storage.objects;
drop policy if exists "Admins can upload school-assets" on storage.objects;
drop policy if exists "Admins can update school-assets" on storage.objects;
drop policy if exists "Admins can delete school-assets" on storage.objects;
drop policy if exists "Allow all access to school-assets" on storage.objects;

create policy "Allow all access to school-assets"
  on storage.objects for all
  to anon, authenticated
  using (bucket_id = 'school-assets')
  with check (bucket_id = 'school-assets');

-- ============================================================================
-- Enable Realtime for live Admin -> Public Website synchronization
-- ============================================================================

alter publication supabase_realtime add table public.school_config;
alter publication supabase_realtime add table public.enquiries;
alter publication supabase_realtime add table public.admission_applications;

-- ============================================================================
-- Auto-delete Enquiries / Messages older than 20 days in Database
-- ============================================================================

create index if not exists idx_enquiries_created_at on public.enquiries (created_at);

create or replace function public.delete_expired_enquiries()
returns void
language sql
as $$
  delete from public.enquiries
  where created_at < now() - interval '20 days';
$$;

-- ============================================================================
-- Seed Sample Rows for enquiries & admission_applications (safe if already populated)
-- ============================================================================

insert into public.enquiries (
  reference_id, student_name, parent_name, phone, email,
  class_applying_for, board_preference, medium_preference, message, submitted_at
)
values (
  'SRT-ENQ-SAMPLE-001',
  'Sample Student',
  'Sample Parent',
  '+91 94433 23000',
  'admissions@srtuniversalschool.edu.in',
  'LKG',
  'Tamil Nadu State Board (Matriculation)',
  'English Medium',
  'Sample admission enquiry record. You can delete this anytime from Admin.',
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
  'adm-sample-001',
  'SRT-ADM-SAMPLE-001',
  'AD101',
  '-',
  'Sample Applicant',
  '2026-2027',
  'Male',
  '2018-05-15',
  'Class II',
  'Dayscholar',
  'Sample Guardian',
  '+91 94433 23000',
  '-',
  'SRT Gardens, Sathyamangalam, Erode District',
  'applicant',
  'portal-user',
  'sample@example.com',
  true,
  'Pending',
  '04 Dec 2026, 10:00 am'
)
on conflict (id) do nothing;
