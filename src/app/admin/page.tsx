import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Calendar,
  FileText,
  FolderKanban,
  History,
  MessageSquare,
  Plus,
  Users,
} from "lucide-react";
import { getCurrentAdmin } from "@/lib/cms/auth";
import { getAdminCmsData } from "@/lib/cms/store";
import { isSupabaseSchemaReady } from "@/lib/supabase/health";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatDateTimeId, getStatusLabel } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  const [data, isSupabase] = await Promise.all([
    getAdminCmsData(),
    isSupabaseSchemaReady(),
  ]);
  const publishedPosts = data.posts.filter((p) => p.status === "published").length;
  const pendingPosts = data.posts.filter(
    (p) => p.status === "pending_review" || p.status === "draft"
  ).length;
  const upcomingEvents = data.events.filter((e) => e.status === "upcoming");
  const unreadMessages = data.messages.filter((m) => m.status === "unread").length;

  const cards = [
    {
      label: "Berita Terbit",
      value: publishedPosts,
      sub: `${pendingPosts} draf / menunggu persetujuan`,
      href: "/admin/posts",
      icon: FileText,
    },
    {
      label: "Agenda Mendatang",
      value: upcomingEvents.length,
      sub: upcomingEvents[0]?.title || "Belum ada agenda baru",
      href: "/admin/events",
      icon: Calendar,
    },
    {
      label: "Pesan Baru",
      value: unreadMessages,
      sub: `${data.messages.length} total aspirasi & buku tamu`,
      href: "/admin/messages",
      icon: MessageSquare,
    },
    {
      label: "Pengurus Terdaftar",
      value: data.members.length,
      sub: `${data.programs.length} program kerja aktif`,
      href: "/admin/members",
      icon: Users,
    },
  ];

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Dasbor Pengurus"
      subtitle={`Selamat datang, ${admin.fullName}. Kelola konten website GenBI Komisariat PNL secara langsung.`}
    >
      <div className="space-y-8">
        {/* Metrics */}
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.label}
                href={card.href}
                className="rounded-3xl bg-white p-6 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-[#3B82F6]/40 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {card.label}
                  </span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F1F5FB] text-[#0B4FA3]">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <p className="mt-3 font-heading text-3xl font-extrabold text-[#0A1F4D]">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-slate-500 truncate">{card.sub}</p>
              </Link>
            );
          })}
        </div>

        {/* Quick Actions & Next Event */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-3xl bg-white p-6 border border-slate-200/80 shadow-sm space-y-4">
            <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
              Aksi Cepat
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                href="/admin/posts"
                className="flex items-center gap-2 rounded-2xl btn-genbi-glow px-4 py-3 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" />
                Tulis Berita Baru
              </Link>
              <Link
                href="/admin/events"
                className="flex items-center gap-2 rounded-2xl bg-[#F1F5FB] px-4 py-3 text-xs font-bold text-[#0A1F4D] hover:bg-blue-100"
              >
                <Calendar className="h-4 w-4 text-[#0B4FA3]" />
                Tambah Agenda
              </Link>
              <Link
                href="/admin/programs"
                className="flex items-center gap-2 rounded-2xl bg-[#F1F5FB] px-4 py-3 text-xs font-bold text-[#0A1F4D] hover:bg-blue-100"
              >
                <FolderKanban className="h-4 w-4 text-[#0B4FA3]" />
                Kelola Program
              </Link>
              <Link
                href="/admin/settings"
                className="flex items-center gap-2 rounded-2xl bg-[#F1F5FB] px-4 py-3 text-xs font-bold text-[#0A1F4D] hover:bg-blue-100"
              >
                <Users className="h-4 w-4 text-[#0B4FA3]" />
                Atur Logo &amp; Teks Situs
              </Link>
              <Link
                href="/admin/settings?tab=contact"
                className="flex items-center gap-2 rounded-2xl bg-[#F1F5FB] px-4 py-3 text-xs font-bold text-[#0A1F4D] hover:bg-blue-100 sm:col-span-2"
              >
                <MessageSquare className="h-4 w-4 text-[#0B4FA3]" />
                Atur Kontak, Footer &amp; Medsos
              </Link>
            </div>

            {data.posts.some((p) => p.status === "pending_review") && (
              <div className="mt-4 rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900">
                <p className="font-bold">Artikel Menunggu Tinjauan Editor</p>
                <ul className="mt-2 space-y-1">
                  {data.posts
                    .filter((p) => p.status === "pending_review")
                    .map((p) => (
                      <li key={p.id}>
                        •{" "}
                        <Link href="/admin/posts" className="underline font-semibold">
                          {p.title}
                        </Link>{" "}
                        ({getStatusLabel(p.status)})
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 rounded-3xl bg-white p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-[#0B4FA3]" />
                <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
                  Aktivitas Terbaru (Audit Log)
                </h2>
              </div>
              <Link
                href="/admin/audit-logs"
                className="text-xs font-bold text-[#0B4FA3] hover:underline"
              >
                Lihat Semua →
              </Link>
            </div>

            <div className="divide-y divide-slate-100">
              {data.auditLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#0A1F4D]">
                      {log.summary}
                    </p>
                    <p className="text-xs text-slate-500">
                      {log.actorName} • {log.action}
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {formatDateTimeId(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

