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

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_admin_role() = 'super_admin';
$$;

-- 1. ATTENDANCE SESSIONS
create table if not exists public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  agenda_code text,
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
  status text not null check (status in ('hadir', 'sakit', 'izin', 'alpa')),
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
  previous_status text check (previous_status in ('hadir', 'sakit', 'izin', 'alpa')),
  next_status text not null check (next_status in ('hadir', 'sakit', 'izin', 'alpa')),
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
      'agendaCode', v_session.agenda_code,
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
