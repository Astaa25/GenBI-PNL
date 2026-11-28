"use client";

import { useState } from "react";
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clock,
  List,
  MessageSquare,
  SlidersHorizontal,
  Type,
  Upload,
} from "lucide-react";
import type { FormField, FormFieldType, FormItem } from "@/lib/types";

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

export function PublicFormView({ form }: { form: FormItem }) {
  const [answers, setAnswers] = useState<Record<string, string | string[]>>(() => {
    const init: Record<string, string | string[]> = {};
    for (const f of form.fields) {
      if (f.type === "checkbox") init[f.id] = [];
      else init[f.id] = "";
    }
    return init;
  });
  const [submitterName, setSubmitterName] = useState("");
  const [submitterEmail, setSubmitterEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
          submitterEmail: submitterEmail || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal mengirim formulir.");
        return;
      }
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }

  if (!form.acceptingResponses) {
    return (
      <div className="min-h-screen bg-[#F1F5FB] flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-xl border border-slate-200">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-amber-50">
            <SlidersHorizontal className="h-8 w-8 text-amber-500" />
          </div>
          <h1 className="font-heading text-xl font-bold text-[#0A1F4D]">{form.title}</h1>
          <p className="mt-2 text-slate-500">Formulir ini saat ini tidak menerima respons.</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#F1F5FB] flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-xl border border-slate-200 space-y-4">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
            <CheckCircle2 className="h-8 w-8 text-emerald-500" />
          </div>
          <h1 className="font-heading text-xl font-bold text-[#0A1F4D]">Formulir Terkirim!</h1>
          <p className="text-slate-600 leading-relaxed">
            {form.confirmationMessage || "Terima kasih! Respons Anda telah tercatat."}
          </p>
          <a
            href="/"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#0B4FA3] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#0A1F4D] transition-colors"
          >
            Kembali ke Beranda
          </a>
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
          <p className="mt-3 text-[11px] text-blue-200/70">
            Bidang bertanda <span className="text-rose-300 font-bold">*</span> wajib diisi.
          </p>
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
          {/* Identity */}
          <div className="rounded-3xl bg-white p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-heading font-bold text-[#0A1F4D] text-sm">Identitas (Opsional)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#0A1F4D] mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  value={submitterName}
                  onChange={(e) => setSubmitterName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6]"
                  placeholder="Nama Anda..."
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0A1F4D] mb-1">Email</label>
                <input
                  type="email"
                  value={submitterEmail}
                  onChange={(e) => setSubmitterEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6]"
                  placeholder="email@contoh.com"
                />
              </div>
            </div>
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
            disabled={submitting}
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

