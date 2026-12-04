"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ClipboardCheck } from "lucide-react";

export default function PublicAbsenCodeLookupPage() {
  const router = useRouter();
  const [code, setCode] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
    if (!cleaned) return;
    router.push(`/absen/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="min-h-screen bg-[#F1F5FB] bg-tech-grid-light flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md rounded-3xl bg-white p-7 sm:p-9 shadow-xl border border-slate-200 text-center space-y-5">
        <div className="mx-auto w-24 h-24 relative animate-float-slow">
          <Image
            src="/images/mascot-front.png"
            alt="Maskot GenBI PNL"
            fill
            className="object-contain"
          />
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FB] px-3 py-1 text-xs font-bold text-[#0B4FA3]">
          <ClipboardCheck className="h-3.5 w-3.5" />
          Absensi Cepat GenBI PNL
        </span>
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#0A1F4D]">
            Masukkan Kode Absensi
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Ketik kode unik kegiatan atau pindai QR Code yang dibagikan oleh pengurus.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Contoh: ABSEN26PNL"
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-center font-mono text-lg font-extrabold tracking-widest text-[#0A1F4D] outline-none focus:bg-white focus:border-[#0B4FA3]"
          />
          <button
            type="submit"
            className="w-full tap-scale inline-flex items-center justify-center gap-2 rounded-full btn-genbi-glow px-6 py-3.5 text-sm font-extrabold text-white"
          >
            Lanjutkan ke Absensi
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <Link
          href="/"
          className="inline-block text-xs font-bold text-slate-500 hover:text-[#0B4FA3]"
        >
          &larr; Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}

