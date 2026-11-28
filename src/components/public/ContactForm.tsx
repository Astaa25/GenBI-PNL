"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { z } from "zod";
import { contactMessageSchema } from "@/lib/validators";

type ContactFormValues = z.input<typeof contactMessageSchema>;

export function ContactForm({
  formTitle = "Kirim Aspirasi, Pertanyaan, atau Buku Tamu",
  formSubtitle = "Pesan Anda langsung masuk ke kotak masuk pengurus GenBI Komisariat PNL.",
  successTitle = "Terima kasih! Pesan Anda telah kami terima.",
  successMessage = "Tim Publikasi & BPH GenBI PNL akan meninjau dan merespons melalui email Anda.",
  submitLabel = "Kirim Pesan",
}: {
  formTitle?: string;
  formSubtitle?: string;
  successTitle?: string;
  successMessage?: string;
  submitLabel?: string;
}) {
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactMessageSchema),
    defaultValues: {
      category: "Aspirasi",
      website: "",
    },
  });

  const onSubmit = async (values: ContactFormValues) => {
    setServerError(null);
    setSubmitted(false);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerError(json.error || "Gagal mengirim pesan.");
        return;
      }
      setSubmitted(true);
      reset();
    } catch {
      setServerError("Terjadi gangguan jaringan. Silakan coba kembali.");
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-8 shadow-sm space-y-5"
    >
      <div>
        <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-[#0A1F4D]">
          {formTitle}
        </h2>
        <p className="mt-1 text-sm text-slate-600">{formSubtitle}</p>
      </div>

      {submitted && (
        <div className="flex items-start gap-3 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
          <div>
            <p className="font-bold">{successTitle}</p>
            <p className="text-xs mt-0.5">{successMessage}</p>
          </div>
        </div>
      )}

      {serverError && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
          {serverError}
        </div>
      )}

      {/* Honeypot anti-spam field */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Jangan isi kolom ini</label>
        <input id="website" tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#0A1F4D] mb-1.5">
            Nama Lengkap *
          </label>
          <input
            type="text"
            {...register("senderName")}
            placeholder="Contoh: Teuku Fadhil"
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
          />
          {errors.senderName && (
            <p className="mt-1 text-xs text-rose-600">{errors.senderName.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#0A1F4D] mb-1.5">
            Alamat Email *
          </label>
          <input
            type="email"
            {...register("senderEmail")}
            placeholder="nama@pnl.ac.id"
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
          />
          {errors.senderEmail && (
            <p className="mt-1 text-xs text-rose-600">{errors.senderEmail.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#0A1F4D] mb-1.5">
            Asal Jurusan / Instansi
          </label>
          <input
            type="text"
            {...register("senderAffiliation")}
            placeholder="Misal: Teknik Informatika PNL / SMKN 1"
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#0A1F4D] mb-1.5">
            Kategori Pesan *
          </label>
          <select
            {...register("category")}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
          >
            <option value="Aspirasi">Aspirasi</option>
            <option value="Pertanyaan Beasiswa">Pertanyaan Beasiswa</option>
            <option value="Kolaborasi Mitra">Kolaborasi Mitra</option>
            <option value="Buku Tamu">Buku Tamu</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#0A1F4D] mb-1.5">
          Subjek *
        </label>
        <input
          type="text"
          {...register("subject")}
          placeholder="Tuliskan ringkasan topik pesan Anda"
          className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
        />
        {errors.subject && (
          <p className="mt-1 text-xs text-rose-600">{errors.subject.message}</p>
        )}
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#0A1F4D] mb-1.5">
          Isi Pesan *
        </label>
        <textarea
          rows={5}
          {...register("message")}
          placeholder="Tuliskan aspirasi, pertanyaan, atau rencana kolaborasi Anda secara lengkap..."
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
        />
        {errors.message && (
          <p className="mt-1 text-xs text-rose-600">{errors.message.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex items-center justify-center gap-2 rounded-full btn-genbi-glow px-7 py-3 text-sm font-bold text-white disabled:opacity-60"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Mengirim...
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            {submitLabel}
          </>
        )}
      </button>
    </form>
  );
}

