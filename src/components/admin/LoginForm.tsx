"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { DemoAccountCredential } from "@/lib/cms/auth";

export function LoginForm({
  isSupabase,
  supabasePendingSetup = false,
  demoAccounts,
}: {
  isSupabase: boolean;
  supabasePendingSetup?: boolean;
  demoAccounts: DemoAccountCredential[];
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal masuk ke panel admin.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Gagal menghubungi server.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/admin`,
        },
      });
    } catch {
      setError("Gagal memulai login Google.");
    }
  };

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="rounded-3xl bg-white p-8 shadow-2xl border border-white/20">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-2 border border-[#0B4FA3]/15">
            <Image
              src="/images/logo-emblem.png"
              alt="Logo GenBI PNL"
              width={48}
              height={48}
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <h1 className="font-heading text-xl font-extrabold text-[#0A1F4D]">
              Panel Admin GenBI PNL
            </h1>
            <p className="text-xs text-slate-500">
              {isSupabase ? "Autentikasi Supabase Aktif" : "Mode Lokal (Tanpa Supabase)"}
            </p>
          </div>
        </div>

        {supabasePendingSetup && (
          <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 leading-relaxed">
            Kunci Supabase terdeteksi, namun tabel database belum dibuat. Jalankan{" "}
            <code>supabase/schema.sql</code> &amp; <code>supabase/seed.sql</code> di SQL Editor
            Supabase agar CMS tersimpan ke cloud. Sementara ini berjalan aman dalam Mode Lokal.
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#0A1F4D] mb-1.5">
              Email Pengurus
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="pengurus@genbi-pnl.org"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#0A1F4D] mb-1.5">
              Kata Sandi
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full btn-genbi-glow py-3 text-sm font-bold text-white disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Memeriksa...
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4" />
                Masuk ke Panel Admin
              </>
            )}
          </button>
        </form>

        {isSupabase && (
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 py-2.5 text-sm font-semibold text-[#0A1F4D] hover:bg-[#F1F5FB] transition-colors"
          >
            Masuk dengan Google Pengurus
          </button>
        )}

        <div className="mt-5 pt-4 border-t border-slate-100 text-center">
          <Link href="/" className="text-xs font-semibold text-[#0B4FA3] hover:underline">
            ← Kembali ke Beranda Publik
          </Link>
        </div>
      </div>

      {!isSupabase && demoAccounts.length > 0 && (
        <div className="rounded-3xl glass-dark p-5 text-white text-xs space-y-3">
          <div className="flex items-center gap-2 font-bold text-[#7DD3FC]">
            <ShieldCheck className="h-4 w-4" />
            Akun Pengujian Lokal (Klik untuk isi cepat)
          </div>
          <div className="space-y-2">
            {demoAccounts.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.password);
                }}
                className="w-full text-left rounded-xl bg-white/10 hover:bg-white/20 p-2.5 transition-colors"
              >
                <div className="font-bold text-white">{acc.label}</div>
                <div className="text-blue-100/80 font-mono text-[11px] mt-0.5">
                  {acc.email} / {acc.password}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

