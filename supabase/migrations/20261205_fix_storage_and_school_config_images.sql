-- ============================================================================
-- Migration: Fix Supabase Storage RLS 403 ("new row violates row-level security policy")
-- and ensure school_config, hero_images, enquiries, and admission_applications tables
-- work cleanly with full read/write permissions.
-- Safe to run multiple times in Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. Ensure public bucket `school-assets` exists and accepts images & PDFs up to 50 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('school-assets', 'school-assets', true, 52428800, null)
on conflict (id) do update set
  public = true,
  file_size_limit = 52428800,
  allowed_mime_types = null;

-- 2. Drop any restrictive storage.objects policies for school-assets and grant full public access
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

-- 3. Ensure all core tables exist, have RLS disabled, and grant anon + authenticated access
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.school_config to anon, authenticated;
grant select, insert, update, delete on public.enquiries to anon, authenticated;
grant select, insert, update, delete on public.admission_applications to anon, authenticated;
grant select, insert, update, delete on public.hero_images to anon, authenticated;

alter table if exists public.school_config disable row level security;
alter table if exists public.enquiries disable row level security;
alter table if exists public.admission_applications disable row level security;
alter table if exists public.hero_images disable row level security;
