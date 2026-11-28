"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Download,
  Eye,
  FileSpreadsheet,
  GripVertical,
  List,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Table2,
  Trash2,
  Type,
  X,
} from "lucide-react";
import type {
  EmailCollectionMode,
  FormField,
  FormFieldType,
  FormItem,
  FormResponse,
} from "@/lib/types";
import { AdminModal, ActionToast, ConfirmDialog } from "@/components/admin/AdminDialog";

function fieldTypeLabel(type: FormFieldType): string {
  const map: Record<FormFieldType, string> = {
    short_text: "Jawaban Singkat",
    paragraph: "Paragraf",
    multiple_choice: "Pilihan Ganda",
    checkbox: "Kotak Centang",
    dropdown: "Dropdown",
    date: "Tanggal",
    time: "Waktu",
    file: "Upload File",
    section_header: "Judul Bagian",
  };
  return map[type] ?? type;
}

function fieldTypeIcon(type: FormFieldType) {
  if (type === "short_text") return Type;
  if (type === "paragraph") return MessageSquare;
  if (type === "multiple_choice") return List;
  if (type === "checkbox") return CheckSquare;
  if (type === "dropdown") return ChevronDown;
  if (type === "date") return Calendar;
  if (type === "time") return Calendar;
  if (type === "section_header") return SlidersHorizontal;
  return Type;
}

function newField(type: FormFieldType, sortOrder: number): FormField {
  return {
    id: `field-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    type,
    label: fieldTypeLabel(type),
    description: "",
    required: false,
    options: ["multiple_choice", "checkbox", "dropdown"].includes(type)
      ? [{ id: `opt-${Date.now()}`, label: "Pilihan 1" }]
      : undefined,
    sortOrder,
  };
}

function emptyForm(): Omit<FormItem, "id" | "createdAt" | "updatedAt"> {
  return {
    slug: "",
    title: "",
    description: "",
    fields: [],
    isActive: true,
    acceptingResponses: true,
    confirmationMessage: "Terima kasih! Respons Anda telah tercatat.",
    limitOneResponsePerUser: false,
    showProgressBar: false,
    shuffleQuestions: false,
    spreadsheetUrl: "",
    enableDeadline: false,
    closeAt: "",
    enableResponseLimit: false,
    maxResponses: 100,
    closedMessage: "Formulir ini sudah ditutup dan tidak lagi menerima jawaban.",
    emailCollectionMode: "none" as EmailCollectionMode,
    allowResponseCopy: false,
    autoSendResponseCopy: false,
  };
}

type ModalMode = "add" | "edit" | "settings" | null;

export function FormsManager({
  initialForms,
  responseCounts = {},
}: {
  initialForms: FormItem[];
  responseCounts?: Record<string, number>;
}) {
  const router = useRouter();
  const [forms, setForms] = useState<FormItem[]>(initialForms);
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [editingForm, setEditingForm] = useState<FormItem | null>(null);
  const [draft, setDraft] = useState(emptyForm());
  const [deleteTarget, setDeleteTarget] = useState<FormItem | null>(null);
  const [responsesForm, setResponsesForm] = useState<FormItem | null>(null);
  const [responsesList, setResponsesList] = useState<FormResponse[]>([]);
  const [loadingResponses, setLoadingResponses] = useState(false);
  const [syncingSheets, setSyncingSheets] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  async function openResponses(form: FormItem) {
    setResponsesForm(form);
    setLoadingResponses(true);
    try {
      const res = await fetch(`/api/admin/forms/responses?formId=${encodeURIComponent(form.id)}`);
      const json = await res.json();
      setResponsesList(Array.isArray(json.data) ? (json.data as FormResponse[]) : []);
    } catch {
      setToast({ type: "err", text: "Gagal memuat daftar respons." });
    } finally {
      setLoadingResponses(false);
    }
  }

  async function syncToGoogleSheets(form: FormItem) {
    setSyncingSheets(true);
    try {
      const res = await fetch("/api/admin/forms/sync-sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formId: form.id }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "err", text: json.error || "Gagal sinkronisasi ke Google Sheets." });
        return;
      }
      setToast({ type: "ok", text: json.message || "Berhasil disinkronkan ke Google Sheets." });
    } finally {
      setSyncingSheets(false);
    }
  }

  function exportResponsesCsv(form: FormItem, list: FormResponse[]) {
    const questions = form.fields.filter((f) => f.type !== "section_header");
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const header = ["Waktu", "Nama", "Email", ...questions.map((q) => q.label)].map(esc).join(",");
    const rows = list.map((r) =>
      [
        r.submittedAt,
        r.submitterName ?? "",
        r.submitterEmail ?? "",
        ...questions.map((q) => {
          const val = r.answers[q.id];
          if (Array.isArray(val)) {
            return val.map((id) => q.options?.find((o) => o.id === id)?.label ?? id).join("; ");
          }
          if (q.options && typeof val === "string") {
            return q.options.find((o) => o.id === val)?.label ?? val;
          }
          return String(val ?? "");
        }),
      ]
        .map(esc)
        .join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `respons-${form.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function openAdd() {
    setDraft(emptyForm());
    setEditingForm(null);
    setModalMode("add");
  }

  function openEdit(form: FormItem) {
    setEditingForm(form);
    setDraft({
      slug: form.slug,
      title: form.title,
      description: form.description ?? "",
      fields: structuredClone(form.fields),
      isActive: form.isActive,
      acceptingResponses: form.acceptingResponses,
      confirmationMessage: form.confirmationMessage,
      limitOneResponsePerUser: form.limitOneResponsePerUser,
      showProgressBar: form.showProgressBar,
      shuffleQuestions: form.shuffleQuestions,
      spreadsheetUrl: form.spreadsheetUrl ?? "",
      enableDeadline: form.enableDeadline ?? false,
      closeAt: form.closeAt ?? "",
      enableResponseLimit: form.enableResponseLimit ?? false,
      maxResponses: form.maxResponses ?? 100,
      closedMessage:
        form.closedMessage ??
        "Formulir ini sudah ditutup dan tidak lagi menerima jawaban.",
      emailCollectionMode: form.emailCollectionMode ?? "none",
      allowResponseCopy: form.allowResponseCopy ?? false,
      autoSendResponseCopy: form.autoSendResponseCopy ?? false,
    });
    setModalMode("edit");
  }

  function addField(type: FormFieldType) {
    const field = newField(type, draft.fields.length);
    setDraft((d) => ({ ...d, fields: [...d.fields, field] }));
  }

  function removeField(fieldId: string) {
    setDraft((d) => ({ ...d, fields: d.fields.filter((f) => f.id !== fieldId) }));
  }

  function updateField(fieldId: string, updates: Partial<FormField>) {
    setDraft((d) => ({
      ...d,
      fields: d.fields.map((f) => (f.id === fieldId ? { ...f, ...updates } : f)),
    }));
  }

  function moveField(fieldId: string, dir: -1 | 1) {
    setDraft((d) => {
      const idx = d.fields.findIndex((f) => f.id === fieldId);
      if (idx === -1) return d;
      const next = idx + dir;
      if (next < 0 || next >= d.fields.length) return d;
      const arr = [...d.fields];
      [arr[idx], arr[next]] = [arr[next], arr[idx]];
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
                { id: `opt-${Date.now()}`, label: `Pilihan ${(f.options?.length ?? 0) + 1}` },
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
          ? { ...f, options: (f.options ?? []).map((o) => (o.id === optId ? { ...o, label } : o)) }
          : f
      ),
    }));
  }

  function removeOption(fieldId: string, optId: string) {
    setDraft((d) => ({
      ...d,
      fields: d.fields.map((f) =>
        f.id === fieldId
          ? { ...f, options: (f.options ?? []).filter((o) => o.id !== optId) }
          : f
      ),
    }));
  }

  async function handleSave() {
    if (!draft.title.trim()) {
      setToast({ type: "err", text: "Judul formulir wajib diisi." });
      return;
    }
    setSaving(true);
    try {
      const payload = editingForm ? { id: editingForm.id, ...draft } : draft;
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
          : [...prev, saved]
      );
      setToast({
        type: "ok",
        text: editingForm ? `Formulir "${saved.title}" berhasil diperbarui.` : `Formulir "${saved.title}" berhasil dibuat.`,
      });
      setModalMode(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/forms?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setToast({ type: "err", text: j.error ?? "Gagal menghapus formulir." });
        return;
      }
      setForms((prev) => prev.filter((f) => f.id !== deleteTarget.id));
      setToast({ type: "ok", text: `Formulir "${deleteTarget.title}" berhasil dihapus.` });
      setDeleteTarget(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  async function toggleActive(form: FormItem) {
    const res = await fetch("/api/admin/forms", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: form.id, isActive: !form.isActive }),
    });
    if (res.ok) {
      const j = await res.json();
      setForms((prev) => prev.map((f) => (f.id === form.id ? (j.data as FormItem) : f)));
    }
  }

  const FIELD_TYPES: FormFieldType[] = [
    "short_text", "paragraph", "multiple_choice", "checkbox",
    "dropdown", "date", "time", "section_header",
  ];

  const FormEditor = (
    <div className="space-y-5">
      {/* Toast */}
      {toast && <ActionToast notice={toast} onClose={closeToast} />}

      {/* Form Meta */}
      <div className="space-y-3 rounded-2xl bg-[#F1F5FB] p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Info Formulir</h3>
        <div>
          <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
            Judul Formulir <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={draft.title}
            onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
            placeholder="cth. Formulir Pendaftaran Anggota Baru"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#0A1F4D] mb-1">Deskripsi</label>
          <textarea
            value={draft.description}
            onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
            rows={2}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 resize-none"
            placeholder="Deskripsi singkat formulir ini..."
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
            Pesan Konfirmasi (setelah kirim)
          </label>
          <input
            type="text"
            value={draft.confirmationMessage}
            onChange={(e) => setDraft((d) => ({ ...d, confirmationMessage: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
          />
        </div>
      </div>

      {/* Settings */}
      <div className="rounded-2xl bg-[#F1F5FB] p-4 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Pengaturan</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.isActive}
              onChange={(e) => setDraft((d) => ({ ...d, isActive: e.target.checked }))}
              className="rounded"
            />
            Publikasikan Formulir (Aktif)
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.acceptingResponses}
              onChange={(e) => setDraft((d) => ({ ...d, acceptingResponses: e.target.checked }))}
              className="rounded"
            />
            Terima Respons
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.showProgressBar}
              onChange={(e) => setDraft((d) => ({ ...d, showProgressBar: e.target.checked }))}
              className="rounded"
            />
            Tampilkan Progress Bar
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.shuffleQuestions}
              onChange={(e) => setDraft((d) => ({ ...d, shuffleQuestions: e.target.checked }))}
              className="rounded"
            />
            Acak Pertanyaan
          </label>
        </div>

        {/* Batas Waktu & Batas Responden */}
        <div className="border-t border-slate-200/80 pt-3 space-y-3">
          <h4 className="text-xs font-bold text-[#0A1F4D]">Batas Penerimaan Respons</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#0A1F4D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(draft.enableDeadline)}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, enableDeadline: e.target.checked }))
                  }
                  className="rounded"
                />
                Aktifkan Batas Waktu Penutupan
              </label>
              {draft.enableDeadline && (
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Tanggal &amp; Jam Penutupan
                  </label>
                  <input
                    type="datetime-local"
                    value={draft.closeAt ? draft.closeAt.slice(0, 16) : ""}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        closeAt: e.target.value
                          ? new Date(e.target.value).toISOString()
                          : "",
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-[#3B82F6]"
                  />
                </div>
              )}
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#0A1F4D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(draft.enableResponseLimit)}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, enableResponseLimit: e.target.checked }))
                  }
                  className="rounded"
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
                    value={draft.maxResponses ?? 100}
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
          <div>
            <label className="block text-[11px] font-bold text-[#0A1F4D] mb-1">
              Pesan Saat Formulir Ditutup
            </label>
            <input
              type="text"
              value={draft.closedMessage ?? ""}
              onChange={(e) => setDraft((d) => ({ ...d, closedMessage: e.target.value }))}
              placeholder="Formulir ini sudah ditutup dan tidak lagi menerima jawaban."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#3B82F6]"
            />
          </div>
        </div>

        {/* Pengumpulan Email & Salinan Jawaban */}
        <div className="border-t border-slate-200/80 pt-3 space-y-3">
          <h4 className="text-xs font-bold text-[#0A1F4D]">Pengumpulan Email &amp; Salinan Jawaban</h4>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Mode Pengumpulan Email
            </label>
            <select
              value={draft.emailCollectionMode ?? "none"}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  emailCollectionMode: e.target.value as EmailCollectionMode,
                }))
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#3B82F6]"
            >
              <option value="none">Tidak Mengumpulkan Email</option>
              <option value="input">Email Diisi oleh Responden (Wajib &amp; Tervalidasi Format)</option>
              <option value="google_verified">Email Terverifikasi melalui Akun Google (OAuth)</option>
            </select>
          </div>
          {(draft.emailCollectionMode ?? "none") !== "none" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(draft.allowResponseCopy)}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, allowResponseCopy: e.target.checked }))
                  }
                  className="rounded"
                />
                Izinkan responden meminta salinan jawaban
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(draft.autoSendResponseCopy)}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, autoSendResponseCopy: e.target.checked }))
                  }
                  className="rounded"
                />
                Kirim salinan jawaban otomatis ke email
              </label>
            </div>
          )}
        </div>
        <div>
          <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
            URL Google Sheets (opsional)
          </label>
          <p className="text-[11px] text-slate-400 mb-1">
            Tempel URL spreadsheet Google Sheets agar respons otomatis tersimpan. Pastikan sheet sudah dishare (can edit).
          </p>
          <input
            type="url"
            value={draft.spreadsheetUrl ?? ""}
            onChange={(e) => setDraft((d) => ({ ...d, spreadsheetUrl: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
            placeholder="https://docs.google.com/spreadsheets/d/..."
          />
          <p className="text-[11px] text-slate-400 mt-1">
            ⚠ Integrasi Google Sheets memerlukan konfigurasi Google API OAuth di environment. Hubungi developer untuk setup lengkap.
          </p>
        </div>
      </div>

      {/* Add Field Buttons */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Tambah Pertanyaan</h3>
        <div className="flex flex-wrap gap-2">
          {FIELD_TYPES.map((ft) => {
            const Icon = fieldTypeIcon(ft);
            return (
              <button
                key={ft}
                type="button"
                onClick={() => addField(ft)}
                className="flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:border-[#0B4FA3]/30 transition-colors"
              >
                <Icon className="h-3.5 w-3.5 text-[#0B4FA3]" />
                {fieldTypeLabel(ft)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Fields List */}
      {draft.fields.length > 0 ? (
        <div className="space-y-3">
          {draft.fields.map((field, idx) => {
            const Icon = fieldTypeIcon(field.type);
            const hasOptions = ["multiple_choice", "checkbox", "dropdown"].includes(field.type);
            return (
              <div key={field.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-start gap-2">
                  <GripVertical className="h-4 w-4 text-slate-300 mt-1 shrink-0" />
                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="flex items-center gap-1 rounded-full bg-[#F1F5FB] px-2.5 py-0.5 text-[11px] font-bold text-[#0B4FA3]">
                        <Icon className="h-3 w-3" /> {fieldTypeLabel(field.type)}
                      </span>
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) => updateField(field.id, { label: e.target.value })}
                        className="flex-1 min-w-[140px] rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-semibold outline-none focus:border-[#3B82F6]"
                        placeholder="Label pertanyaan..."
                      />
                      <label className="flex items-center gap-1 text-xs text-slate-600 cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={field.required}
                          onChange={(e) => updateField(field.id, { required: e.target.checked })}
                          className="rounded"
                        />
                        Wajib
                      </label>
                    </div>
                    <input
                      type="text"
                      value={field.description ?? ""}
                      onChange={(e) => updateField(field.id, { description: e.target.value })}
                      className="w-full rounded-xl border border-slate-100 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-[#3B82F6]"
                      placeholder="Deskripsi / petunjuk pengisian (opsional)..."
                    />

                    {hasOptions && (
                      <div className="space-y-1.5">
                        {(field.options ?? []).map((opt) => (
                          <div key={opt.id} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={opt.label}
                              onChange={(e) => updateOption(field.id, opt.id, e.target.value)}
                              className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[#3B82F6]"
                            />
                            <button
                              type="button"
                              onClick={() => removeOption(field.id, opt.id)}
                              className="shrink-0 rounded-lg p-1 text-slate-400 hover:text-rose-500"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => addOption(field.id)}
                          className="text-xs font-semibold text-[#0B4FA3] hover:underline"
                        >
                          + Tambah Pilihan
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveField(field.id, -1)}
                      className="rounded-lg p-1 text-slate-400 hover:text-[#0B4FA3] disabled:opacity-30"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === draft.fields.length - 1}
                      onClick={() => moveField(field.id, 1)}
                      className="rounded-lg p-1 text-slate-400 hover:text-[#0B4FA3] disabled:opacity-30"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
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
          Belum ada pertanyaan. Tambahkan pertanyaan di atas.
        </div>
      )}

      {/* Save */}
      <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={() => setModalMode(null)}
          className="rounded-full border border-slate-200 px-5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
        >
          Batal
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="rounded-full btn-genbi-glow px-6 py-2 text-xs font-bold text-white disabled:opacity-60"
        >
          {saving ? "Menyimpan..." : editingForm ? "Simpan Perubahan" : "Buat Formulir"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {toast && <ActionToast notice={toast} onClose={closeToast} />}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">
            Buat dan kelola formulir online yang dapat diisi oleh pengunjung website.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-full btn-genbi-glow px-5 py-2.5 text-xs font-bold text-white shrink-0"
        >
          <Plus className="h-4 w-4" />
          Buat Formulir Baru
        </button>
      </div>

      {/* Forms List */}
      {forms.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 py-16 px-4 text-center">
          <ClipboardList className="h-12 w-12 mx-auto mb-3 text-slate-300" />
          <p className="font-heading text-lg font-bold text-slate-500">Belum ada formulir</p>
          <p className="mt-1 text-sm text-slate-400">
            Gunakan tombol &ldquo;Buat Formulir Baru&rdquo; di atas untuk membuat formulir pertama Anda.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
          {forms.map((form) => (
            <div
              key={form.id}
              className="rounded-3xl bg-white border border-slate-200/80 shadow-sm p-5 space-y-3 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-heading font-bold text-[#0A1F4D] truncate">{form.title}</h3>
                  {form.description && (
                    <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">{form.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    title="Pratinjau"
                    onClick={() => window.open(`/form/${form.slug}`, "_blank")}
                    className="rounded-xl p-2 text-slate-400 hover:bg-[#F1F5FB] hover:text-[#0B4FA3]"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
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

              <div className="flex items-center gap-2 flex-wrap">
                <span className="rounded-full bg-[#F1F5FB] px-2.5 py-1 text-[11px] font-bold text-[#0B4FA3]">
                  {form.fields.length} pertanyaan
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                  {form.enableResponseLimit && form.maxResponses
                    ? `${responseCounts[form.id] ?? 0}/${form.maxResponses} respons`
                    : `${responseCounts[form.id] ?? 0} respons`}
                </span>
                <button
                  type="button"
                  onClick={() => void toggleActive(form)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold border transition-colors ${
                    form.isActive
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-slate-100 text-slate-500 border-slate-200"
                  }`}
                >
                  {form.isActive ? "● Dipublikasikan" : "○ Draf"}
                </button>
                {!form.acceptingResponses && (
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 border border-amber-200">
                    Ditutup
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 flex-wrap">
                <span className="text-[11px] text-slate-400 truncate">
                  /form/{form.slug}
                </span>
                <button
                  type="button"
                  onClick={() => void openResponses(form)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FB] px-3 py-1 text-[11px] font-bold text-[#0B4FA3] hover:bg-blue-100"
                >
                  <Table2 className="h-3.5 w-3.5" />
                  Lihat Respons
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <AdminModal
        open={modalMode === "add" || modalMode === "edit"}
        title={modalMode === "edit" ? `Edit: ${editingForm?.title ?? ""}` : "Buat Formulir Baru"}
        subtitle={
          modalMode === "edit"
            ? "Ubah pertanyaan, pengaturan, dan koneksi spreadsheet."
            : "Tambahkan judul, deskripsi, dan pertanyaan formulir."
        }
        onClose={() => setModalMode(null)}
        maxWidthClass="max-w-3xl"
      >
        {FormEditor}
      </AdminModal>

      {/* Responses Modal */}
      <AdminModal
        open={Boolean(responsesForm)}
        title={`Respons: ${responsesForm?.title ?? ""}`}
        subtitle="Kelola jawaban yang masuk, ekspor CSV, atau sinkronkan ke Google Sheets."
        onClose={() => setResponsesForm(null)}
        maxWidthClass="max-w-4xl"
      >
        {responsesForm && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0A1F4D]">
                Total Respons: {responsesList.length}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={responsesList.length === 0}
                  onClick={() => exportResponsesCsv(responsesForm, responsesList)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0A1F4D] hover:bg-slate-50 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Ekspor CSV
                </button>
                {responsesForm.spreadsheetUrl && (
                  <button
                    type="button"
                    disabled={syncingSheets}
                    onClick={() => void syncToGoogleSheets(responsesForm)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {syncingSheets ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                    )}
                    Sinkron ke Google Sheets
                  </button>
                )}
              </div>
            </div>

            {loadingResponses ? (
              <p className="py-8 text-center text-xs text-slate-500">Memuat respons...</p>
            ) : responsesList.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">
                Belum ada respons yang masuk untuk formulir ini.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F1F5FB] font-bold text-[#0A1F4D]">
                    <tr>
                      <th className="px-3 py-2.5">Waktu</th>
                      <th className="px-3 py-2.5">Pengirim</th>
                      {responsesForm.fields
                        .filter((f) => f.type !== "section_header")
                        .map((f) => (
                          <th key={f.id} className="px-3 py-2.5">
                            {f.label}
                          </th>
                        ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {responsesList.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2.5 whitespace-nowrap text-slate-500">
                          {new Date(r.submittedAt).toLocaleString("id-ID")}
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold text-[#0A1F4D]">
                            {r.submitterName || "Anonim"}
                          </p>
                          {r.submitterEmail && (
                            <p className="text-[11px] text-slate-400">{r.submitterEmail}</p>
                          )}
                        </td>
                        {responsesForm.fields
                          .filter((f) => f.type !== "section_header")
                          .map((f) => {
                            const val = r.answers[f.id];
                            const display = Array.isArray(val)
                              ? val
                                  .map((id) => f.options?.find((o) => o.id === id)?.label ?? id)
                                  .join(", ")
                              : f.options && typeof val === "string"
                                ? f.options.find((o) => o.id === val)?.label ?? val
                                : String(val ?? "-");
                            return (
                              <td key={f.id} className="px-3 py-2.5 text-slate-700">
                                {display}
                              </td>
                            );
                          })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </AdminModal>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus Formulir"
        message={`Formulir "${deleteTarget?.title}" beserta seluruh respons yang ada akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Ya, Hapus"
        danger
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

