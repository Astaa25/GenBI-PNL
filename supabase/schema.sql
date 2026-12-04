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
create policy "Admins view audit logs" on public.audit_logs for select
  using (public.is_super_admin() or (public.is_admin_member() and coalesce(entity_type, '') not in ('vote', 'form', 'attendance')));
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

-- FORMS policies (Panel admin khusus Super Admin; publik tetap akses yang tersedia via RPC/policy publik)
drop policy if exists "Public read available forms" on public.forms;
create policy "Public read available forms"
  on public.forms for select
  using (public.is_form_publicly_available(id) or public.is_super_admin());

drop policy if exists "Editors manage forms" on public.forms;
drop policy if exists "Super admin manage forms" on public.forms;
create policy "Super admin manage forms"
  on public.forms for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- FORM QUESTIONS policies
drop policy if exists "Public read questions of available forms" on public.form_questions;
create policy "Public read questions of available forms"
  on public.form_questions for select
  using (public.is_form_publicly_available(form_id) or public.is_super_admin());

drop policy if exists "Editors manage form questions" on public.form_questions;
drop policy if exists "Super admin manage form questions" on public.form_questions;
create policy "Super admin manage form questions"
  on public.form_questions for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- FORM RESPONSES policies (Ketat: Hanya Super Admin dapat baca/kelola respons; publik kirim via RPC)
drop policy if exists "Admins read form responses" on public.form_responses;
drop policy if exists "Editors manage form responses" on public.form_responses;
drop policy if exists "Super admin manage form responses" on public.form_responses;
create policy "Super admin manage form responses"
  on public.form_responses for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- FORM RESPONSE ANSWERS policies
drop policy if exists "Admins read form response answers" on public.form_response_answers;
drop policy if exists "Editors manage form response answers" on public.form_response_answers;
drop policy if exists "Super admin manage form response answers" on public.form_response_answers;
create policy "Super admin manage form response answers"
  on public.form_response_answers for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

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

-- ============================================================================
-- Migrasi Sistem Voting Rahasia GenBI Komisariat PNL
-- Tanggal: 2026-12-04
-- Mencakup tabel votes, vote_options, vote_responses, vote_response_choices,
-- partial unique index, trigger immutable code, RLS privat (hanya super_admin),
-- serta RPC atomik submit_vote dan akses katalog/kode publik.
-- Aman dijalankan secara idempoten.
-- ============================================================================

create extension if not exists "pgcrypto";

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

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_admin_role() = 'super_admin';
$$;

create or replace function public.get_active_cohort_period()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select elem->>'period'
      from public.site_settings s,
      lateral jsonb_array_elements(coalesce(s.value->'pengurus'->'memberPeriods', '[]'::jsonb)) elem
      where s.key = 'pages'
        and elem->>'status' = 'active'
      limit 1
    ),
    '2025-2026'
  );
$$;

-- 1. VOTES
create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  slug text unique,
  title text not null,
  description text not null default '',
  cover_image text,
  status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  selection_mode text not null default 'single' check (selection_mode in ('single', 'multiple')),
  max_selections int not null default 1 check (max_selections >= 1),
  name_input_mode text not null default 'free' check (name_input_mode in ('free', 'member_required', 'free_flag_non_member')),
  shuffle_options boolean not null default false,
  announce_winner boolean not null default false,
  opens_at timestamptz,
  closes_at timestamptz,
  max_respondents int check (max_respondents is null or max_respondents >= 1),
  published_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint votes_code_format_chk check (code is null or code ~ '^[A-Z0-9]{6,20}$')
);

create index if not exists idx_votes_status_published on public.votes(status, published_at desc);
create index if not exists idx_votes_slug on public.votes(slug);

-- 2. VOTE OPTIONS
create table if not exists public.vote_options (
  id text primary key,
  vote_id uuid not null references public.votes(id) on delete cascade,
  label text not null,
  photo_url text,
  description text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_vote_options_vote_order on public.vote_options(vote_id, sort_order);

-- 3. VOTE RESPONSES
create table if not exists public.vote_responses (
  id uuid primary key default gen_random_uuid(),
  vote_id uuid not null references public.votes(id) on delete cascade,
  voter_name text not null,
  normalized_name text not null,
  member_id uuid references public.members(id) on delete set null,
  is_member_match boolean not null default false,
  responder_token text,
  device_hash text,
  status text not null default 'valid' check (status in ('valid', 'removed')),
  flagged boolean not null default false,
  flag_reason text,
  created_at timestamptz not null default now(),
  removed_at timestamptz,
  removed_by uuid references public.profiles(id) on delete set null
);

create unique index if not exists uq_vote_responses_valid_name
  on public.vote_responses(vote_id, normalized_name)
  where status = 'valid';

create index if not exists idx_vote_responses_vote_created
  on public.vote_responses(vote_id, created_at desc);

create index if not exists idx_vote_responses_device_time
  on public.vote_responses(vote_id, device_hash, created_at desc)
  where device_hash is not null and status = 'valid';

create index if not exists idx_vote_responses_token
  on public.vote_responses(vote_id, responder_token)
  where responder_token is not null and status = 'valid';

-- 4. VOTE RESPONSE CHOICES
create table if not exists public.vote_response_choices (
  response_id uuid not null references public.vote_responses(id) on delete cascade,
  option_id text not null references public.vote_options(id) on delete cascade,
  vote_id uuid not null references public.votes(id) on delete cascade,
  primary key (response_id, option_id)
);

create index if not exists idx_vote_response_choices_vote_option
  on public.vote_response_choices(vote_id, option_id);

-- ============================================================================
-- Triggers
-- ============================================================================

create or replace function public.preserve_vote_code_and_sync()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' and old.code is not null then
    new.code := old.code;
  end if;

  if new.code is not null then
    new.code := upper(trim(new.code));
    new.slug := new.code;
  elsif new.slug is not null then
    new.slug := trim(new.slug);
  end if;

  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;

  if new.selection_mode = 'single' then
    new.max_selections := 1;
  elsif new.max_selections < 1 then
    new.max_selections := 2;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_votes_updated on public.votes;
create trigger trg_votes_updated
  before update on public.votes
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_votes_preserve_code on public.votes;
create trigger trg_votes_preserve_code
  before insert or update on public.votes
  for each row execute function public.preserve_vote_code_and_sync();

drop trigger if exists trg_vote_options_updated on public.vote_options;
create trigger trg_vote_options_updated
  before update on public.vote_options
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- RPC Publik (Tanpa Mengirim Hasil Suara ke Klien Publik)
-- ============================================================================

create or replace function public.get_public_votes_catalog()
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
        'vote', jsonb_build_object(
          'id', v.id,
          'code', v.code,
          'slug', coalesce(v.code, v.slug, v.id::text),
          'title', v.title,
          'description', v.description,
          'coverImage', v.cover_image,
          'status', v.status,
          'selectionMode', v.selection_mode,
          'maxSelections', v.max_selections,
          'nameInputMode', v.name_input_mode,
          'shuffleOptions', v.shuffle_options,
          'announceWinner', v.announce_winner,
          'opensAt', v.opens_at,
          'closesAt', v.closes_at,
          'maxRespondents', v.max_respondents,
          'publishedAt', v.published_at,
          'createdAt', v.created_at,
          'updatedAt', v.updated_at,
          'optionsCount', (select count(*)::int from public.vote_options o where o.vote_id = v.id)
        ),
        'availability', jsonb_build_object(
          'open', (v.opens_at is null or now() >= v.opens_at),
          'reason', case when v.opens_at is not null and now() < v.opens_at then 'not_opened' else null end,
          'closesAt', v.closes_at,
          'opensAt', v.opens_at,
          'maxRespondents', v.max_respondents,
          'hasQuotaLimit', (v.max_respondents is not null)
        )
      ) as item,
      v.published_at,
      v.created_at
    from public.votes v
    where v.status = 'published'
      and (v.closes_at is null or v.closes_at > now())
      and (
        v.max_respondents is null
        or (select count(*)::int from public.vote_responses r where r.vote_id = v.id and r.status = 'valid') < v.max_respondents
      )
  ) sub;

  return v_result;
end;
$$;

create or replace function public.get_public_vote_by_code(
  p_code text,
  p_responder_token text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_vote public.votes%rowtype;
  v_valid_count int := 0;
  v_open boolean := true;
  v_reason text := null;
  v_message text := null;
  v_already_voted boolean := false;
  v_options jsonb := '[]'::jsonb;
  v_winner_labels jsonb := '[]'::jsonb;
  v_member_suggestions jsonb := '[]'::jsonb;
  v_lookup text := upper(trim(coalesce(p_code, '')));
  v_max_option_count int := 0;
  v_active_period text := public.get_active_cohort_period();
begin
  if v_lookup = '' then
    return null;
  end if;

  select * into v_vote
  from public.votes
  where (upper(code) = v_lookup or upper(coalesce(slug, '')) = v_lookup)
    and status <> 'draft'
  limit 1;

  if not found then
    return null;
  end if;

  select count(*)::int into v_valid_count
  from public.vote_responses
  where vote_id = v_vote.id and status = 'valid';

  if v_vote.status = 'closed' then
    v_open := false;
    v_reason := 'closed_manual';
    v_message := 'Sesi voting ini telah ditutup oleh pengurus GenBI PNL.';
  elsif v_vote.opens_at is not null and now() < v_vote.opens_at then
    v_open := false;
    v_reason := 'not_opened';
    v_message := 'Sesi voting ini belum dibuka. Silakan kembali pada jadwal yang tertera.';
  elsif v_vote.closes_at is not null and now() >= v_vote.closes_at then
    v_open := false;
    v_reason := 'deadline_passed';
    v_message := 'Waktu pengisian voting telah berakhir.';
  elsif v_vote.max_respondents is not null and v_valid_count >= v_vote.max_respondents then
    v_open := false;
    v_reason := 'limit_reached';
    v_message := 'Kuota responden untuk sesi voting ini telah penuh.';
  end if;

  if nullif(trim(coalesce(p_responder_token, '')), '') is not null then
    select exists(
      select 1 from public.vote_responses
      where vote_id = v_vote.id
        and status = 'valid'
        and responder_token = trim(p_responder_token)
    ) into v_already_voted;
  end if;

  -- Opsi hanya dikirim jika sesi terbuka & peserta belum memilih
  if v_open and not v_already_voted then
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'id', o.id,
        'label', o.label,
        'photoUrl', o.photo_url,
        'description', o.description,
        'sortOrder', o.sort_order
      ) order by o.sort_order asc
    ), '[]'::jsonb)
    into v_options
    from public.vote_options o
    where o.vote_id = v_vote.id;

    if v_vote.name_input_mode in ('member_required', 'free_flag_non_member') then
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'id', m.id,
          'fullName', m.full_name,
          'divisionName', m.division_name
        ) order by m.division_name asc, m.sort_order asc, m.full_name asc
      ), '[]'::jsonb)
      into v_member_suggestions
      from public.members m
      where m.is_published = true
        and m.cohort_period = v_active_period;
    end if;
  end if;

  -- Jika announce_winner aktif dan sesi sudah ditutup/selesai, kirim HANYA nama pemenang (tanpa angka suara)
  if not v_open and v_reason in ('closed_manual', 'deadline_passed', 'limit_reached') and v_vote.announce_winner = true and v_valid_count > 0 then
    select coalesce(max(cnt), 0) into v_max_option_count
    from (
      select count(*)::int as cnt
      from public.vote_response_choices c
      join public.vote_responses r on r.id = c.response_id
      where c.vote_id = v_vote.id and r.status = 'valid'
      group by c.option_id
    ) counts;

    if v_max_option_count > 0 then
      select coalesce(jsonb_agg(o.label order by o.sort_order asc), '[]'::jsonb)
      into v_winner_labels
      from public.vote_options o
      where o.vote_id = v_vote.id
        and (
          select count(*)::int
          from public.vote_response_choices c
          join public.vote_responses r on r.id = c.response_id
          where c.vote_id = v_vote.id and c.option_id = o.id and r.status = 'valid'
        ) = v_max_option_count;
    end if;
  end if;

  return jsonb_build_object(
    'vote', jsonb_build_object(
      'id', v_vote.id,
      'code', coalesce(v_vote.code, v_vote.slug, v_vote.id::text),
      'slug', coalesce(v_vote.code, v_vote.slug, v_vote.id::text),
      'title', v_vote.title,
      'description', v_vote.description,
      'coverImage', v_vote.cover_image,
      'status', v_vote.status,
      'selectionMode', v_vote.selection_mode,
      'maxSelections', v_vote.max_selections,
      'nameInputMode', v_vote.name_input_mode,
      'shuffleOptions', v_vote.shuffle_options,
      'announceWinner', v_vote.announce_winner,
      'opensAt', v_vote.opens_at,
      'closesAt', v_vote.closes_at,
      'maxRespondents', v_vote.max_respondents,
      'publishedAt', v_vote.published_at,
      'createdAt', v_vote.created_at,
      'updatedAt', v_vote.updated_at,
      'options', v_options
    ),
    'availability', jsonb_build_object(
      'open', v_open,
      'reason', v_reason,
      'message', v_message,
      'alreadyVoted', v_already_voted,
      'opensAt', v_vote.opens_at,
      'closesAt', v_vote.closes_at,
      'maxRespondents', v_vote.max_respondents,
      'remainingSlots', case
        when v_vote.max_respondents is not null then greatest(0, v_vote.max_respondents - v_valid_count)
        else null
      end,
      'winnerLabels', v_winner_labels
    ),
    'memberSuggestions', v_member_suggestions
  );
end;
$$;

create or replace function public.submit_vote(
  p_vote_id uuid,
  p_voter_name text,
  p_normalized_name text,
  p_option_ids text[],
  p_member_id uuid default null,
  p_is_member_match boolean default false,
  p_responder_token text default null,
  p_device_hash text default null,
  p_flagged boolean default false,
  p_flag_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_vote public.votes%rowtype;
  v_valid_count int := 0;
  v_opt_id text;
  v_unique_options text[];
  v_opt_count int;
  v_recent_device_count int := 0;
  v_total_device_count int := 0;
  v_is_member_verified boolean := false;
  v_final_flagged boolean := coalesce(p_flagged, false);
  v_final_reasons text[] := array[]::text[];
  v_response_id uuid;
  v_created_at timestamptz := now();
begin
  if p_flag_reason is not null and trim(p_flag_reason) <> '' then
    v_final_reasons := array_append(v_final_reasons, trim(p_flag_reason));
  end if;

  -- Lock baris voting secara atomik untuk mencegah race condition kuota
  select * into v_vote
  from public.votes
  where id = p_vote_id
  for update;

  if not found or v_vote.status = 'draft' then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Sesi voting tidak ditemukan atau belum dipublikasikan.');
  end if;

  if v_vote.status = 'closed' then
    return jsonb_build_object('ok', false, 'status', 403, 'error', 'Sesi voting telah ditutup dan tidak lagi menerima suara.');
  end if;

  if v_vote.opens_at is not null and now() < v_vote.opens_at then
    return jsonb_build_object('ok', false, 'status', 403, 'error', 'Sesi voting belum dibuka sesuai jadwal.');
  end if;

  if v_vote.closes_at is not null and now() >= v_vote.closes_at then
    return jsonb_build_object('ok', false, 'status', 403, 'error', 'Waktu pengisian voting telah berakhir.');
  end if;

  select count(*)::int into v_valid_count
  from public.vote_responses
  where vote_id = v_vote.id and status = 'valid';

  if v_vote.max_respondents is not null and v_valid_count >= v_vote.max_respondents then
    return jsonb_build_object('ok', false, 'status', 403, 'error', 'Kuota responden voting telah penuh.');
  end if;

  -- Validasi opsi pilihan secara unik dan milik voting ini
  select coalesce(array_agg(distinct x), '{}'::text[]) into v_unique_options
  from unnest(coalesce(p_option_ids, '{}'::text[])) x
  where nullif(trim(x), '') is not null;

  v_opt_count := coalesce(array_length(v_unique_options, 1), 0);
  if v_opt_count = 0 then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'Pilih minimal satu kandidat/opsi terlebih dahulu.');
  end if;

  if v_vote.selection_mode = 'single' and v_opt_count > 1 then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'Voting ini hanya memperbolehkan 1 pilihan.');
  end if;

  if v_vote.selection_mode = 'multiple' and v_opt_count > v_vote.max_selections then
    return jsonb_build_object('ok', false, 'status', 400, 'error', format('Maksimal hanya dapat memilih %s opsi.', v_vote.max_selections));
  end if;

  foreach v_opt_id in array v_unique_options
  loop
    if not exists (
      select 1 from public.vote_options o
      where o.id = v_opt_id and o.vote_id = v_vote.id
    ) then
      return jsonb_build_object('ok', false, 'status', 400, 'error', 'Terdapat pilihan opsi yang tidak valid.');
    end if;
  end loop;

  -- Cek kecocokan anggota periode aktif
  if p_member_id is not null then
    select exists(
      select 1 from public.members m
      where m.id = p_member_id
        and m.is_published = true
        and m.cohort_period = public.get_active_cohort_period()
    ) into v_is_member_verified;
  else
    select exists(
      select 1 from public.members m
      where lower(regexp_replace(trim(m.full_name), '\s+', ' ', 'g')) = p_normalized_name
        and m.is_published = true
        and m.cohort_period = public.get_active_cohort_period()
    ) into v_is_member_verified;
  end if;

  if v_vote.name_input_mode = 'member_required' and not v_is_member_verified then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'Nama Anda harus dipilih dari daftar anggota aktif GenBI PNL.');
  end if;

  if v_vote.name_input_mode = 'free_flag_non_member' and not v_is_member_verified then
    v_final_flagged := true;
    v_final_reasons := array_append(v_final_reasons, 'Tidak cocok dengan daftar anggota');
  end if;

  -- Cek duplikasi token perangkat
  if nullif(trim(coalesce(p_responder_token, '')), '') is not null and exists (
    select 1 from public.vote_responses
    where vote_id = v_vote.id
      and status = 'valid'
      and responder_token = trim(p_responder_token)
  ) then
    return jsonb_build_object('ok', false, 'status', 409, 'error', 'Perangkat Anda sudah tercatat mengirimkan suara pada voting ini.');
  end if;

  -- Cek duplikasi nama ternormalisasi
  if exists (
    select 1 from public.vote_responses
    where vote_id = v_vote.id
      and status = 'valid'
      and normalized_name = p_normalized_name
  ) then
    return jsonb_build_object('ok', false, 'status', 409, 'error', 'Nama tersebut sudah tercatat memberikan suara pada voting ini.');
  end if;

  -- Cek batas wajar & anomali per device_hash
  if nullif(trim(coalesce(p_device_hash, '')), '') is not null then
    select
      count(*) filter (where created_at >= now() - interval '2 minutes')::int,
      count(*)::int
    into v_recent_device_count, v_total_device_count
    from public.vote_responses
    where vote_id = v_vote.id
      and status = 'valid'
      and device_hash = trim(p_device_hash);

    if v_recent_device_count >= 3 or v_total_device_count >= 5 then
      return jsonb_build_object('ok', false, 'status', 429, 'error', 'Batas wajar pengiriman suara dari perangkat/jaringan yang sama telah tercapai.');
    end if;

    if v_recent_device_count >= 1 then
      v_final_flagged := true;
      v_final_reasons := array_append(v_final_reasons, 'Beberapa suara dalam waktu singkat dari perangkat/jaringan yang sama');
    end if;
  end if;

  insert into public.vote_responses (
    vote_id,
    voter_name,
    normalized_name,
    member_id,
    is_member_match,
    responder_token,
    device_hash,
    status,
    flagged,
    flag_reason,
    created_at
  )
  values (
    v_vote.id,
    trim(p_voter_name),
    p_normalized_name,
    p_member_id,
    v_is_member_verified,
    nullif(trim(coalesce(p_responder_token, '')), ''),
    nullif(trim(coalesce(p_device_hash, '')), ''),
    'valid',
    v_final_flagged,
    nullif(array_to_string(v_final_reasons, '; '), ''),
    v_created_at
  )
  returning id into v_response_id;

  foreach v_opt_id in array v_unique_options
  loop
    insert into public.vote_response_choices (response_id, option_id, vote_id)
    values (v_response_id, v_opt_id, v_vote.id);
  end loop;

  return jsonb_build_object(
    'ok', true,
    'response_id', v_response_id,
    'created_at', v_created_at
  );
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'status', 409, 'error', 'Nama tersebut sudah tercatat memberikan suara pada voting ini.');
end;
$$;

-- ============================================================================
-- Enable Row Level Security & Policies (Hasil Voting Hanya Untuk Super Admin!)
-- ============================================================================

alter table public.votes enable row level security;
alter table public.vote_options enable row level security;
alter table public.vote_responses enable row level security;
alter table public.vote_response_choices enable row level security;

-- VOTES
drop policy if exists "Public read non-draft votes" on public.votes;
create policy "Public read non-draft votes"
  on public.votes for select
  using (status <> 'draft' or public.is_super_admin());

drop policy if exists "Super admin manage votes" on public.votes;
create policy "Super admin manage votes"
  on public.votes for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- VOTE OPTIONS
drop policy if exists "Public read options of non-draft votes" on public.vote_options;
create policy "Public read options of non-draft votes"
  on public.vote_options for select
  using (
    exists (select 1 from public.votes v where v.id = vote_id and v.status <> 'draft')
    or public.is_super_admin()
  );

drop policy if exists "Super admin manage vote options" on public.vote_options;
create policy "Super admin manage vote options"
  on public.vote_options for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- VOTE RESPONSES (KETAT: Publik dan Editor TIDAK BOLEH baca/tulis langsung)
drop policy if exists "Super admin manage vote responses" on public.vote_responses;
create policy "Super admin manage vote responses"
  on public.vote_responses for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- VOTE RESPONSE CHOICES (KETAT: Hanya Super Admin)
drop policy if exists "Super admin manage vote response choices" on public.vote_response_choices;
create policy "Super admin manage vote response choices"
  on public.vote_response_choices for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- ============================================================================
-- Grants
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;
grant all on public.votes, public.vote_options, public.vote_responses, public.vote_response_choices to authenticated, service_role;

grant execute on function
  public.is_super_admin(),
  public.get_active_cohort_period(),
  public.get_public_votes_catalog(),
  public.get_public_vote_by_code(text, text),
  public.submit_vote(uuid, text, text, text[], uuid, boolean, text, text, boolean, text)
to anon, authenticated, service_role;

-- ============================================================================
-- Migrasi Sistem Absensi Cepat GenBI Komisariat PNL
-- Tanggal: 2026-12-04
-- Mencakup tabel attendance_sessions, attendance_participants,
-- attendance_records, attendance_record_history, constraint UNIQUE, RLS,
-- serta RPC atomik untuk akses publik & kirim absensi tanpa membocorkan PIN/rekap.
-- Aman dijalankan secara idempoten.
-- ============================================================================

create extension if not exists "pgcrypto";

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

-- 1. ATTENDANCE SESSIONS
create table if not exists public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  slug text unique,
  title text not null,
  description text not null default '',
  event_date date not null default (now() at time zone 'Asia/Jakarta')::date,
  location text not null default '',
  opens_at timestamptz,
  closes_at timestamptz,
  late_after timestamptz,
  pin_hash text,
  pin_enabled boolean not null default false,
  require_proof boolean not null default false,
  allow_edit boolean not null default true,
  participant_source text not null default 'active_members' check (participant_source in ('active_members', 'divisions', 'manual')),
  selected_divisions text[] not null default '{}',
  active_period text not null default '2025-2026',
  status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  published_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint attendance_code_format_chk check (code is null or code ~ '^[A-Z0-9]{6,20}$')
);

create index if not exists idx_attendance_sessions_status on public.attendance_sessions(status, event_date desc);
create index if not exists idx_attendance_sessions_slug on public.attendance_sessions(slug);

-- 2. ATTENDANCE PARTICIPANTS (Daftar khusus/manual per sesi)
create table if not exists public.attendance_participants (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.attendance_sessions(id) on delete cascade,
  member_id uuid references public.members(id) on delete set null,
  participant_key text not null,
  full_name text not null,
  division_name text not null default 'Umum',
  role_title text not null default 'Anggota',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  constraint uq_attendance_participants_key unique (session_id, participant_key)
);

create index if not exists idx_attendance_participants_session on public.attendance_participants(session_id, sort_order);

-- 3. ATTENDANCE RECORDS
create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.attendance_sessions(id) on delete cascade,
  member_id uuid references public.members(id) on delete set null,
  participant_id uuid references public.attendance_participants(id) on delete set null,
  participant_key text not null,
  participant_name text not null,
  division_name text not null default '',
  role_title text not null default '',
  status text not null check (status in ('hadir', 'izin', 'sakit')),
  notes text not null default '',
  proof_url text,
  is_late boolean not null default false,
  device_hash text,
  edited_by_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_attendance_records_key unique (session_id, participant_key)
);

create unique index if not exists uq_attendance_records_session_member
  on public.attendance_records(session_id, member_id)
  where member_id is not null;

create index if not exists idx_attendance_records_session_status
  on public.attendance_records(session_id, status);

create index if not exists idx_attendance_records_session_device
  on public.attendance_records(session_id, device_hash)
  where device_hash is not null;

-- 4. ATTENDANCE RECORD HISTORY
create table if not exists public.attendance_record_history (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.attendance_records(id) on delete cascade,
  session_id uuid not null references public.attendance_sessions(id) on delete cascade,
  previous_status text check (previous_status in ('hadir', 'izin', 'sakit')),
  next_status text not null check (next_status in ('hadir', 'izin', 'sakit')),
  previous_notes text,
  next_notes text,
  changed_by_admin boolean not null default false,
  actor_name text,
  changed_at timestamptz not null default now()
);

create index if not exists idx_attendance_history_record
  on public.attendance_record_history(record_id, changed_at desc);

-- ============================================================================
-- Triggers
-- ============================================================================

create or replace function public.preserve_attendance_code_and_sync()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' and old.code is not null then
    new.code := old.code;
  end if;

  if new.code is not null then
    new.code := upper(trim(new.code));
    new.slug := new.code;
  elsif new.slug is not null then
    new.slug := trim(new.slug);
  end if;

  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;

  new.pin_enabled := (nullif(trim(coalesce(new.pin_hash, '')), '') is not null);
  return new;
end;
$$;

drop trigger if exists trg_attendance_sessions_updated on public.attendance_sessions;
create trigger trg_attendance_sessions_updated
  before update on public.attendance_sessions
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_attendance_sessions_preserve_code on public.attendance_sessions;
create trigger trg_attendance_sessions_preserve_code
  before insert or update on public.attendance_sessions
  for each row execute function public.preserve_attendance_code_and_sync();

drop trigger if exists trg_attendance_records_updated on public.attendance_records;
create trigger trg_attendance_records_updated
  before update on public.attendance_records
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- RPC Publik (Daftar Nama Tanpa Data Sensitif & Submit Atomik)
-- ============================================================================

create or replace function public.get_public_attendance_by_code(
  p_code text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_session public.attendance_sessions%rowtype;
  v_open boolean := true;
  v_reason text := null;
  v_message text := null;
  v_participants jsonb := '[]'::jsonb;
  v_lookup text := upper(trim(coalesce(p_code, '')));
begin
  if v_lookup = '' then
    return null;
  end if;

  select * into v_session
  from public.attendance_sessions
  where (upper(code) = v_lookup or upper(coalesce(slug, '')) = v_lookup)
    and status <> 'draft'
  limit 1;

  if not found then
    return null;
  end if;

  if v_session.status = 'closed' then
    v_open := false;
    v_reason := 'closed_manual';
    v_message := 'Sesi absensi telah ditutup oleh pengurus GenBI PNL.';
  elsif v_session.opens_at is not null and now() < v_session.opens_at then
    v_open := false;
    v_reason := 'not_opened';
    v_message := 'Sesi absensi belum dibuka. Silakan tunggu hingga jadwal buka dimulai.';
  elsif v_session.closes_at is not null and now() >= v_session.closes_at then
    v_open := false;
    v_reason := 'deadline_passed';
    v_message := 'Waktu absensi kegiatan ini telah berakhir.';
  end if;

  if v_open then
    if v_session.participant_source = 'manual' then
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'participantKey', p.participant_key,
          'memberId', p.member_id,
          'participantId', p.id,
          'fullName', p.full_name,
          'divisionName', p.division_name,
          'roleTitle', p.role_title,
          'alreadyAttended', exists(
            select 1 from public.attendance_records r
            where r.session_id = v_session.id and r.participant_key = p.participant_key
          )
        ) order by p.division_name asc, p.sort_order asc, p.full_name asc
      ), '[]'::jsonb)
      into v_participants
      from public.attendance_participants p
      where p.session_id = v_session.id;
    else
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'participantKey', 'member:' || m.id::text,
          'memberId', m.id,
          'participantId', null,
          'fullName', m.full_name,
          'divisionName', m.division_name,
          'roleTitle', m.role_title,
          'alreadyAttended', exists(
            select 1 from public.attendance_records r
            where r.session_id = v_session.id
              and (r.member_id = m.id or r.participant_key = 'member:' || m.id::text)
          )
        ) order by m.division_name asc, m.sort_order asc, m.full_name asc
      ), '[]'::jsonb)
      into v_participants
      from public.members m
      where m.is_published = true
        and m.cohort_period = v_session.active_period
        and (
          v_session.participant_source <> 'divisions'
          or cardinality(v_session.selected_divisions) = 0
          or m.division_name = any(v_session.selected_divisions)
        );
    end if;
  end if;

  return jsonb_build_object(
    'session', jsonb_build_object(
      'id', v_session.id,
      'code', coalesce(v_session.code, v_session.slug, v_session.id::text),
      'slug', coalesce(v_session.code, v_session.slug, v_session.id::text),
      'title', v_session.title,
      'description', v_session.description,
      'eventDate', v_session.event_date,
      'location', v_session.location,
      'opensAt', v_session.opens_at,
      'closesAt', v_session.closes_at,
      'lateAfter', v_session.late_after,
      'pinEnabled', v_session.pin_enabled,
      'requireProof', v_session.require_proof,
      'allowEdit', v_session.allow_edit,
      'participantSource', v_session.participant_source,
      'selectedDivisions', v_session.selected_divisions,
      'activePeriod', v_session.active_period,
      'status', v_session.status,
      'publishedAt', v_session.published_at,
      'createdAt', v_session.created_at,
      'updatedAt', v_session.updated_at
    ),
    'availability', jsonb_build_object(
      'open', v_open,
      'reason', v_reason,
      'message', v_message,
      'opensAt', v_session.opens_at,
      'closesAt', v_session.closes_at
    ),
    'participants', v_participants
  );
end;
$$;

create or replace function public.submit_attendance(
  p_session_id uuid,
  p_participant_key text,
  p_status text,
  p_notes text default '',
  p_proof_url text default null,
  p_pin_hash text default null,
  p_device_hash text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session public.attendance_sessions%rowtype;
  v_existing public.attendance_records%rowtype;
  v_member_id uuid := null;
  v_part_id uuid := null;
  v_name text := null;
  v_div text := '';
  v_role text := '';
  v_notes text := left(trim(coalesce(p_notes, '')), 200);
  v_proof text := nullif(trim(coalesce(p_proof_url, '')), '');
  v_is_late boolean := false;
  v_now timestamptz := now();
  v_record_id uuid;
  v_clean_key text := trim(coalesce(p_participant_key, ''));
begin
  if p_status not in ('hadir', 'izin', 'sakit') then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'Status kehadiran harus Hadir, Izin, atau Sakit.');
  end if;

  if p_status in ('izin', 'sakit') and v_notes = '' then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'Keterangan / alasan wajib diisi untuk status Izin atau Sakit.');
  end if;

  select * into v_session
  from public.attendance_sessions
  where id = p_session_id
  for update;

  if not found or v_session.status = 'draft' then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Sesi absensi tidak ditemukan atau belum dibuka.');
  end if;

  if v_session.status = 'closed' then
    return jsonb_build_object('ok', false, 'status', 403, 'error', 'Sesi absensi sudah ditutup.');
  end if;

  if v_session.opens_at is not null and v_now < v_session.opens_at then
    return jsonb_build_object('ok', false, 'status', 403, 'error', 'Sesi absensi belum dimulai.');
  end if;

  if v_session.closes_at is not null and v_now >= v_session.closes_at then
    return jsonb_build_object('ok', false, 'status', 403, 'error', 'Waktu absensi telah berakhir.');
  end if;

  if v_session.pin_enabled then
    if nullif(trim(coalesce(p_pin_hash, '')), '') is null or trim(p_pin_hash) <> coalesce(v_session.pin_hash, '') then
      return jsonb_build_object('ok', false, 'status', 403, 'error', 'Kode PIN sesi absensi tidak sesuai.');
    end if;
  end if;

  -- Verifikasi peserta termasuk dalam daftar sesi ini
  if v_session.participant_source = 'manual' then
    select p.id, p.member_id, p.full_name, p.division_name, p.role_title
    into v_part_id, v_member_id, v_name, v_div, v_role
    from public.attendance_participants p
    where p.session_id = v_session.id
      and p.participant_key = v_clean_key
    limit 1;
  else
    if v_clean_key like 'member:%' then
      begin
        v_member_id := nullif(substring(v_clean_key from 8), '')::uuid;
      exception
        when invalid_text_representation then
          v_member_id := null;
      end;
      if v_member_id is not null then
        select m.id, m.full_name, m.division_name, m.role_title
        into v_member_id, v_name, v_div, v_role
        from public.members m
        where m.id = v_member_id
          and m.is_published = true
          and m.cohort_period = v_session.active_period
          and (
            v_session.participant_source <> 'divisions'
            or cardinality(v_session.selected_divisions) = 0
            or m.division_name = any(v_session.selected_divisions)
          )
        limit 1;
      end if;
    end if;
  end if;

  if v_name is null then
    return jsonb_build_object('ok', false, 'status', 400, 'error', 'Nama peserta tidak ditemukan pada daftar sesi absensi ini.');
  end if;

  v_is_late := (p_status = 'hadir' and v_session.late_after is not null and v_now > v_session.late_after);

  select * into v_existing
  from public.attendance_records
  where session_id = v_session.id
    and participant_key = v_clean_key
  limit 1;

  if found then
    if not v_session.allow_edit then
      return jsonb_build_object('ok', false, 'status', 409, 'error', format('%s sudah tercatat absen (%s) pada sesi ini.', v_name, upper(v_existing.status)));
    end if;

    update public.attendance_records
    set status = p_status,
        notes = case when p_status = 'hadir' then '' else v_notes end,
        proof_url = case when p_status = 'hadir' then null else coalesce(v_proof, proof_url) end,
        is_late = v_is_late,
        device_hash = coalesce(nullif(trim(coalesce(p_device_hash, '')), ''), device_hash),
        edited_by_admin = false,
        updated_at = v_now
    where id = v_existing.id
    returning id into v_record_id;

    insert into public.attendance_record_history (
      record_id, session_id, previous_status, next_status, previous_notes, next_notes, changed_by_admin, actor_name, changed_at
    ) values (
      v_record_id, v_session.id, v_existing.status, p_status, v_existing.notes, v_notes, false, v_name, v_now
    );

    return jsonb_build_object(
      'ok', true,
      'updated', true,
      'record_id', v_record_id,
      'participant_name', v_name,
      'status', p_status,
      'is_late', v_is_late,
      'recorded_at', v_now
    );
  end if;

  insert into public.attendance_records (
    session_id, member_id, participant_id, participant_key, participant_name, division_name, role_title,
    status, notes, proof_url, is_late, device_hash, edited_by_admin, created_at, updated_at
  ) values (
    v_session.id, v_member_id, v_part_id, v_clean_key, v_name, v_div, v_role,
    p_status, case when p_status = 'hadir' then '' else v_notes end, case when p_status = 'hadir' then null else v_proof end,
    v_is_late, nullif(trim(coalesce(p_device_hash, '')), ''), false, v_now, v_now
  )
  returning id into v_record_id;

  insert into public.attendance_record_history (
    record_id, session_id, previous_status, next_status, previous_notes, next_notes, changed_by_admin, actor_name, changed_at
  ) values (
    v_record_id, v_session.id, null, p_status, null, v_notes, false, v_name, v_now
  );

  return jsonb_build_object(
    'ok', true,
    'updated', false,
    'record_id', v_record_id,
    'participant_name', v_name,
    'status', p_status,
    'is_late', v_is_late,
    'recorded_at', v_now
  );
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'status', 409, 'error', 'Kehadiran Anda sudah tercatat pada sesi ini.');
end;
$$;

-- ============================================================================
-- Enable Row Level Security & Policies
-- ============================================================================

alter table public.attendance_sessions enable row level security;
alter table public.attendance_participants enable row level security;
alter table public.attendance_records enable row level security;
alter table public.attendance_record_history enable row level security;

-- KETAT: Hanya Super Admin (BPH) membaca/mengelola langsung; publik mengakses via RPC get_public_attendance_by_code & submit_attendance
drop policy if exists "Editors manage attendance sessions" on public.attendance_sessions;
drop policy if exists "Super admin manage attendance sessions" on public.attendance_sessions;
create policy "Super admin manage attendance sessions"
  on public.attendance_sessions for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists "Editors manage attendance participants" on public.attendance_participants;
drop policy if exists "Super admin manage attendance participants" on public.attendance_participants;
create policy "Super admin manage attendance participants"
  on public.attendance_participants for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists "Editors manage attendance records" on public.attendance_records;
drop policy if exists "Super admin manage attendance records" on public.attendance_records;
create policy "Super admin manage attendance records"
  on public.attendance_records for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists "Editors manage attendance history" on public.attendance_record_history;
drop policy if exists "Super admin manage attendance history" on public.attendance_record_history;
create policy "Super admin manage attendance history"
  on public.attendance_record_history for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- ============================================================================
-- Grants
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;
grant all on public.attendance_sessions, public.attendance_participants, public.attendance_records, public.attendance_record_history to authenticated, service_role;

grant execute on function
  public.get_public_attendance_by_code(text),
  public.submit_attendance(uuid, text, text, text, text, text, text)
to anon, authenticated, service_role;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.attendance_records;
    exception when duplicate_object then
      null;
    end;
  end if;
exception when others then
  null;
end $$;
