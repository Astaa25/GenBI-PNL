import crypto from "node:crypto";
import { readLocalDatabase, writeLocalDatabase } from "@/lib/cms/local-store";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { getFormsStorageMode } from "@/lib/supabase/health";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  deriveFormStatus,
  isValidEmailAddress,
  validateFormSubmission,
} from "@/lib/form-validation";
import { escapeHtml } from "@/lib/utils";
import type {
  AdminProfile,
  AuditLog,
  CmsDatabase,
  EmailCollectionMode,
  FormField,
  FormItem,
  FormResponse,
  FormStatus,
} from "@/lib/types";

let formSubmitQueue: Promise<unknown> = Promise.resolve();

/**
 * Menjalankan operasi penulisan formulir secara berurutan pada mode lokal
 * sehingga batas responden & kode unik tidak mengalami race condition.
 */
export function runFormAtomic<T>(task: () => Promise<T>): Promise<T> {
  const next = formSubmitQueue.then(task, task);
  formSubmitQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const CODE_DIGITS = "23456789";
const CODE_ALL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/**
 * Menghasilkan kode unik 10 karakter kombinasi huruf kapital & angka (cth. ABJ543NVDI).
 */
export function generateUniqueFormCode(existingCodes: Set<string>): string {
  for (let attempt = 0; attempt < 30; attempt++) {
    const chars: string[] = [
      CODE_LETTERS[crypto.randomInt(CODE_LETTERS.length)],
      CODE_LETTERS[crypto.randomInt(CODE_LETTERS.length)],
      CODE_DIGITS[crypto.randomInt(CODE_DIGITS.length)],
      CODE_DIGITS[crypto.randomInt(CODE_DIGITS.length)],
    ];
    while (chars.length < 10) {
      chars.push(CODE_ALL[crypto.randomInt(CODE_ALL.length)]);
    }
    for (let i = chars.length - 1; i > 0; i--) {
      const j = crypto.randomInt(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    const candidate = chars.join("");
    if (!existingCodes.has(candidate)) {
      return candidate;
    }
  }
  return `GB${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export interface FormAvailability {
  open: boolean;
  reason?: "inactive" | "closed_manual" | "deadline_passed" | "limit_reached";
  message?: string;
  currentCount: number;
  maxResponses?: number | null;
  alreadySubmitted?: boolean;
}

export function evaluateFormAvailability(
  form: FormItem,
  responsesOrCount: FormResponse[] | number,
  responderKey?: string
): FormAvailability {
  const isArray = Array.isArray(responsesOrCount);
  const currentCount = isArray
    ? responsesOrCount.filter((r) => r.formId === form.id).length
    : responsesOrCount;

  const alreadySubmitted = Boolean(
    form.limitOneResponsePerUser &&
      responderKey &&
      isArray &&
      responsesOrCount.some(
        (r) => r.formId === form.id && r.responderKey === responderKey
      )
  );

  const status = deriveFormStatus(form);
  const maxResp =
    form.enableResponseLimit && typeof form.maxResponses === "number"
      ? form.maxResponses
      : undefined;

  if (status === "draft" || !form.isActive) {
    return {
      open: false,
      reason: "inactive",
      message: "Formulir ini belum dipublikasikan atau masih berupa draf.",
      currentCount,
      maxResponses: maxResp,
      alreadySubmitted,
    };
  }

  if (status === "closed" || !form.acceptingResponses) {
    return {
      open: false,
      reason: "closed_manual",
      message:
        form.closedMessage?.trim() ||
        "Formulir ini sudah ditutup oleh pengurus dan tidak lagi menerima jawaban.",
      currentCount,
      maxResponses: maxResp,
      alreadySubmitted,
    };
  }

  if (form.enableDeadline && form.closeAt) {
    const closeTime = new Date(form.closeAt).getTime();
    if (!Number.isNaN(closeTime) && Date.now() >= closeTime) {
      return {
        open: false,
        reason: "deadline_passed",
        message:
          form.closedMessage?.trim() ||
          "Batas waktu pengisian formulir ini telah berakhir.",
        currentCount,
        maxResponses: maxResp,
        alreadySubmitted,
      };
    }
  }

  if (
    form.enableResponseLimit &&
    typeof form.maxResponses === "number" &&
    form.maxResponses > 0 &&
    currentCount >= form.maxResponses
  ) {
    return {
      open: false,
      reason: "limit_reached",
      message:
        form.closedMessage?.trim() ||
        `Kuota pengisian formulir telah penuh (${currentCount}/${form.maxResponses} responden).`,
      currentCount,
      maxResponses: form.maxResponses,
      alreadySubmitted,
    };
  }

  return {
    open: true,
    currentCount,
    maxResponses: maxResp,
    alreadySubmitted,
  };
}

function normalizeFormItem(raw: Partial<FormItem> & { id: string }): FormItem {
  const status = deriveFormStatus(raw);
  const code = raw.code?.trim()?.toUpperCase() || undefined;
  const slug = code || raw.slug?.trim() || "";
  return {
    id: raw.id,
    code,
    slug,
    title: raw.title ?? "",
    description: raw.description ?? "",
    status,
    fields: Array.isArray(raw.fields)
      ? [...raw.fields].sort((a, b) => a.sortOrder - b.sortOrder)
      : [],
    isActive: status !== "draft",
    acceptingResponses: status === "published",
    confirmationMessage:
      raw.confirmationMessage || "Terima kasih! Respons Anda telah tercatat.",
    limitOneResponsePerUser: Boolean(raw.limitOneResponsePerUser),
    showProgressBar: Boolean(raw.showProgressBar),
    shuffleQuestions: Boolean(raw.shuffleQuestions),
    enableDeadline: Boolean(raw.enableDeadline),
    closeAt: raw.closeAt ?? "",
    enableResponseLimit: Boolean(raw.enableResponseLimit),
    maxResponses: typeof raw.maxResponses === "number" ? raw.maxResponses : undefined,
    closedMessage:
      raw.closedMessage ||
      "Formulir ini sudah ditutup dan tidak lagi menerima jawaban.",
    emailCollectionMode: (raw.emailCollectionMode ?? "none") as EmailCollectionMode,
    allowResponseCopy: Boolean(raw.allowResponseCopy),
    autoSendResponseCopy: Boolean(raw.autoSendResponseCopy),
    publishedAt: raw.publishedAt,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
  };
}

interface SupabaseFormRow {
  id: string;
  code: string | null;
  slug: string | null;
  title: string;
  description: string | null;
  status: FormStatus;
  is_active: boolean;
  accepting_responses: boolean;
  confirmation_message: string;
  closed_message: string | null;
  limit_one_response_per_user: boolean;
  show_progress_bar: boolean;
  shuffle_questions: boolean;
  enable_deadline: boolean;
  close_at: string | null;
  enable_response_limit: boolean;
  max_responses: number | null;
  email_collection_mode: EmailCollectionMode;
  allow_response_copy: boolean;
  auto_send_response_copy: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

interface SupabaseQuestionRow {
  id: string;
  form_id: string;
  type: FormField["type"];
  label: string;
  description: string | null;
  required: boolean;
  options: FormField["options"];
  sort_order: number;
}

interface SupabaseResponseRow {
  id: string;
  form_id: string;
  submitter_name: string | null;
  submitter_email: string | null;
  responder_key: string | null;
  email_verified: boolean;
  copy_requested: boolean;
  copy_sent: boolean;
  answers: Record<string, string | string[]>;
  submitted_at: string;
}

function mapSupabaseForm(
  row: SupabaseFormRow,
  questions: SupabaseQuestionRow[]
): FormItem {
  return normalizeFormItem({
    id: row.id,
    code: row.code ?? undefined,
    slug: row.code || row.slug || "",
    title: row.title,
    description: row.description ?? "",
    status: row.status,
    isActive: row.is_active,
    acceptingResponses: row.accepting_responses,
    confirmationMessage: row.confirmation_message,
    closedMessage: row.closed_message ?? undefined,
    limitOneResponsePerUser: row.limit_one_response_per_user,
    showProgressBar: row.show_progress_bar,
    shuffleQuestions: row.shuffle_questions,
    enableDeadline: row.enable_deadline,
    closeAt: row.close_at ?? "",
    enableResponseLimit: row.enable_response_limit,
    maxResponses: row.max_responses ?? undefined,
    emailCollectionMode: row.email_collection_mode,
    allowResponseCopy: row.allow_response_copy,
    autoSendResponseCopy: row.auto_send_response_copy,
    publishedAt: row.published_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    fields: questions
      .filter((q) => q.form_id === row.id)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((q) => ({
        id: q.id,
        type: q.type,
        label: q.label,
        description: q.description ?? "",
        required: q.required,
        options: Array.isArray(q.options) ? q.options : undefined,
        sortOrder: q.sort_order,
      })),
  });
}

function mapSupabaseResponse(row: SupabaseResponseRow): FormResponse {
  return {
    id: row.id,
    formId: row.form_id,
    answers: row.answers ?? {},
    submitterName: row.submitter_name ?? undefined,
    submitterEmail: row.submitter_email ?? undefined,
    responderKey: row.responder_key ?? undefined,
    emailVerified: row.email_verified,
    copyRequested: row.copy_requested,
    copySent: row.copy_sent,
    submittedAt: row.submitted_at,
  };
}

async function callPublicSupabaseRpc<T>(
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
    entityType: "form",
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
    entity_type: "form",
    entity_id: entityId ?? null,
    summary,
  });
}

// ============================================================================
// PUBLIC READ & ATOMIC SUBMISSION
// ============================================================================

/**
 * Mengambil seluruh formulir publik yang berstatus dipublikasikan DAN masih terbuka untuk diisi.
 * Formulir draf maupun formulir yang sudah ditutup/kadaluarsa/kuota penuh tidak ditampilkan.
 */
export async function getPublicFormsWithCounts(): Promise<
  Array<{ form: FormItem; availability: FormAvailability }>
> {
  const mode = await getFormsStorageMode();
  if (mode === "supabase_needs_migration") {
    return [];
  }

  if (mode === "supabase") {
    const rows = await callPublicSupabaseRpc<
      Array<{ form: FormItem; availability: FormAvailability }>
    >("get_public_forms_catalog");
    return (rows ?? []).map((item) => ({
      form: normalizeFormItem(item.form),
      availability: item.availability,
    }));
  }

  const db = await readLocalDatabase();
  const responses = db.formResponses ?? [];
  const list: Array<{ form: FormItem; availability: FormAvailability }> = [];

  for (const rawForm of db.forms ?? []) {
    const form = normalizeFormItem(rawForm);
    if (form.status !== "published") continue;
    const availability = evaluateFormAvailability(form, responses);
    if (!availability.open) continue;
    list.push({ form, availability });
  }

  return list.sort(
    (a, b) =>
      new Date(b.form.publishedAt ?? b.form.createdAt).getTime() -
      new Date(a.form.publishedAt ?? a.form.createdAt).getTime()
  );
}

/**
 * Mengambil detail satu formulir publik berdasarkan kode unik (atau slug lama).
 * Mengembalikan null apabila tidak ditemukan atau masih berstatus draf.
 */
export async function getPublicFormByCode(
  codeOrSlug: string,
  responderKey?: string
): Promise<{ form: FormItem; availability: FormAvailability } | null> {
  const lookup = codeOrSlug.trim().toUpperCase();
  if (!lookup) return null;

  const mode = await getFormsStorageMode();
  if (mode === "supabase_needs_migration") {
    return null;
  }

  if (mode === "supabase") {
    const data = await callPublicSupabaseRpc<{
      form: FormItem;
      availability: FormAvailability;
    } | null>("get_public_form_by_code", {
      p_code: lookup,
      p_responder_key: responderKey ?? null,
    });
    if (!data?.form) return null;
    return {
      form: normalizeFormItem(data.form),
      availability: data.availability,
    };
  }

  const db = await readLocalDatabase();
  const raw = (db.forms ?? []).find((f) => {
    const c = (f.code ?? "").trim().toUpperCase();
    const s = (f.slug ?? "").trim().toUpperCase();
    return c === lookup || s === lookup;
  });
  if (!raw) return null;

  const form = normalizeFormItem(raw);
  if (form.status === "draft") return null;

  const availability = evaluateFormAvailability(
    form,
    db.formResponses ?? [],
    responderKey
  );

  // Jangan kirim pertanyaan jika formulir sudah ditutup atau responden sudah mengisi (limit 1x)
  const safeForm: FormItem =
    !availability.open || availability.alreadySubmitted
      ? { ...form, fields: [] }
      : form;

  return { form: safeForm, availability };
}

export async function submitFormResponseAtomic(input: {
  formId: string;
  answers: Record<string, unknown>;
  submitterName?: string;
  submitterEmail?: string;
  responderKey?: string;
  emailVerified?: boolean;
  copyRequested?: boolean;
}): Promise<
  | {
      ok: true;
      response: FormResponse;
      form: FormItem;
      availability: FormAvailability;
    }
  | { ok: false; status: number; error: string }
> {
  const mode = await getFormsStorageMode();
  if (mode === "supabase_needs_migration") {
    return {
      ok: false,
      status: 503,
      error: "Sistem formulir sedang menunggu inisialisasi tabel database Supabase.",
    };
  }

  if (mode === "supabase") {
    // 1. Ambil definisi formulir yang sedang terbuka untuk validasi backend yang rinci
    const { url, anonKey: key } = getSupabasePublicConfig();
    if (!url || !key) {
      return { ok: false, status: 500, error: "Konfigurasi Supabase tidak tersedia." };
    }

    const [formRes, qRes] = await Promise.all([
      fetch(`${url}/rest/v1/forms?id=eq.${encodeURIComponent(input.formId)}&select=*`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        cache: "no-store",
      }),
      fetch(
        `${url}/rest/v1/form_questions?form_id=eq.${encodeURIComponent(input.formId)}&select=*&order=sort_order.asc`,
        {
          headers: { apikey: key, Authorization: `Bearer ${key}` },
          cache: "no-store",
        }
      ),
    ]);

    if (!formRes.ok || !qRes.ok) {
      return { ok: false, status: 500, error: "Gagal memverifikasi status formulir." };
    }

    const formRows = (await formRes.json()) as SupabaseFormRow[];
    const questionRows = (await qRes.json()) as SupabaseQuestionRow[];
    if (formRows.length === 0) {
      // Mungkin formulir tidak ditemukan, draf, atau sudah ditutup — delegasikan ke RPC agar pesan error akurat
      const rpcFallback = await callPublicSupabaseRpc<{
        ok: boolean;
        status?: number;
        error?: string;
      }>("submit_public_form_response", {
        p_form_id: input.formId,
        p_answers: input.answers ?? {},
        p_submitter_name: input.submitterName ?? null,
        p_submitter_email: input.submitterEmail ?? null,
        p_responder_key: input.responderKey ?? null,
        p_email_verified: Boolean(input.emailVerified),
        p_copy_requested: Boolean(input.copyRequested),
      });
      return {
        ok: false,
        status: rpcFallback.status ?? 403,
        error: rpcFallback.error ?? "Formulir tidak tersedia.",
      };
    }

    const form = mapSupabaseForm(formRows[0], questionRows);
    const emailMode = form.emailCollectionMode ?? "none";
    const email = input.submitterEmail?.trim() || "";

    if (emailMode === "input") {
      if (!email || !isValidEmailAddress(email)) {
        return {
          ok: false,
          status: 400,
          error: "Alamat email yang valid wajib diisi.",
        };
      }
    } else if (emailMode === "google_verified") {
      if (!input.emailVerified || !email || !isValidEmailAddress(email)) {
        return {
          ok: false,
          status: 403,
          error: "Formulir ini mewajibkan verifikasi email terlebih dahulu.",
        };
      }
    } else if (email && !isValidEmailAddress(email)) {
      return { ok: false, status: 400, error: "Format alamat email tidak valid." };
    }

    const validation = validateFormSubmission(form.fields, input.answers ?? {});
    if (!validation.ok) {
      return { ok: false, status: 400, error: validation.error };
    }

    const rpcResult = await callPublicSupabaseRpc<{
      ok: boolean;
      status?: number;
      error?: string;
      response_id?: string;
      submitted_at?: string;
      current_count?: number;
    }>("submit_public_form_response", {
      p_form_id: form.id,
      p_answers: validation.sanitizedAnswers,
      p_submitter_name: input.submitterName?.trim() || null,
      p_submitter_email: email || null,
      p_responder_key: input.responderKey ?? null,
      p_email_verified: Boolean(input.emailVerified),
      p_copy_requested: Boolean(input.copyRequested),
    });

    if (!rpcResult.ok || !rpcResult.response_id) {
      return {
        ok: false,
        status: rpcResult.status ?? 400,
        error: rpcResult.error ?? "Gagal mengirim respons.",
      };
    }

    const newResponse: FormResponse = {
      id: rpcResult.response_id,
      formId: form.id,
      answers: validation.sanitizedAnswers,
      submitterName: input.submitterName?.trim() || undefined,
      submitterEmail: email || undefined,
      responderKey: input.responderKey,
      emailVerified: Boolean(input.emailVerified),
      copyRequested: Boolean(input.copyRequested),
      copySent: false,
      submittedAt: rpcResult.submitted_at ?? new Date().toISOString(),
    };

    return {
      ok: true,
      response: newResponse,
      form,
      availability: evaluateFormAvailability(
        form,
        rpcResult.current_count ?? 1,
        input.responderKey
      ),
    };
  }

  return runFormAtomic(async () => {
    const db = await readLocalDatabase();
    const rawForm = (db.forms ?? []).find((f) => f.id === input.formId);
    if (!rawForm) {
      return { ok: false, status: 404, error: "Formulir tidak ditemukan." };
    }

    const form = normalizeFormItem(rawForm);
    const responses = db.formResponses ?? [];
    const availability = evaluateFormAvailability(form, responses, input.responderKey);

    if (!availability.open) {
      return {
        ok: false,
        status: form.status === "draft" ? 404 : 403,
        error: availability.message || "Formulir tidak menerima respons baru.",
      };
    }

    const emailMode = form.emailCollectionMode ?? "none";
    const email = input.submitterEmail?.trim().toLowerCase() || "";

    if (emailMode === "input") {
      if (!email || !isValidEmailAddress(email)) {
        return {
          ok: false,
          status: 400,
          error: "Alamat email yang valid wajib diisi.",
        };
      }
    } else if (emailMode === "google_verified") {
      if (!input.emailVerified || !email || !isValidEmailAddress(email)) {
        return {
          ok: false,
          status: 403,
          error: "Formulir ini mewajibkan verifikasi email melalui Akun Google terlebih dahulu.",
        };
      }
    } else if (email && !isValidEmailAddress(email)) {
      return {
        ok: false,
        status: 400,
        error: "Format email tidak valid.",
      };
    }

    if (form.limitOneResponsePerUser) {
      if (
        email &&
        responses.some(
          (r) => r.formId === form.id && r.submitterEmail?.toLowerCase() === email
        )
      ) {
        return {
          ok: false,
          status: 409,
          error: "Email ini sudah pernah digunakan untuk mengisi formulir ini.",
        };
      }

      if (availability.alreadySubmitted) {
        return {
          ok: false,
          status: 409,
          error: "Anda sudah pernah mengirimkan respons untuk formulir ini.",
        };
      }
    }

    const validation = validateFormSubmission(form.fields, input.answers ?? {});
    if (!validation.ok) {
      return { ok: false, status: 400, error: validation.error };
    }

    const newResponse: FormResponse = {
      id: `resp-${crypto.randomUUID()}`,
      formId: form.id,
      answers: validation.sanitizedAnswers,
      submitterName: input.submitterName?.trim() || undefined,
      submitterEmail: email || undefined,
      responderKey: input.responderKey,
      emailVerified: emailMode === "google_verified",
      copyRequested: Boolean(input.copyRequested),
      copySent: false,
      submittedAt: new Date().toISOString(),
    };

    db.formResponses = [...responses, newResponse];
    await writeLocalDatabase(db);

    const updatedAvailability = evaluateFormAvailability(
      form,
      db.formResponses,
      input.responderKey
    );

    return {
      ok: true,
      response: newResponse,
      form,
      availability: updatedAvailability,
    };
  });
}

// ============================================================================
// ADMIN CRUD & ANALYTICS QUERIES
// ============================================================================

export async function getAdminFormsWithCounts(): Promise<{
  forms: FormItem[];
  responseCounts: Record<string, number>;
  storageMode: "supabase" | "supabase_needs_migration" | "local";
}> {
  const mode = await getFormsStorageMode();
  if (mode === "supabase_needs_migration") {
    return { forms: [], responseCounts: {}, storageMode: mode };
  }

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const [formsRes, questionsRes, responsesRes] = await Promise.all([
      supabase.from("forms").select("*").order("created_at", { ascending: false }),
      supabase.from("form_questions").select("*").order("sort_order", { ascending: true }),
      supabase.from("form_responses").select("form_id"),
    ]);

    if (formsRes.error) throw new Error(formsRes.error.message);

    const questions = (questionsRes.data ?? []) as SupabaseQuestionRow[];
    const forms = ((formsRes.data ?? []) as SupabaseFormRow[]).map((row) =>
      mapSupabaseForm(row, questions)
    );

    const responseCounts: Record<string, number> = {};
    for (const r of (responsesRes.data ?? []) as Array<{ form_id: string }>) {
      responseCounts[r.form_id] = (responseCounts[r.form_id] ?? 0) + 1;
    }

    return { forms, responseCounts, storageMode: mode };
  }

  const db = await readLocalDatabase();
  const forms = [...(db.forms ?? [])]
    .map(normalizeFormItem)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const responseCounts: Record<string, number> = {};
  for (const r of db.formResponses ?? []) {
    responseCounts[r.formId] = (responseCounts[r.formId] ?? 0) + 1;
  }

  return { forms, responseCounts, storageMode: mode };
}

export async function getAdminFormById(formId: string): Promise<FormItem | null> {
  const mode = await getFormsStorageMode();
  if (mode === "supabase_needs_migration") return null;

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const [formRes, qRes] = await Promise.all([
      supabase.from("forms").select("*").eq("id", formId).maybeSingle(),
      supabase
        .from("form_questions")
        .select("*")
        .eq("form_id", formId)
        .order("sort_order", { ascending: true }),
    ]);
    if (formRes.error || !formRes.data) return null;
    return mapSupabaseForm(
      formRes.data as SupabaseFormRow,
      (qRes.data ?? []) as SupabaseQuestionRow[]
    );
  }

  const db = await readLocalDatabase();
  const found = (db.forms ?? []).find((f) => f.id === formId);
  return found ? normalizeFormItem(found) : null;
}

export async function saveAdminForm(
  input: {
    id?: string;
    title: string;
    description?: string;
    status?: FormStatus;
    fields: FormField[];
    isActive?: boolean;
    acceptingResponses?: boolean;
    confirmationMessage?: string;
    closedMessage?: string;
    limitOneResponsePerUser?: boolean;
    showProgressBar?: boolean;
    shuffleQuestions?: boolean;
    enableDeadline?: boolean;
    closeAt?: string;
    enableResponseLimit?: boolean;
    maxResponses?: number | null;
    emailCollectionMode?: EmailCollectionMode;
    allowResponseCopy?: boolean;
    autoSendResponseCopy?: boolean;
  },
  actor: AdminProfile
): Promise<FormItem> {
  const mode = await getFormsStorageMode();
  if (mode === "supabase_needs_migration") {
    throw new Error(
      "Tabel formulir di Supabase belum dibuat. Jalankan migrasi supabase/migrations/20261201_forms_system.sql terlebih dahulu."
    );
  }

  const resolvedStatus = deriveFormStatus(input);
  const sortedFields = [...input.fields]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((f, index) => ({
      ...f,
      id: f.id || `field-${crypto.randomUUID()}`,
      label: f.label.trim(),
      description: f.description?.trim() ?? "",
      sortOrder: index,
      options:
        f.options?.map((o) => ({
          id: o.id || `opt-${crypto.randomUUID()}`,
          label: o.label.trim(),
        })) ?? undefined,
    }));

  const questionCount = sortedFields.filter((f) => f.type !== "section_header").length;
  if (resolvedStatus === "published" && questionCount === 0) {
    throw new Error(
      "Formulir yang akan dipublikasikan wajib memiliki minimal 1 pertanyaan."
    );
  }

  const now = new Date().toISOString();

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();

    let existingRow: SupabaseFormRow | null = null;
    if (input.id) {
      const { data, error } = await supabase
        .from("forms")
        .select("*")
        .eq("id", input.id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw new Error("Formulir tidak ditemukan.");
      existingRow = data as SupabaseFormRow;
    }

    // Ambil seluruh kode yang sudah digunakan agar kode baru tidak pernah duplikat
    let assignedCode = existingRow?.code ?? null;
    if (!assignedCode && resolvedStatus === "published") {
      const { data: existingCodesData } = await supabase
        .from("forms")
        .select("code")
        .not("code", "is", null);
      const codeSet = new Set(
        ((existingCodesData ?? []) as Array<{ code: string | null }>)
          .map((c) => c.code?.toUpperCase())
          .filter((c): c is string => Boolean(c))
      );
      assignedCode = generateUniqueFormCode(codeSet);
    }

    const basePayload = {
      title: input.title.trim(),
      description: input.description?.trim() ?? "",
      status: resolvedStatus,
      is_active: resolvedStatus !== "draft",
      accepting_responses: resolvedStatus === "published",
      confirmation_message:
        input.confirmationMessage?.trim() ||
        "Terima kasih! Respons Anda telah tercatat.",
      closed_message:
        input.closedMessage?.trim() ||
        "Formulir ini sudah ditutup dan tidak lagi menerima jawaban.",
      limit_one_response_per_user: Boolean(input.limitOneResponsePerUser),
      show_progress_bar: Boolean(input.showProgressBar),
      shuffle_questions: Boolean(input.shuffleQuestions),
      enable_deadline: Boolean(input.enableDeadline),
      close_at: input.enableDeadline && input.closeAt ? input.closeAt : null,
      enable_response_limit: Boolean(input.enableResponseLimit),
      max_responses:
        input.enableResponseLimit && input.maxResponses ? input.maxResponses : null,
      email_collection_mode: input.emailCollectionMode ?? "none",
      allow_response_copy: Boolean(input.allowResponseCopy),
      auto_send_response_copy: Boolean(input.autoSendResponseCopy),
      published_at:
        resolvedStatus === "published"
          ? existingRow?.published_at ?? now
          : existingRow?.published_at ?? null,
    };

    let savedForm: SupabaseFormRow | null = null;
    for (let retry = 0; retry < 5; retry++) {
      const payloadWithCode = {
        ...basePayload,
        code: assignedCode,
        slug: assignedCode ?? existingRow?.slug ?? null,
        ...(existingRow ? {} : { created_by: actor.id }),
      };

      const query = existingRow
        ? supabase
            .from("forms")
            .update(payloadWithCode)
            .eq("id", existingRow.id)
            .select()
            .single()
        : supabase.from("forms").insert(payloadWithCode).select().single();

      const { data: savedFormData, error: saveError } = await query;
      if (!saveError && savedFormData) {
        savedForm = savedFormData as SupabaseFormRow;
        break;
      }

      if (saveError?.code === "23505" && !existingRow?.code && resolvedStatus === "published") {
        // Regenerate unique code on rare concurrent collision
        const freshSet = new Set(assignedCode ? [assignedCode] : []);
        assignedCode = generateUniqueFormCode(freshSet);
        continue;
      }

      throw new Error(saveError?.message || "Gagal menyimpan formulir.");
    }

    if (!savedForm) {
      throw new Error("Gagal menghasilkan kode unik formulir. Silakan coba lagi.");
    }

    // Simpan pertanyaan secara non-destruktif agar jawaban pada pertanyaan lama tidak ikut terhapus
    const { data: existingQuestions } = await supabase
      .from("form_questions")
      .select("id")
      .eq("form_id", savedForm.id);

    const nextIds = new Set(sortedFields.map((f) => f.id));
    const removedIds = ((existingQuestions ?? []) as Array<{ id: string }>)
      .map((q) => q.id)
      .filter((id) => !nextIds.has(id));

    if (removedIds.length > 0) {
      const { error: delQErr } = await supabase
        .from("form_questions")
        .delete()
        .eq("form_id", savedForm.id)
        .in("id", removedIds);
      if (delQErr) throw new Error(delQErr.message);
    }

    if (sortedFields.length > 0) {
      const qRows = sortedFields.map((f, index) => ({
        id: f.id,
        form_id: savedForm.id,
        type: f.type,
        label: f.label,
        description: f.description ?? "",
        required: f.required,
        options: f.options ?? [],
        sort_order: index,
      }));
      const { error: qUpsertErr } = await supabase
        .from("form_questions")
        .upsert(qRows);
      if (qUpsertErr) throw new Error(qUpsertErr.message);
    }

    await insertSupabaseAuditLog(
      actor,
      input.id ? "UPDATE_FORM" : "CREATE_FORM",
      savedForm.id,
      `${input.id ? "Memperbarui" : "Membuat"} formulir "${savedForm.title}" (${savedForm.status}${savedForm.code ? ` • ${savedForm.code}` : ""})`
    );

    const { data: finalQuestions } = await supabase
      .from("form_questions")
      .select("*")
      .eq("form_id", savedForm.id)
      .order("sort_order", { ascending: true });

    return mapSupabaseForm(
      savedForm,
      (finalQuestions ?? []) as SupabaseQuestionRow[]
    );
  }

  return runFormAtomic(async () => {
    const db = await readLocalDatabase();
    const forms = db.forms ?? [];
    const existingIndex = input.id
      ? forms.findIndex((f) => f.id === input.id)
      : -1;

    if (input.id && existingIndex === -1) {
      throw new Error("Formulir tidak ditemukan.");
    }

    const existing = existingIndex >= 0 ? normalizeFormItem(forms[existingIndex]) : null;
    let code = existing?.code;

    if (!code && resolvedStatus === "published") {
      const existingCodes = new Set(
        forms
          .map((f) => f.code?.trim().toUpperCase())
          .filter((c): c is string => Boolean(c))
      );
      code = generateUniqueFormCode(existingCodes);
    }

    const formId = existing?.id ?? `form-${crypto.randomUUID()}`;
    const saved = normalizeFormItem({
      id: formId,
      code,
      slug: code ?? existing?.slug ?? `draft-${formId.slice(0, 8)}`,
      title: input.title.trim(),
      description: input.description?.trim() ?? "",
      status: resolvedStatus,
      fields: sortedFields,
      isActive: resolvedStatus !== "draft",
      acceptingResponses: resolvedStatus === "published",
      confirmationMessage:
        input.confirmationMessage?.trim() ||
        "Terima kasih! Respons Anda telah tercatat.",
      closedMessage:
        input.closedMessage?.trim() ||
        "Formulir ini sudah ditutup dan tidak lagi menerima jawaban.",
      limitOneResponsePerUser: Boolean(input.limitOneResponsePerUser),
      showProgressBar: Boolean(input.showProgressBar),
      shuffleQuestions: Boolean(input.shuffleQuestions),
      enableDeadline: Boolean(input.enableDeadline),
      closeAt: input.enableDeadline && input.closeAt ? input.closeAt : "",
      enableResponseLimit: Boolean(input.enableResponseLimit),
      maxResponses:
        input.enableResponseLimit && input.maxResponses
          ? input.maxResponses
          : undefined,
      emailCollectionMode: input.emailCollectionMode ?? "none",
      allowResponseCopy: Boolean(input.allowResponseCopy),
      autoSendResponseCopy: Boolean(input.autoSendResponseCopy),
      publishedAt:
        resolvedStatus === "published"
          ? existing?.publishedAt ?? now
          : existing?.publishedAt,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });

    if (existingIndex >= 0) {
      const next = [...forms];
      next[existingIndex] = saved;
      db.forms = next;
    } else {
      db.forms = [saved, ...forms];
    }

    await appendLocalAuditLog(
      db,
      actor,
      existing ? "UPDATE_FORM" : "CREATE_FORM",
      saved.id,
      `${existing ? "Memperbarui" : "Membuat"} formulir "${saved.title}" (${saved.status}${saved.code ? ` • ${saved.code}` : ""})`
    );
    await writeLocalDatabase(db);
    return saved;
  });
}

export async function updateAdminFormStatus(
  formId: string,
  nextStatus: FormStatus,
  actor: AdminProfile
): Promise<FormItem> {
  const existing = await getAdminFormById(formId);
  if (!existing) {
    throw new Error("Formulir tidak ditemukan.");
  }
  return saveAdminForm(
    {
      ...existing,
      status: nextStatus,
      isActive: nextStatus !== "draft",
      acceptingResponses: nextStatus === "published",
    },
    actor
  );
}

export async function deleteAdminForm(
  formId: string,
  actor: AdminProfile
): Promise<void> {
  const mode = await getFormsStorageMode();
  if (mode === "supabase_needs_migration") {
    throw new Error("Tabel formulir di Supabase belum dibuat.");
  }

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data: existing } = await supabase
      .from("forms")
      .select("id, title")
      .eq("id", formId)
      .maybeSingle();
    if (!existing) throw new Error("Formulir tidak ditemukan.");

    const { error } = await supabase.from("forms").delete().eq("id", formId);
    if (error) throw new Error(error.message);
    await insertSupabaseAuditLog(
      actor,
      "DELETE_FORM",
      formId,
      `Menghapus formulir "${existing.title}" beserta seluruh responsnya`
    );
    return;
  }

  await runFormAtomic(async () => {
    const db = await readLocalDatabase();
    const found = (db.forms ?? []).find((f) => f.id === formId);
    if (!found) throw new Error("Formulir tidak ditemukan.");

    db.forms = (db.forms ?? []).filter((f) => f.id !== formId);
    db.formResponses = (db.formResponses ?? []).filter((r) => r.formId !== formId);
    await appendLocalAuditLog(
      db,
      actor,
      "DELETE_FORM",
      formId,
      `Menghapus formulir "${found.title}" beserta seluruh responsnya`
    );
    await writeLocalDatabase(db);
  });
}

export async function getAdminFormResponses(formId: string): Promise<{
  form: FormItem | null;
  responses: FormResponse[];
}> {
  const mode = await getFormsStorageMode();
  if (mode === "supabase_needs_migration") {
    return { form: null, responses: [] };
  }

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const [form, resResult] = await Promise.all([
      getAdminFormById(formId),
      supabase
        .from("form_responses")
        .select("*")
        .eq("form_id", formId)
        .order("submitted_at", { ascending: false }),
    ]);

    if (!form) return { form: null, responses: [] };
    if (resResult.error) throw new Error(resResult.error.message);

    return {
      form,
      responses: ((resResult.data ?? []) as SupabaseResponseRow[]).map(
        mapSupabaseResponse
      ),
    };
  }

  const db = await readLocalDatabase();
  const rawForm = (db.forms ?? []).find((f) => f.id === formId);
  if (!rawForm) return { form: null, responses: [] };

  const responses = [...(db.formResponses ?? [])]
    .filter((r) => r.formId === formId)
    .sort(
      (a, b) =>
        new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );

  return {
    form: normalizeFormItem(rawForm),
    responses,
  };
}

export async function deleteAdminFormResponse(
  formId: string,
  responseId: string,
  actor: AdminProfile
): Promise<void> {
  const mode = await getFormsStorageMode();
  if (mode === "supabase_needs_migration") {
    throw new Error("Tabel formulir di Supabase belum dibuat.");
  }

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("form_responses")
      .delete()
      .eq("id", responseId)
      .eq("form_id", formId);
    if (error) throw new Error(error.message);
    await insertSupabaseAuditLog(
      actor,
      "DELETE_FORM_RESPONSE",
      responseId,
      `Menghapus 1 respons dari formulir (${formId})`
    );
    return;
  }

  await runFormAtomic(async () => {
    const db = await readLocalDatabase();
    db.formResponses = (db.formResponses ?? []).filter(
      (r) => !(r.id === responseId && r.formId === formId)
    );
    await appendLocalAuditLog(
      db,
      actor,
      "DELETE_FORM_RESPONSE",
      responseId,
      `Menghapus 1 respons dari formulir (${formId})`
    );
    await writeLocalDatabase(db);
  });
}

export async function sendResponseCopyEmail(
  form: FormItem,
  response: FormResponse
): Promise<boolean> {
  if (!response.submitterEmail) return false;
  const resendApiKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || "GenBI PNL <no-reply@genbipnl.my.id>";
  if (!resendApiKey) return false;

  const lines = form.fields
    .filter((f) => f.type !== "section_header")
    .map((f) => {
      const val = response.answers[f.id];
      const textVal = Array.isArray(val)
        ? val
            .map((id) => f.options?.find((o) => o.id === id)?.label ?? id)
            .join(", ")
        : f.options && typeof val === "string"
          ? f.options.find((o) => o.id === val)?.label ?? val
          : String(val ?? "-");
      return `<li><strong>${escapeHtml(f.label)}:</strong> ${escapeHtml(String(textVal ?? "-"))}</li>`;
    })
    .join("");

  const safeFormTitle = escapeHtml(form.title);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [response.submitterEmail],
        subject: `Salinan Jawaban: ${form.title}`,
        html: `
          <div style="font-family:sans-serif;max-width:600px;margin:auto">
            <h2 style="color:#0A1F4D">${safeFormTitle}</h2>
            <p>Terima kasih telah mengisi formulir. Berikut adalah salinan jawaban Anda:</p>
            <ul>${lines}</ul>
            <p style="font-size:12px;color:#64748b">Dikirim otomatis oleh GenBI Komisariat PNL.</p>
          </div>
        `,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
