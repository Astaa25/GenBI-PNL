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


-- ============================================================================
-- Migrasi Sistem Formulir Mandiri GenBI Komisariat PNL
-- Tanggal: 2026-12-01
-- Mencakup tabel relasional forms, form_questions, form_responses,
-- form_response_answers, constraint UNIQUE kode formulir, trigger, RLS,
-- dan RPC atomik untuk akses publik serta pengiriman respons.
-- Aman dijalankan secara idempoten tanpa menghapus data yang sudah ada.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. FORMS
create table if not exists public.forms (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  slug text unique,
  title text not null,
  description text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  is_active boolean not null default false,
  accepting_responses boolean not null default true,
  confirmation_message text not null default 'Terima kasih! Respons Anda telah tercatat.',
  closed_message text not null default 'Formulir ini sudah ditutup dan tidak lagi menerima jawaban.',
  limit_one_response_per_user boolean not null default false,
  show_progress_bar boolean not null default false,
  shuffle_questions boolean not null default false,
  enable_deadline boolean not null default false,
  close_at timestamptz,
  enable_response_limit boolean not null default false,
  max_responses int check (max_responses is null or max_responses >= 1),
  email_collection_mode text not null default 'none' check (email_collection_mode in ('none', 'input', 'google_verified')),
  allow_response_copy boolean not null default false,
  auto_send_response_copy boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint forms_code_format_chk check (code is null or code ~ '^[A-Z0-9]{6,20}$')
);

create index if not exists idx_forms_status_published on public.forms(status, published_at desc);

-- 2. FORM QUESTIONS
create table if not exists public.form_questions (
  id text primary key,
  form_id uuid not null references public.forms(id) on delete cascade,
  type text not null check (type in (
    'short_text', 'paragraph', 'multiple_choice', 'checkbox',
    'dropdown', 'date', 'time', 'number', 'file', 'section_header'
  )),
  label text not null,
  description text not null default '',
  required boolean not null default false,
  options jsonb not null default '[]'::jsonb,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_form_questions_form_order on public.form_questions(form_id, sort_order);

-- 3. FORM RESPONSES
create table if not exists public.form_responses (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.forms(id) on delete cascade,
  submitter_name text,
  submitter_email text,
  responder_key text,
  email_verified boolean not null default false,
  copy_requested boolean not null default false,
  copy_sent boolean not null default false,
  answers jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now()
);

create index if not exists idx_form_responses_form_submitted on public.form_responses(form_id, submitted_at desc);
create index if not exists idx_form_responses_responder_key on public.form_responses(form_id, responder_key) where responder_key is not null;
create index if not exists idx_form_responses_email on public.form_responses(form_id, lower(submitter_email)) where submitter_email is not null;

-- 4. FORM RESPONSE ANSWERS (Relasional per pertanyaan & respons)
create table if not exists public.form_response_answers (
  id uuid primary key default gen_random_uuid(),
  response_id uuid not null references public.form_responses(id) on delete cascade,
  form_id uuid not null references public.forms(id) on delete cascade,
  question_id text not null references public.form_questions(id) on delete cascade,
  answer_text text,
  answer_number numeric,
  answer_values jsonb,
  created_at timestamptz not null default now(),
  constraint uq_form_response_answers_pair unique (response_id, question_id)
);

create index if not exists idx_form_response_answers_form_q on public.form_response_answers(form_id, question_id);

-- ============================================================================
-- Triggers (updated_at & immutable code once published)
-- ============================================================================

create or replace function public.preserve_form_code_and_sync_flags()
returns trigger
language plpgsql
as $$
begin
  -- Kode unik tidak boleh berubah setelah ditetapkan
  if tg_op = 'UPDATE' and old.code is not null then
    new.code := old.code;
  end if;

  if new.code is not null then
    new.code := upper(trim(new.code));
    if new.slug is null or new.slug = '' then
      new.slug := new.code;
    end if;
  end if;

  -- Sinkronisasi konsisten antara status dan flag lama
  if new.status = 'draft' then
    new.is_active := false;
    new.accepting_responses := false;
  elsif new.status = 'published' then
    new.is_active := true;
    new.accepting_responses := true;
    if new.published_at is null then
      new.published_at := now();
    end if;
  elsif new.status = 'closed' then
    new.is_active := true;
    new.accepting_responses := false;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_forms_updated on public.forms;
create trigger trg_forms_updated
  before update on public.forms
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_forms_preserve_code on public.forms;
create trigger trg_forms_preserve_code
  before insert or update on public.forms
  for each row execute function public.preserve_form_code_and_sync_flags();

drop trigger if exists trg_form_questions_updated on public.form_questions;
create trigger trg_form_questions_updated
  before update on public.form_questions
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- Helper & RPC Functions for Public Access and Atomic Submission
-- ============================================================================

create or replace function public.is_form_publicly_available(p_form_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.forms f
    where f.id = p_form_id
      and f.status = 'published'
      and f.is_active = true
      and f.accepting_responses = true
      and (f.enable_deadline = false or f.close_at is null or f.close_at > now())
      and (
        f.enable_response_limit = false
        or f.max_responses is null
        or (select count(*) from public.form_responses r where r.form_id = f.id) < f.max_responses
      )
  );
$$;

create or replace function public.get_public_forms_catalog()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  select coalesce(jsonb_agg(item order by published_at desc nulls last, created_at desc), '[]'::jsonb)
  into v_result
  from (
    select
      jsonb_build_object(
        'form', jsonb_build_object(
          'id', f.id,
          'code', f.code,
          'slug', coalesce(f.code, f.slug, f.id::text),
          'title', f.title,
          'description', f.description,
          'status', f.status,
          'isActive', f.is_active,
          'acceptingResponses', f.accepting_responses,
          'confirmationMessage', f.confirmation_message,
          'closedMessage', f.closed_message,
          'limitOneResponsePerUser', f.limit_one_response_per_user,
          'showProgressBar', f.show_progress_bar,
          'shuffleQuestions', f.shuffle_questions,
          'enableDeadline', f.enable_deadline,
          'closeAt', f.close_at,
          'enableResponseLimit', f.enable_response_limit,
          'maxResponses', f.max_responses,
          'emailCollectionMode', f.email_collection_mode,
          'allowResponseCopy', f.allow_response_copy,
          'autoSendResponseCopy', f.auto_send_response_copy,
          'publishedAt', f.published_at,
          'createdAt', f.created_at,
          'updatedAt', f.updated_at,
          'fields', coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'id', q.id,
                'type', q.type,
                'label', q.label,
                'description', q.description,
                'required', q.required,
                'options', q.options,
                'sortOrder', q.sort_order
              ) order by q.sort_order asc
            )
            from public.form_questions q
            where q.form_id = f.id
          ), '[]'::jsonb)
        ),
        'availability', jsonb_build_object(
          'open', true,
          'currentCount', (select count(*)::int from public.form_responses r where r.form_id = f.id),
          'maxResponses', case when f.enable_response_limit then f.max_responses else null end
        )
      ) as item,
      f.published_at,
      f.created_at
    from public.forms f
    where public.is_form_publicly_available(f.id) = true
  ) t;

  return v_result;
end;
$$;

create or replace function public.get_public_form_by_code(
  p_code text,
  p_responder_key text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_form public.forms%rowtype;
  v_count int;
  v_open boolean := true;
  v_reason text := null;
  v_message text := null;
  v_already_submitted boolean := false;
  v_questions jsonb := '[]'::jsonb;
  v_lookup text := upper(trim(coalesce(p_code, '')));
begin
  if v_lookup = '' then
    return null;
  end if;

  select * into v_form
  from public.forms f
  where (upper(f.code) = v_lookup or upper(coalesce(f.slug, '')) = v_lookup)
    and f.status <> 'draft'
  limit 1;

  if not found then
    return null;
  end if;

  select count(*)::int into v_count
  from public.form_responses r
  where r.form_id = v_form.id;

  if v_form.status = 'closed' or not v_form.accepting_responses or not v_form.is_active then
    v_open := false;
    v_reason := 'closed_manual';
    v_message := coalesce(nullif(trim(v_form.closed_message), ''), 'Formulir ini sudah ditutup dan tidak lagi menerima jawaban.');
  elsif v_form.enable_deadline and v_form.close_at is not null and now() >= v_form.close_at then
    v_open := false;
    v_reason := 'deadline_passed';
    v_message := coalesce(nullif(trim(v_form.closed_message), ''), 'Batas waktu pengisian formulir ini telah berakhir.');
  elsif v_form.enable_response_limit and v_form.max_responses is not null and v_count >= v_form.max_responses then
    v_open := false;
    v_reason := 'limit_reached';
    v_message := coalesce(
      nullif(trim(v_form.closed_message), ''),
      format('Kuota pengisian formulir telah penuh (%s/%s responden).', v_count, v_form.max_responses)
    );
  end if;

  if v_form.limit_one_response_per_user and nullif(trim(coalesce(p_responder_key, '')), '') is not null then
    select exists(
      select 1 from public.form_responses r
      where r.form_id = v_form.id
        and r.responder_key = trim(p_responder_key)
    ) into v_already_submitted;
  end if;

  -- Pertanyaan hanya diberikan ke publik jika formulir sedang terbuka
  if v_open and not v_already_submitted then
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'id', q.id,
        'type', q.type,
        'label', q.label,
        'description', q.description,
        'required', q.required,
        'options', q.options,
        'sortOrder', q.sort_order
      ) order by q.sort_order asc
    ), '[]'::jsonb)
    into v_questions
    from public.form_questions q
    where q.form_id = v_form.id;
  end if;

  return jsonb_build_object(
    'form', jsonb_build_object(
      'id', v_form.id,
      'code', coalesce(v_form.code, v_form.slug, v_form.id::text),
      'slug', coalesce(v_form.code, v_form.slug, v_form.id::text),
      'title', v_form.title,
      'description', v_form.description,
      'status', v_form.status,
      'isActive', v_form.is_active,
      'acceptingResponses', v_form.accepting_responses,
      'confirmationMessage', v_form.confirmation_message,
      'closedMessage', v_form.closed_message,
      'limitOneResponsePerUser', v_form.limit_one_response_per_user,
      'showProgressBar', v_form.show_progress_bar,
      'shuffleQuestions', v_form.shuffle_questions,
      'enableDeadline', v_form.enable_deadline,
      'closeAt', v_form.close_at,
      'enableResponseLimit', v_form.enable_response_limit,
      'maxResponses', v_form.max_responses,
      'emailCollectionMode', v_form.email_collection_mode,
      'allowResponseCopy', v_form.allow_response_copy,
      'autoSendResponseCopy', v_form.auto_send_response_copy,
      'publishedAt', v_form.published_at,
      'createdAt', v_form.created_at,
      'updatedAt', v_form.updated_at,
      'fields', v_questions
    ),
    'availability', jsonb_build_object(
      'open', v_open,
      'reason', v_reason,
      'message', v_message,
      'currentCount', v_count,
      'maxResponses', case when v_form.enable_response_limit then v_form.max_responses else null end,
      'alreadySubmitted', v_already_submitted
    )
  );
end;
$$;

create or replace function public.submit_public_form_response(
  p_form_id uuid,
  p_answers jsonb,
  p_submitter_name text default null,
  p_submitter_email text default null,
  p_responder_key text default null,
  p_email_verified boolean default false,
  p_copy_requested boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_form public.forms%rowtype;
  v_count int;
  v_q public.form_questions%rowtype;
  v_raw jsonb;
  v_text text;
  v_num numeric;
  v_arr_len int;
  v_elem text;
  v_opt_valid boolean;
  v_email text := nullif(lower(trim(coalesce(p_submitter_email, ''))), '');
  v_name text := nullif(trim(coalesce(p_submitter_name, '')), '');
  v_resp_key text := nullif(trim(coalesce(p_responder_key, '')), '');
  v_response_id uuid;
  v_submitted_at timestamptz := now();
  v_sanitized_answers jsonb := '{}'::jsonb;
begin
  select * into v_form
  from public.forms
  where id = p_form_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Formulir tidak ditemukan.');
  end if;

  if v_form.status = 'draft' or not v_form.is_active then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Formulir belum dipublikasikan.');
  end if;

  if v_form.status = 'closed' or not v_form.accepting_responses then
    return jsonb_build_object(
      'ok', false,
      'status', 403,
      'error', coalesce(nullif(trim(v_form.closed_message), ''), 'Formulir ini sudah ditutup dan tidak lagi menerima jawaban.')
    );
  end if;

  if v_form.enable_deadline and v_form.close_at is not null and now() >= v_form.close_at then
    return jsonb_build_object(
      'ok', false,
      'status', 403,
      'error', coalesce(nullif(trim(v_form.closed_message), ''), 'Batas waktu pengisian formulir ini telah berakhir.')
    );
  end if;

  select count(*)::int into v_count
  from public.form_responses
  where form_id = v_form.id;

  if v_form.enable_response_limit and v_form.max_responses is not null and v_count >= v_form.max_responses then
    return jsonb_build_object(
      'ok', false,
      'status', 403,
      'error', format('Kuota pengisian formulir telah penuh (%s/%s responden).', v_count, v_form.max_responses)
    );
  end if;

  if v_form.email_collection_mode = 'input' and (v_email is null or v_email !~ '^[^@[[:space:]]]+@[^@[[:space:]]+\.[^@[[:space:]]]+$') then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'Alamat email yang valid wajib diisi.');
  elsif v_form.email_collection_mode = 'google_verified' and (not coalesce(p_email_verified, false) or v_email is null) then
    return jsonb_build_object('ok', false, 'status', 403, 'error', 'Formulir ini mewajibkan verifikasi akun Google.');
  elsif v_email is not null and v_email !~ '^[^@[[:space:]]]+@[^@[[:space:]]+\.[^@[[:space:]]]+$' then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'Format alamat email tidak valid.');
  end if;

  if v_form.limit_one_response_per_user then
    if v_email is not null and exists (
      select 1 from public.form_responses
      where form_id = v_form.id and lower(submitter_email) = v_email
    ) then
      return jsonb_build_object('ok', false, 'status', 409, 'error', 'Email ini sudah pernah digunakan untuk mengisi formulir ini.');
    end if;

    if v_resp_key is not null and exists (
      select 1 from public.form_responses
      where form_id = v_form.id and responder_key = v_resp_key
    ) then
      return jsonb_build_object('ok', false, 'status', 409, 'error', 'Anda sudah pernah mengirimkan respons untuk formulir ini.');
    end if;
  end if;

  -- Validasi seluruh pertanyaan sebelum insert
  for v_q in
    select * from public.form_questions where form_id = v_form.id order by sort_order asc
  loop
    if v_q.type = 'section_header' then
      continue;
    end if;

    v_raw := coalesce(p_answers -> v_q.id, 'null'::jsonb);

    if v_q.type = 'checkbox' then
      if jsonb_typeof(v_raw) = 'array' then
        v_arr_len := jsonb_array_length(v_raw);
      else
        v_arr_len := 0;
      end if;

      if v_q.required and v_arr_len = 0 then
        return jsonb_build_object('ok', false, 'status', 400, 'error', format('Pertanyaan "%s" wajib dipilih minimal satu.', v_q.label));
      end if;

      if v_arr_len > 0 then
        for v_elem in select jsonb_array_elements_text(v_raw)
        loop
          select exists(
            select 1 from jsonb_array_elements(v_q.options) opt
            where opt->>'id' = v_elem
          ) into v_opt_valid;
          if not v_opt_valid then
            return jsonb_build_object('ok', false, 'status', 400, 'error', format('Pilihan tidak valid pada pertanyaan "%s".', v_q.label));
          end if;
        end loop;
        v_sanitized_answers := jsonb_set(v_sanitized_answers, array[v_q.id], v_raw, true);
      else
        v_sanitized_answers := jsonb_set(v_sanitized_answers, array[v_q.id], '[]'::jsonb, true);
      end if;
    else
      if jsonb_typeof(v_raw) = 'null' then
        v_text := '';
      elsif jsonb_typeof(v_raw) = 'string' then
        v_text := trim(both from (p_answers ->> v_q.id));
      elsif jsonb_typeof(v_raw) = 'number' then
        v_text := trim(both from (v_raw::text));
      else
        v_text := '';
      end if;

      if v_q.required and v_text = '' then
        return jsonb_build_object('ok', false, 'status', 400, 'error', format('Pertanyaan "%s" wajib diisi.', v_q.label));
      end if;

      if v_text <> '' then
        if v_q.type = 'number' then
          begin
            v_num := v_text::numeric;
          exception when others then
            return jsonb_build_object('ok', false, 'status', 400, 'error', format('Jawaban pada "%s" harus berupa angka yang valid.', v_q.label));
          end;
        elsif v_q.type = 'date' and v_text !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
          return jsonb_build_object('ok', false, 'status', 400, 'error', format('Format tanggal pada "%s" tidak valid.', v_q.label));
        elsif v_q.type = 'time' and v_text !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
          return jsonb_build_object('ok', false, 'status', 400, 'error', format('Format waktu 24 jam pada "%s" tidak valid (JJ:MM).', v_q.label));
        elsif v_q.type in ('multiple_choice', 'dropdown') then
          select exists(
            select 1 from jsonb_array_elements(v_q.options) opt
            where opt->>'id' = v_text
          ) into v_opt_valid;
          if not v_opt_valid then
            return jsonb_build_object('ok', false, 'status', 400, 'error', format('Pilihan tidak valid pada pertanyaan "%s".', v_q.label));
          end if;
        end if;
      end if;

      v_sanitized_answers := jsonb_set(v_sanitized_answers, array[v_q.id], to_jsonb(v_text), true);
    end if;
  end loop;

  insert into public.form_responses (
    form_id,
    submitter_name,
    submitter_email,
    responder_key,
    email_verified,
    copy_requested,
    copy_sent,
    answers,
    submitted_at
  )
  values (
    v_form.id,
    v_name,
    v_email,
    v_resp_key,
    coalesce(p_email_verified, false),
    coalesce(p_copy_requested, false),
    false,
    v_sanitized_answers,
    v_submitted_at
  )
  returning id into v_response_id;

  -- Simpan juga ke tabel relasional jawaban per pertanyaan
  for v_q in
    select * from public.form_questions where form_id = v_form.id order by sort_order asc
  loop
    if v_q.type = 'section_header' then
      continue;
    end if;

    v_raw := v_sanitized_answers -> v_q.id;
    if v_q.type = 'checkbox' then
      insert into public.form_response_answers (
        response_id, form_id, question_id, answer_text, answer_number, answer_values
      ) values (
        v_response_id,
        v_form.id,
        v_q.id,
        (select string_agg(val, ', ') from jsonb_array_elements_text(coalesce(v_raw, '[]'::jsonb)) val),
        null,
        coalesce(v_raw, '[]'::jsonb)
      );
    elsif v_q.type = 'number' then
      v_text := coalesce(v_sanitized_answers ->> v_q.id, '');
      insert into public.form_response_answers (
        response_id, form_id, question_id, answer_text, answer_number, answer_values
      ) values (
        v_response_id,
        v_form.id,
        v_q.id,
        nullif(v_text, ''),
        case when v_text <> '' then v_text::numeric else null end,
        null
      );
    else
      v_text := coalesce(v_sanitized_answers ->> v_q.id, '');
      insert into public.form_response_answers (
        response_id, form_id, question_id, answer_text, answer_number, answer_values
      ) values (
        v_response_id,
        v_form.id,
        v_q.id,
        nullif(v_text, ''),
        null,
        null
      );
    end if;
  end loop;

  return jsonb_build_object(
    'ok', true,
    'response_id', v_response_id,
    'submitted_at', v_submitted_at,
    'current_count', v_count + 1
  );
end;
$$;

-- ============================================================================
-- Enable Row Level Security & Policies
-- ============================================================================

alter table public.forms enable row level security;
alter table public.form_questions enable row level security;
alter table public.form_responses enable row level security;
alter table public.form_response_answers enable row level security;

-- FORMS policies
drop policy if exists "Public read available forms" on public.forms;
create policy "Public read available forms"
  on public.forms for select
  using (public.is_form_publicly_available(id) or public.is_admin_member());

drop policy if exists "Editors manage forms" on public.forms;
create policy "Editors manage forms"
  on public.forms for all
  using (public.is_editor_or_super())
  with check (public.is_editor_or_super());

-- FORM QUESTIONS policies
drop policy if exists "Public read questions of available forms" on public.form_questions;
create policy "Public read questions of available forms"
  on public.form_questions for select
  using (public.is_form_publicly_available(form_id) or public.is_admin_member());

drop policy if exists "Editors manage form questions" on public.form_questions;
create policy "Editors manage form questions"
  on public.form_questions for all
  using (public.is_editor_or_super())
  with check (public.is_editor_or_super());

-- FORM RESPONSES policies (Publik TIDAK boleh baca respons; pengiriman melalui RPC aman)
drop policy if exists "Admins read form responses" on public.form_responses;
create policy "Admins read form responses"
  on public.form_responses for select
  using (public.is_admin_member());

drop policy if exists "Editors manage form responses" on public.form_responses;
create policy "Editors manage form responses"
  on public.form_responses for all
  using (public.is_editor_or_super())
  with check (public.is_editor_or_super());

-- FORM RESPONSE ANSWERS policies
drop policy if exists "Admins read form response answers" on public.form_response_answers;
create policy "Admins read form response answers"
  on public.form_response_answers for select
  using (public.is_admin_member());

drop policy if exists "Editors manage form response answers" on public.form_response_answers;
create policy "Editors manage form response answers"
  on public.form_response_answers for all
  using (public.is_editor_or_super())
  with check (public.is_editor_or_super());

-- ============================================================================
-- Grants
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;
grant select on public.forms, public.form_questions to anon;
grant all on public.forms, public.form_questions, public.form_responses, public.form_response_answers to authenticated, service_role;

grant execute on function
  public.is_form_publicly_available(uuid),
  public.get_public_forms_catalog(),
  public.get_public_form_by_code(text, text),
  public.submit_public_form_response(uuid, jsonb, text, text, text, boolean, boolean)
to anon, authenticated, service_role;

