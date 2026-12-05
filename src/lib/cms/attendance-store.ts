import crypto from "node:crypto";
import { readLocalDatabase, writeLocalDatabase } from "@/lib/cms/local-store";
import { generateAttendancePublicCode } from "@/lib/cms/code-generator";
import { hashAttendancePin } from "@/lib/cms/crypto-hash";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { getAttendanceStorageMode } from "@/lib/supabase/health";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  aggregateAttendanceStats,
  calculateWeightedAttendanceMetrics,
  evaluateAttendanceAvailability,
  sanitizeAgendaCodeSuffix,
  type AttendanceAvailability,
  type AttendanceSummary,
} from "@/lib/attendance-utils";
import { sanitizePlainText, normalizeVoterName } from "@/lib/vote-utils";
import { isSafeProofUrl } from "@/lib/utils";
import type {
  AdminProfile,
  AttendanceHistoryEntry,
  AttendanceParticipantItem,
  AttendanceParticipantSource,
  AttendanceRecord,
  AttendanceSession,
  AttendanceSessionStatus,
  AttendanceStatus,
  AttendanceWarningLevel,
  AuditLog,
  CmsDatabase,
} from "@/lib/types";

let attendanceQueue: Promise<unknown> = Promise.resolve();

export function runAttendanceAtomic<T>(task: () => Promise<T>): Promise<T> {
  const next = attendanceQueue.then(task, task);
  attendanceQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function getActivePeriodLocal(db: CmsDatabase): string {
  const periods = db.settings?.pages?.pengurus?.memberPeriods ?? [];
  return periods.find((p) => p.status === "active")?.period ?? "2025-2026";
}

function resolveSessionParticipantsLocal(
  session: AttendanceSession,
  db: CmsDatabase
): AttendanceParticipantItem[] {
  if (session.participantSource === "manual") {
    return [...(session.manualParticipants ?? [])].sort(
      (a, b) =>
        a.divisionName.localeCompare(b.divisionName, "id") ||
        (a.sortOrder ?? 0) - (b.sortOrder ?? 0) ||
        a.fullName.localeCompare(b.fullName, "id")
    );
  }

  const period = session.activePeriod || getActivePeriodLocal(db);
  const selectedDivSet = new Set(session.selectedDivisions ?? []);

  return [...(db.members ?? [])]
    .filter((m) => {
      if (!m.isPublished || m.cohortPeriod !== period) return false;
      if (
        session.participantSource === "divisions" &&
        selectedDivSet.size > 0 &&
        !selectedDivSet.has(m.divisionName)
      ) {
        return false;
      }
      return true;
    })
    .sort(
      (a, b) =>
        a.divisionName.localeCompare(b.divisionName, "id") ||
        a.sortOrder - b.sortOrder ||
        a.fullName.localeCompare(b.fullName, "id")
    )
    .map((m) => ({
      participantKey: `member:${m.id}`,
      memberId: m.id,
      fullName: m.fullName,
      divisionName: m.divisionName,
      roleTitle: m.roleTitle,
      sortOrder: m.sortOrder,
    }));
}

function normalizeAttendanceSession(
  raw: Partial<AttendanceSession> & { id: string }
): AttendanceSession {
  const code = raw.code?.trim().toUpperCase() || undefined;
  const agendaCode = raw.agendaCode?.trim().toUpperCase() || undefined;
  const slug = code || raw.slug?.trim() || "";
  return {
    id: raw.id,
    code,
    agendaCode,
    slug,
    title: raw.title ?? "",
    description: raw.description ?? "",
    eventDate: raw.eventDate ?? new Date().toISOString().slice(0, 10),
    location: raw.location ?? "",
    opensAt: raw.opensAt ?? "",
    closesAt: raw.closesAt ?? "",
    lateAfter: raw.lateAfter ?? "",
    pinEnabled: Boolean(raw.pinEnabled || raw.pinHash),
    pinHash: raw.pinHash,
    requireProof: Boolean(raw.requireProof),
    allowEdit: raw.allowEdit !== false,
    participantSource: (raw.participantSource ??
      "active_members") as AttendanceParticipantSource,
    selectedDivisions: Array.isArray(raw.selectedDivisions)
      ? raw.selectedDivisions
      : [],
    activePeriod: raw.activePeriod || "2025-2026",
    status: (raw.status ?? "draft") as AttendanceSessionStatus,
    manualParticipants: Array.isArray(raw.manualParticipants)
      ? raw.manualParticipants
      : [],
    publishedAt: raw.publishedAt,
    createdBy: raw.createdBy,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
  };
}

interface SupabaseAttendanceSessionRow {
  id: string;
  code: string | null;
  agenda_code?: string | null;
  slug: string | null;
  title: string;
  description: string | null;
  event_date: string;
  location: string | null;
  opens_at: string | null;
  closes_at: string | null;
  late_after: string | null;
  pin_hash: string | null;
  pin_enabled: boolean;
  require_proof: boolean;
  allow_edit: boolean;
  participant_source: AttendanceParticipantSource;
  selected_divisions: string[] | null;
  active_period: string;
  status: AttendanceSessionStatus;
  published_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

interface SupabaseAttendanceParticipantRow {
  id: string;
  session_id: string;
  member_id: string | null;
  participant_key: string;
  full_name: string;
  division_name: string;
  role_title: string;
  sort_order: number;
}

interface SupabaseAttendanceRecordRow {
  id: string;
  session_id: string;
  member_id: string | null;
  participant_id: string | null;
  participant_key: string;
  participant_name: string;
  division_name: string;
  role_title: string;
  status: AttendanceStatus;
  notes: string;
  proof_url: string | null;
  is_late: boolean;
  device_hash: string | null;
  edited_by_admin: boolean;
  created_at: string;
  updated_at: string;
}

interface SupabaseAttendanceHistoryRow {
  id: string;
  record_id: string;
  session_id: string;
  previous_status: AttendanceStatus | null;
  next_status: AttendanceStatus;
  previous_notes: string | null;
  next_notes: string | null;
  changed_by_admin: boolean;
  actor_name: string | null;
  changed_at: string;
}

function mapSupabaseSession(
  row: SupabaseAttendanceSessionRow,
  manualParts: SupabaseAttendanceParticipantRow[]
): AttendanceSession {
  return normalizeAttendanceSession({
    id: row.id,
    code: row.code ?? undefined,
    agendaCode: row.agenda_code ?? undefined,
    slug: row.code || row.slug || "",
    title: row.title,
    description: row.description ?? "",
    eventDate: row.event_date,
    location: row.location ?? "",
    opensAt: row.opens_at ?? "",
    closesAt: row.closes_at ?? "",
    lateAfter: row.late_after ?? "",
    pinEnabled: row.pin_enabled,
    pinHash: row.pin_hash ?? undefined,
    requireProof: row.require_proof,
    allowEdit: row.allow_edit,
    participantSource: row.participant_source,
    selectedDivisions: row.selected_divisions ?? [],
    activePeriod: row.active_period,
    status: row.status,
    publishedAt: row.published_at ?? undefined,
    createdBy: row.created_by ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    manualParticipants: manualParts
      .filter((p) => p.session_id === row.id)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((p) => ({
        participantKey: p.participant_key,
        memberId: p.member_id ?? undefined,
        participantId: p.id,
        fullName: p.full_name,
        divisionName: p.division_name,
        roleTitle: p.role_title,
        sortOrder: p.sort_order,
      })),
  });
}

function mapSupabaseRecord(
  row: SupabaseAttendanceRecordRow,
  histories: SupabaseAttendanceHistoryRow[]
): AttendanceRecord {
  return {
    id: row.id,
    sessionId: row.session_id,
    memberId: row.member_id ?? undefined,
    participantId: row.participant_id ?? undefined,
    participantKey: row.participant_key,
    participantName: row.participant_name,
    divisionName: row.division_name,
    roleTitle: row.role_title,
    status: row.status,
    notes: row.notes ?? "",
    proofUrl: row.proof_url ?? undefined,
    isLate: row.is_late,
    deviceHash: row.device_hash ?? undefined,
    editedByAdmin: row.edited_by_admin,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    history: histories
      .filter((h) => h.record_id === row.id)
      .sort(
        (a, b) =>
          new Date(b.changed_at).getTime() - new Date(a.changed_at).getTime()
      )
      .map((h) => ({
        id: h.id,
        recordId: h.record_id,
        sessionId: h.session_id,
        previousStatus: h.previous_status ?? undefined,
        nextStatus: h.next_status,
        previousNotes: h.previous_notes ?? undefined,
        nextNotes: h.next_notes ?? undefined,
        changedByAdmin: h.changed_by_admin,
        actorName: h.actor_name ?? undefined,
        changedAt: h.changed_at,
      })),
  };
}

async function callPublicAttendanceRpc<T>(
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
    entityType: "attendance",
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
    entity_type: "attendance",
    entity_id: entityId ?? null,
    summary,
  });
}

// ============================================================================
// PUBLIC READ & ATOMIC SUBMISSION
// ============================================================================

export interface PublicAttendanceParticipant {
  participantKey: string;
  memberId?: string | null;
  participantId?: string | null;
  fullName: string;
  divisionName: string;
  roleTitle: string;
  alreadyAttended: boolean;
}

export async function getPublicAttendanceByCode(codeOrSlug: string): Promise<{
  session: Omit<AttendanceSession, "pinHash">;
  availability: AttendanceAvailability;
  participants: PublicAttendanceParticipant[];
} | null> {
  const lookup = codeOrSlug.trim().toUpperCase();
  if (!lookup) return null;

  const mode = await getAttendanceStorageMode();
  if (mode === "supabase_needs_migration") {
    return null;
  }

  if (mode === "supabase") {
    const payload = await callPublicAttendanceRpc<{
      session: AttendanceSession;
      availability: AttendanceAvailability;
      participants: PublicAttendanceParticipant[];
    } | null>("get_public_attendance_by_code", { p_code: lookup });
    if (!payload?.session) return null;
    const { pinHash: _ignored, ...safeSession } = normalizeAttendanceSession(
      payload.session
    );
    void _ignored;
    return {
      session: safeSession,
      availability: payload.availability,
      participants: payload.participants ?? [],
    };
  }

  const db = await readLocalDatabase();
  const raw = (db.attendanceSessions ?? []).find((s) => {
    const c = (s.code ?? "").trim().toUpperCase();
    const sl = (s.slug ?? "").trim().toUpperCase();
    return c === lookup || sl === lookup;
  });
  if (!raw) return null;

  const session = normalizeAttendanceSession(raw);
  if (session.status === "draft") return null;

  const availability = evaluateAttendanceAvailability(session);
  const { pinHash: _ignored, ...safeSession } = session;
  void _ignored;

  let participants: PublicAttendanceParticipant[] = [];
  if (availability.open) {
    const sessionRecords = (db.attendanceRecords ?? []).filter(
      (r) => r.sessionId === session.id
    );
    const attendedKeys = new Set(sessionRecords.map((r) => r.participantKey));
    participants = resolveSessionParticipantsLocal(session, db).map((p) => ({
      participantKey: p.participantKey,
      memberId: p.memberId ?? null,
      participantId: p.participantId ?? null,
      fullName: p.fullName,
      divisionName: p.divisionName,
      roleTitle: p.roleTitle,
      alreadyAttended: attendedKeys.has(p.participantKey),
    }));
  }

  return {
    session: safeSession,
    availability,
    participants,
  };
}

export async function submitPublicAttendanceAtomic(input: {
  sessionId: string;
  participantKey: string;
  status: AttendanceStatus;
  notes?: string;
  proofUrl?: string;
  pin?: string;
  deviceHash?: string;
}): Promise<
  | {
      ok: true;
      updated: boolean;
      participantName: string;
      status: AttendanceStatus;
      isLate: boolean;
      recordedAt: string;
      sessionTitle: string;
    }
  | { ok: false; status: number; error: string }
> {
  const mode = await getAttendanceStorageMode();
  if (mode === "supabase_needs_migration") {
    return {
      ok: false,
      status: 503,
      error: "Sistem absensi sedang menunggu migrasi database Supabase.",
    };
  }

  const cleanNotes =
    input.status === "hadir" ? "" : sanitizePlainText(input.notes ?? "", 200);
  if ((input.status === "izin" || input.status === "sakit") && !cleanNotes) {
    return {
      ok: false,
      status: 400,
      error: "Keterangan / alasan wajib diisi untuk status Izin atau Sakit.",
    };
  }

  const rawProof = input.status === "hadir" ? "" : (input.proofUrl ?? "").trim();
  if (rawProof && !isSafeProofUrl(rawProof)) {
    return {
      ok: false,
      status: 400,
      error: "URL foto bukti tidak valid.",
    };
  }
  const cleanProofUrl = rawProof || undefined;

  const pinHash = input.pin?.trim() ? hashAttendancePin(input.pin.trim()) : null;

  if (mode === "supabase") {
    const rpcRes = await callPublicAttendanceRpc<{
      ok: boolean;
      status?: number;
      error?: string;
      updated?: boolean;
      participant_name?: string;
      is_late?: boolean;
      recorded_at?: string;
    }>("submit_attendance", {
      p_session_id: input.sessionId,
      p_participant_key: input.participantKey.trim(),
      p_status: input.status,
      p_notes: cleanNotes,
      p_proof_url: cleanProofUrl ?? null,
      p_pin_hash: pinHash,
      p_device_hash: input.deviceHash ?? null,
    });

    if (!rpcRes.ok) {
      return {
        ok: false,
        status: rpcRes.status ?? 400,
        error: rpcRes.error ?? "Gagal mencatat kehadiran.",
      };
    }

    return {
      ok: true,
      updated: Boolean(rpcRes.updated),
      participantName: rpcRes.participant_name || "Peserta",
      status: input.status,
      isLate: Boolean(rpcRes.is_late),
      recordedAt: rpcRes.recorded_at ?? new Date().toISOString(),
      sessionTitle: "Kegiatan GenBI PNL",
    };
  }

  return runAttendanceAtomic(async () => {
    const db = await readLocalDatabase();
    const raw = (db.attendanceSessions ?? []).find(
      (s) => s.id === input.sessionId
    );
    if (!raw) {
      return { ok: false, status: 404, error: "Sesi absensi tidak ditemukan." };
    }

    const session = normalizeAttendanceSession(raw);
    const availability = evaluateAttendanceAvailability(session);
    if (!availability.open) {
      return {
        ok: false,
        status: session.status === "draft" ? 404 : 403,
        error: availability.message || "Sesi absensi sedang ditutup.",
      };
    }

    if (session.pinEnabled) {
      if (!pinHash || pinHash !== session.pinHash) {
        return {
          ok: false,
          status: 403,
          error: "Kode PIN sesi absensi tidak sesuai.",
        };
      }
    }

    const participants = resolveSessionParticipantsLocal(session, db);
    const participant = participants.find(
      (p) => p.participantKey === input.participantKey.trim()
    );
    if (!participant) {
      return {
        ok: false,
        status: 400,
        error: "Nama peserta tidak ditemukan pada daftar sesi absensi ini.",
      };
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const isLate = Boolean(
      input.status === "hadir" &&
        session.lateAfter &&
        now.getTime() > new Date(session.lateAfter).getTime()
    );

    const allRecords = db.attendanceRecords ?? [];
    const existingIdx = allRecords.findIndex(
      (r) =>
        r.sessionId === session.id &&
        r.participantKey === participant.participantKey
    );

    if (existingIdx >= 0) {
      const existing = allRecords[existingIdx];
      if (!session.allowEdit) {
        return {
          ok: false,
          status: 409,
          error: `${participant.fullName} sudah tercatat absen (${existing.status.toUpperCase()}) pada sesi ini.`,
        };
      }

      const histEntry: AttendanceHistoryEntry = {
        id: `ahist-${crypto.randomUUID()}`,
        recordId: existing.id,
        sessionId: session.id,
        previousStatus: existing.status,
        nextStatus: input.status,
        previousNotes: existing.notes,
        nextNotes: cleanNotes,
        changedByAdmin: false,
        actorName: participant.fullName,
        changedAt: nowIso,
      };

      const updated: AttendanceRecord = {
        ...existing,
        status: input.status,
        notes: cleanNotes,
        proofUrl:
          input.status === "hadir"
            ? undefined
            : cleanProofUrl || existing.proofUrl,
        isLate,
        deviceHash: input.deviceHash || existing.deviceHash,
        editedByAdmin: false,
        updatedAt: nowIso,
        history: [histEntry, ...(existing.history ?? [])],
      };

      const next = [...allRecords];
      next[existingIdx] = updated;
      db.attendanceRecords = next;
      await writeLocalDatabase(db);

      return {
        ok: true,
        updated: true,
        participantName: participant.fullName,
        status: input.status,
        isLate,
        recordedAt: nowIso,
        sessionTitle: session.title,
      };
    }

    const recId = `arec-${crypto.randomUUID()}`;
    const histEntry: AttendanceHistoryEntry = {
      id: `ahist-${crypto.randomUUID()}`,
      recordId: recId,
      sessionId: session.id,
      nextStatus: input.status,
      nextNotes: cleanNotes,
      changedByAdmin: false,
      actorName: participant.fullName,
      changedAt: nowIso,
    };

    const newRecord: AttendanceRecord = {
      id: recId,
      sessionId: session.id,
      memberId: participant.memberId,
      participantId: participant.participantId,
      participantKey: participant.participantKey,
      participantName: participant.fullName,
      divisionName: participant.divisionName,
      roleTitle: participant.roleTitle,
      status: input.status,
      notes: cleanNotes,
      proofUrl: cleanProofUrl,
      isLate,
      deviceHash: input.deviceHash,
      editedByAdmin: false,
      history: [histEntry],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.attendanceRecords = [...allRecords, newRecord];
    await writeLocalDatabase(db);

    return {
      ok: true,
      updated: false,
      participantName: participant.fullName,
      status: input.status,
      isLate,
      recordedAt: nowIso,
      sessionTitle: session.title,
    };
  });
}

// ============================================================================
// ADMIN CRUD & LIVE RECAP QUERIES
// ============================================================================

async function resolveSupabaseSessionParticipants(
  session: AttendanceSession
): Promise<AttendanceParticipantItem[]> {
  if (session.participantSource === "manual") {
    return [...(session.manualParticipants ?? [])].sort(
      (a, b) =>
        a.divisionName.localeCompare(b.divisionName, "id") ||
        (a.sortOrder ?? 0) - (b.sortOrder ?? 0) ||
        a.fullName.localeCompare(b.fullName, "id")
    );
  }

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("members")
    .select("id, full_name, division_name, role_title, sort_order")
    .eq("is_published", true)
    .eq("cohort_period", session.activePeriod);

  if (
    session.participantSource === "divisions" &&
    session.selectedDivisions.length > 0
  ) {
    query = query.in("division_name", session.selectedDivisions);
  }

  const { data } = await query
    .order("division_name", { ascending: true })
    .order("sort_order", { ascending: true });

  return (
    (data ?? []) as Array<{
      id: string;
      full_name: string;
      division_name: string;
      role_title: string;
      sort_order: number;
    }>
  ).map((m) => ({
    participantKey: `member:${m.id}`,
    memberId: m.id,
    fullName: m.full_name,
    divisionName: m.division_name,
    roleTitle: m.role_title,
    sortOrder: m.sort_order,
  }));
}

export async function getAdminAttendanceSessionsWithStats(): Promise<{
  sessions: AttendanceSession[];
  summaries: Record<string, AttendanceSummary>;
  storageMode: "supabase" | "supabase_needs_migration" | "local";
}> {
  const mode = await getAttendanceStorageMode();
  if (mode === "supabase_needs_migration") {
    return { sessions: [], summaries: {}, storageMode: mode };
  }

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const [sessionsRes, partsRes, recordsRes, membersRes] = await Promise.all([
      supabase
        .from("attendance_sessions")
        .select("*")
        .order("event_date", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("attendance_participants")
        .select("*")
        .order("sort_order", { ascending: true }),
      supabase.from("attendance_records").select("*"),
      supabase
        .from("members")
        .select("id, full_name, division_name, role_title, cohort_period, sort_order")
        .eq("is_published", true),
    ]);

    if (sessionsRes.error) throw new Error(sessionsRes.error.message);
    const manualParts = (partsRes.data ?? []) as SupabaseAttendanceParticipantRow[];
    const allRecords = ((recordsRes.data ?? []) as SupabaseAttendanceRecordRow[]).map(
      (r) => mapSupabaseRecord(r, [])
    );
    const allMembers = (membersRes.data ?? []) as Array<{
      id: string;
      full_name: string;
      division_name: string;
      role_title: string;
      cohort_period: string;
      sort_order: number;
    }>;

    const sessions = ((sessionsRes.data ?? []) as SupabaseAttendanceSessionRow[]).map(
      (row) => {
        const mapped = mapSupabaseSession(row, manualParts);
        const { pinHash: _ignored, ...safe } = mapped;
        void _ignored;
        return safe;
      }
    );

    const summaries: Record<string, AttendanceSummary> = {};
    for (const sess of sessions) {
      let participants: AttendanceParticipantItem[] = [];
      if (sess.participantSource === "manual") {
        participants = sess.manualParticipants ?? [];
      } else {
        const divSet = new Set(sess.selectedDivisions);
        participants = allMembers
          .filter(
            (m) =>
              m.cohort_period === sess.activePeriod &&
              (sess.participantSource !== "divisions" ||
                divSet.size === 0 ||
                divSet.has(m.division_name))
          )
          .map((m) => ({
            participantKey: `member:${m.id}`,
            memberId: m.id,
            fullName: m.full_name,
            divisionName: m.division_name,
            roleTitle: m.role_title,
            sortOrder: m.sort_order,
          }));
      }
      const sessRecords = allRecords.filter((r) => r.sessionId === sess.id);
      summaries[sess.id] = aggregateAttendanceStats(participants, sessRecords);
    }

    return { sessions, summaries, storageMode: mode };
  }

  const db = await readLocalDatabase();
  const sessions = [...(db.attendanceSessions ?? [])]
    .map((raw) => {
      const mapped = normalizeAttendanceSession(raw);
      const { pinHash: _ignored, ...safe } = mapped;
      void _ignored;
      return safe;
    })
    .sort(
      (a, b) =>
        b.eventDate.localeCompare(a.eventDate) ||
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const allRecords = db.attendanceRecords ?? [];
  const summaries: Record<string, AttendanceSummary> = {};
  for (const sess of sessions) {
    const participants = resolveSessionParticipantsLocal(sess, db);
    const sessRecords = allRecords.filter((r) => r.sessionId === sess.id);
    summaries[sess.id] = aggregateAttendanceStats(participants, sessRecords);
  }

  return { sessions, summaries, storageMode: mode };
}

export async function getAdminAttendanceSessionDetail(
  sessionId: string
): Promise<{
  session: AttendanceSession | null;
  participants: AttendanceParticipantItem[];
  records: AttendanceRecord[];
  summary: AttendanceSummary | null;
}> {
  const mode = await getAttendanceStorageMode();
  if (mode === "supabase_needs_migration") {
    return { session: null, participants: [], records: [], summary: null };
  }

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const [sessRes, partsRes, recRes, histRes] = await Promise.all([
      supabase.from("attendance_sessions").select("*").eq("id", sessionId).maybeSingle(),
      supabase
        .from("attendance_participants")
        .select("*")
        .eq("session_id", sessionId)
        .order("sort_order", { ascending: true }),
      supabase.from("attendance_records").select("*").eq("session_id", sessionId),
      supabase
        .from("attendance_record_history")
        .select("*")
        .eq("session_id", sessionId)
        .order("changed_at", { ascending: false }),
    ]);

    if (sessRes.error || !sessRes.data) {
      return { session: null, participants: [], records: [], summary: null };
    }

    const mapped = mapSupabaseSession(
      sessRes.data as SupabaseAttendanceSessionRow,
      (partsRes.data ?? []) as SupabaseAttendanceParticipantRow[]
    );
    const { pinHash: _ignored, ...safeSession } = mapped;
    void _ignored;

    const participants = await resolveSupabaseSessionParticipants(mapped);
    const histories = (histRes.data ?? []) as SupabaseAttendanceHistoryRow[];
    const records = ((recRes.data ?? []) as SupabaseAttendanceRecordRow[]).map((r) =>
      mapSupabaseRecord(r, histories)
    );
    const summary = aggregateAttendanceStats(participants, records);

    return { session: safeSession, participants, records, summary };
  }

  const db = await readLocalDatabase();
  const raw = (db.attendanceSessions ?? []).find((s) => s.id === sessionId);
  if (!raw) return { session: null, participants: [], records: [], summary: null };

  const mapped = normalizeAttendanceSession(raw);
  const { pinHash: _ignored, ...safeSession } = mapped;
  void _ignored;

  const participants = resolveSessionParticipantsLocal(mapped, db);
  const records = (db.attendanceRecords ?? []).filter(
    (r) => r.sessionId === sessionId
  );
  const summary = aggregateAttendanceStats(participants, records);

  return { session: safeSession, participants, records, summary };
}

export async function saveAdminAttendanceSession(
  input: {
    id?: string;
    agendaCode?: string;
    title: string;
    description?: string;
    eventDate: string;
    location?: string;
    opensAt?: string;
    closesAt?: string;
    lateAfter?: string;
    pin?: string;
    clearPin?: boolean;
    requireProof?: boolean;
    allowEdit?: boolean;
    participantSource: AttendanceParticipantSource;
    selectedDivisions?: string[];
    manualParticipants?: Array<{
      participantKey?: string;
      memberId?: string;
      fullName: string;
      divisionName?: string;
      roleTitle?: string;
      sortOrder?: number;
    }>;
    status: AttendanceSessionStatus;
  },
  actor: AdminProfile
): Promise<AttendanceSession> {
  const mode = await getAttendanceStorageMode();
  if (mode === "supabase_needs_migration") {
    throw new Error(
      "Tabel absensi di Supabase belum dibuat. Jalankan migrasi supabase/migrations/20261204_attendance_system.sql terlebih dahulu."
    );
  }

  const now = new Date().toISOString();
  const cleanAgendaCode =
    sanitizeAgendaCodeSuffix(sanitizePlainText(input.agendaCode ?? "", 16)) ||
    undefined;
  const cleanTitle = sanitizePlainText(input.title, 200);
  const cleanDesc = sanitizePlainText(input.description ?? "", 2000);
  const cleanLoc = sanitizePlainText(input.location ?? "", 200);

  const manualList: AttendanceParticipantItem[] =
    input.participantSource === "manual"
      ? (input.manualParticipants ?? []).map((p, idx) => {
          const cleanName = sanitizePlainText(p.fullName, 120);
          const key =
            p.participantKey?.trim() ||
            (p.memberId
              ? `member:${p.memberId}`
              : `manual:${normalizeVoterName(cleanName)}-${idx}`);
          return {
            participantKey: key,
            memberId: p.memberId || undefined,
            fullName: cleanName,
            divisionName: sanitizePlainText(p.divisionName || "Umum", 100),
            roleTitle: sanitizePlainText(p.roleTitle || "Peserta", 100),
            sortOrder: idx,
          };
        })
      : [];

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    let existingRow: SupabaseAttendanceSessionRow | null = null;
    if (input.id) {
      const { data, error } = await supabase
        .from("attendance_sessions")
        .select("*")
        .eq("id", input.id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw new Error("Sesi absensi tidak ditemukan.");
      existingRow = data as SupabaseAttendanceSessionRow;
    }

    let activePeriod = existingRow?.active_period ?? "2025-2026";
    if (!existingRow) {
      const { data: pagesRow } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "pages")
        .maybeSingle();
      const periods = (
        pagesRow?.value as {
          pengurus?: { memberPeriods?: Array<{ period: string; status: string }> };
        } | null
      )?.pengurus?.memberPeriods;
      activePeriod =
        periods?.find((p) => p.status === "active")?.period ?? "2025-2026";
    }

    let assignedCode = existingRow?.code ?? null;
    const codeSet = new Set<string>();
    const canAssignCode =
      !existingRow?.code &&
      (input.status === "published" || Boolean(cleanAgendaCode));
    if (canAssignCode) {
      const { data: codesData } = await supabase
        .from("attendance_sessions")
        .select("code")
        .not("code", "is", null);
      for (const c of (codesData ?? []) as Array<{ code: string | null }>) {
        const normalized = c.code?.trim().toUpperCase();
        if (normalized) codeSet.add(normalized);
      }
      assignedCode = generateAttendancePublicCode(codeSet, cleanAgendaCode);
    }

    const nextPinHash = input.pin?.trim()
      ? hashAttendancePin(input.pin.trim())
      : input.clearPin
        ? null
        : existingRow?.pin_hash ?? null;

    const payloadBase = {
      title: cleanTitle,
      description: cleanDesc,
      event_date: input.eventDate,
      location: cleanLoc,
      opens_at: input.opensAt?.trim() ? input.opensAt : null,
      closes_at: input.closesAt?.trim() ? input.closesAt : null,
      late_after: input.lateAfter?.trim() ? input.lateAfter : null,
      pin_hash: nextPinHash,
      pin_enabled: Boolean(nextPinHash),
      require_proof: Boolean(input.requireProof),
      allow_edit: input.allowEdit !== false,
      participant_source: input.participantSource,
      selected_divisions: input.selectedDivisions ?? [],
      active_period: activePeriod,
      status: input.status,
      published_at:
        input.status === "published"
          ? existingRow?.published_at ?? now
          : existingRow?.published_at ?? null,
    };

    let savedRow: SupabaseAttendanceSessionRow | null = null;
    let includeAgendaCode = cleanAgendaCode !== undefined || Boolean(existingRow?.agenda_code);
    for (let retry = 0; retry < 5; retry++) {
      const payloadWithCode: Record<string, unknown> = {
        ...payloadBase,
        code: assignedCode,
        slug: assignedCode ?? existingRow?.slug ?? null,
        ...(includeAgendaCode ? { agenda_code: cleanAgendaCode ?? null } : {}),
        ...(existingRow ? {} : { created_by: actor.id }),
      };

      const q = existingRow
        ? supabase
            .from("attendance_sessions")
            .update(payloadWithCode)
            .eq("id", existingRow.id)
            .select()
            .single()
        : supabase
            .from("attendance_sessions")
            .insert(payloadWithCode)
            .select()
            .single();

      const { data, error } = await q;
      if (!error && data) {
        savedRow = data as SupabaseAttendanceSessionRow;
        break;
      }
      if (error?.code === "42703" && includeAgendaCode) {
        includeAgendaCode = false;
        continue;
      }
      if (error?.code === "23505" && canAssignCode) {
        if (assignedCode) codeSet.add(assignedCode);
        assignedCode = generateAttendancePublicCode(codeSet, cleanAgendaCode);
        continue;
      }
      throw new Error(error?.message || "Gagal menyimpan sesi absensi.");
    }

    if (!savedRow) throw new Error("Gagal menghasilkan kode unik absensi.");

    if (input.participantSource === "manual") {
      await supabase
        .from("attendance_participants")
        .delete()
        .eq("session_id", savedRow.id);
      if (manualList.length > 0) {
        const rows = manualList.map((p, idx) => ({
          session_id: savedRow.id,
          member_id: p.memberId || null,
          participant_key: p.participantKey,
          full_name: p.fullName,
          division_name: p.divisionName,
          role_title: p.roleTitle,
          sort_order: idx,
        }));
        const { error: pErr } = await supabase
          .from("attendance_participants")
          .insert(rows);
        if (pErr) throw new Error(pErr.message);
      }
    }

    await insertSupabaseAuditLog(
      actor,
      existingRow ? "UPDATE_ATTENDANCE" : "CREATE_ATTENDANCE",
      savedRow.id,
      `${existingRow ? "Memperbarui" : "Membuat"} sesi absensi "${savedRow.title}" (${savedRow.status}${savedRow.code ? ` • ${savedRow.code}` : ""})`
    );

    const { data: savedParts } = await supabase
      .from("attendance_participants")
      .select("*")
      .eq("session_id", savedRow.id)
      .order("sort_order", { ascending: true });

    const mapped = mapSupabaseSession(
      savedRow,
      (savedParts ?? []) as SupabaseAttendanceParticipantRow[]
    );
    const { pinHash: _ignored, ...safe } = mapped;
    void _ignored;
    return safe;
  }

  return runAttendanceAtomic(async () => {
    const db = await readLocalDatabase();
    const sessions = db.attendanceSessions ?? [];
    const existingIdx = input.id
      ? sessions.findIndex((s) => s.id === input.id)
      : -1;
    if (input.id && existingIdx === -1) {
      throw new Error("Sesi absensi tidak ditemukan.");
    }

    const existing =
      existingIdx >= 0 ? normalizeAttendanceSession(sessions[existingIdx]) : null;
    let code = existing?.code;
    if (!code && (input.status === "published" || Boolean(cleanAgendaCode))) {
      const existingCodes = new Set(
        sessions
          .map((s) => s.code?.trim().toUpperCase())
          .filter((c): c is string => Boolean(c))
      );
      code = generateAttendancePublicCode(existingCodes, cleanAgendaCode);
    }

    const nextPinHash = input.pin?.trim()
      ? hashAttendancePin(input.pin.trim())
      : input.clearPin
        ? undefined
        : existing?.pinHash;

    const sessId = existing?.id ?? `att-${crypto.randomUUID()}`;
    const saved = normalizeAttendanceSession({
      id: sessId,
      code,
      agendaCode: cleanAgendaCode ?? existing?.agendaCode,
      slug: code ?? existing?.slug ?? `draft-${sessId.slice(0, 8)}`,
      title: cleanTitle,
      description: cleanDesc,
      eventDate: input.eventDate,
      location: cleanLoc,
      opensAt: input.opensAt?.trim() || "",
      closesAt: input.closesAt?.trim() || "",
      lateAfter: input.lateAfter?.trim() || "",
      pinHash: nextPinHash,
      pinEnabled: Boolean(nextPinHash),
      requireProof: Boolean(input.requireProof),
      allowEdit: input.allowEdit !== false,
      participantSource: input.participantSource,
      selectedDivisions: input.selectedDivisions ?? [],
      activePeriod: existing?.activePeriod || getActivePeriodLocal(db),
      status: input.status,
      manualParticipants:
        input.participantSource === "manual" ? manualList : [],
      publishedAt:
        input.status === "published"
          ? existing?.publishedAt ?? now
          : existing?.publishedAt,
      createdBy: existing?.createdBy ?? actor.id,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });

    if (existingIdx >= 0) {
      const next = [...sessions];
      next[existingIdx] = saved;
      db.attendanceSessions = next;
    } else {
      db.attendanceSessions = [saved, ...sessions];
    }

    await appendLocalAuditLog(
      db,
      actor,
      existing ? "UPDATE_ATTENDANCE" : "CREATE_ATTENDANCE",
      saved.id,
      `${existing ? "Memperbarui" : "Membuat"} sesi absensi "${saved.title}" (${saved.status}${saved.code ? ` • ${saved.code}` : ""})`
    );
    await writeLocalDatabase(db);

    const { pinHash: _ignored, ...safe } = saved;
    void _ignored;
    return safe;
  });
}

export async function updateAdminAttendanceStatus(
  sessionId: string,
  nextStatus: AttendanceSessionStatus,
  actor: AdminProfile
): Promise<AttendanceSession> {
  const detail = await getAdminAttendanceSessionDetail(sessionId);
  if (!detail.session) throw new Error("Sesi absensi tidak ditemukan.");

  const saved = await saveAdminAttendanceSession(
    {
      ...detail.session,
      status: nextStatus,
    },
    actor
  );

  const mode = await getAttendanceStorageMode();
  const label =
    nextStatus === "closed"
      ? "Menutup"
      : nextStatus === "published"
        ? "Membuka"
        : "Menjadikan draf";
  if (mode === "supabase") {
    await insertSupabaseAuditLog(
      actor,
      "UPDATE_ATTENDANCE_STATUS",
      saved.id,
      `${label} sesi absensi "${saved.title}"`
    );
  } else {
    const db = await readLocalDatabase();
    await appendLocalAuditLog(
      db,
      actor,
      "UPDATE_ATTENDANCE_STATUS",
      saved.id,
      `${label} sesi absensi "${saved.title}"`
    );
    await writeLocalDatabase(db);
  }

  return saved;
}

export async function deleteAdminAttendanceSession(
  sessionId: string,
  actor: AdminProfile
): Promise<void> {
  const mode = await getAttendanceStorageMode();
  if (mode === "supabase_needs_migration") {
    throw new Error("Tabel absensi di Supabase belum dibuat.");
  }

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data: existing } = await supabase
      .from("attendance_sessions")
      .select("id, title")
      .eq("id", sessionId)
      .maybeSingle();
    if (!existing) throw new Error("Sesi absensi tidak ditemukan.");

    const { error } = await supabase
      .from("attendance_sessions")
      .delete()
      .eq("id", sessionId);
    if (error) throw new Error(error.message);

    await insertSupabaseAuditLog(
      actor,
      "DELETE_ATTENDANCE",
      sessionId,
      `Menghapus sesi absensi "${existing.title}" beserta seluruh catatannya`
    );
    return;
  }

  await runAttendanceAtomic(async () => {
    const db = await readLocalDatabase();
    const found = (db.attendanceSessions ?? []).find((s) => s.id === sessionId);
    if (!found) throw new Error("Sesi absensi tidak ditemukan.");
    db.attendanceSessions = (db.attendanceSessions ?? []).filter(
      (s) => s.id !== sessionId
    );
    db.attendanceRecords = (db.attendanceRecords ?? []).filter(
      (r) => r.sessionId !== sessionId
    );
    await appendLocalAuditLog(
      db,
      actor,
      "DELETE_ATTENDANCE",
      sessionId,
      `Menghapus sesi absensi "${found.title}" beserta seluruh catatannya`
    );
    await writeLocalDatabase(db);
  });
}

export async function upsertAdminAttendanceRecord(
  input: {
    sessionId: string;
    participantKey: string;
    status: AttendanceStatus;
    notes?: string;
    isLate?: boolean;
  },
  actor: AdminProfile
): Promise<AttendanceRecord> {
  const mode = await getAttendanceStorageMode();
  if (mode === "supabase_needs_migration") {
    throw new Error("Tabel absensi di Supabase belum dibuat.");
  }

  const detail = await getAdminAttendanceSessionDetail(input.sessionId);
  if (!detail.session) throw new Error("Sesi absensi tidak ditemukan.");

  const participant = detail.participants.find(
    (p) => p.participantKey === input.participantKey
  );
  if (!participant) {
    throw new Error("Peserta tidak terdaftar pada sesi absensi ini.");
  }

  const cleanNotes =
    input.status === "hadir" ? "" : sanitizePlainText(input.notes ?? "", 200);
  const nowIso = new Date().toISOString();

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data: existing } = await supabase
      .from("attendance_records")
      .select("*")
      .eq("session_id", input.sessionId)
      .eq("participant_key", input.participantKey)
      .maybeSingle();

    const prevRow = existing as SupabaseAttendanceRecordRow | null;
    let savedRow: SupabaseAttendanceRecordRow;

    if (prevRow) {
      const { data, error } = await supabase
        .from("attendance_records")
        .update({
          status: input.status,
          notes: cleanNotes,
          is_late: input.status === "hadir" ? Boolean(input.isLate) : false,
          edited_by_admin: true,
        })
        .eq("id", prevRow.id)
        .select()
        .single();
      if (error || !data) throw new Error(error?.message || "Gagal memperbarui absensi.");
      savedRow = data as SupabaseAttendanceRecordRow;
    } else {
      const { data, error } = await supabase
        .from("attendance_records")
        .insert({
          session_id: input.sessionId,
          member_id: participant.memberId || null,
          participant_id: participant.participantId || null,
          participant_key: participant.participantKey,
          participant_name: participant.fullName,
          division_name: participant.divisionName,
          role_title: participant.roleTitle,
          status: input.status,
          notes: cleanNotes,
          is_late: input.status === "hadir" ? Boolean(input.isLate) : false,
          edited_by_admin: true,
        })
        .select()
        .single();
      if (error || !data) throw new Error(error?.message || "Gagal menyimpan absensi manual.");
      savedRow = data as SupabaseAttendanceRecordRow;
    }

    await supabase.from("attendance_record_history").insert({
      record_id: savedRow.id,
      session_id: input.sessionId,
      previous_status: prevRow?.status ?? null,
      next_status: input.status,
      previous_notes: prevRow?.notes ?? null,
      next_notes: cleanNotes,
      changed_by_admin: true,
      actor_name: actor.fullName,
    });

    await insertSupabaseAuditLog(
      actor,
      "UPSERT_ATTENDANCE_RECORD",
      savedRow.id,
      `Menandai manual ${participant.fullName} sebagai "${input.status.toUpperCase()}" pada "${detail.session.title}"`
    );

    return mapSupabaseRecord(savedRow, []);
  }

  return runAttendanceAtomic(async () => {
    const db = await readLocalDatabase();
    const records = db.attendanceRecords ?? [];
    const existingIdx = records.findIndex(
      (r) =>
        r.sessionId === input.sessionId &&
        r.participantKey === participant.participantKey
    );

    let resultRecord: AttendanceRecord;
    if (existingIdx >= 0) {
      const prev = records[existingIdx];
      const hist: AttendanceHistoryEntry = {
        id: `ahist-${crypto.randomUUID()}`,
        recordId: prev.id,
        sessionId: input.sessionId,
        previousStatus: prev.status,
        nextStatus: input.status,
        previousNotes: prev.notes,
        nextNotes: cleanNotes,
        changedByAdmin: true,
        actorName: actor.fullName,
        changedAt: nowIso,
      };
      resultRecord = {
        ...prev,
        status: input.status,
        notes: cleanNotes,
        isLate: input.status === "hadir" ? Boolean(input.isLate) : false,
        editedByAdmin: true,
        updatedAt: nowIso,
        history: [hist, ...(prev.history ?? [])],
      };
      const next = [...records];
      next[existingIdx] = resultRecord;
      db.attendanceRecords = next;
    } else {
      const recId = `arec-${crypto.randomUUID()}`;
      const hist: AttendanceHistoryEntry = {
        id: `ahist-${crypto.randomUUID()}`,
        recordId: recId,
        sessionId: input.sessionId,
        nextStatus: input.status,
        nextNotes: cleanNotes,
        changedByAdmin: true,
        actorName: actor.fullName,
        changedAt: nowIso,
      };
      resultRecord = {
        id: recId,
        sessionId: input.sessionId,
        memberId: participant.memberId,
        participantId: participant.participantId,
        participantKey: participant.participantKey,
        participantName: participant.fullName,
        divisionName: participant.divisionName,
        roleTitle: participant.roleTitle,
        status: input.status,
        notes: cleanNotes,
        isLate: input.status === "hadir" ? Boolean(input.isLate) : false,
        editedByAdmin: true,
        history: [hist],
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.attendanceRecords = [...records, resultRecord];
    }

    await appendLocalAuditLog(
      db,
      actor,
      "UPSERT_ATTENDANCE_RECORD",
      resultRecord.id,
      `Menandai manual ${participant.fullName} sebagai "${input.status.toUpperCase()}" pada "${detail.session?.title ?? input.sessionId}"`
    );
    await writeLocalDatabase(db);
    return resultRecord;
  });
}

export async function deleteAdminAttendanceRecord(
  sessionId: string,
  recordId: string,
  actor: AdminProfile
): Promise<void> {
  const mode = await getAttendanceStorageMode();
  if (mode === "supabase_needs_migration") {
    throw new Error("Tabel absensi di Supabase belum dibuat.");
  }

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data: existing } = await supabase
      .from("attendance_records")
      .select("id, participant_name")
      .eq("id", recordId)
      .eq("session_id", sessionId)
      .maybeSingle();
    if (!existing) throw new Error("Catatan absensi tidak ditemukan.");

    const { error } = await supabase
      .from("attendance_records")
      .delete()
      .eq("id", recordId)
      .eq("session_id", sessionId);
    if (error) throw new Error(error.message);

    await insertSupabaseAuditLog(
      actor,
      "DELETE_ATTENDANCE_RECORD",
      recordId,
      `Menghapus catatan absensi ${existing.participant_name} pada sesi (${sessionId})`
    );
    return;
  }

  await runAttendanceAtomic(async () => {
    const db = await readLocalDatabase();
    const target = (db.attendanceRecords ?? []).find(
      (r) => r.id === recordId && r.sessionId === sessionId
    );
    db.attendanceRecords = (db.attendanceRecords ?? []).filter(
      (r) => !(r.id === recordId && r.sessionId === sessionId)
    );
    await appendLocalAuditLog(
      db,
      actor,
      "DELETE_ATTENDANCE_RECORD",
      recordId,
      `Menghapus catatan absensi ${target?.participantName ?? recordId} pada sesi (${sessionId})`
    );
    await writeLocalDatabase(db);
  });
}

export type AttendanceSessionCellState =
  | AttendanceStatus
  | "belum"
  | "tidak_ada"
  | "non_batch";

export interface CrossSessionMemberRecap {
  participantKey: string;
  memberId?: string;
  fullName: string;
  divisionName: string;
  roleTitle: string;
  memberSortOrder: number;
  batchStatus: "all" | "batch_1_only" | "batch_2_only";
  totalSessions: number;
  hadirCount: number;
  sakitCount: number;
  izinCount: number;
  alpaCount: number;
  belumCount: number;
  lateCount: number;
  weightedScore: number;
  warningLevel: AttendanceWarningLevel;
  attendanceRatePercent: number;
  isLowAttendance: boolean;
  sessionStatuses: Record<string, AttendanceSessionCellState>;
  sessionNotes: Record<string, string>;
}

export interface SuperAdminRecapUpdateEntry {
  participantKey: string;
  memberId?: string;
  fullName: string;
  divisionName?: string;
  roleTitle?: string;
  sortOrder?: number;
  action: AttendanceStatus | "belum" | "tidak_ada";
  notes?: string;
  isLate?: boolean;
}

export async function getActivePeriodParticipants(): Promise<
  AttendanceParticipantItem[]
> {
  const mode = await getAttendanceStorageMode();
  if (mode === "supabase_needs_migration") {
    return [];
  }

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data: pagesRow } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "pages")
      .maybeSingle();
    const periods = (
      pagesRow?.value as {
        pengurus?: { memberPeriods?: Array<{ period: string; status: string }> };
      } | null
    )?.pengurus?.memberPeriods;
    const activePeriod =
      periods?.find((p) => p.status === "active")?.period ?? "2025-2026";

    const { data } = await supabase
      .from("members")
      .select("id, full_name, division_name, role_title, sort_order")
      .eq("is_published", true)
      .eq("cohort_period", activePeriod)
      .order("sort_order", { ascending: true })
      .order("full_name", { ascending: true });

    return (
      (data ?? []) as Array<{
        id: string;
        full_name: string;
        division_name: string;
        role_title: string;
        sort_order: number;
      }>
    ).map((m) => ({
      participantKey: `member:${m.id}`,
      memberId: m.id,
      fullName: m.full_name,
      divisionName: m.division_name,
      roleTitle: m.role_title,
      sortOrder: m.sort_order,
    }));
  }

  const db = await readLocalDatabase();
  const activePeriod = getActivePeriodLocal(db);
  return [...(db.members ?? [])]
    .filter((m) => m.isPublished && m.cohortPeriod === activePeriod)
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder || a.fullName.localeCompare(b.fullName, "id")
    )
    .map((m) => ({
      participantKey: `member:${m.id}`,
      memberId: m.id,
      fullName: m.fullName,
      divisionName: m.divisionName,
      roleTitle: m.roleTitle,
      sortOrder: m.sortOrder,
    }));
}

export async function applySuperAdminRecapSessionUpdates(
  input: {
    sessionId: string;
    updates: SuperAdminRecapUpdateEntry[];
  },
  actor: AdminProfile
): Promise<number> {
  if (actor.role !== "super_admin") {
    throw new Error(
      "Hanya Super Admin (BPH) yang berwenang mengisi atau mengubah rekap absensi secara manual."
    );
  }

  const mode = await getAttendanceStorageMode();
  if (mode === "supabase_needs_migration") {
    throw new Error("Tabel absensi di Supabase belum dibuat.");
  }

  const detail = await getAdminAttendanceSessionDetail(input.sessionId);
  if (!detail.session) {
    throw new Error("Sesi absensi tidak ditemukan.");
  }

  const session = detail.session;
  const nowIso = new Date().toISOString();
  const needsMaterializeManual =
    session.participantSource !== "manual" &&
    input.updates.some((u) => u.action === "tidak_ada");

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    let effectiveSource = session.participantSource;

    if (needsMaterializeManual) {
      effectiveSource = "manual";
      await supabase
        .from("attendance_sessions")
        .update({ participant_source: "manual" })
        .eq("id", session.id);

      if (detail.participants.length > 0) {
        const baseRows = detail.participants.map((p, idx) => ({
          session_id: session.id,
          member_id: p.memberId || null,
          participant_key: p.participantKey,
          full_name: p.fullName,
          division_name: p.divisionName,
          role_title: p.roleTitle,
          sort_order: p.sortOrder ?? idx + 1,
        }));
        await supabase
          .from("attendance_participants")
          .upsert(baseRows, { onConflict: "session_id,participant_key" });
      }
    }

    const participantByKey = new Map(
      detail.participants.map((p) => [p.participantKey, p])
    );
    const existingRecordByKey = new Map(
      detail.records.map((r) => [r.participantKey, r])
    );

    for (let idx = 0; idx < input.updates.length; idx++) {
      const entry = input.updates[idx];
      const cleanName = sanitizePlainText(entry.fullName, 120);
      const cleanDiv = sanitizePlainText(entry.divisionName || "Umum", 100);
      const cleanRole = sanitizePlainText(entry.roleTitle || "Anggota", 100);
      const cleanNotes =
        entry.action === "hadir" ? "" : sanitizePlainText(entry.notes ?? "", 200);
      const existingPart = participantByKey.get(entry.participantKey);
      const existingRec = existingRecordByKey.get(entry.participantKey);

      if (entry.action === "tidak_ada") {
        await supabase
          .from("attendance_records")
          .delete()
          .eq("session_id", session.id)
          .eq("participant_key", entry.participantKey);
        await supabase
          .from("attendance_participants")
          .delete()
          .eq("session_id", session.id)
          .eq("participant_key", entry.participantKey);
        continue;
      }

      let resolvedParticipantId = existingPart?.participantId ?? null;
      if (effectiveSource === "manual") {
        const { data: upsertedPart, error: partErr } = await supabase
          .from("attendance_participants")
          .upsert(
            {
              session_id: session.id,
              member_id: entry.memberId || existingPart?.memberId || null,
              participant_key: entry.participantKey,
              full_name: cleanName,
              division_name: cleanDiv,
              role_title: cleanRole,
              sort_order: entry.sortOrder ?? existingPart?.sortOrder ?? idx + 1,
            },
            { onConflict: "session_id,participant_key" }
          )
          .select("id")
          .single();
        if (partErr) throw new Error(partErr.message);
        resolvedParticipantId = (upsertedPart as { id: string }).id;
      }

      if (entry.action === "belum") {
        await supabase
          .from("attendance_records")
          .delete()
          .eq("session_id", session.id)
          .eq("participant_key", entry.participantKey);
        continue;
      }

      const nextStatus: AttendanceStatus = entry.action;
      const nextLate = nextStatus === "hadir" ? Boolean(entry.isLate) : false;

      let savedRecordId: string;
      if (existingRec) {
        const { data: updRec, error: recErr } = await supabase
          .from("attendance_records")
          .update({
            participant_id: resolvedParticipantId,
            status: nextStatus,
            notes: cleanNotes,
            is_late: nextLate,
            edited_by_admin: true,
          })
          .eq("id", existingRec.id)
          .select("id")
          .single();
        if (recErr || !updRec) {
          throw new Error(recErr?.message || "Gagal memperbarui absensi manual.");
        }
        savedRecordId = (updRec as { id: string }).id;
      } else {
        const { data: insRec, error: recErr } = await supabase
          .from("attendance_records")
          .upsert(
            {
              session_id: session.id,
              member_id: entry.memberId || existingPart?.memberId || null,
              participant_id: resolvedParticipantId,
              participant_key: entry.participantKey,
              participant_name: cleanName,
              division_name: cleanDiv,
              role_title: cleanRole,
              status: nextStatus,
              notes: cleanNotes,
              is_late: nextLate,
              edited_by_admin: true,
            },
            { onConflict: "session_id,participant_key" }
          )
          .select("id")
          .single();
        if (recErr || !insRec) {
          throw new Error(recErr?.message || "Gagal menyimpan absensi manual.");
        }
        savedRecordId = (insRec as { id: string }).id;
      }

      await supabase.from("attendance_record_history").insert({
        record_id: savedRecordId,
        session_id: session.id,
        previous_status: existingRec?.status ?? null,
        next_status: nextStatus,
        previous_notes: existingRec?.notes ?? null,
        next_notes: cleanNotes,
        changed_by_admin: true,
        actor_name: actor.fullName,
      });
    }

    await insertSupabaseAuditLog(
      actor,
      "UPDATE_ATTENDANCE_RECAP",
      session.id,
      `Super Admin mengisi/memperbarui manual ${input.updates.length} anggota & keterangan pada "${session.title}"`
    );

    return input.updates.length;
  }

  return runAttendanceAtomic(async () => {
    const db = await readLocalDatabase();
    const sessionsList = db.attendanceSessions ?? [];
    const sessIdx = sessionsList.findIndex((s) => s.id === input.sessionId);
    if (sessIdx === -1) throw new Error("Sesi absensi tidak ditemukan.");

    const targetSession = normalizeAttendanceSession(sessionsList[sessIdx]);
    let manualList = needsMaterializeManual
      ? resolveSessionParticipantsLocal(targetSession, db)
      : [...(targetSession.manualParticipants ?? [])];
    let effectiveSource = needsMaterializeManual
      ? "manual"
      : targetSession.participantSource;

    const allRecords = [...(db.attendanceRecords ?? [])];
    const resolvedBase = resolveSessionParticipantsLocal(targetSession, db);
    const resolvedMap = new Map(
      resolvedBase.map((p) => [p.participantKey, p])
    );

    for (let idx = 0; idx < input.updates.length; idx++) {
      const entry = input.updates[idx];
      const cleanName = sanitizePlainText(entry.fullName, 120);
      const cleanDiv = sanitizePlainText(entry.divisionName || "Umum", 100);
      const cleanRole = sanitizePlainText(entry.roleTitle || "Anggota", 100);
      const cleanNotes =
        entry.action === "hadir" ? "" : sanitizePlainText(entry.notes ?? "", 200);

      if (entry.action === "tidak_ada") {
        const rmIdx = allRecords.findIndex(
          (r) => r.sessionId === targetSession.id && r.participantKey === entry.participantKey
        );
        if (rmIdx >= 0) allRecords.splice(rmIdx, 1);
        manualList = manualList.filter(
          (p) => p.participantKey !== entry.participantKey
        );
        effectiveSource = "manual";
        continue;
      }

      if (effectiveSource === "manual") {
        const pIdx = manualList.findIndex(
          (p) => p.participantKey === entry.participantKey
        );
        const partItem: AttendanceParticipantItem = {
          participantKey: entry.participantKey,
          memberId: entry.memberId || resolvedMap.get(entry.participantKey)?.memberId,
          fullName: cleanName,
          divisionName: cleanDiv,
          roleTitle: cleanRole,
          sortOrder:
            entry.sortOrder ??
            (pIdx >= 0 ? manualList[pIdx].sortOrder : manualList.length + 1),
        };
        if (pIdx >= 0) {
          manualList[pIdx] = partItem;
        } else {
          manualList.push(partItem);
        }
      }

      const recIdx = allRecords.findIndex(
        (r) => r.sessionId === targetSession.id && r.participantKey === entry.participantKey
      );

      if (entry.action === "belum") {
        if (recIdx >= 0) allRecords.splice(recIdx, 1);
        continue;
      }

      const nextStatus: AttendanceStatus = entry.action;
      const nextLate = nextStatus === "hadir" ? Boolean(entry.isLate) : false;

      if (recIdx >= 0) {
        const prev = allRecords[recIdx];
        const hist: AttendanceHistoryEntry = {
          id: `ahist-${crypto.randomUUID()}`,
          recordId: prev.id,
          sessionId: targetSession.id,
          previousStatus: prev.status,
          nextStatus,
          previousNotes: prev.notes,
          nextNotes: cleanNotes,
          changedByAdmin: true,
          actorName: actor.fullName,
          changedAt: nowIso,
        };
        allRecords[recIdx] = {
          ...prev,
          participantName: cleanName,
          divisionName: cleanDiv,
          roleTitle: cleanRole,
          status: nextStatus,
          notes: cleanNotes,
          isLate: nextLate,
          editedByAdmin: true,
          updatedAt: nowIso,
          history: [hist, ...(prev.history ?? [])],
        };
      } else {
        const recId = `arec-${crypto.randomUUID()}`;
        allRecords.push({
          id: recId,
          sessionId: targetSession.id,
          memberId: entry.memberId || resolvedMap.get(entry.participantKey)?.memberId,
          participantKey: entry.participantKey,
          participantName: cleanName,
          divisionName: cleanDiv,
          roleTitle: cleanRole,
          status: nextStatus,
          notes: cleanNotes,
          isLate: nextLate,
          editedByAdmin: true,
          history: [
            {
              id: `ahist-${crypto.randomUUID()}`,
              recordId: recId,
              sessionId: targetSession.id,
              nextStatus,
              nextNotes: cleanNotes,
              changedByAdmin: true,
              actorName: actor.fullName,
              changedAt: nowIso,
            },
          ],
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }
    }

    const updatedSessions = [...sessionsList];
    updatedSessions[sessIdx] = {
      ...targetSession,
      participantSource: effectiveSource,
      manualParticipants:
        effectiveSource === "manual" ? manualList : targetSession.manualParticipants,
      updatedAt: nowIso,
    };

    db.attendanceSessions = updatedSessions;
    db.attendanceRecords = allRecords;

    await appendLocalAuditLog(
      db,
      actor,
      "UPDATE_ATTENDANCE_RECAP",
      targetSession.id,
      `Super Admin mengisi/memperbarui manual ${input.updates.length} anggota & keterangan pada "${targetSession.title}"`
    );
    await writeLocalDatabase(db);
    return input.updates.length;
  });
}

export async function markRemainingBelumAsAlpa(
  sessionId: string,
  actor: AdminProfile
): Promise<number> {
  const mode = await getAttendanceStorageMode();
  if (mode === "supabase_needs_migration") {
    throw new Error("Tabel absensi di Supabase belum dibuat.");
  }

  const detail = await getAdminAttendanceSessionDetail(sessionId);
  if (!detail.session || !detail.summary) {
    throw new Error("Sesi absensi tidak ditemukan.");
  }

  const pending = detail.summary.belumAbsenList;
  if (pending.length === 0) return 0;

  const nowIso = new Date().toISOString();

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const insertRows = pending.map((p) => ({
      session_id: sessionId,
      member_id: p.memberId || null,
      participant_id: p.participantId || null,
      participant_key: p.participantKey,
      participant_name: p.fullName,
      division_name: p.divisionName,
      role_title: p.roleTitle,
      status: "alpa" as const,
      notes: "Tanpa keterangan",
      is_late: false,
      edited_by_admin: true,
    }));

    const { data: inserted, error } = await supabase
      .from("attendance_records")
      .upsert(insertRows, { onConflict: "session_id,participant_key" })
      .select("id, participant_name");
    if (error) throw new Error(error.message);

    if (inserted && inserted.length > 0) {
      await supabase.from("attendance_record_history").insert(
        inserted.map((row: { id: string }) => ({
          record_id: row.id,
          session_id: sessionId,
          previous_status: null,
          next_status: "alpa",
          previous_notes: null,
          next_notes: "Tanpa keterangan",
          changed_by_admin: true,
          actor_name: actor.fullName,
        }))
      );
    }

    await insertSupabaseAuditLog(
      actor,
      "BULK_MARK_ALPA",
      sessionId,
      `Menandai ${pending.length} peserta Belum Absen sebagai Alpa (Tanpa Keterangan) pada "${detail.session.title}"`
    );
    return pending.length;
  }

  return runAttendanceAtomic(async () => {
    const db = await readLocalDatabase();
    const existingKeys = new Set(
      (db.attendanceRecords ?? [])
        .filter((r) => r.sessionId === sessionId)
        .map((r) => r.participantKey)
    );
    const additions: AttendanceRecord[] = [];

    for (const p of pending) {
      if (existingKeys.has(p.participantKey)) continue;
      const recId = `arec-${crypto.randomUUID()}`;
      additions.push({
        id: recId,
        sessionId,
        memberId: p.memberId,
        participantId: p.participantId,
        participantKey: p.participantKey,
        participantName: p.fullName,
        divisionName: p.divisionName,
        roleTitle: p.roleTitle,
        status: "alpa",
        notes: "Tanpa keterangan",
        isLate: false,
        editedByAdmin: true,
        history: [
          {
            id: `ahist-${crypto.randomUUID()}`,
            recordId: recId,
            sessionId,
            nextStatus: "alpa",
            nextNotes: "Tanpa keterangan",
            changedByAdmin: true,
            actorName: actor.fullName,
            changedAt: nowIso,
          },
        ],
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }

    if (additions.length > 0) {
      db.attendanceRecords = [...(db.attendanceRecords ?? []), ...additions];
      await appendLocalAuditLog(
        db,
        actor,
        "BULK_MARK_ALPA",
        sessionId,
        `Menandai ${additions.length} peserta Belum Absen sebagai Alpa (Tanpa Keterangan) pada "${detail.session?.title ?? sessionId}"`
      );
      await writeLocalDatabase(db);
    }

    return additions.length;
  });
}

export async function getCrossSessionAttendanceRecap(filters?: {
  fromDate?: string;
  toDate?: string;
  sessionIds?: string[];
}): Promise<{
  sessions: AttendanceSession[];
  membersRecap: CrossSessionMemberRecap[];
  activeMembers: AttendanceParticipantItem[];
}> {
  const [{ sessions }, activeMembers] = await Promise.all([
    getAdminAttendanceSessionsWithStats(),
    getActivePeriodParticipants(),
  ]);
  const filteredSessions = sessions
    .filter((s) => {
      if (filters?.sessionIds && filters.sessionIds.length > 0) {
        if (!filters.sessionIds.includes(s.id)) return false;
      } else if (s.status === "draft") {
        return false;
      }
      if (filters?.fromDate && s.eventDate < filters.fromDate) return false;
      if (filters?.toDate && s.eventDate > filters.toDate) return false;
      return true;
    })
    .sort(
      (a, b) =>
        a.eventDate.localeCompare(b.eventDate) ||
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() ||
        (a.agendaCode ?? a.code ?? "").localeCompare(b.agendaCode ?? b.code ?? "")
    );

  if (filteredSessions.length === 0) {
    return { sessions: [], membersRecap: [], activeMembers };
  }

  const details = await Promise.all(
    filteredSessions.map((s) => getAdminAttendanceSessionDetail(s.id))
  );

  const memberStats = new Map<string, CrossSessionMemberRecap>();

  for (const det of details) {
    if (!det.session) continue;
    const sessId = det.session.id;
    const recordByKey = new Map(det.records.map((r) => [r.participantKey, r]));

    for (const p of det.participants) {
      let row = memberStats.get(p.participantKey);
      if (!row) {
        row = {
          participantKey: p.participantKey,
          memberId: p.memberId,
          fullName: p.fullName,
          divisionName: p.divisionName,
          roleTitle: p.roleTitle,
          memberSortOrder: p.sortOrder ?? 9999,
          batchStatus: "all",
          totalSessions: 0,
          hadirCount: 0,
          sakitCount: 0,
          izinCount: 0,
          alpaCount: 0,
          belumCount: 0,
          lateCount: 0,
          weightedScore: 0,
          warningLevel: "Aman",
          attendanceRatePercent: 0,
          isLowAttendance: false,
          sessionStatuses: {},
          sessionNotes: {},
        };
        memberStats.set(p.participantKey, row);
      } else if (p.sortOrder !== undefined && p.sortOrder < row.memberSortOrder) {
        row.memberSortOrder = p.sortOrder;
      }

      const rec = recordByKey.get(p.participantKey);
      if (!rec) {
        row.belumCount += 1;
        row.sessionStatuses[sessId] = "belum";
      } else {
        row.sessionStatuses[sessId] = rec.status;
        if (rec.notes) {
          row.sessionNotes[sessId] = rec.notes;
        }
        if (rec.status === "hadir") {
          row.hadirCount += 1;
          if (rec.isLate) row.lateCount += 1;
        } else if (rec.status === "sakit") {
          row.sakitCount += 1;
        } else if (rec.status === "izin") {
          row.izinCount += 1;
        } else {
          row.alpaCount += 1;
        }
      }
    }
  }

  const BATCH_2_START_DATE = "2026-10-01";
  const batch1SessionIds = filteredSessions
    .filter((s) => s.eventDate < BATCH_2_START_DATE)
    .map((s) => s.id);
  const batch2SessionIds = filteredSessions
    .filter((s) => s.eventDate >= BATCH_2_START_DATE)
    .map((s) => s.id);
  const hasBothBatches = batch1SessionIds.length > 0 && batch2SessionIds.length > 0;

  const membersRecap = Array.from(memberStats.values())
    .map((m) => {
      const activeInBatch1 = batch1SessionIds.some(
        (sid) => m.sessionStatuses[sid] !== undefined
      );
      const activeInBatch2 = batch2SessionIds.some(
        (sid) => m.sessionStatuses[sid] !== undefined
      );

      let batchStatus: CrossSessionMemberRecap["batchStatus"] = "all";
      if (hasBothBatches) {
        if (activeInBatch1 && !activeInBatch2) {
          batchStatus = "batch_1_only";
        } else if (!activeInBatch1 && activeInBatch2) {
          batchStatus = "batch_2_only";
        }
      }

      for (const s of filteredSessions) {
        if (m.sessionStatuses[s.id]) continue;
        if (batchStatus === "batch_1_only" && s.eventDate >= BATCH_2_START_DATE) {
          m.sessionStatuses[s.id] = "non_batch";
        } else if (batchStatus === "batch_2_only" && s.eventDate < BATCH_2_START_DATE) {
          m.sessionStatuses[s.id] = "non_batch";
        } else {
          m.sessionStatuses[s.id] = "tidak_ada";
        }
      }

      const metrics = calculateWeightedAttendanceMetrics({
        hadirCount: m.hadirCount,
        sakitCount: m.sakitCount,
        izinCount: m.izinCount,
        alpaCount: m.alpaCount,
      });
      return {
        ...m,
        batchStatus,
        totalSessions: metrics.total,
        weightedScore: metrics.nilai,
        warningLevel: metrics.warning,
        attendanceRatePercent: metrics.persentase,
        isLowAttendance: metrics.isLowAttendance,
      };
    })
    .sort(
      (a, b) =>
        a.memberSortOrder - b.memberSortOrder ||
        a.divisionName.localeCompare(b.divisionName, "id") ||
        a.fullName.localeCompare(b.fullName, "id")
    );

  return { sessions: filteredSessions, membersRecap, activeMembers };
}

export async function recordAttendanceExportAudit(
  title: string,
  entityId: string | undefined,
  format: "xlsx" | "csv",
  actor: AdminProfile
): Promise<void> {
  const mode = await getAttendanceStorageMode();
  const summary = `Mengekspor rekap absensi "${title}" ke ${format.toUpperCase()}`;
  if (mode === "supabase") {
    await insertSupabaseAuditLog(actor, "EXPORT_ATTENDANCE", entityId, summary);
  } else {
    const db = await readLocalDatabase();
    await appendLocalAuditLog(db, actor, "EXPORT_ATTENDANCE", entityId, summary);
    await writeLocalDatabase(db);
  }
}

