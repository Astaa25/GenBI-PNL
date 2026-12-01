"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  Copy,
  CopyPlus,
  ExternalLink,
  Globe,
  Hash,
  List,
  Lock,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Type,
  Unlock,
  X,
} from "lucide-react";
import type {
  EmailCollectionMode,
  FormField,
  FormFieldType,
  FormItem,
  FormStatus,
} from "@/lib/types";
import {
  deriveFormStatus,
  FIELD_TYPE_META,
  getFieldTypeLabel,
  getFormPublicCode,
  isOptionFieldType,
} from "@/lib/form-validation";
import { formatDateTimeId } from "@/lib/utils";
import { AdminModal, ActionToast, ConfirmDialog } from "@/components/admin/AdminDialog";
import { DateTimeWibField } from "@/components/ui/TimeInput24";

function createUniqueId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function fieldTypeIcon(type: FormFieldType) {
  if (type === "short_text") return Type;
  if (type === "paragraph") return MessageSquare;
  if (type === "multiple_choice") return List;
  if (type === "checkbox") return CheckSquare;
  if (type === "dropdown") return ChevronDown;
  if (type === "date") return Calendar;
  if (type === "time") return Clock;
  if (type === "number") return Hash;
  if (type === "section_header") return SlidersHorizontal;
  return Type;
}

function createFieldItem(type: FormFieldType, sortOrder: number): FormField {
  return {
    id: createUniqueId("field"),
    type,
    label: type === "section_header" ? "Bagian Baru" : getFieldTypeLabel(type),
    description: "",
    required: false,
    options: isOptionFieldType(type)
      ? [
          { id: createUniqueId("opt"), label: "Pilihan 1" },
          { id: createUniqueId("opt"), label: "Pilihan 2" },
        ]
      : undefined,
    sortOrder,
  };
}

function emptyFormDraft(): {
  title: string;
  description: string;
  status: FormStatus;
  fields: FormField[];
  confirmationMessage: string;
  closedMessage: string;
  limitOneResponsePerUser: boolean;
  showProgressBar: boolean;
  shuffleQuestions: boolean;
  enableDeadline: boolean;
  closeAt: string;
  enableResponseLimit: boolean;
  maxResponses: number;
  emailCollectionMode: EmailCollectionMode;
  allowResponseCopy: boolean;
  autoSendResponseCopy: boolean;
} {
  return {
    title: "",
    description: "",
    status: "draft",
    fields: [],
    confirmationMessage: "Terima kasih! Respons Anda telah tercatat.",
    closedMessage: "Formulir ini sudah ditutup dan tidak lagi menerima jawaban.",
    limitOneResponsePerUser: false,
    showProgressBar: false,
    shuffleQuestions: false,
    enableDeadline: false,
    closeAt: "",
    enableResponseLimit: false,
    maxResponses: 100,
    emailCollectionMode: "none",
    allowResponseCopy: false,
    autoSendResponseCopy: false,
  };
}

function getDisplayFormStatus(
  form: FormItem,
  count: number
): {
  kind: "draft" | "open" | "closed_manual" | "deadline_passed" | "limit_reached";
  label: string;
  badgeClass: string;
} {
  const status = deriveFormStatus(form);
  if (status === "draft") {
    return {
      kind: "draft",
      label: "Draf",
      badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
    };
  }
  if (status === "closed" || !form.acceptingResponses) {
    return {
      kind: "closed_manual",
      label: "Ditutup",
      badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  if (form.enableDeadline && form.closeAt) {
    const ms = new Date(form.closeAt).getTime();
    if (!Number.isNaN(ms) && Date.now() >= ms) {
      return {
        kind: "deadline_passed",
        label: "Waktu Habis",
        badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
      };
    }
  }
  if (
    form.enableResponseLimit &&
    typeof form.maxResponses === "number" &&
    form.maxResponses > 0 &&
    count >= form.maxResponses
  ) {
    return {
      kind: "limit_reached",
      label: "Kuota Penuh",
      badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  return {
    kind: "open",
    label: "Aktif • Dipublikasikan",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
}

type ModalMode = "add" | "edit" | null;
type StatusFilter = "all" | "open" | "draft" | "closed";

export function FormsManager({
  initialForms,
  responseCounts = {},
  storageMode = "local",
}: {
  initialForms: FormItem[];
  responseCounts?: Record<string, number>;
  storageMode?: "supabase" | "supabase_needs_migration" | "local";
}) {
  const router = useRouter();
  const [forms, setForms] = useState<FormItem[]>(initialForms);
  const [counts, setCounts] = useState<Record<string, number>>(responseCounts);
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [editingForm, setEditingForm] = useState<FormItem | null>(null);
  const [draft, setDraft] = useState(emptyFormDraft());
  const [deleteTarget, setDeleteTarget] = useState<FormItem | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const closeToast = useCallback(() => setToast(null), []);

  const migrationMissing = storageMode === "supabase_needs_migration";

  const filteredForms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return forms.filter((form) => {
      const display = getDisplayFormStatus(form, counts[form.id] ?? 0);
      if (statusFilter === "open" && display.kind !== "open") return false;
      if (statusFilter === "draft" && display.kind !== "draft") return false;
      if (
        statusFilter === "closed" &&
        !["closed_manual", "deadline_passed", "limit_reached"].includes(display.kind)
      ) {
        return false;
      }
      if (!q) return true;
      const code = getFormPublicCode(form).toLowerCase();
      return (
        form.title.toLowerCase().includes(q) ||
        (form.description ?? "").toLowerCase().includes(q) ||
        code.includes(q)
      );
    });
  }, [forms, counts, statusFilter, searchQuery]);

  async function copyFormLink(form: FormItem) {
    const code = getFormPublicCode(form);
    if (!code) {
      setToast({
        type: "err",
        text: "Publikasikan formulir terlebih dahulu untuk mendapatkan kode link unik.",
      });
      return;
    }
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://genbipnl.my.id";
    const fullUrl = `${origin}/form/${code}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedId(form.id);
      setToast({ type: "ok", text: `Link tersalin: ${fullUrl}` });
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === form.id ? null : prev));
      }, 2200);
    } catch {
      setToast({ type: "err", text: `Gagal menyalin otomatis. Link: ${fullUrl}` });
    }
  }

  function openAdd() {
    setDraft(emptyFormDraft());
    setEditingForm(null);
    setModalMode("add");
  }

  function openEdit(form: FormItem) {
    setEditingForm(form);
    setDraft({
      title: form.title,
      description: form.description ?? "",
      status: deriveFormStatus(form),
      fields: structuredClone(form.fields),
      confirmationMessage: form.confirmationMessage,
      closedMessage:
        form.closedMessage ??
        "Formulir ini sudah ditutup dan tidak lagi menerima jawaban.",
      limitOneResponsePerUser: form.limitOneResponsePerUser,
      showProgressBar: form.showProgressBar,
      shuffleQuestions: form.shuffleQuestions,
      enableDeadline: Boolean(form.enableDeadline),
      closeAt: form.closeAt ?? "",
      enableResponseLimit: Boolean(form.enableResponseLimit),
      maxResponses: form.maxResponses ?? 100,
      emailCollectionMode: form.emailCollectionMode ?? "none",
      allowResponseCopy: Boolean(form.allowResponseCopy),
      autoSendResponseCopy: Boolean(form.autoSendResponseCopy),
    });
    setModalMode("edit");
  }

  function addField(type: FormFieldType) {
    setDraft((d) => ({
      ...d,
      fields: [...d.fields, createFieldItem(type, d.fields.length)],
    }));
  }

  function duplicateField(field: FormField) {
    setDraft((d) => {
      const idx = d.fields.findIndex((f) => f.id === field.id);
      const copy: FormField = {
        ...structuredClone(field),
        id: createUniqueId("field"),
        label: `${field.label} (Salinan)`,
        options: field.options?.map((o) => ({
          id: createUniqueId("opt"),
          label: o.label,
        })),
      };
      const next = [...d.fields];
      next.splice(idx + 1, 0, copy);
      return {
        ...d,
        fields: next.map((f, i) => ({ ...f, sortOrder: i })),
      };
    });
  }

  function removeField(fieldId: string) {
    setDraft((d) => ({
      ...d,
      fields: d.fields
        .filter((f) => f.id !== fieldId)
        .map((f, i) => ({ ...f, sortOrder: i })),
    }));
  }

  function updateField(fieldId: string, updates: Partial<FormField>) {
    setDraft((d) => ({
      ...d,
      fields: d.fields.map((f) => (f.id === fieldId ? { ...f, ...updates } : f)),
    }));
  }

  function changeFieldType(fieldId: string, nextType: FormFieldType) {
    setDraft((d) => ({
      ...d,
      fields: d.fields.map((f) => {
        if (f.id !== fieldId) return f;
        const needsOptions = isOptionFieldType(nextType);
        return {
          ...f,
          type: nextType,
          options: needsOptions
            ? f.options && f.options.length > 0
              ? f.options
              : [
                  { id: createUniqueId("opt"), label: "Pilihan 1" },
                  { id: createUniqueId("opt"), label: "Pilihan 2" },
                ]
            : undefined,
          required: nextType === "section_header" ? false : f.required,
        };
      }),
    }));
  }

  function moveField(fieldId: string, dir: -1 | 1) {
    setDraft((d) => {
      const idx = d.fields.findIndex((f) => f.id === fieldId);
      if (idx === -1) return d;
      const nextIdx = idx + dir;
      if (nextIdx < 0 || nextIdx >= d.fields.length) return d;
      const arr = [...d.fields];
      [arr[idx], arr[nextIdx]] = [arr[nextIdx], arr[idx]];
      return { ...d, fields: arr.map((f, i) => ({ ...f, sortOrder: i })) };
    });
  }

  function addOption(fieldId: string) {
    setDraft((d) => ({
      ...d,
      fields: d.fields.map((f) =>
        f.id === fieldId
          ? {
              ...f,
              options: [
                ...(f.options ?? []),
                {
                  id: createUniqueId("opt"),
                  label: `Pilihan ${(f.options?.length ?? 0) + 1}`,
                },
              ],
            }
          : f
      ),
    }));
  }

  function updateOption(fieldId: string, optId: string, label: string) {
    setDraft((d) => ({
      ...d,
      fields: d.fields.map((f) =>
        f.id === fieldId
          ? {
              ...f,
              options: (f.options ?? []).map((o) =>
                o.id === optId ? { ...o, label } : o
              ),
            }
          : f
      ),
    }));
  }

  function removeOption(fieldId: string, optId: string) {
    setDraft((d) => ({
      ...d,
      fields: d.fields.map((f) => {
        if (f.id !== fieldId) return f;
        const currentOpts = f.options ?? [];
        if (currentOpts.length <= 1) return f;
        return {
          ...f,
          options: currentOpts.filter((o) => o.id !== optId),
        };
      }),
    }));
  }

  async function saveFormWithStatus(targetStatus: FormStatus) {
    if (!draft.title.trim()) {
      setToast({ type: "err", text: "Judul formulir wajib diisi." });
      return;
    }

    const questionCount = draft.fields.filter(
      (f) => f.type !== "section_header"
    ).length;
    if (targetStatus === "published" && questionCount === 0) {
      setToast({
        type: "err",
        text: "Tambahkan minimal 1 pertanyaan sebelum mempublikasikan formulir.",
      });
      return;
    }

    for (const f of draft.fields) {
      if (!f.label.trim()) {
        setToast({
          type: "err",
          text: "Setiap pertanyaan harus memiliki judul/label yang tidak kosong.",
        });
        return;
      }
      if (isOptionFieldType(f.type)) {
        const opts = f.options ?? [];
        if (opts.length === 0 || opts.some((o) => !o.label.trim())) {
          setToast({
            type: "err",
            text: `Semua pilihan jawaban pada "${f.label}" tidak boleh kosong.`,
          });
          return;
        }
      }
    }

    setSaving(true);
    try {
      const payload = {
        ...(editingForm ? { id: editingForm.id } : {}),
        ...draft,
        status: targetStatus,
        isActive: targetStatus !== "draft",
        acceptingResponses: targetStatus === "published",
      };

      const res = await fetch("/api/admin/forms", {
        method: editingForm ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "err", text: json.error ?? "Gagal menyimpan formulir." });
        return;
      }

      const saved = json.data as FormItem;
      setForms((prev) =>
        editingForm
          ? prev.map((f) => (f.id === saved.id ? saved : f))
          : [saved, ...prev]
      );
      setToast({
        type: "ok",
        text: editingForm
          ? `Formulir "${saved.title}" berhasil diperbarui.`
          : targetStatus === "published"
            ? `Formulir "${saved.title}" dipublikasikan dengan kode ${saved.code || saved.slug}.`
            : `Formulir "${saved.title}" disimpan sebagai draf.`,
      });
      setModalMode(null);
      router.refresh();
    } catch {
      setToast({ type: "err", text: "Terjadi kesalahan jaringan saat menyimpan." });
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusTransition(form: FormItem, nextStatus: FormStatus) {
    setStatusUpdatingId(form.id);
    try {
      const res = await fetch("/api/admin/forms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: form.id, status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({
          type: "err",
          text: json.error ?? "Gagal mengubah status formulir.",
        });
        return;
      }
      const updated = json.data as FormItem;
      setForms((prev) => prev.map((f) => (f.id === form.id ? updated : f)));
      const msg =
        nextStatus === "published"
          ? `Formulir "${updated.title}" dipublikasikan (Kode: ${updated.code || updated.slug}).`
          : nextStatus === "closed"
            ? `Formulir "${updated.title}" ditutup.`
            : `Formulir "${updated.title}" diubah menjadi draf.`;
      setToast({ type: "ok", text: msg });
      router.refresh();
    } catch {
      setToast({ type: "err", text: "Gagal mengubah status formulir." });
    } finally {
      setStatusUpdatingId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/forms?id=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setToast({ type: "err", text: j.error ?? "Gagal menghapus formulir." });
        return;
      }
      setForms((prev) => prev.filter((f) => f.id !== deleteTarget.id));
      setCounts((prev) => {
        const next = { ...prev };
        delete next[deleteTarget.id];
        return next;
      });
      setToast({
        type: "ok",
        text: `Formulir "${deleteTarget.title}" berhasil dihapus.`,
      });
      setDeleteTarget(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  const FormEditor = (
    <div className="space-y-5">
      {/* Info Formulir */}
      <div className="space-y-3 rounded-2xl bg-[#F1F5FB] p-4 border border-[#0B4FA3]/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Informasi Dasar Formulir
          </h3>
          {editingForm?.code && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#0B4FA3]/20 px-3 py-1 font-mono text-[11px] font-bold text-[#0A1F4D]">
              Kode Unik: {editingForm.code}
            </span>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
            Judul Formulir <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={draft.title}
            onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
            placeholder="cth. Formulir Pendaftaran Workshop GenBI PNL 2026"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
            Deskripsi Formulir
          </label>
          <textarea
            value={draft.description}
            onChange={(e) =>
              setDraft((d) => ({ ...d, description: e.target.value }))
            }
            rows={3}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 resize-y"
            placeholder="Jelaskan tujuan formulir, syarat peserta, atau petunjuk singkat..."
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
            Pesan Konfirmasi (setelah responden mengirim)
          </label>
          <input
            type="text"
            value={draft.confirmationMessage}
            onChange={(e) =>
              setDraft((d) => ({ ...d, confirmationMessage: e.target.value }))
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
          />
        </div>
      </div>

      {/* Status & Pengaturan */}
      <div className="rounded-2xl bg-[#F1F5FB] p-4 border border-[#0B4FA3]/10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Status &amp; Pengaturan
          </h3>
          <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200 gap-1">
            {(
              [
                { value: "draft", label: "Draf" },
                { value: "published", label: "Dipublikasikan" },
                { value: "closed", label: "Ditutup" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setDraft((d) => ({ ...d, status: opt.value }))}
                className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors ${
                  draft.status === opt.value
                    ? opt.value === "published"
                      ? "bg-emerald-600 text-white"
                      : opt.value === "closed"
                        ? "bg-amber-600 text-white"
                        : "bg-[#0A1F4D] text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <label className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.limitOneResponsePerUser}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  limitOneResponsePerUser: e.target.checked,
                }))
              }
              className="rounded accent-[#0B4FA3]"
            />
            Batasi 1 respons / pengguna
          </label>
          <label className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.showProgressBar}
              onChange={(e) =>
                setDraft((d) => ({ ...d, showProgressBar: e.target.checked }))
              }
              className="rounded accent-[#0B4FA3]"
            />
            Tampilkan Progress Bar
          </label>
          <label className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.shuffleQuestions}
              onChange={(e) =>
                setDraft((d) => ({ ...d, shuffleQuestions: e.target.checked }))
              }
              className="rounded accent-[#0B4FA3]"
            />
            Acak urutan pertanyaan
          </label>
        </div>

        {/* Batas Waktu & Kuota */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#0A1F4D] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enableDeadline}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, enableDeadline: e.target.checked }))
                }
                className="rounded accent-[#0B4FA3]"
              />
              Aktifkan Batas Waktu Pengisian
            </label>
            {draft.enableDeadline && (
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">
                  Tanggal &amp; Jam Penutupan (WIB / 24 Jam)
                </label>
                <DateTimeWibField
                  value={draft.closeAt}
                  defaultTime="23:59"
                  onChange={(nextIso) => setDraft((d) => ({ ...d, closeAt: nextIso }))}
                />
              </div>
            )}
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#0A1F4D] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enableResponseLimit}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, enableResponseLimit: e.target.checked }))
                }
                className="rounded accent-[#0B4FA3]"
              />
              Aktifkan Batas Jumlah Responden
            </label>
            {draft.enableResponseLimit && (
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">
                  Maksimal Responden
                </label>
                <input
                  type="number"
                  min={1}
                  value={draft.maxResponses}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      maxResponses: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-[#3B82F6]"
                />
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#0A1F4D] mb-1">
              Mode Pengumpulan Email Responden
            </label>
            <select
              value={draft.emailCollectionMode}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  emailCollectionMode: e.target.value as EmailCollectionMode,
                }))
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#3B82F6]"
            >
              <option value="none">Opsional (Tidak Mewajibkan Email)</option>
              <option value="input">Wajib Mengisi Email (Tervalidasi Format)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#0A1F4D] mb-1">
              Pesan Saat Formulir Ditutup
            </label>
            <input
              type="text"
              value={draft.closedMessage}
              onChange={(e) =>
                setDraft((d) => ({ ...d, closedMessage: e.target.value }))
              }
              placeholder="Formulir ini sudah ditutup dan tidak lagi menerima jawaban."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#3B82F6]"
            />
          </div>
        </div>
      </div>

      {/* Add Question Palette */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          Tambah Pertanyaan
        </h3>
        <div className="flex flex-wrap gap-2">
          {FIELD_TYPE_META.map((item) => {
            const Icon = fieldTypeIcon(item.type);
            return (
              <button
                key={item.type}
                type="button"
                title={item.description}
                onClick={() => addField(item.type)}
                className="flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:border-[#0B4FA3]/30 transition-colors cursor-pointer"
              >
                <Icon className="h-3.5 w-3.5 text-[#0B4FA3]" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Questions List */}
      {draft.fields.length > 0 ? (
        <div className="space-y-3">
          {draft.fields.map((field, idx) => {
            const hasOptions = isOptionFieldType(field.type);
            const isSection = field.type === "section_header";
            return (
              <div
                key={field.id}
                className={`rounded-2xl border p-4 space-y-3 ${
                  isSection
                    ? "border-[#0B4FA3]/30 bg-[#F1F5FB]/60"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start gap-2">
                  <span className="mt-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#F1F5FB] text-[11px] font-bold text-[#0B4FA3]">
                    {idx + 1}
                  </span>

                  <div className="flex-1 space-y-2.5 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <select
                        value={field.type}
                        onChange={(e) =>
                          changeFieldType(field.id, e.target.value as FormFieldType)
                        }
                        aria-label="Jenis pertanyaan"
                        className="rounded-xl border border-slate-200 bg-[#F1F5FB] px-2.5 py-1.5 text-xs font-bold text-[#0B4FA3] outline-none focus:border-[#3B82F6] shrink-0"
                      >
                        {FIELD_TYPE_META.map((opt) => (
                          <option key={opt.type} value={opt.type}>
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) =>
                          updateField(field.id, { label: e.target.value })
                        }
                        className="flex-1 min-w-0 rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-semibold outline-none focus:border-[#3B82F6]"
                        placeholder={
                          isSection ? "Judul bagian..." : "Tulis pertanyaan..."
                        }
                      />

                      {!isSection && (
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={field.required}
                            onChange={(e) =>
                              updateField(field.id, { required: e.target.checked })
                            }
                            className="rounded accent-[#0B4FA3]"
                          />
                          Wajib
                        </label>
                      )}
                    </div>

                    <input
                      type="text"
                      value={field.description ?? ""}
                      onChange={(e) =>
                        updateField(field.id, { description: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-100 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-[#3B82F6]"
                      placeholder="Petunjuk pengisian atau deskripsi (opsional)..."
                    />

                    {hasOptions && (
                      <div className="space-y-1.5 pl-1">
                        <p className="text-[11px] font-bold text-slate-500">
                          Pilihan Jawaban:
                        </p>
                        {(field.options ?? []).map((opt, optIdx) => (
                          <div key={opt.id} className="flex items-center gap-2">
                            <span className="text-[11px] font-semibold text-slate-400 w-4 text-right shrink-0">
                              {optIdx + 1}.
                            </span>
                            <input
                              type="text"
                              value={opt.label}
                              onChange={(e) =>
                                updateOption(field.id, opt.id, e.target.value)
                              }
                              placeholder={`Pilihan ${optIdx + 1}`}
                              className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[#3B82F6]"
                            />
                            <button
                              type="button"
                              disabled={(field.options?.length ?? 0) <= 1}
                              onClick={() => removeOption(field.id, opt.id)}
                              title="Hapus pilihan"
                              className="shrink-0 rounded-lg p-1 text-slate-400 hover:text-rose-500 disabled:opacity-25"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => addOption(field.id)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#0B4FA3] hover:underline pt-1"
                        >
                          <Plus className="h-3 w-3" />
                          Tambah Pilihan
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      title="Naikkan urutan"
                      onClick={() => moveField(field.id, -1)}
                      className="rounded-lg p-1 text-slate-400 hover:text-[#0B4FA3] disabled:opacity-30"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === draft.fields.length - 1}
                      title="Turunkan urutan"
                      onClick={() => moveField(field.id, 1)}
                      className="rounded-lg p-1 text-slate-400 hover:text-[#0B4FA3] disabled:opacity-30"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Duplikasikan pertanyaan"
                      onClick={() => duplicateField(field)}
                      className="rounded-lg p-1 text-slate-400 hover:text-[#0B4FA3]"
                    >
                      <CopyPlus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Hapus pertanyaan"
                      onClick={() => removeField(field.id)}
                      className="rounded-lg p-1 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 py-10 text-center text-sm text-slate-400">
          <ClipboardList className="h-8 w-8 mx-auto mb-2 text-slate-300" />
          Belum ada pertanyaan. Klik salah satu jenis pertanyaan di atas untuk memulai.
        </div>
      )}

      {/* Save Buttons */}
      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
        <button
          type="button"
          onClick={() => setModalMode(null)}
          className="rounded-full border border-slate-200 px-5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
        >
          Batal
        </button>

        {draft.status === "draft" ? (
          <>
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveFormWithStatus("draft")}
              className="rounded-full border border-[#0B4FA3]/30 bg-white px-5 py-2 text-xs font-bold text-[#0B4FA3] hover:bg-[#F1F5FB] disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan sebagai Draf"}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveFormWithStatus("published")}
              className="rounded-full btn-genbi-glow px-6 py-2 text-xs font-bold text-white disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan & Publikasikan"}
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveFormWithStatus(draft.status)}
            className="rounded-full btn-genbi-glow px-6 py-2 text-xs font-bold text-white disabled:opacity-60"
          >
            {saving
              ? "Menyimpan..."
              : editingForm
                ? "Simpan Perubahan"
                : "Buat & Publikasikan"}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {toast && <ActionToast notice={toast} onClose={closeToast} />}

      {migrationMissing && (
        <div className="rounded-3xl border border-amber-300 bg-amber-50 p-5 text-amber-900 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm">
            <p className="font-bold">
              Tabel Database Formulir di Supabase Belum Dijalankan
            </p>
            <p className="text-amber-800 leading-relaxed">
              Website terhubung ke Supabase, namun tabel{" "}
              <code className="font-mono bg-white/80 px-1.5 py-0.5 rounded">
                public.forms
              </code>{" "}
              dan{" "}
              <code className="font-mono bg-white/80 px-1.5 py-0.5 rounded">
                public.form_responses
              </code>{" "}
              belum tersedia. Jalankan skrip migrasi{" "}
              <code className="font-mono bg-white/80 px-1.5 py-0.5 rounded">
                supabase/migrations/20261201_forms_system.sql
              </code>{" "}
              di SQL Editor Supabase agar seluruh data formulir tersimpan permanen.
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <p className="text-sm text-slate-600">
          Kelola formulir mandiri GenBI PNL: buat draf, publikasikan dengan kode unik,
          analisis grafik respons, dan ekspor ke Excel (.xlsx).
        </p>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/form"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#0B4FA3]/25 bg-white px-4 py-2 text-xs font-bold text-[#0B4FA3] hover:bg-[#F1F5FB] transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Halaman Publik /form
          </Link>
          <button
            type="button"
            disabled={migrationMissing}
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-2 rounded-full btn-genbi-glow px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Buat Formulir Baru
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white p-3.5 border border-slate-200/80 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "all", label: "Semua" },
              { key: "open", label: "Aktif" },
              { key: "draft", label: "Draf" },
              { key: "closed", label: "Ditutup" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                statusFilter === tab.key
                  ? "bg-[#0B4FA3] text-white"
                  : "bg-[#F1F5FB] text-slate-600 hover:bg-blue-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul atau kode..."
            className="w-full rounded-full border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs outline-none focus:border-[#3B82F6] focus:bg-white"
          />
        </div>
      </div>

      {/* Forms Grid */}
      {filteredForms.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white/60 py-16 px-4 text-center">
          <ClipboardList className="h-12 w-12 mx-auto mb-3 text-slate-300" />
          <p className="font-heading text-lg font-bold text-slate-500">
            {forms.length === 0
              ? "Belum ada formulir"
              : "Tidak ada formulir yang cocok dengan filter"}
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {forms.length === 0
              ? "Klik 'Buat Formulir Baru' di atas untuk membuat formulir pertama Anda."
              : "Ubah filter status atau kata kunci pencarian."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredForms.map((form) => {
            const count = counts[form.id] ?? 0;
            const statusInfo = getDisplayFormStatus(form, count);
            const code = getFormPublicCode(form);
            const questionCount = form.fields.filter(
              (f) => f.type !== "section_header"
            ).length;
            const isUpdating = statusUpdatingId === form.id;

            return (
              <div
                key={form.id}
                className="rounded-3xl bg-white border border-slate-200/80 shadow-sm p-5 sm:p-6 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusInfo.badgeClass}`}
                      >
                        {statusInfo.kind === "open" && (
                          <CheckCircle2 className="h-3 w-3 shrink-0" />
                        )}
                        {statusInfo.kind === "draft" && (
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                        )}
                        {["closed_manual", "deadline_passed", "limit_reached"].includes(
                          statusInfo.kind
                        ) && <Lock className="h-3 w-3 shrink-0" />}
                        {statusInfo.label}
                      </span>
                      <h3 className="font-heading text-base sm:text-lg font-bold text-[#0A1F4D] leading-snug">
                        {form.title}
                      </h3>
                      {form.description && (
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                          {form.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        title="Edit Formulir"
                        onClick={() => openEdit(form)}
                        className="rounded-xl p-2 text-slate-400 hover:bg-[#F1F5FB] hover:text-[#0B4FA3]"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        title="Hapus Formulir"
                        onClick={() => setDeleteTarget(form)}
                        className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Meta Badges */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="rounded-full bg-[#F1F5FB] px-2.5 py-1 text-[11px] font-bold text-[#0B4FA3]">
                      {questionCount} Pertanyaan
                    </span>
                    <Link
                      href={`/admin/forms/${form.id}/responses`}
                      className="rounded-full bg-slate-100 hover:bg-blue-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:text-[#0B4FA3] transition-colors"
                    >
                      {form.enableResponseLimit && form.maxResponses
                        ? `${count}/${form.maxResponses} Respons`
                        : `${count} Respons`}
                    </Link>
                    {form.enableDeadline && form.closeAt && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200/70 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                        <CalendarClock className="h-3 w-3 shrink-0" />
                        {formatDateTimeId(form.closeAt)} WIB
                      </span>
                    )}
                    {form.limitOneResponsePerUser && (
                      <span className="rounded-full bg-purple-50 border border-purple-200 px-2.5 py-1 text-[11px] font-semibold text-purple-700">
                        1x / Pengguna
                      </span>
                    )}
                  </div>

                  {/* Unique Code & Link Box */}
                  {form.code ? (
                    <div className="rounded-2xl bg-[#F1F5FB]/80 border border-[#0B4FA3]/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Link Kode Unik
                        </p>
                        <p className="font-mono text-xs font-bold text-[#0B4FA3] truncate">
                          /form/{code}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void copyFormLink(form)}
                          className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-[#0A1F4D] hover:bg-blue-50 transition-colors cursor-pointer"
                        >
                          {copiedId === form.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              Tersalin
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3 text-[#0B4FA3]" />
                              Salin Link
                            </>
                          )}
                        </button>
                        {statusInfo.kind !== "draft" && (
                          <a
                            href={`/form/${code}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Buka halaman formulir"
                            className="inline-flex items-center justify-center rounded-full bg-white border border-slate-200 p-1.5 text-slate-600 hover:text-[#0B4FA3] hover:bg-blue-50"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-slate-50 border border-slate-200/70 px-3.5 py-2.5 text-[11px] text-slate-500">
                      Kode link unik (cth. <span className="font-mono font-bold">ABJ543NVDI</span>) akan dibuat otomatis saat formulir dipublikasikan.
                    </div>
                  )}
                </div>

                {/* Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {statusInfo.kind === "draft" ? (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => void handleStatusTransition(form, "published")}
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        {isUpdating ? "Memproses..." : "Publikasikan"}
                      </button>
                    ) : statusInfo.kind === "open" ? (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => void handleStatusTransition(form, "closed")}
                        className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3.5 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        {isUpdating ? "Memproses..." : "Tutup Formulir"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => void handleStatusTransition(form, "published")}
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <Unlock className="h-3.5 w-3.5" />
                        {isUpdating ? "Memproses..." : "Buka Kembali"}
                      </button>
                    )}
                  </div>

                  <Link
                    href={`/admin/forms/${form.id}/responses`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0B4FA3] px-4 py-1.5 text-[11px] font-bold text-white hover:bg-[#0A1F4D] transition-colors"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    Hasil &amp; Grafik ({count})
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      <AdminModal
        open={modalMode === "add" || modalMode === "edit"}
        title={
          modalMode === "edit"
            ? `Edit Formulir: ${editingForm?.title ?? ""}`
            : "Buat Formulir Baru"
        }
        subtitle={
          modalMode === "edit"
            ? "Kelola pertanyaan, pilihan jawaban, status publikasi, dan batasan pengisian."
            : "Rancang pertanyaan, atur pengaturan pengisian, dan publikasikan dengan kode unik."
        }
        onClose={() => setModalMode(null)}
        maxWidthClass="max-w-4xl"
      >
        {FormEditor}
      </AdminModal>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus Formulir"
        message={`Formulir "${deleteTarget?.title}" beserta seluruh data pertanyaan dan respons yang masuk akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Ya, Hapus Permanen"
        danger
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
