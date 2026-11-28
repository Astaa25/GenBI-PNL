"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

const emptySubscribe = () => () => {};

function getIntroStatusSnapshot(): string {
  try {
    return window.sessionStorage.getItem("genbi_form_intro") ?? "pending";
  } catch {
    return "done";
  }
}

export function FormIntroGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const introStatus = useSyncExternalStore(
    emptySubscribe,
    getIntroStatusSnapshot,
    () => "ssr"
  );

  useEffect(() => {
    if (introStatus === "pending") {
      router.replace("/?next=/form");
    }
  }, [introStatus, router]);

  if (introStatus !== "done") {
    return (
      <div className="min-h-screen bg-[#F1F5FB] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 shadow-md border border-slate-200 text-sm font-semibold text-[#0A1F4D]">
          <Loader2 className="h-4 w-4 animate-spin text-[#0B4FA3]" />
          <span>Memuat beranda GenBI PNL...</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
