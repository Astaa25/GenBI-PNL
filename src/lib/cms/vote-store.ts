import crypto from "node:crypto";
import { readLocalDatabase, writeLocalDatabase } from "@/lib/cms/local-store";
import { generateUniquePublicCode } from "@/lib/cms/code-generator";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { getVotesStorageMode } from "@/lib/supabase/health";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  aggregateVoteResults,
  detectSuspiciousVote,
  evaluateVoteAvailability,
  normalizeVoterName,
  sanitizePlainText,
  validateVoterName,
  type VoteAvailability,
  type VoteResultsSummary,
} from "@/lib/vote-utils";
import type {
  AdminProfile,
  AuditLog,
  CmsDatabase,
  VoteItem,
  VoteMemberSuggestion,
  VoteNameInputMode,
  VoteOption,
  VoteResponseItem,
  VoteSelectionMode,
  VoteStatus,
} from "@/lib/types";

let voteSubmitQueue: Promise<unknown> = Promise.resolve();

/**
 * Menjalankan mutasi voting secara sekuensial pada mode lokal agar batas kuota & duplikasi atomik.
 */
export function runVoteAtomic<T>(task: () => Promise<T>): Promise<T> {
  const next = voteSubmitQueue.then(task, task);
  voteSubmitQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function getActivePeriodFromDb(db: CmsDatabase): string {
  const periods = db.settings?.pages?.pengurus?.memberPeriods ?? [];
  return periods.find((p) => p.status === "active")?.period ?? "2025-2026";
}

function getActiveMemberSuggestionsLocal(db: CmsDatabase): VoteMemberSuggestion[] {
  const activePeriod = getActivePeriodFromDb(db);
  return [...(db.members ?? [])]
    .filter((m) => m.isPublished && m.cohortPeriod === activePeriod)
    .sort((a, b) => a.divisionName.localeCompare(b.divisionName, "id") || a.sortOrder - b.sortOrder)
    .map((m) => ({
      id: m.id,
      fullName: m.fullName,
      divisionName: m.divisionName,
    }));
}

function normalizeVoteItem(raw: Partial<VoteItem> & { id: string }): VoteItem {
  const code = raw.code?.trim().toUpperCase() || undefined;
  const slug = code || raw.slug?.trim() || "";
  const selectionMode: VoteSelectionMode =
    raw.selectionMode === "multiple" ? "multiple" : "single";
  const maxSelections =
    selectionMode === "single"
      ? 1
      : Math.max(1, Number(raw.maxSelections ?? 2));

  return {
    id: raw.id,
    code,
    slug,
    title: raw.title ?? "",
    description: raw.description ?? "",
    coverImage: raw.coverImage || "",
    status: (raw.status ?? "draft") as VoteStatus,
    selectionMode,
    maxSelections,
    nameInputMode: (raw.nameInputMode ?? "free") as VoteNameInputMode,
    shuffleOptions: Boolean(raw.shuffleOptions),
    announceWinner: Boolean(raw.announceWinner),
    opensAt: raw.opensAt ?? "",
    closesAt: raw.closesAt ?? "",
    maxRespondents:
      typeof raw.maxRespondents === "number" && raw.maxRespondents > 0
        ? raw.maxRespondents
        : undefined,
    options: Array.isArray(raw.options)
      ? [...raw.options].sort((a, b) => a.sortOrder - b.sortOrder)
      : [],
    publishedAt: raw.publishedAt,
    createdBy: raw.createdBy,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
  };
}

interface SupabaseVoteRow {
  id: string;
  code: string | null;
  slug: string | null;
  title: string;
  description: string | null;
  cover_image: string | null;
  status: VoteStatus;
  selection_mode: VoteSelectionMode;
  max_selections: number;
  name_input_mode: VoteNameInputMode;
  shuffle_options: boolean;
  announce_winner: boolean;
  opens_at: string | null;
  closes_at: string | null;
  max_respondents: number | null;
  published_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

interface SupabaseVoteOptionRow {
  id: string;
  vote_id: string;
  label: string;
  photo_url: string | null;
  description: string | null;
  sort_order: number;
}

interface SupabaseVoteResponseRow {
  id: string;
  vote_id: string;
  voter_name: string;
  normalized_name: string;
  member_id: string | null;
  is_member_match: boolean;
  responder_token: string | null;
  device_hash: string | null;
  status: "valid" | "removed";
  flagged: boolean;
  flag_reason: string | null;
  created_at: string;
  removed_at: string | null;
  removed_by: string | null;
}

interface SupabaseVoteChoiceRow {
  response_id: string;
  option_id: string;
  vote_id: string;
}

function mapSupabaseVote(
  row: SupabaseVoteRow,
  options: SupabaseVoteOptionRow[]
): VoteItem {
  return normalizeVoteItem({
    id: row.id,
    code: row.code ?? undefined,
    slug: row.code || row.slug || "",
    title: row.title,
    description: row.description ?? "",
    coverImage: row.cover_image ?? "",
    status: row.status,
    selectionMode: row.selection_mode,
    maxSelections: row.max_selections,
    nameInputMode: row.name_input_mode,
    shuffleOptions: row.shuffle_options,
    announceWinner: row.announce_winner,
    opensAt: row.opens_at ?? "",
    closesAt: row.closes_at ?? "",
    maxRespondents: row.max_respondents ?? undefined,
    publishedAt: row.published_at ?? undefined,
    createdBy: row.created_by ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    options: options
      .filter((o) => o.vote_id === row.id)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((o) => ({
        id: o.id,
        label: o.label,
        photoUrl: o.photo_url ?? "",
        description: o.description ?? "",
        sortOrder: o.sort_order,
      })),
  });
}

function mapSupabaseVoteResponse(
  row: SupabaseVoteResponseRow,
  choices: SupabaseVoteChoiceRow[]
): VoteResponseItem {
  return {
    id: row.id,
    voteId: row.vote_id,
    voterName: row.voter_name,
    normalizedName: row.normalized_name,
    memberId: row.member_id ?? undefined,
    isMemberMatch: row.is_member_match,
    optionIds: choices.filter((c) => c.response_id === row.id).map((c) => c.option_id),
    responderToken: row.responder_token ?? undefined,
    deviceHash: row.device_hash ?? undefined,
    status: row.status,
    flagged: row.flagged,
    flagReason: row.flag_reason ?? undefined,
    createdAt: row.created_at,
    removedAt: row.removed_at ?? undefined,
    removedBy: row.removed_by ?? undefined,
  };
}

async function callPublicVoteRpc<T>(
  fnName: string,
  params: Record<string, unknown> = {}
): Promise<T> {
  const { url, anonKey: key } = getSupabasePublicConfig();
  if (!url || !key) throw new Error("Konfigurasi Supabase belum lengkap.");
  const res = await fetch(`${url}/rest/v1/rpc/${fnName}`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(params),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Supabase RPC ${fnName} failed (${res.status}): ${text}`);
  }
  return (await res.json()) as T;
}

async function appendLocalAuditLog(
  db: CmsDatabase,
  actor: AdminProfile,
  action: string,
  entityId: string | undefined,
  summary: string
) {
  const entry: AuditLog = {
    id: `log-${crypto.randomUUID()}`,
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action,
    entityType: "vote",
    entityId,
    summary,
    createdAt: new Date().toISOString(),
  };
  db.auditLogs = [entry, ...(db.auditLogs ?? [])].slice(0, 200);
}

async function insertSupabaseAuditLog(
  actor: AdminProfile,
  action: string,
  entityId: string | undefined,
  summary: string
) {
  const supabase = await createSupabaseServerClient();
  await supabase.from("audit_logs").insert({
    actor_id: actor.id,
    actor_name: actor.fullName,
    actor_role: actor.role,
    action,
    entity_type: "vote",
    entity_id: entityId ?? null,
    summary,
  });
}

// ============================================================================
// PUBLIC ACCESS (ZERO RESULTS LEAK)
// ============================================================================

export interface PublicVoteCatalogEntry {
  vote: VoteItem & { optionsCount?: number };
  availability: VoteAvailability;
}

export async function getPublicVotesCatalog(): Promise<PublicVoteCatalogEntry[]> {
  const mode = await getVotesStorageMode();
  if (mode === "supabase_needs_migration") {
    return [];
  }

  if (mode === "supabase") {
    const rows = await callPublicVoteRpc<
      Array<{
        vote: VoteItem & { optionsCount?: number };
        availability: VoteAvailability;
      }>
    >("get_public_votes_catalog");

    return (rows ?? []).map((item) => ({
      vote: {
        ...normalizeVoteItem(item.vote),
        optionsCount: item.vote.optionsCount,
      },
      availability: item.availability,
    }));
  }

  const db = await readLocalDatabase();
  const responses = db.voteResponses ?? [];
  const list: PublicVoteCatalogEntry[] = [];

  for (const raw of db.votes ?? []) {
    const vote = normalizeVoteItem(raw);
    if (vote.status !== "published") continue;
    const validCount = responses.filter(
      (r) => r.voteId === vote.id && r.status === "valid"
    ).length;
    const availability = evaluateVoteAvailability(vote, validCount);
    // Hanya tampilkan voting yang terbuka atau terjadwal akan dibuka (bukan tertutup / penuh)
    if (!availability.open && availability.reason !== "not_opened") continue;
    list.push({
      vote: { ...vote, options: [], optionsCount: vote.options.length },
      availability,
    });
  }

  return list.sort(
    (a, b) =>
      new Date(b.vote.publishedAt ?? b.vote.createdAt).getTime() -
      new Date(a.vote.publishedAt ?? a.vote.createdAt).getTime()
  );
}

export async function getPublicVoteByCode(
  codeOrSlug: string,
  responderToken?: string
): Promise<{
  vote: VoteItem;
  availability: VoteAvailability;
  memberSuggestions: VoteMemberSuggestion[];
} | null> {
  const lookup = codeOrSlug.trim().toUpperCase();
  if (!lookup) return null;

  const mode = await getVotesStorageMode();
  if (mode === "supabase_needs_migration") {
    return null;
  }

  if (mode === "supabase") {
    const payload = await callPublicVoteRpc<{
      vote: VoteItem;
      availability: VoteAvailability;
      memberSuggestions?: VoteMemberSuggestion[];
    } | null>("get_public_vote_by_code", {
      p_code: lookup,
      p_responder_token: responderToken ?? null,
    });
    if (!payload?.vote) return null;
    return {
      vote: normalizeVoteItem(payload.vote),
      availability: payload.availability,
      memberSuggestions: payload.memberSuggestions ?? [],
    };
  }

  const db = await readLocalDatabase();
  const raw = (db.votes ?? []).find((v) => {
    const c = (v.code ?? "").trim().toUpperCase();
    const s = (v.slug ?? "").trim().toUpperCase();
    return c === lookup || s === lookup;
  });
  if (!raw) return null;

  const vote = normalizeVoteItem(raw);
  if (vote.status === "draft") return null;

  const voteResponses = (db.voteResponses ?? []).filter((r) => r.voteId === vote.id);
  const validResponses = voteResponses.filter((r) => r.status === "valid");
  const alreadyVoted = Boolean(
    responderToken &&
      validResponses.some((r) => r.responderToken === responderToken)
  );

  let winnerLabels: string[] = [];
  if (vote.announceWinner) {
    const summary = aggregateVoteResults(vote, voteResponses);
    if (summary.totalValidVotes > 0) {
      winnerLabels = summary.winnerLabels;
    }
  }

  const availability = evaluateVoteAvailability(vote, validResponses.length, {
    alreadyVoted,
    winnerLabels,
  });

  const safeVote: VoteItem =
    !availability.open || availability.alreadyVoted
      ? { ...vote, options: [] }
      : vote;

  const memberSuggestions =
    availability.open &&
    !availability.alreadyVoted &&
    vote.nameInputMode !== "free"
      ? getActiveMemberSuggestionsLocal(db)
      : [];

  return {
    vote: safeVote,
    availability,
    memberSuggestions,
  };
}

export async function submitPublicVoteAtomic(input: {
  voteId: string;
  voterName: string;
  optionIds: string[];
  memberId?: string | null;
  responderToken?: string;
  deviceHash?: string;
}): Promise<
  | { ok: true; createdAt: string; voteTitle: string }
  | { ok: false; status: number; error: string }
> {
  const mode = await getVotesStorageMode();
  if (mode === "supabase_needs_migration") {
    return {
      ok: false,
      status: 503,
      error: "Sistem voting sedang menunggu migrasi database Supabase.",
    };
  }

  const cleanNameInput = sanitizePlainText(input.voterName, 80);
  const nameCheck = validateVoterName(cleanNameInput);
  if (!nameCheck.ok) {
    return { ok: false, status: 400, error: nameCheck.error };
  }

  const uniqueOptionIds = Array.from(
    new Set((input.optionIds ?? []).map((id) => id.trim()).filter(Boolean))
  );
  if (uniqueOptionIds.length === 0) {
    return { ok: false, status: 400, error: "Pilih minimal satu opsi." };
  }

  if (mode === "supabase") {
    // Hitung indikasi suspek awal berbasis karakter nama (deteksi anggota & perangkat dipastikan atomik di RPC)
    const preCheck = detectSuspiciousVote({
      voterName: nameCheck.voterName,
      isMemberMatch: true,
      nameInputMode: "free",
      recentSameDeviceCount: 0,
    });

    const rpcRes = await callPublicVoteRpc<{
      ok: boolean;
      status?: number;
      error?: string;
      created_at?: string;
    }>("submit_vote", {
      p_vote_id: input.voteId,
      p_voter_name: nameCheck.voterName,
      p_normalized_name: nameCheck.normalizedName,
      p_option_ids: uniqueOptionIds,
      p_member_id: input.memberId || null,
      p_is_member_match: Boolean(input.memberId),
      p_responder_token: input.responderToken ?? null,
      p_device_hash: input.deviceHash ?? null,
      p_flagged: preCheck.flagged,
      p_flag_reason: preCheck.reasons.join("; ") || null,
    });

    if (!rpcRes.ok) {
      return {
        ok: false,
        status: rpcRes.status ?? 400,
        error: rpcRes.error ?? "Gagal mengirimkan suara.",
      };
    }

    // Ambil hanya judul aman untuk konfirmasi/revalidasi tanpa membuka data hasil
    const { url, anonKey: key } = getSupabasePublicConfig();
    let title = "Voting GenBI PNL";
    if (url && key) {
      const vRes = await fetch(
        `${url}/rest/v1/votes?id=eq.${encodeURIComponent(input.voteId)}&select=title`,
        { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: "no-store" }
      ).catch(() => null);
      if (vRes?.ok) {
        const rows = (await vRes.json()) as Array<{ title: string }>;
        if (rows[0]?.title) title = rows[0].title;
      }
    }

    return {
      ok: true,
      createdAt: rpcRes.created_at ?? new Date().toISOString(),
      voteTitle: title,
    };
  }

  return runVoteAtomic(async () => {
    const db = await readLocalDatabase();
    const raw = (db.votes ?? []).find((v) => v.id === input.voteId);
    if (!raw) {
      return { ok: false, status: 404, error: "Sesi voting tidak ditemukan." };
    }

    const vote = normalizeVoteItem(raw);
    const allResponses = db.voteResponses ?? [];
    const validForVote = allResponses.filter(
      (r) => r.voteId === vote.id && r.status === "valid"
    );

    const alreadyVoted = Boolean(
      input.responderToken &&
        validForVote.some((r) => r.responderToken === input.responderToken)
    );
    if (alreadyVoted) {
      return {
        ok: false,
        status: 409,
        error: "Perangkat Anda sudah tercatat mengirimkan suara pada voting ini.",
      };
    }

    const availability = evaluateVoteAvailability(vote, validForVote.length, {
      alreadyVoted,
    });
    if (!availability.open) {
      return {
        ok: false,
        status: vote.status === "draft" ? 404 : 403,
        error: availability.message || "Sesi voting tidak menerima suara baru.",
      };
    }

    if (vote.selectionMode === "single" && uniqueOptionIds.length > 1) {
      return {
        ok: false,
        status: 400,
        error: "Voting ini hanya memperbolehkan 1 pilihan.",
      };
    }

    if (
      vote.selectionMode === "multiple" &&
      uniqueOptionIds.length > vote.maxSelections
    ) {
      return {
        ok: false,
        status: 400,
        error: `Maksimal hanya dapat memilih ${vote.maxSelections} opsi.`,
      };
    }

    const validOptionIds = new Set(vote.options.map((o) => o.id));
    if (uniqueOptionIds.some((id) => !validOptionIds.has(id))) {
      return {
        ok: false,
        status: 400,
        error: "Terdapat pilihan opsi yang tidak valid.",
      };
    }

    const activeMembers = getActiveMemberSuggestionsLocal(db);
    const matchedMember =
      activeMembers.find((m) => input.memberId && m.id === input.memberId) ??
      activeMembers.find(
        (m) => normalizeVoterName(m.fullName) === nameCheck.normalizedName
      );
    const isMemberMatch = Boolean(matchedMember);

    if (vote.nameInputMode === "member_required" && !isMemberMatch) {
      return {
        ok: false,
        status: 400,
        error: "Nama Anda harus dipilih dari daftar anggota aktif GenBI PNL.",
      };
    }

    if (validForVote.some((r) => r.normalizedName === nameCheck.normalizedName)) {
      return {
        ok: false,
        status: 409,
        error: "Nama tersebut sudah tercatat memberikan suara pada voting ini.",
      };
    }

    const nowMs = Date.now();
    let recentSameDeviceCount = 0;
    let totalSameDeviceCount = 0;
    if (input.deviceHash) {
      for (const r of validForVote) {
        if (r.deviceHash === input.deviceHash) {
          totalSameDeviceCount += 1;
          const ageMs = nowMs - new Date(r.createdAt).getTime();
          if (ageMs <= 2 * 60 * 1000) recentSameDeviceCount += 1;
        }
      }
      if (recentSameDeviceCount >= 3 || totalSameDeviceCount >= 5) {
        return {
          ok: false,
          status: 429,
          error:
            "Batas wajar pengiriman suara dari perangkat/jaringan yang sama telah tercapai.",
        };
      }
    }

    const suspicion = detectSuspiciousVote({
      voterName: nameCheck.voterName,
      isMemberMatch,
      nameInputMode: vote.nameInputMode,
      recentSameDeviceCount,
    });

    const createdAt = new Date().toISOString();
    const newResp: VoteResponseItem = {
      id: `vresp-${crypto.randomUUID()}`,
      voteId: vote.id,
      voterName: nameCheck.voterName,
      normalizedName: nameCheck.normalizedName,
      memberId: matchedMember?.id,
      isMemberMatch,
      optionIds: uniqueOptionIds,
      responderToken: input.responderToken,
      deviceHash: input.deviceHash,
      status: "valid",
      flagged: suspicion.flagged,
      flagReason: suspicion.reasons.join("; ") || undefined,
      createdAt,
    };

    db.voteResponses = [...allResponses, newResp];
    await writeLocalDatabase(db);

    return { ok: true, createdAt, voteTitle: vote.title };
  });
}

// ============================================================================
// SUPER ADMIN CRUD & RESULTS
// ============================================================================

export async function getAdminVotesWithCounts(): Promise<{
  votes: VoteItem[];
  validCounts: Record<string, number>;
  flaggedCounts: Record<string, number>;
  storageMode: "supabase" | "supabase_needs_migration" | "local";
}> {
  const mode = await getVotesStorageMode();
  if (mode === "supabase_needs_migration") {
    return { votes: [], validCounts: {}, flaggedCounts: {}, storageMode: mode };
  }

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const [votesRes, optsRes, respRes] = await Promise.all([
      supabase.from("votes").select("*").order("created_at", { ascending: false }),
      supabase.from("vote_options").select("*").order("sort_order", { ascending: true }),
      supabase.from("vote_responses").select("vote_id, status, flagged"),
    ]);

    if (votesRes.error) throw new Error(votesRes.error.message);
    const options = (optsRes.data ?? []) as SupabaseVoteOptionRow[];
    const votes = ((votesRes.data ?? []) as SupabaseVoteRow[]).map((r) =>
      mapSupabaseVote(r, options)
    );

    const validCounts: Record<string, number> = {};
    const flaggedCounts: Record<string, number> = {};
    for (const r of (respRes.data ?? []) as Array<{
      vote_id: string;
      status: string;
      flagged: boolean;
    }>) {
      if (r.status === "valid") {
        validCounts[r.vote_id] = (validCounts[r.vote_id] ?? 0) + 1;
        if (r.flagged) {
          flaggedCounts[r.vote_id] = (flaggedCounts[r.vote_id] ?? 0) + 1;
        }
      }
    }

    return { votes, validCounts, flaggedCounts, storageMode: mode };
  }

  const db = await readLocalDatabase();
  const votes = [...(db.votes ?? [])]
    .map(normalizeVoteItem)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const validCounts: Record<string, number> = {};
  const flaggedCounts: Record<string, number> = {};
  for (const r of db.voteResponses ?? []) {
    if (r.status === "valid") {
      validCounts[r.voteId] = (validCounts[r.voteId] ?? 0) + 1;
      if (r.flagged) {
        flaggedCounts[r.voteId] = (flaggedCounts[r.voteId] ?? 0) + 1;
      }
    }
  }

  return { votes, validCounts, flaggedCounts, storageMode: mode };
}

export async function getAdminVoteById(voteId: string): Promise<VoteItem | null> {
  const mode = await getVotesStorageMode();
  if (mode === "supabase_needs_migration") return null;

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const [voteRes, optsRes] = await Promise.all([
      supabase.from("votes").select("*").eq("id", voteId).maybeSingle(),
      supabase
        .from("vote_options")
        .select("*")
        .eq("vote_id", voteId)
        .order("sort_order", { ascending: true }),
    ]);
    if (voteRes.error || !voteRes.data) return null;
    return mapSupabaseVote(
      voteRes.data as SupabaseVoteRow,
      (optsRes.data ?? []) as SupabaseVoteOptionRow[]
    );
  }

  const db = await readLocalDatabase();
  const found = (db.votes ?? []).find((v) => v.id === voteId);
  return found ? normalizeVoteItem(found) : null;
}

export async function saveAdminVote(
  input: {
    id?: string;
    title: string;
    description?: string;
    coverImage?: string;
    status: VoteStatus;
    selectionMode: VoteSelectionMode;
    maxSelections: number;
    nameInputMode: VoteNameInputMode;
    shuffleOptions?: boolean;
    announceWinner?: boolean;
    opensAt?: string;
    closesAt?: string;
    maxRespondents?: number | null;
    options: VoteOption[];
  },
  actor: AdminProfile
): Promise<VoteItem> {
  const mode = await getVotesStorageMode();
  if (mode === "supabase_needs_migration") {
    throw new Error(
      "Tabel voting di Supabase belum dibuat. Jalankan migrasi supabase/migrations/20261204_votes_system.sql terlebih dahulu."
    );
  }

  const cleanOptions: VoteOption[] = [...input.options]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((o, idx) => ({
      id: o.id || `vopt-${crypto.randomUUID()}`,
      label: sanitizePlainText(o.label, 180),
      photoUrl: o.photoUrl?.trim() ?? "",
      description: sanitizePlainText(o.description ?? "", 600),
      sortOrder: idx,
    }));

  if (cleanOptions.length < 2) {
    throw new Error("Voting wajib memiliki minimal 2 opsi pilihan.");
  }

  const now = new Date().toISOString();
  const cleanTitle = sanitizePlainText(input.title, 200);
  const cleanDesc = sanitizePlainText(input.description ?? "", 2500);
  const maxSel =
    input.selectionMode === "single"
      ? 1
      : Math.min(cleanOptions.length, Math.max(1, input.maxSelections));

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    let existingRow: SupabaseVoteRow | null = null;
    if (input.id) {
      const { data, error } = await supabase
        .from("votes")
        .select("*")
        .eq("id", input.id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw new Error("Sesi voting tidak ditemukan.");
      existingRow = data as SupabaseVoteRow;
    }

    let assignedCode = existingRow?.code ?? null;
    if (!assignedCode && input.status === "published") {
      const { data: existingCodesData } = await supabase
        .from("votes")
        .select("code")
        .not("code", "is", null);
      const codeSet = new Set(
        ((existingCodesData ?? []) as Array<{ code: string | null }>)
          .map((c) => c.code?.toUpperCase())
          .filter((c): c is string => Boolean(c))
      );
      assignedCode = generateUniquePublicCode(codeSet);
    }

    const payloadBase = {
      title: cleanTitle,
      description: cleanDesc,
      cover_image: input.coverImage?.trim() || null,
      status: input.status,
      selection_mode: input.selectionMode,
      max_selections: maxSel,
      name_input_mode: input.nameInputMode,
      shuffle_options: Boolean(input.shuffleOptions),
      announce_winner: Boolean(input.announceWinner),
      opens_at: input.opensAt?.trim() ? input.opensAt : null,
      closes_at: input.closesAt?.trim() ? input.closesAt : null,
      max_respondents:
        typeof input.maxRespondents === "number" && input.maxRespondents > 0
          ? input.maxRespondents
          : null,
      published_at:
        input.status === "published"
          ? existingRow?.published_at ?? now
          : existingRow?.published_at ?? null,
    };

    let savedVote: SupabaseVoteRow | null = null;
    for (let retry = 0; retry < 5; retry++) {
      const payloadWithCode = {
        ...payloadBase,
        code: assignedCode,
        slug: assignedCode ?? existingRow?.slug ?? null,
        ...(existingRow ? {} : { created_by: actor.id }),
      };

      const query = existingRow
        ? supabase
            .from("votes")
            .update(payloadWithCode)
            .eq("id", existingRow.id)
            .select()
            .single()
        : supabase.from("votes").insert(payloadWithCode).select().single();

      const { data, error } = await query;
      if (!error && data) {
        savedVote = data as SupabaseVoteRow;
        break;
      }
      if (error?.code === "23505" && !existingRow?.code && input.status === "published") {
        assignedCode = generateUniquePublicCode(
          new Set(assignedCode ? [assignedCode] : [])
        );
        continue;
      }
      throw new Error(error?.message || "Gagal menyimpan sesi voting.");
    }

    if (!savedVote) throw new Error("Gagal membuat kode unik voting.");

    const { data: existingOpts } = await supabase
      .from("vote_options")
      .select("id")
      .eq("vote_id", savedVote.id);
    const nextIds = new Set(cleanOptions.map((o) => o.id));
    const removedIds = ((existingOpts ?? []) as Array<{ id: string }>)
      .map((o) => o.id)
      .filter((id) => !nextIds.has(id));

    if (removedIds.length > 0) {
      const { error: delErr } = await supabase
        .from("vote_options")
        .delete()
        .eq("vote_id", savedVote.id)
        .in("id", removedIds);
      if (delErr) throw new Error(delErr.message);
    }

    const optRows = cleanOptions.map((o, idx) => ({
      id: o.id,
      vote_id: savedVote.id,
      label: o.label,
      photo_url: o.photoUrl || null,
      description: o.description ?? "",
      sort_order: idx,
    }));
    const { error: upsertErr } = await supabase.from("vote_options").upsert(optRows);
    if (upsertErr) throw new Error(upsertErr.message);

    await insertSupabaseAuditLog(
      actor,
      existingRow ? "UPDATE_VOTE" : "CREATE_VOTE",
      savedVote.id,
      `${existingRow ? "Memperbarui" : "Membuat"} sesi voting "${savedVote.title}" (${savedVote.status}${savedVote.code ? ` • ${savedVote.code}` : ""})`
    );

    const { data: finalOpts } = await supabase
      .from("vote_options")
      .select("*")
      .eq("vote_id", savedVote.id)
      .order("sort_order", { ascending: true });

    return mapSupabaseVote(
      savedVote,
      (finalOpts ?? []) as SupabaseVoteOptionRow[]
    );
  }

  return runVoteAtomic(async () => {
    const db = await readLocalDatabase();
    const votes = db.votes ?? [];
    const existingIdx = input.id
      ? votes.findIndex((v) => v.id === input.id)
      : -1;
    if (input.id && existingIdx === -1) {
      throw new Error("Sesi voting tidak ditemukan.");
    }

    const existing = existingIdx >= 0 ? normalizeVoteItem(votes[existingIdx]) : null;
    let code = existing?.code;
    if (!code && input.status === "published") {
      const existingCodes = new Set(
        votes
          .map((v) => v.code?.trim().toUpperCase())
          .filter((c): c is string => Boolean(c))
      );
      code = generateUniquePublicCode(existingCodes);
    }

    const voteId = existing?.id ?? `vote-${crypto.randomUUID()}`;
    const saved = normalizeVoteItem({
      id: voteId,
      code,
      slug: code ?? existing?.slug ?? `draft-${voteId.slice(0, 8)}`,
      title: cleanTitle,
      description: cleanDesc,
      coverImage: input.coverImage?.trim() || "",
      status: input.status,
      selectionMode: input.selectionMode,
      maxSelections: maxSel,
      nameInputMode: input.nameInputMode,
      shuffleOptions: Boolean(input.shuffleOptions),
      announceWinner: Boolean(input.announceWinner),
      opensAt: input.opensAt?.trim() || "",
      closesAt: input.closesAt?.trim() || "",
      maxRespondents:
        typeof input.maxRespondents === "number" && input.maxRespondents > 0
          ? input.maxRespondents
          : undefined,
      options: cleanOptions,
      publishedAt:
        input.status === "published"
          ? existing?.publishedAt ?? now
          : existing?.publishedAt,
      createdBy: existing?.createdBy ?? actor.id,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });

    if (existingIdx >= 0) {
      const next = [...votes];
      next[existingIdx] = saved;
      db.votes = next;
    } else {
      db.votes = [saved, ...votes];
    }

    await appendLocalAuditLog(
      db,
      actor,
      existing ? "UPDATE_VOTE" : "CREATE_VOTE",
      saved.id,
      `${existing ? "Memperbarui" : "Membuat"} sesi voting "${saved.title}" (${saved.status}${saved.code ? ` • ${saved.code}` : ""})`
    );
    await writeLocalDatabase(db);
    return saved;
  });
}

export async function updateAdminVoteStatus(
  voteId: string,
  nextStatus: VoteStatus,
  actor: AdminProfile
): Promise<VoteItem> {
  const existing = await getAdminVoteById(voteId);
  if (!existing) throw new Error("Sesi voting tidak ditemukan.");

  const saved = await saveAdminVote(
    {
      ...existing,
      status: nextStatus,
    },
    actor
  );

  // Catat log status spesifik selain UPDATE_VOTE agar audit eksplisit saat tutup/buka kembali
  const mode = await getVotesStorageMode();
  const label = nextStatus === "closed" ? "Menutup" : nextStatus === "published" ? "Membuka/mempublikasikan" : "Menjadikan draf";
  if (mode === "supabase") {
    await insertSupabaseAuditLog(
      actor,
      "UPDATE_VOTE_STATUS",
      saved.id,
      `${label} sesi voting "${saved.title}"`
    );
  } else {
    const db = await readLocalDatabase();
    await appendLocalAuditLog(
      db,
      actor,
      "UPDATE_VOTE_STATUS",
      saved.id,
      `${label} sesi voting "${saved.title}"`
    );
    await writeLocalDatabase(db);
  }

  return saved;
}

export async function deleteAdminVote(
  voteId: string,
  actor: AdminProfile
): Promise<void> {
  const mode = await getVotesStorageMode();
  if (mode === "supabase_needs_migration") {
    throw new Error("Tabel voting di Supabase belum dibuat.");
  }

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data: existing } = await supabase
      .from("votes")
      .select("id, title")
      .eq("id", voteId)
      .maybeSingle();
    if (!existing) throw new Error("Sesi voting tidak ditemukan.");

    const { error } = await supabase.from("votes").delete().eq("id", voteId);
    if (error) throw new Error(error.message);
    await insertSupabaseAuditLog(
      actor,
      "DELETE_VOTE",
      voteId,
      `Menghapus sesi voting "${existing.title}" beserta seluruh suaranya`
    );
    return;
  }

  await runVoteAtomic(async () => {
    const db = await readLocalDatabase();
    const found = (db.votes ?? []).find((v) => v.id === voteId);
    if (!found) throw new Error("Sesi voting tidak ditemukan.");
    db.votes = (db.votes ?? []).filter((v) => v.id !== voteId);
    db.voteResponses = (db.voteResponses ?? []).filter((r) => r.voteId !== voteId);
    await appendLocalAuditLog(
      db,
      actor,
      "DELETE_VOTE",
      voteId,
      `Menghapus sesi voting "${found.title}" beserta seluruh suaranya`
    );
    await writeLocalDatabase(db);
  });
}

export async function getAdminVoteResults(voteId: string): Promise<{
  vote: VoteItem | null;
  responses: VoteResponseItem[];
  results: VoteResultsSummary | null;
}> {
  const mode = await getVotesStorageMode();
  if (mode === "supabase_needs_migration") {
    return { vote: null, responses: [], results: null };
  }

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const [vote, respRes, choiceRes] = await Promise.all([
      getAdminVoteById(voteId),
      supabase
        .from("vote_responses")
        .select("*")
        .eq("vote_id", voteId)
        .order("created_at", { ascending: false }),
      supabase.from("vote_response_choices").select("*").eq("vote_id", voteId),
    ]);

    if (!vote) return { vote: null, responses: [], results: null };
    if (respRes.error) throw new Error(respRes.error.message);

    const choices = (choiceRes.data ?? []) as SupabaseVoteChoiceRow[];
    const responses = ((respRes.data ?? []) as SupabaseVoteResponseRow[]).map(
      (r) => mapSupabaseVoteResponse(r, choices)
    );
    return {
      vote,
      responses,
      results: aggregateVoteResults(vote, responses),
    };
  }

  const db = await readLocalDatabase();
  const rawVote = (db.votes ?? []).find((v) => v.id === voteId);
  if (!rawVote) return { vote: null, responses: [], results: null };
  const vote = normalizeVoteItem(rawVote);
  const responses = [...(db.voteResponses ?? [])]
    .filter((r) => r.voteId === voteId)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  return {
    vote,
    responses,
    results: aggregateVoteResults(vote, responses),
  };
}

export async function mutateAdminVoteResponses(
  input: {
    voteId: string;
    responseIds: string[];
    action: "remove" | "restore" | "permanent_delete";
  },
  actor: AdminProfile
): Promise<void> {
  const ids = Array.from(new Set(input.responseIds.filter(Boolean)));
  if (ids.length === 0) throw new Error("Pilih minimal 1 respons.");

  const mode = await getVotesStorageMode();
  if (mode === "supabase_needs_migration") {
    throw new Error("Tabel voting di Supabase belum dibuat.");
  }

  const now = new Date().toISOString();

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data: targets } = await supabase
      .from("vote_responses")
      .select("id, voter_name")
      .eq("vote_id", input.voteId)
      .in("id", ids);

    const names = ((targets ?? []) as Array<{ id: string; voter_name: string }>)
      .map((t) => t.voter_name)
      .slice(0, 5)
      .join(", ");

    if (input.action === "remove") {
      const { error } = await supabase
        .from("vote_responses")
        .update({ status: "removed", removed_at: now, removed_by: actor.id })
        .eq("vote_id", input.voteId)
        .in("id", ids);
      if (error) throw new Error(error.message);
    } else if (input.action === "restore") {
      const { error } = await supabase
        .from("vote_responses")
        .update({ status: "valid", removed_at: null, removed_by: null })
        .eq("vote_id", input.voteId)
        .in("id", ids);
      if (error) {
        if (error.code === "23505") {
          throw new Error(
            "Tidak dapat memulihkan karena sudah ada suara valid lain dengan nama yang sama."
          );
        }
        throw new Error(error.message);
      }
    } else {
      const { error } = await supabase
        .from("vote_responses")
        .delete()
        .eq("vote_id", input.voteId)
        .in("id", ids);
      if (error) throw new Error(error.message);
    }

    const verb =
      input.action === "remove"
        ? "Menghapus sementara"
        : input.action === "restore"
          ? "Memulihkan"
          : "Menghapus permanen";
    await insertSupabaseAuditLog(
      actor,
      `VOTE_RESPONSE_${input.action.toUpperCase()}`,
      input.voteId,
      `${verb} ${ids.length} suara (${names || input.voteId})`
    );
    return;
  }

  await runVoteAtomic(async () => {
    const db = await readLocalDatabase();
    const all = db.voteResponses ?? [];
    const targetSet = new Set(ids);
    const matched = all.filter((r) => r.voteId === input.voteId && targetSet.has(r.id));
    const names = matched.map((m) => m.voterName).slice(0, 5).join(", ");

    if (input.action === "restore") {
      const validNames = new Set(
        all
          .filter((r) => r.voteId === input.voteId && r.status === "valid" && !targetSet.has(r.id))
          .map((r) => r.normalizedName)
      );
      for (const m of matched) {
        if (validNames.has(m.normalizedName)) {
          throw new Error(
            `Tidak dapat memulihkan "${m.voterName}" karena sudah ada suara valid lain dengan nama yang sama.`
          );
        }
        validNames.add(m.normalizedName);
      }
    }

    if (input.action === "permanent_delete") {
      db.voteResponses = all.filter(
        (r) => !(r.voteId === input.voteId && targetSet.has(r.id))
      );
    } else {
      db.voteResponses = all.map((r) => {
        if (r.voteId !== input.voteId || !targetSet.has(r.id)) return r;
        if (input.action === "remove") {
          return {
            ...r,
            status: "removed" as const,
            removedAt: now,
            removedBy: actor.id,
          };
        }
        return {
          ...r,
          status: "valid" as const,
          removedAt: undefined,
          removedBy: undefined,
        };
      });
    }

    const verb =
      input.action === "remove"
        ? "Menghapus sementara"
        : input.action === "restore"
          ? "Memulihkan"
          : "Menghapus permanen";
    await appendLocalAuditLog(
      db,
      actor,
      `VOTE_RESPONSE_${input.action.toUpperCase()}`,
      input.voteId,
      `${verb} ${ids.length} suara (${names || input.voteId})`
    );
    await writeLocalDatabase(db);
  });
}

export async function recordVoteExportAudit(
  vote: VoteItem,
  format: "xlsx" | "csv",
  actor: AdminProfile
): Promise<void> {
  const mode = await getVotesStorageMode();
  const summary = `Mengekspor hasil voting "${vote.title}" ke ${format.toUpperCase()}`;
  if (mode === "supabase") {
    await insertSupabaseAuditLog(actor, "EXPORT_VOTE", vote.id, summary);
  } else {
    const db = await readLocalDatabase();
    await appendLocalAuditLog(db, actor, "EXPORT_VOTE", vote.id, summary);
    await writeLocalDatabase(db);
  }
}

