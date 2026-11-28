"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clock,
  List,
  Lock,
  Mail,
  MessageSquare,
  ShieldCheck,
  SlidersHorizontal,
  Type,
  Upload,
} from "lucide-react";
import type { FormField, FormFieldType, FormItem } from "@/lib/types";
import type { FormAvailability } from "@/lib/cms/form-store";

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: FormField;
  value: string | string[];
  onChange: (val: string | string[]) => void;
}) {
  const strVal = typeof value === "string" ? value : "";
  const arrVal = Array.isArray(value) ? value : [];

  if (field.type === "section_header") {
    return (
      <div className="border-b border-[#0B4FA3]/30 pb-3 mb-1">
        <h3 className="font-heading text-lg font-bold text-[#0A1F4D]">{field.label}</h3>
        {field.description && <p className="text-sm text-slate-500 mt-0.5">{field.description}</p>}
      </div>
    );
  }

  if (field.type === "short_text") {
    return (
      <input
        type="text"
        value={strVal}
        onChange={(e) => onChange(e.target.value)}
        required={field.required}
        className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
        placeholder={field.description ?? "Jawaban Anda..."}
      />
    );
  }

  if (field.type === "paragraph") {
    return (
      <textarea
        value={strVal}
        onChange={(e) => onChange(e.target.value)}
        required={field.required}
        rows={4}
        className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 resize-y"
        placeholder={field.description ?? "Jawaban Anda..."}
      />
    );
  }

  if (field.type === "multiple_choice") {
    return (
      <div className="space-y-2">
        {(field.options ?? []).map((opt) => (
          <label key={opt.id} className="flex items-center gap-3 cursor-pointer group">
            <input
              type="radio"
              name={field.id}
              value={opt.id}
              checked={strVal === opt.id}
              onChange={() => onChange(opt.id)}
              className="accent-[#0B4FA3] h-4 w-4"
              required={field.required}
            />
            <span className="text-sm text-slate-700 group-hover:text-[#0A1F4D]">{opt.label}</span>
          </label>
        ))}
      </div>
    );
  }

  if (field.type === "checkbox") {
    return (
      <div className="space-y-2">
        {(field.options ?? []).map((opt) => (
          <label key={opt.id} className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              value={opt.id}
              checked={arrVal.includes(opt.id)}
              onChange={(e) => {
                if (e.target.checked) onChange([...arrVal, opt.id]);
                else onChange(arrVal.filter((v) => v !== opt.id));
              }}
              className="accent-[#0B4FA3] h-4 w-4 rounded"
            />
            <span className="text-sm text-slate-700 group-hover:text-[#0A1F4D]">{opt.label}</span>
          </label>
        ))}
      </div>
    );
  }

  if (field.type === "dropdown") {
    return (
      <select
        value={strVal}
        onChange={(e) => onChange(e.target.value)}
        required={field.required}
        className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 bg-white"
      >
        <option value="">-- Pilih jawaban --</option>
        {(field.options ?? []).map((opt) => (
          <option key={opt.id} value={opt.id}>{opt.label}</option>
        ))}
      </select>
    );
  }

  if (field.type === "date") {
    return (
      <input
        type="date"
        value={strVal}
        onChange={(e) => onChange(e.target.value)}
        required={field.required}
        className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
      />
    );
  }

  if (field.type === "time") {
    return (
      <input
        type="time"
        value={strVal}
        onChange={(e) => onChange(e.target.value)}
        required={field.required}
        className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
      />
    );
  }

  if (field.type === "file") {
    return (
      <div className="rounded-xl border-2 border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">
        <Upload className="h-6 w-6 mx-auto mb-1 text-slate-400" />
        Upload file (konfigurasi storage diperlukan)
      </div>
    );
  }

  return null;
}

function fieldTypeIcon(type: FormFieldType) {
  if (type === "short_text") return Type;
  if (type === "paragraph") return MessageSquare;
  if (type === "multiple_choice") return List;
  if (type === "checkbox") return CheckSquare;
  if (type === "dropdown") return ChevronDown;
  if (type === "date") return Calendar;
  if (type === "time") return Clock;
  if (type === "section_header") return SlidersHorizontal;
  return ChevronRight;
}

export function PublicFormView({
  form,
  availability,
  initialVerifiedGoogle = null,
  currentPath,
}: {
  form: FormItem;
  availability?: FormAvailability;
  initialVerifiedGoogle?: { email: string; name?: string } | null;
  currentPath?: string;
}) {
  const [answers, setAnswers] = useState<Record<string, string | string[]>>(() => {
    const init: Record<string, string | string[]> = {};
    for (const f of form.fields) {
      if (f.type === "checkbox") init[f.id] = [];
      else init[f.id] = "";
    }
    return init;
  });
  const [submitterName, setSubmitterName] = useState(initialVerifiedGoogle?.name ?? "");
  const [submitterEmail, setSubmitterEmail] = useState(initialVerifiedGoogle?.email ?? "");
  const [verifiedGoogle, setVerifiedGoogle] = useState(initialVerifiedGoogle);
  const [copyRequested, setCopyRequested] = useState(false);
  const [copySentNotice, setCopySentNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailMode = form.emailCollectionMode ?? "none";
  const isOpen = availability ? availability.open : form.acceptingResponses;
  const closedText =
    availability?.message ||
    form.closedMessage ||
    "Formulir ini saat ini tidak menerima respons.";

  const visibleFields = form.fields
    .filter((f) => f.type !== "section_header" || true)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const totalRequired = visibleFields.filter((f) => f.required && f.type !== "section_header").length;
  const answeredRequired = visibleFields
    .filter((f) => f.required && f.type !== "section_header")
    .filter((f) => {
      const v = answers[f.id];
      if (Array.isArray(v)) return v.length > 0;
      return String(v).trim() !== "";
    }).length;

  const progress = totalRequired > 0 ? Math.round((answeredRequired / totalRequired) * 100) : 100;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (emailMode === "input") {
      const em = submitterEmail.trim();
      if (!em || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
        setError("Alamat email yang valid wajib diisi.");
        return;
      }
    } else if (emailMode === "google_verified" && !verifiedGoogle?.email) {
      setError("Silakan verifikasi akun Google Anda terlebih dahulu sebelum mengirim formulir.");
      return;
    }

    // Validate required
    for (const f of visibleFields) {
      if (f.required && f.type !== "section_header") {
        const v = answers[f.id];
        const empty = Array.isArray(v) ? v.length === 0 : String(v).trim() === "";
        if (empty) {
          setError(`Pertanyaan "${f.label}" wajib diisi.`);
          return;
        }
      }
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/public/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formId: form.id,
          answers,
          submitterName: submitterName || undefined,
          submitterEmail: verifiedGoogle?.email || submitterEmail || undefined,
          copyRequested,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal mengirim formulir.");
        return;
      }
      setCopySentNotice(Boolean(json.copySent));
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleLogout() {
    await fetch("/api/public/forms/google-auth?action=logout", { method: "POST" });
    setVerifiedGoogle(null);
    setSubmitterEmail("");
  }

  if (!isOpen) {
    return (
      <div className="min-h-screen bg-[#F1F5FB] bg-tech-grid-light flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-xl border border-slate-200 space-y-3">
          <div className="mb-2 inline-flex h-16 w-16 items-center justify-center rounded-full bg-amber-50">
            <Lock className="h-8 w-8 text-amber-500" />
          </div>
          <h1 className="font-heading text-xl font-bold text-[#0A1F4D]">{form.title}</h1>
          <p className="text-sm text-slate-600 leading-relaxed">{closedText}</p>
          {availability?.maxResponses && (
            <p className="text-xs font-bold text-[#0B4FA3]">
              Status Kuota: {availability.currentCount}/{availability.maxResponses} respons
            </p>
          )}
          <Link
            href="/form"
            className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#0B4FA3] px-5 py-2 text-xs font-bold text-white hover:bg-[#0A1F4D] transition-colors"
          >
            Lihat Daftar Formulir
          </Link>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#F1F5FB] bg-tech-grid-light flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-xl border border-slate-200 space-y-4">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
            <CheckCircle2 className="h-8 w-8 text-emerald-500" />
          </div>
          <h1 className="font-heading text-xl font-bold text-[#0A1F4D]">Formulir Terkirim!</h1>
          <p className="text-slate-600 leading-relaxed">
            {form.confirmationMessage || "Terima kasih! Respons Anda telah tercatat."}
          </p>
          {copySentNotice && (
            <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
              Salinan jawaban telah dikirim ke email Anda.
            </p>
          )}
          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#0B4FA3] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#0A1F4D] transition-colors"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F1F5FB] bg-tech-grid-light py-10 px-4">
      <div className="mx-auto max-w-2xl">
        {/* Header Card */}
        <div className="rounded-3xl bg-[#0A1F4D] p-6 sm:p-8 text-white mb-5 shadow-xl">
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold">{form.title}</h1>
          {form.description && (
            <p className="mt-2 text-blue-100 leading-relaxed text-sm sm:text-base">{form.description}</p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-blue-200/80">
            <span>
              Bidang bertanda <span className="text-rose-300 font-bold">*</span> wajib diisi.
            </span>
            {availability?.maxResponses && (
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-semibold text-white">
                Kuota: {availability.currentCount}/{availability.maxResponses} respons
              </span>
            )}
            {form.enableDeadline && form.closeAt && (
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-semibold text-white">
                Ditutup: {new Date(form.closeAt).toLocaleString("id-ID")}
              </span>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        {form.showProgressBar && totalRequired > 0 && (
          <div className="mb-4 rounded-2xl bg-white p-3 border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-1 text-xs font-semibold text-slate-600">
              <span>Progress Pengisian</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full bg-[#0B4FA3] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Identity & Email Collection */}
          <div className="rounded-3xl bg-white p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-heading font-bold text-[#0A1F4D] text-sm">
              {emailMode === "none"
                ? "Identitas Responden (Opsional)"
                : "Identitas & Email Responden"}
            </h3>

            {emailMode === "google_verified" && (
              <div className="rounded-2xl border border-[#0B4FA3]/20 bg-[#F1F5FB] p-4 space-y-2.5">
                {verifiedGoogle?.email ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                      <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>Email Terverifikasi via Google: {verifiedGoogle.email}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleGoogleLogout()}
                      className="text-xs font-semibold text-[#0B4FA3] hover:underline"
                    >
                      Ganti Akun
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-slate-600">
                      <p className="font-bold text-[#0A1F4D]">
                        Verifikasi Email dengan Akun Google <span className="text-rose-500">*</span>
                      </p>
                      <p className="mt-0.5">
                        Formulir ini mencatat alamat email Google Anda yang telah terverifikasi.
                      </p>
                    </div>
                    <a
                      href={`/api/public/forms/google-auth?next=${encodeURIComponent(
                        currentPath || `/form/${form.slug}`
                      )}`}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-bold text-[#0A1F4D] shadow-xs hover:bg-blue-50 shrink-0"
                    >
                      <Mail className="h-3.5 w-3.5 text-[#0B4FA3]" />
                      Verifikasi dengan Google
                    </a>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={submitterName}
                  onChange={(e) => setSubmitterName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6]"
                  placeholder="Nama Anda..."
                />
              </div>

              {emailMode !== "google_verified" && (
                <div>
                  <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
                    Email {emailMode === "input" && <span className="text-rose-500">*</span>}
                  </label>
                  <input
                    type="email"
                    required={emailMode === "input"}
                    value={submitterEmail}
                    onChange={(e) => setSubmitterEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6]"
                    placeholder="email@contoh.com"
                  />
                </div>
              )}
            </div>

            {emailMode !== "none" && (form.allowResponseCopy || form.autoSendResponseCopy) && (
              <div className="pt-1 border-t border-slate-100">
                {form.autoSendResponseCopy ? (
                  <p className="text-xs text-slate-500">
                    Salinan jawaban akan dikirim otomatis ke alamat email Anda setelah formulir terkirim.
                  </p>
                ) : (
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A1F4D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={copyRequested}
                      onChange={(e) => setCopyRequested(e.target.checked)}
                      className="rounded"
                    />
                    Kirim salinan jawaban ke email saya
                  </label>
                )}
              </div>
            )}
          </div>

          {/* Questions */}
          {visibleFields.map((field) => {
            const Icon = fieldTypeIcon(field.type);
            if (field.type === "section_header") {
              return (
                <div key={field.id} className="rounded-3xl bg-white p-5 sm:p-6 border border-[#0B4FA3]/20 shadow-sm">
                  <div className="border-b border-[#0B4FA3]/20 pb-3">
                    <h3 className="font-heading text-lg font-bold text-[#0A1F4D]">{field.label}</h3>
                    {field.description && <p className="text-sm text-slate-500 mt-0.5">{field.description}</p>}
                  </div>
                </div>
              );
            }
            return (
              <div key={field.id} className="rounded-3xl bg-white p-5 sm:p-6 border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-start gap-2">
                  <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#F1F5FB]">
                    <Icon className="h-3.5 w-3.5 text-[#0B4FA3]" />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-[#0A1F4D]">
                      {field.label}
                      {field.required && <span className="text-rose-500 ml-1">*</span>}
                    </label>
                    {field.description && (
                      <p className="mt-0.5 text-xs text-slate-500">{field.description}</p>
                    )}
                  </div>
                </div>
                <FieldInput
                  field={field}
                  value={answers[field.id] ?? (field.type === "checkbox" ? [] : "")}
                  onChange={(val) => setAnswers((prev) => ({ ...prev, [field.id]: val }))}
                />
              </div>
            );
          })}

          {error && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700 font-semibold">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || (emailMode === "google_verified" && !verifiedGoogle?.email)}
            className="w-full rounded-full btn-genbi-glow py-3.5 text-sm font-bold text-white disabled:opacity-60 shadow-lg"
          >
            {submitting ? "Mengirim..." : "Kirim Formulir"}
          </button>

          <p className="text-center text-xs text-slate-400">
            Formulir ini dibuat oleh GenBI Komisariat PNL.
          </p>
        </form>
      </div>
    </div>
  );
}

