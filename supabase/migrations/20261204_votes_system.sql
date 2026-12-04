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
