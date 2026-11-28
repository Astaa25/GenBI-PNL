"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

export function HomeFormRedirectGuard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextTarget = searchParams.get("next");
  const isRedirectingToForm = nextTarget === "/form";

  useEffect(() => {
    if (!isRedirectingToForm) return;
    const timer = window.setTimeout(() => {
      try {
        window.sessionStorage.setItem("genbi_form_intro", "done");
      } catch {
        // abaikan jika sessionStorage diblokir
      }
      router.replace("/form");
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [isRedirectingToForm, router]);

  if (!isRedirectingToForm) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[70] flex items-center gap-2.5 rounded-2xl bg-[#0A1F4D]/95 px-4 py-3 text-xs font-semibold text-white shadow-2xl border border-white/15 backdrop-blur">
      <Loader2 className="h-4 w-4 animate-spin text-[#38BDF8]" />
      <span>Mengarahkan ke halaman Formulir...</span>
    </div>
  );
}
