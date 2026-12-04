-- ============================================================================
-- Migrasi Sistem Formulir Mandiri GenBI Komisariat PNL
-- Tanggal: 2026-12-01
-- Mencakup tabel relasional forms, form_questions, form_responses,
-- form_response_answers, constraint UNIQUE kode formulir, trigger, RLS,
-- dan RPC atomik untuk akses publik serta pengiriman respons.
-- Aman dijalankan secara idempoten tanpa menghapus data yang sudah ada.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Pastikan fungsi helper trigger & RLS tersedia secara mandiri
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
  public.current_admin_role(),
  public.is_admin_member(),
  public.is_editor_or_super(),
  public.is_super_admin(),
  public.is_form_publicly_available(uuid),
  public.get_public_forms_catalog(),
  public.get_public_form_by_code(text, text),
  public.submit_public_form_response(uuid, jsonb, text, text, text, boolean, boolean)
to anon, authenticated, service_role;

