"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  Calendar,
  ClipboardCheck,
  ClipboardList,
  ExternalLink,
  FileText,
  FolderKanban,
  History,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  Shield,
  Users,
  Vote,
  X,
} from "lucide-react";
import type { AdminProfile } from "@/lib/types";
import { cn, getRoleLabel } from "@/lib/utils";
import { PageSlide } from "@/components/ui/PageTransition";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: Array<AdminProfile["role"]>;
}

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Dasbor", icon: LayoutDashboard },
  { href: "/admin/posts", label: "Berita & Artikel", icon: FileText },
  {
    href: "/admin/programs",
    label: "Program Kerja",
    icon: FolderKanban,
    roles: ["super_admin", "editor"],
  },
  {
    href: "/admin/events",
    label: "Agenda",
    icon: Calendar,
    roles: ["super_admin", "editor"],
  },
  {
    href: "/admin/members",
    label: "Struktur Pengurus",
    icon: Users,
    roles: ["super_admin", "editor"],
  },
  {
    href: "/admin/literacy",
    label: "Pojok Literasi",
    icon: BookOpen,
    roles: ["super_admin", "editor"],
  },
  {
    href: "/admin/gallery",
    label: "Galeri Dokumentasi",
    icon: Images,
    roles: ["super_admin", "editor"],
  },
  {
    href: "/admin/showcase",
    label: "Prestasi & Testimoni",
    icon: Award,
    roles: ["super_admin", "editor"],
  },
  {
    href: "/admin/settings",
    label: "Logo, Kontak & Teks",
    icon: Settings,
    roles: ["super_admin", "editor"],
  },
  {
    href: "/admin/messages",
    label: "Pesan & Aspirasi",
    icon: MessageSquare,
    roles: ["super_admin", "editor"],
  },
  {
    href: "/admin/forms",
    label: "Formulir",
    icon: ClipboardList,
    roles: ["super_admin", "editor"],
  },
  {
    href: "/admin/votes",
    label: "Voting Rahasia",
    icon: Vote,
    roles: ["super_admin"],
  },
  {
    href: "/admin/attendance",
    label: "Absensi Cepat",
    icon: ClipboardCheck,
    roles: ["super_admin", "editor"],
  },
  {
    href: "/admin/users",
    label: "Pengguna Admin",
    icon: Shield,
    roles: ["super_admin"],
  },
  { href: "/admin/audit-logs", label: "Riwayat Perubahan", icon: History },
];

export function AdminShell({
  admin,
  isSupabase,
  title,
  subtitle,
  children,
}: {
  admin: AdminProfile;
  isSupabase: boolean;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const lastActivityRef = useRef<number>(0);
  const loggingOutRef = useRef<boolean>(false);

  const visibleNav = ADMIN_NAV.filter(
    (item) => !item.roles || item.roles.includes(admin.role)
  );

  const handleLogout = useCallback(
    async (idle = false) => {
      if (loggingOutRef.current) return;
      loggingOutRef.current = true;
      try {
        await fetch("/api/admin/logout", { method: "POST" });
      } finally {
        router.replace(idle ? "/admin/login?reason=idle" : "/admin/login");
        router.refresh();
      }
    },
    [router]
  );

  useEffect(() => {
    const IDLE_LIMIT_MS = 15 * 60 * 1000; // 15 menit
    lastActivityRef.current = Date.now();
    let lastPingAt = Date.now();

    const pingServer = async () => {
      try {
        const res = await fetch("/api/admin/session/ping", { method: "POST" });
        if (res.status === 401) {
          void handleLogout(true);
        }
      } catch {
        // abaikan gangguan jaringan sementara
      }
    };

    const markActivity = () => {
      if (document.visibilityState === "visible") {
        const now = Date.now();
        lastActivityRef.current = now;
        if (now - lastPingAt >= 60_000) {
          lastPingAt = now;
          void pingServer();
        }
      }
    };

    const checkIdle = () => {
      if (Date.now() - lastActivityRef.current >= IDLE_LIMIT_MS) {
        void handleLogout(true);
      }
    };

    const onVisibilityOrFocus = () => {
      checkIdle();
      if (document.visibilityState === "visible" && !loggingOutRef.current) {
        const now = Date.now();
        lastActivityRef.current = now;
        lastPingAt = now;
        void pingServer();
      }
    };

    const events: Array<keyof WindowEventMap> = [
      "mousemove",
      "mousedown",
      "keydown",
      "scroll",
      "touchstart",
    ];
    events.forEach((ev) => window.addEventListener(ev, markActivity, { passive: true }));
    document.addEventListener("visibilitychange", onVisibilityOrFocus);
    window.addEventListener("focus", onVisibilityOrFocus);

    const timer = window.setInterval(checkIdle, 15_000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, markActivity));
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
      window.removeEventListener("focus", onVisibilityOrFocus);
      window.clearInterval(timer);
    };
  }, [handleLogout]);

  return (
    <div className="min-h-screen bg-[#F1F5FB] text-[#0A1F4D] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0A1F4D] text-white">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-1.5">
            <Image
              src="/images/logo-emblem.png"
              alt="Logo GenBI PNL"
              width={40}
              height={40}
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="font-heading text-sm font-bold leading-tight">Admin GenBI PNL</p>
            <p className="text-[10px] text-blue-100/80 leading-tight mt-0.5">
              Sistem Pengelolaan Website GenBI Komisariat PNL
            </p>
            <p className="text-[10px] text-[#7DD3FC] mt-0.5">
              {isSupabase ? "Supabase Cloud" : "Mode Lokal"}
            </p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto no-scrollbar px-3 py-3 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "tap-scale flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#0B4FA3] text-white shadow"
                    : "text-blue-100/80 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-3">
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-xs font-bold truncate">{admin.fullName}</p>
            <p className="text-[11px] text-[#7DD3FC]">{getRoleLabel(admin.role)}</p>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout(false)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-500/80 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Keluar Panel
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/50"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="w-72 h-full bg-[#0A1F4D] text-white flex flex-col p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div>
                <span className="font-heading font-bold block leading-tight">Admin GenBI PNL</span>
                <span className="text-[10px] text-blue-100/80 block">
                  Sistem Pengelolaan Website GenBI PNL
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto no-scrollbar py-4 space-y-1">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium",
                      active ? "bg-[#0B4FA3] text-white" : "text-blue-100/80 hover:bg-white/10"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={() => void handleLogout(false)}
              className="flex items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-xs font-semibold text-white"
            >
              <LogOut className="h-4 w-4" />
              Keluar Panel
            </button>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-68 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka navigasi admin"
              className="lg:hidden rounded-xl border border-slate-200 p-2 text-[#0A1F4D]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-[#0A1F4D] truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs sm:text-sm text-slate-500 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#0B4FA3]/25 bg-[#F1F5FB] px-3.5 py-2 text-xs font-bold text-[#0B4FA3] hover:bg-[#0B4FA3] hover:text-white transition-colors shrink-0"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Lihat Situs Publik</span>
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-8">
          <PageSlide>{children}</PageSlide>
        </main>
      </div>
    </div>
  );
}

