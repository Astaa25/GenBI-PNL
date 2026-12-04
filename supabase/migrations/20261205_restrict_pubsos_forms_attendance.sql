-- ============================================================================
-- Pembatasan Akses RLS Supabase: Formulir, Absensi Cepat & Audit Log
-- Tanggal: 2026-12-05
-- Mengunci modul Formulir & Absensi Cepat khusus untuk Super Admin (BPH),
-- sehingga Pubsos (editor) tidak dapat melihat maupun mengakses Form, Voting, & Absen.
-- Aman dijalankan berulang (idempoten) di Supabase SQL Editor.
-- ============================================================================

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_admin_role() = 'super_admin';
$$;

grant execute on function public.is_super_admin() to anon, authenticated, service_role;

-- 1. Kunci RLS Tabel Formulir (hanya super_admin; publik tetap bisa mengisi form aktif via RPC/policy publik)
do $$
begin
  if to_regclass('public.forms') is not null then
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
  end if;

  if to_regclass('public.form_questions') is not null then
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
  end if;

  if to_regclass('public.form_responses') is not null then
    drop policy if exists "Admins read form responses" on public.form_responses;
    drop policy if exists "Editors manage form responses" on public.form_responses;
    drop policy if exists "Super admin manage form responses" on public.form_responses;
    create policy "Super admin manage form responses"
      on public.form_responses for all
      using (public.is_super_admin())
      with check (public.is_super_admin());
  end if;

  if to_regclass('public.form_response_answers') is not null then
    drop policy if exists "Admins read form response answers" on public.form_response_answers;
    drop policy if exists "Editors manage form response answers" on public.form_response_answers;
    drop policy if exists "Super admin manage form response answers" on public.form_response_answers;
    create policy "Super admin manage form response answers"
      on public.form_response_answers for all
      using (public.is_super_admin())
      with check (public.is_super_admin());
  end if;
end $$;

-- 2. Kunci RLS Tabel Absensi Cepat (hanya super_admin; publik tetap akses via RPC get_public_attendance_by_code & submit_attendance)
do $$
begin
  if to_regclass('public.attendance_sessions') is not null then
    drop policy if exists "Editors manage attendance sessions" on public.attendance_sessions;
    drop policy if exists "Super admin manage attendance sessions" on public.attendance_sessions;
    create policy "Super admin manage attendance sessions"
      on public.attendance_sessions for all
      using (public.is_super_admin())
      with check (public.is_super_admin());
  end if;

  if to_regclass('public.attendance_participants') is not null then
    drop policy if exists "Editors manage attendance participants" on public.attendance_participants;
    drop policy if exists "Super admin manage attendance participants" on public.attendance_participants;
    create policy "Super admin manage attendance participants"
      on public.attendance_participants for all
      using (public.is_super_admin())
      with check (public.is_super_admin());
  end if;

  if to_regclass('public.attendance_records') is not null then
    drop policy if exists "Editors manage attendance records" on public.attendance_records;
    drop policy if exists "Super admin manage attendance records" on public.attendance_records;
    create policy "Super admin manage attendance records"
      on public.attendance_records for all
      using (public.is_super_admin())
      with check (public.is_super_admin());
  end if;

  if to_regclass('public.attendance_record_history') is not null then
    drop policy if exists "Editors manage attendance history" on public.attendance_record_history;
    drop policy if exists "Super admin manage attendance history" on public.attendance_record_history;
    create policy "Super admin manage attendance history"
      on public.attendance_record_history for all
      using (public.is_super_admin())
      with check (public.is_super_admin());
  end if;
end $$;

-- 3. Filter RLS audit_logs agar Pubsos (editor) tidak melihat log Form, Voting, & Absensi
do $$
begin
  if to_regclass('public.audit_logs') is not null then
    drop policy if exists "Admins view audit logs" on public.audit_logs;
    create policy "Admins view audit logs"
      on public.audit_logs for select
      using (
        public.is_super_admin()
        or (
          public.is_admin_member()
          and coalesce(entity_type, '') not in ('vote', 'form', 'attendance')
        )
      );
  end if;
end $$;

