"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clock,
  Hash,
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
import { isValidEmailAddress, validateFormSubmission } from "@/lib/form-validation";
import { formatDateTimeId } from "@/lib/utils";
import { TimeInput24 } from "@/components/ui/TimeInput24";

function FieldInput({
  field,
  value,
  hasError,
  onChange,
}: {
  field: FormField;
  value: string | string[];
  hasError?: boolean;
  onChange: (val: string | string[]) => void;
}) {
  const strVal = typeof value === "string" ? value : "";
  const arrVal = Array.isArray(value) ? value : [];
  const borderClass = hasError
    ? "border-rose-400 ring-2 ring-rose-500/20"
    : "border-slate-200 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20";

  if (field.type === "section_header") {
    return (
      <div className="border-b border-[#0B4FA3]/30 pb-3 mb-1">
        <h3 className="font-heading text-lg font-bold text-[#0A1F4D]">{field.label}</h3>
        {field.description && (
          <p className="text-sm text-slate-500 mt-0.5">{field.description}</p>
        )}
      </div>
    );
  }

  if (field.type === "short_text") {
    return (
      <input
        type="text"
        value={strVal}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all ${borderClass}`}
        placeholder={field.description || "Tulis jawaban singkat Anda..."}
      />
    );
  }

  if (field.type === "paragraph") {
    return (
      <textarea
        value={strVal}
        onChange={(e) => onChange(e.target.value)}
        rows={4}
        className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none resize-y transition-all ${borderClass}`}
        placeholder={field.description || "Tulis jawaban lengkap Anda..."}
      />
    );
  }

  if (field.type === "number") {
    return (
      <input
        type="number"
        step="any"
        inputMode="decimal"
        value={strVal}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all ${borderClass}`}
        placeholder={field.description || "Masukkan angka..."}
      />
    );
  }

  if (field.type === "multiple_choice") {
    return (
      <div className="space-y-2.5">
        {(field.options ?? []).map((opt) => (
          <label
            key={opt.id}
            className="flex items-center gap-3 cursor-pointer group rounded-xl border border-slate-100 hover:border-[#0B4FA3]/25 hover:bg-[#F1F5FB]/50 px-3.5 py-2.5 transition-colors"
          >
            <input
              type="radio"
              name={field.id}
              value={opt.id}
              checked={strVal === opt.id}
              onChange={() => onChange(opt.id)}
              className="accent-[#0B4FA3] h-4 w-4 shrink-0"
            />
            <span className="text-sm text-slate-700 group-hover:text-[#0A1F4D]">
              {opt.label}
            </span>
          </label>
        ))}
      </div>
    );
  }

  if (field.type === "checkbox") {
    return (
      <div className="space-y-2.5">
        {(field.options ?? []).map((opt) => (
          <label
            key={opt.id}
            className="flex items-center gap-3 cursor-pointer group rounded-xl border border-slate-100 hover:border-[#0B4FA3]/25 hover:bg-[#F1F5FB]/50 px-3.5 py-2.5 transition-colors"
          >
            <input
              type="checkbox"
              value={opt.id}
              checked={arrVal.includes(opt.id)}
              onChange={(e) => {
                if (e.target.checked) onChange([...arrVal, opt.id]);
                else onChange(arrVal.filter((v) => v !== opt.id));
              }}
              className="accent-[#0B4FA3] h-4 w-4 rounded shrink-0"
            />
            <span className="text-sm text-slate-700 group-hover:text-[#0A1F4D]">
              {opt.label}
            </span>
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
        className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none bg-white transition-all ${borderClass}`}
      >
        <option value="">-- Pilih jawaban --</option>
        {(field.options ?? []).map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.label}
          </option>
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
        className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all ${borderClass}`}
      />
    );
  }

  if (field.type === "time") {
    return (
      <TimeInput24
        value={strVal}
        onChange={(normalized) => onChange(normalized)}
        required={field.required}
        placeholder="07:30"
      />
    );
  }

  if (field.type === "file") {
    return (
      <div className="rounded-xl border-2 border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">
        <Upload className="h-6 w-6 mx-auto mb-1 text-slate-400" />
        Lampiran berkas tidak tersedia pada mode formulir ini.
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
  if (type === "number") return Hash;
  if (type === "section_header") return SlidersHorizontal;
  return ChevronRight;
}

function seededShuffleFields(fields: FormField[], seed: number): FormField[] {
  const sorted = [...fields].sort((a, b) => a.sortOrder - b.sortOrder);
  if (sorted.length <= 1) return sorted;

  let state = seed >>> 0 || 1;
  const nextRand = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };

  // Acak pertanyaan di dalam masing-masing bagian agar section_header tetap menjaga struktur
  const result: FormField[] = [];
  let bucket: FormField[] = [];
  const flushBucket = () => {
    for (let i = bucket.length - 1; i > 0; i--) {
      const j = Math.floor(nextRand() * (i + 1));
      [bucket[i], bucket[j]] = [bucket[j], bucket[i]];
    }
    result.push(...bucket);
    bucket = [];
  };

  for (const field of sorted) {
    if (field.type === "section_header") {
      flushBucket();
      result.push(field);
    } else {
      bucket.push(field);
    }
  }
  flushBucket();
  return result;
}

export function PublicFormView({
  form,
  availability,
  initialVerifiedGoogle = null,
  currentPath,
  shuffleSeed = 1,
}: {
  form: FormItem;
  availability?: FormAvailability;
  initialVerifiedGoogle?: { email: string; name?: string } | null;
  currentPath?: string;
  shuffleSeed?: number;
}) {
  const [answers, setAnswers] = useState<Record<string, string | string[]>>(() => {
    const init: Record<string, string | string[]> = {};
    for (const f of form.fields) {
      init[f.id] = f.type === "checkbox" ? [] : "";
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
  const [errorFieldId, setErrorFieldId] = useState<string | null>(null);

  const emailMode = form.emailCollectionMode ?? "none";
  const isOpen = availability ? availability.open : form.acceptingResponses;
  const alreadySubmitted = Boolean(availability?.alreadySubmitted);
  const closedText =
    availability?.message ||
    form.closedMessage ||
    "Formulir ini saat ini tidak menerima respons baru.";

  const visibleFields = form.shuffleQuestions
    ? seededShuffleFields(form.fields, shuffleSeed)
    : [...form.fields].sort((a, b) => a.sortOrder - b.sortOrder);

  const totalRequired = visibleFields.filter(
    (f) => f.required && f.type !== "section_header"
  ).length;
  const answeredRequired = visibleFields
    .filter((f) => f.required && f.type !== "section_header")
    .filter((f) => {
      const v = answers[f.id];
      if (Array.isArray(v)) return v.length > 0;
      return String(v ?? "").trim() !== "";
    }).length;

  const progress =
    totalRequired > 0 ? Math.round((answeredRequired / totalRequired) * 100) : 100;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setErrorFieldId(null);

    if (emailMode === "input") {
      if (!submitterEmail.trim() || !isValidEmailAddress(submitterEmail)) {
        setError("Alamat email yang valid wajib diisi.");
        return;
      }
    } else if (emailMode === "google_verified" && !verifiedGoogle?.email) {
      setError(
        "Silakan verifikasi akun Google Anda terlebih dahulu sebelum mengirim formulir."
      );
      return;
    } else if (submitterEmail.trim() && !isValidEmailAddress(submitterEmail)) {
      setError("Format alamat email tidak valid.");
      return;
    }

    const validation = validateFormSubmission(visibleFields, answers);
    if (!validation.ok) {
      setError(validation.error);
      setErrorFieldId(validation.fieldId ?? null);
      if (validation.fieldId) {
        document
          .getElementById(`question-${validation.fieldId}`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/public/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formId: form.id,
          answers: validation.sanitizedAnswers,
          submitterName: submitterName.trim() || undefined,
          submitterEmail:
            verifiedGoogle?.email || submitterEmail.trim() || undefined,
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
    } catch {
      setError("Terjadi gangguan jaringan saat mengirim formulir. Silakan coba lagi.");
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
      <div className="min-h-screen bg-[#F1F5FB] bg-tech-grid-light flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg rounded-3xl bg-white p-7 sm:p-9 text-center shadow-xl border border-slate-200 space-y-4">
          <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 border border-amber-200">
            <Lock className="h-8 w-8 text-amber-500" />
          </div>
          <h1 className="font-heading text-xl sm:text-2xl font-bold text-[#0A1F4D]">
            {form.title}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">{closedText}</p>
          {availability?.maxResponses && (
            <p className="text-xs font-bold text-[#0B4FA3]">
              Status Kuota: {availability.currentCount}/{availability.maxResponses} respons
            </p>
          )}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/form"
              className="inline-flex items-center gap-2 rounded-full bg-[#0B4FA3] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0A1F4D] transition-colors"
            >
              Lihat Formulir Tersedia
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Ke Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (alreadySubmitted) {
    return (
      <div className="min-h-screen bg-[#F1F5FB] bg-tech-grid-light flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg rounded-3xl bg-white p-7 sm:p-9 text-center shadow-xl border border-slate-200 space-y-4">
          <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 border border-blue-200">
            <CheckCircle2 className="h-8 w-8 text-[#0B4FA3]" />
          </div>
          <h1 className="font-heading text-xl sm:text-2xl font-bold text-[#0A1F4D]">
            Anda Sudah Mengisi Formulir Ini
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Formulir &ldquo;{form.title}&rdquo; membatasi pengisian maksimal 1 respons per
            pengguna, dan respons Anda sudah tercatat sebelumnya.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/form"
              className="inline-flex items-center gap-2 rounded-full bg-[#0B4FA3] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0A1F4D] transition-colors"
            >
              Lihat Formulir Lainnya
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Ke Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#F1F5FB] bg-tech-grid-light flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg rounded-3xl bg-white p-7 sm:p-9 text-center shadow-xl border border-slate-200 space-y-4">
          <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 border border-emerald-200">
            <CheckCircle2 className="h-8 w-8 text-emerald-500" />
          </div>
          <h1 className="font-heading text-xl sm:text-2xl font-bold text-[#0A1F4D]">
            Respons Berhasil Dikirim!
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {form.confirmationMessage || "Terima kasih! Respons Anda telah tercatat."}
          </p>
          {copySentNotice && (
            <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
              Salinan jawaban telah dikirim ke email Anda.
            </p>
          )}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            {!form.limitOneResponsePerUser && (
              <button
                type="button"
                onClick={() => {
                  const reset: Record<string, string | string[]> = {};
                  for (const f of form.fields) {
                    reset[f.id] = f.type === "checkbox" ? [] : "";
                  }
                  setAnswers(reset);
                  setSubmitted(false);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-[#0B4FA3]/25 bg-[#F1F5FB] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#0B4FA3] hover:bg-blue-100 transition-colors"
              >
                Kirim Respons Lain
              </button>
            )}
            <Link
              href="/form"
              className="inline-flex items-center gap-2 rounded-full bg-[#0B4FA3] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#0A1F4D] transition-colors"
            >
              Daftar Formulir
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-5 py-2.5 text-xs sm:text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F1F5FB] bg-tech-grid-light py-8 sm:py-12 px-4">
      <div className="mx-auto max-w-2xl">
        {/* Back link */}
        <div className="mb-4 flex items-center justify-between gap-2 text-xs">
          <Link
            href="/form"
            className="inline-flex items-center gap-1.5 font-bold text-[#0B4FA3] hover:underline"
          >
            ← Semua Formulir GenBI PNL
          </Link>
          {(form.code || form.slug) && (
            <span className="rounded-full bg-white border border-slate-200 px-3 py-1 font-mono text-[11px] font-bold text-slate-600">
              Kode: {form.code || form.slug}
            </span>
          )}
        </div>

        {/* Header Card */}
        <div className="rounded-3xl bg-hero-gradient p-6 sm:p-8 text-white mb-5 shadow-xl relative overflow-hidden">
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#38BDF8]/25 blur-2xl" />
          <div className="relative">
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold leading-tight">
              {form.title}
            </h1>
            {form.description && (
              <p className="mt-2.5 text-blue-100 leading-relaxed text-sm sm:text-base whitespace-pre-line">
                {form.description}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2.5 text-[11px] text-blue-100/90">
              <span>
                Bidang bertanda <span className="text-rose-300 font-bold">*</span> wajib
                diisi.
              </span>
              {availability?.maxResponses && (
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-semibold text-white">
                  Kuota: {availability.currentCount}/{availability.maxResponses} respons
                </span>
              )}
              {form.enableDeadline && form.closeAt && (
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-semibold text-white">
                  Batas: {formatDateTimeId(form.closeAt)} WIB
                </span>
              )}
              {form.limitOneResponsePerUser && (
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-semibold text-white">
                  Maks. 1 respons / pengguna
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        {form.showProgressBar && totalRequired > 0 && (
          <div className="mb-4 rounded-2xl bg-white p-3.5 border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-1.5 text-xs font-semibold text-slate-600">
              <span>
                Progress Pertanyaan Wajib ({answeredRequired}/{totalRequired})
              </span>
              <span className="text-[#0B4FA3] font-bold">{progress}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-2 rounded-full bg-[#0B4FA3] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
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
                      <span>Email Terverifikasi: {verifiedGoogle.email}</span>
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
                        Verifikasi Email dengan Akun Google{" "}
                        <span className="text-rose-500">*</span>
                      </p>
                      <p className="mt-0.5">
                        Formulir ini mencatat alamat email Google Anda yang telah
                        terverifikasi.
                      </p>
                    </div>
                    <a
                      href={`/api/public/forms/google-auth?next=${encodeURIComponent(
                        currentPath || `/form/${form.code || form.slug}`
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
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
                  placeholder="Nama lengkap Anda..."
                />
              </div>

              {emailMode !== "google_verified" && (
                <div>
                  <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
                    Email{" "}
                    {emailMode === "input" && <span className="text-rose-500">*</span>}
                  </label>
                  <input
                    type="email"
                    value={submitterEmail}
                    onChange={(e) => setSubmitterEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
                    placeholder="email@contoh.com"
                  />
                </div>
              )}
            </div>

            {emailMode !== "none" &&
              (form.allowResponseCopy || form.autoSendResponseCopy) && (
                <div className="pt-2 border-t border-slate-100">
                  {form.autoSendResponseCopy ? (
                    <p className="text-xs text-slate-500">
                      Salinan jawaban akan dikirim otomatis ke alamat email Anda setelah
                      formulir terkirim.
                    </p>
                  ) : (
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A1F4D] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={copyRequested}
                        onChange={(e) => setCopyRequested(e.target.checked)}
                        className="rounded accent-[#0B4FA3]"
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
                <div
                  key={field.id}
                  id={`question-${field.id}`}
                  className="rounded-3xl bg-white p-5 sm:p-6 border border-[#0B4FA3]/25 shadow-sm"
                >
                  <div className="border-b border-[#0B4FA3]/20 pb-3">
                    <h3 className="font-heading text-lg font-bold text-[#0A1F4D]">
                      {field.label}
                    </h3>
                    {field.description && (
                      <p className="text-sm text-slate-500 mt-1">{field.description}</p>
                    )}
                  </div>
                </div>
              );
            }

            const isFieldError = errorFieldId === field.id;
            return (
              <div
                key={field.id}
                id={`question-${field.id}`}
                className={`rounded-3xl bg-white p-5 sm:p-6 border shadow-sm space-y-3 transition-colors ${
                  isFieldError ? "border-rose-300 bg-rose-50/20" : "border-slate-200"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#F1F5FB]">
                    <Icon className="h-3.5 w-3.5 text-[#0B4FA3]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <label className="block text-sm sm:text-base font-bold text-[#0A1F4D] leading-snug">
                      {field.label}
                      {field.required && <span className="text-rose-500 ml-1">*</span>}
                    </label>
                    {field.description && (
                      <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                        {field.description}
                      </p>
                    )}
                  </div>
                </div>
                <FieldInput
                  field={field}
                  hasError={isFieldError}
                  value={answers[field.id] ?? (field.type === "checkbox" ? [] : "")}
                  onChange={(val) => {
                    if (isFieldError) setErrorFieldId(null);
                    setAnswers((prev) => ({ ...prev, [field.id]: val }));
                  }}
                />
              </div>
            );
          })}

          {error && (
            <div className="flex items-start gap-2.5 rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700 font-semibold">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={
              submitting ||
              (emailMode === "google_verified" && !verifiedGoogle?.email)
            }
            className="w-full rounded-full btn-genbi-glow py-3.5 text-sm font-bold text-white disabled:opacity-60 shadow-lg cursor-pointer"
          >
            {submitting ? "Mengirim Respons..." : "Kirim Formulir"}
          </button>

          <p className="text-center text-xs text-slate-400 pt-1">
            Formulir resmi GenBI Komisariat Politeknik Negeri Lhokseumawe.
          </p>
        </form>
      </div>
    </div>
  );
}
