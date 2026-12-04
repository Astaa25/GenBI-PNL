-- ============================================================================
-- Migrasi Lanjutan Sistem Absensi GenBI Komisariat PNL
-- Tanggal: 2026-12-05
-- Menambahkan dukungan status 'alpa' (Tanpa Keterangan/Alpa) dan kolom agenda_code
-- Aman dijalankan secara idempoten setelah 20261204_attendance_system.sql
-- ============================================================================

alter table public.attendance_sessions
  add column if not exists agenda_code text;

do $$
declare
  v_con record;
begin
  -- Perbarui CHECK constraint pada attendance_records.status agar mengizinkan 'alpa'
  for v_con in
    select conname
    from pg_constraint
    where conrelid = 'public.attendance_records'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.attendance_records drop constraint if exists %I', v_con.conname);
  end loop;

  alter table public.attendance_records
    add constraint chk_attendance_records_status
    check (status in ('hadir', 'sakit', 'izin', 'alpa'));

  -- Perbarui CHECK constraint pada attendance_record_history agar mengizinkan 'alpa'
  for v_con in
    select conname
    from pg_constraint
    where conrelid = 'public.attendance_record_history'::regclass
      and contype = 'c'
      and (
        pg_get_constraintdef(oid) ilike '%previous_status%'
        or pg_get_constraintdef(oid) ilike '%next_status%'
      )
  loop
    execute format('alter table public.attendance_record_history drop constraint if exists %I', v_con.conname);
  end loop;

  alter table public.attendance_record_history
    add constraint chk_attendance_history_previous_status
    check (previous_status is null or previous_status in ('hadir', 'sakit', 'izin', 'alpa'));

  alter table public.attendance_record_history
    add constraint chk_attendance_history_next_status
    check (next_status in ('hadir', 'sakit', 'izin', 'alpa'));
end $$;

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

