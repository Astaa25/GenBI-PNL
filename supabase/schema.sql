-- ============================================================================
-- Skema Database Website Resmi GenBI Komisariat Politeknik Negeri Lhokseumawe
-- Supabase PostgreSQL + Row Level Security (RLS)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES (Admin Users & Roles)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null default 'editor' check (role in ('super_admin', 'editor')),
  avatar_url text,
  division_label text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. SITE SETTINGS (Key-value JSONB configuration)
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);

-- 3. DIVISIONS
create table if not exists public.divisions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  short_label text not null,
  description text not null,
  head_name text,
  icon_name text not null default 'Users',
  accent_color text not null default '#0B4FA3',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. MEMBERS (Struktur Pengurus)
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  role_title text not null,
  division_id uuid references public.divisions(id) on delete set null,
  division_name text not null,
  department text,
  cohort_period text not null default '2025-2026',
  photo_url text,
  instagram_url text,
  bio text,
  is_bph boolean not null default false,
  sort_order int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. PROGRAMS (Program dan Kegiatan)
create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  category text not null default 'Pendidikan',
  division_name text not null default 'Pendidikan',
  summary text not null,
  description text not null,
  location text,
  event_date date,
  participant_count int not null default 0,
  impact_metric text,
  cover_image text,
  gallery_urls jsonb not null default '[]'::jsonb,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. EVENTS (Agenda)
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null,
  event_date timestamptz not null,
  end_date timestamptz,
  location text not null,
  category text not null default 'Kegiatan',
  status text not null default 'upcoming' check (status in ('upcoming', 'completed', 'cancelled')),
  registration_url text,
  is_highlight boolean not null default false,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. POSTS (Berita dan Artikel)
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text not null,
  content text not null,
  category text not null default 'Berita Kegiatan',
  tags text[] not null default '{}',
  cover_image text,
  status text not null default 'draft' check (status in ('draft', 'pending_review', 'published', 'scheduled')),
  published_at timestamptz,
  scheduled_for timestamptz,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null default 'Tim Pubsos GenBI PNL',
  views_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. LITERACY ARTICLES (Pojok Literasi Keuangan)
create table if not exists public.literacy_articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  topic text not null default 'QRIS',
  summary text not null,
  content text not null,
  infographic_url text,
  read_time_minutes int not null default 4,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. GALLERY ALBUMS & ITEMS
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  title text not null,
  activity_name text not null,
  location text,
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  media_url text not null,
  thumbnail_url text,
  caption text,
  captured_date date,
  photos jsonb not null default '[]'::jsonb,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

-- 10. ACHIEVEMENTS & TESTIMONIALS
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  recipient text not null,
  year text not null,
  level text not null default 'Nasional',
  description text,
  image_url text,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  person_name text not null,
  role_label text not null,
  cohort text not null,
  quote text not null,
  avatar_url text,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

-- 11. MESSAGES (Aspirasi & Buku Tamu)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null,
  sender_email text not null,
  sender_affiliation text,
  category text not null default 'Aspirasi',
  subject text not null,
  message text not null,
  status text not null default 'unread' check (status in ('unread', 'read', 'archived')),
  created_at timestamptz not null default now()
);

-- 12. MEDIA ASSETS
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  file_url text not null,
  mime_type text not null,
  size_bytes int not null default 0,
  alt_text text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 13. AUDIT LOGS
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Helper Function for Role Checks & Updated At Trigger
-- ============================================================================

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.current_admin_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles
  where id = auth.uid() and is_active = true
  limit 1;
$$;

create or replace function public.is_admin_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_admin_role() in ('super_admin', 'editor');
$$;

create or replace function public.is_editor_or_super()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_admin_role() in ('super_admin', 'editor');
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_admin_role() = 'super_admin';
$$;

-- Updated_at triggers
drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles for each row execute function public.handle_updated_at();

drop trigger if exists trg_divisions_updated on public.divisions;
create trigger trg_divisions_updated before update on public.divisions for each row execute function public.handle_updated_at();

drop trigger if exists trg_members_updated on public.members;
create trigger trg_members_updated before update on public.members for each row execute function public.handle_updated_at();

drop trigger if exists trg_programs_updated on public.programs;
create trigger trg_programs_updated before update on public.programs for each row execute function public.handle_updated_at();

drop trigger if exists trg_events_updated on public.events;
create trigger trg_events_updated before update on public.events for each row execute function public.handle_updated_at();

drop trigger if exists trg_posts_updated on public.posts;
create trigger trg_posts_updated before update on public.posts for each row execute function public.handle_updated_at();

drop trigger if exists trg_literacy_updated on public.literacy_articles;
create trigger trg_literacy_updated before update on public.literacy_articles for each row execute function public.handle_updated_at();

-- ============================================================================
-- Enable Row Level Security (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.divisions enable row level security;
alter table public.members enable row level security;
alter table public.programs enable row level security;
alter table public.events enable row level security;
alter table public.posts enable row level security;
alter table public.literacy_articles enable row level security;
alter table public.gallery_items enable row level security;
alter table public.achievements enable row level security;
alter table public.testimonials enable row level security;
alter table public.messages enable row level security;
alter table public.media_assets enable row level security;
alter table public.audit_logs enable row level security;

-- Safe column upgrades for existing deployments
alter table public.members add column if not exists instagram_url text;
alter table public.members add column if not exists is_bph boolean not null default false;
alter table public.programs add column if not exists participant_count int not null default 0;
alter table public.programs add column if not exists impact_metric text;
alter table public.programs add column if not exists gallery_urls jsonb not null default '[]'::jsonb;
alter table public.gallery_items add column if not exists slug text;
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.gallery_items'::regclass
      and contype = 'u'
      and conname = 'gallery_items_slug_key'
  ) then
    alter table public.gallery_items add constraint gallery_items_slug_key unique (slug);
  end if;
end $$;
alter table public.gallery_items add column if not exists location text;
alter table public.gallery_items add column if not exists photos jsonb not null default '[]'::jsonb;
alter table public.achievements add column if not exists image_url text;
alter table public.testimonials add column if not exists avatar_url text;

-- PROFILES policies
drop policy if exists "Admins can view profiles" on public.profiles;
create policy "Admins can view profiles" on public.profiles for select using (public.is_admin_member());
drop policy if exists "Super admins manage profiles" on public.profiles;
create policy "Super admins manage profiles" on public.profiles for all using (public.is_super_admin()) with check (public.is_super_admin());

-- SITE SETTINGS policies
drop policy if exists "Public read site settings" on public.site_settings;
create policy "Public read site settings" on public.site_settings for select using (true);
drop policy if exists "Super admins & editors update site settings" on public.site_settings;
create policy "Super admins & editors update site settings" on public.site_settings for all using (public.is_editor_or_super()) with check (public.is_editor_or_super());

-- DIVISIONS policies
drop policy if exists "Public read divisions" on public.divisions;
create policy "Public read divisions" on public.divisions for select using (true);
drop policy if exists "Editors manage divisions" on public.divisions;
create policy "Editors manage divisions" on public.divisions for all using (public.is_editor_or_super()) with check (public.is_editor_or_super());

-- MEMBERS policies
drop policy if exists "Public read published members" on public.members;
create policy "Public read published members" on public.members for select using (is_published = true or public.is_admin_member());
drop policy if exists "Editors manage members" on public.members;
create policy "Editors manage members" on public.members for all using (public.is_editor_or_super()) with check (public.is_editor_or_super());

-- PROGRAMS policies
drop policy if exists "Public read published programs" on public.programs;
create policy "Public read published programs" on public.programs for select using (is_published = true or public.is_admin_member());
drop policy if exists "Editors manage programs" on public.programs;
create policy "Editors manage programs" on public.programs for all using (public.is_editor_or_super()) with check (public.is_editor_or_super());

-- EVENTS policies
drop policy if exists "Public read published events" on public.events;
create policy "Public read published events" on public.events for select using (is_published = true or public.is_admin_member());
drop policy if exists "Editors manage events" on public.events;
create policy "Editors manage events" on public.events for all using (public.is_editor_or_super()) with check (public.is_editor_or_super());

-- POSTS policies
drop policy if exists "Public read published posts" on public.posts;
create policy "Public read published posts" on public.posts
  for select using (
    (status = 'published' and (published_at is null or published_at <= now()))
    or (status = 'scheduled' and scheduled_for is not null and scheduled_for <= now())
    or public.is_admin_member()
  );

drop policy if exists "Editors manage all posts" on public.posts;
create policy "Editors manage all posts" on public.posts
  for all using (public.is_editor_or_super()) with check (public.is_editor_or_super());

-- LITERACY ARTICLES policies
drop policy if exists "Public read published literacy" on public.literacy_articles;
create policy "Public read published literacy" on public.literacy_articles for select using (is_published = true or public.is_admin_member());
drop policy if exists "Editors manage literacy" on public.literacy_articles;
create policy "Editors manage literacy" on public.literacy_articles for all using (public.is_editor_or_super()) with check (public.is_editor_or_super());

-- GALLERY policies
drop policy if exists "Public read published gallery" on public.gallery_items;
create policy "Public read published gallery" on public.gallery_items for select using (is_published = true or public.is_admin_member());
drop policy if exists "Editors manage gallery" on public.gallery_items;
create policy "Editors manage gallery" on public.gallery_items for all using (public.is_editor_or_super()) with check (public.is_editor_or_super());

-- ACHIEVEMENTS & TESTIMONIALS policies
drop policy if exists "Public read published achievements" on public.achievements;
create policy "Public read published achievements" on public.achievements for select using (is_published = true or public.is_admin_member());
drop policy if exists "Editors manage achievements" on public.achievements;
create policy "Editors manage achievements" on public.achievements for all using (public.is_editor_or_super()) with check (public.is_editor_or_super());

drop policy if exists "Public read published testimonials" on public.testimonials;
create policy "Public read published testimonials" on public.testimonials for select using (is_published = true or public.is_admin_member());
drop policy if exists "Editors manage testimonials" on public.testimonials;
create policy "Editors manage testimonials" on public.testimonials for all using (public.is_editor_or_super()) with check (public.is_editor_or_super());

-- MESSAGES policies (Public insert only; admin read/manage)
drop policy if exists "Public insert messages" on public.messages;
create policy "Public insert messages" on public.messages for insert with check (true);
drop policy if exists "Editors read and update messages" on public.messages;
create policy "Editors read and update messages" on public.messages for select using (public.is_editor_or_super());
drop policy if exists "Editors manage messages" on public.messages;
create policy "Editors manage messages" on public.messages for update using (public.is_editor_or_super());
drop policy if exists "Super admins delete messages" on public.messages;
create policy "Super admins delete messages" on public.messages for delete using (public.is_super_admin());

-- MEDIA ASSETS & AUDIT LOGS
drop policy if exists "Public read media assets" on public.media_assets;
create policy "Public read media assets" on public.media_assets for select using (true);
drop policy if exists "Admins upload media" on public.media_assets;
create policy "Admins upload media" on public.media_assets for insert with check (public.is_admin_member());
drop policy if exists "Editors delete media" on public.media_assets;
create policy "Editors delete media" on public.media_assets for delete using (public.is_editor_or_super());

drop policy if exists "Admins view audit logs" on public.audit_logs;
create policy "Admins view audit logs" on public.audit_logs for select using (public.is_admin_member());
drop policy if exists "Admins insert audit logs" on public.audit_logs;
create policy "Admins insert audit logs" on public.audit_logs for insert with check (public.is_admin_member());

-- ============================================================================
-- Storage Bucket Setup (Jalankan di SQL Editor Supabase)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('genbi-media', 'genbi-media', true)
on conflict (id) do nothing;

drop policy if exists "Public read genbi-media" on storage.objects;
create policy "Public read genbi-media"
  on storage.objects for select
  using (bucket_id = 'genbi-media');

drop policy if exists "Authenticated admins upload genbi-media" on storage.objects;
create policy "Authenticated admins upload genbi-media"
  on storage.objects for insert
  with check (bucket_id = 'genbi-media' and public.is_admin_member());

drop policy if exists "Editors update genbi-media" on storage.objects;
create policy "Editors update genbi-media"
  on storage.objects for update
  using (bucket_id = 'genbi-media' and public.is_editor_or_super());

drop policy if exists "Editors delete genbi-media" on storage.objects;
create policy "Editors delete genbi-media"
  on storage.objects for delete
  using (bucket_id = 'genbi-media' and public.is_editor_or_super());

-- ============================================================================
-- Table & Schema Grants (Wajib agar REST API anon & authenticated bisa akses)
-- ============================================================================
grant usage on schema public to anon, authenticated;

grant select on
  public.site_settings,
  public.divisions,
  public.members,
  public.programs,
  public.events,
  public.posts,
  public.literacy_articles,
  public.gallery_items,
  public.achievements,
  public.testimonials,
  public.media_assets
to anon;

grant insert on public.messages to anon;

grant all on all tables in schema public to authenticated;
grant all on all sequences in schema public to authenticated;

