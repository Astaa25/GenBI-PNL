import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Calendar,
  ClipboardCheck,
  ClipboardList,
  FileText,
  FolderKanban,
  Gauge,
  Images,
  MessageSquare,
  Plus,
  Settings,
  Users,
  Vote,
} from "lucide-react";
import { getCurrentAdmin } from "@/lib/cms/auth";
import { getAdminCmsData } from "@/lib/cms/store";
import { getAdminFormsWithCounts } from "@/lib/cms/form-store";
import { getAdminVotesWithCounts } from "@/lib/cms/vote-store";
import { getAdminAttendanceSessionsWithStats } from "@/lib/cms/attendance-store";
import { isSupabaseSchemaReady } from "@/lib/supabase/health";
import { AdminShell } from "@/components/admin/AdminShell";
import { getStatusLabel } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  const isSuperAdmin = admin.role === "super_admin";
  const [data, isSupabase, formsResult, attendanceResult, votesResult] =
    await Promise.all([
      getAdminCmsData(),
      isSupabaseSchemaReady(),
      isSuperAdmin ? getAdminFormsWithCounts() : Promise.resolve(null),
      isSuperAdmin
        ? getAdminAttendanceSessionsWithStats()
        : Promise.resolve(null),
      isSuperAdmin ? getAdminVotesWithCounts() : Promise.resolve(null),
    ]);

  const activeMembers = data.members.filter((m) => m.isPublished);
  const activeDivisions = data.divisions;
  const publishedPosts = data.posts.filter((p) => p.status === "published").length;
  const pendingPosts = data.posts.filter(
    (p) => p.status === "pending_review" || p.status === "draft"
  ).length;
  const upcomingEvents = data.events.filter((e) => e.status === "upcoming");
  const unreadMessages = data.messages.filter((m) => m.status === "unread").length;
  const galleryCount = data.galleryItems.length;
  const allForms = formsResult?.forms ?? [];
  const activeFormsCount = allForms.filter((f) => f.status === "published").length;
  const allAttendance = attendanceResult?.sessions ?? [];
  const activeAttendanceCount = allAttendance.filter(
    (s) => s.status === "published"
  ).length;
  const activeVotesCount = votesResult
    ? votesResult.votes.filter((v) => v.status === "published").length
    : 0;

  const cards = [
    {
      label: "Pengurus Aktif",
      value: activeMembers.length,
      sub: `${activeDivisions.length} divisi aktif`,
      href: "/admin/members",
      icon: Users,
      color: "bg-blue-50 text-[#0B4FA3]",
    },
    {
      label: "Berita Terbit",
      value: publishedPosts,
      sub: `${pendingPosts} draf / menunggu persetujuan`,
      href: "/admin/posts",
      icon: FileText,
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Agenda Mendatang",
      value: upcomingEvents.length,
      sub: upcomingEvents[0]?.title ?? "Belum ada agenda baru",
      href: "/admin/events",
      icon: Calendar,
      color: "bg-amber-50 text-amber-700",
    },
    {
      label: "Pesan Belum Dibaca",
      value: unreadMessages,
      sub: `${data.messages.length} total aspirasi & buku tamu`,
      href: "/admin/messages",
      icon: MessageSquare,
      color: "bg-rose-50 text-rose-600",
    },
    {
      label: "Galeri Dokumentasi",
      value: galleryCount,
      sub: `${data.programs.length} program kerja`,
      href: "/admin/gallery",
      icon: Images,
      color: "bg-purple-50 text-purple-700",
    },
    ...(isSuperAdmin && formsResult
      ? [
          {
            label: "Formulir Aktif",
            value: activeFormsCount,
            sub: `${allForms.length} total formulir dinamis`,
            href: "/admin/forms",
            icon: ClipboardList,
            color: "bg-indigo-50 text-indigo-700",
          },
        ]
      : []),
    ...(isSuperAdmin && attendanceResult
      ? [
          {
            label: "Sesi Absensi Aktif",
            value: activeAttendanceCount,
            sub: `${allAttendance.length} total sesi absensi cepat`,
            href: "/admin/attendance",
            icon: ClipboardCheck,
            color: "bg-cyan-50 text-cyan-700",
          },
        ]
      : []),
    ...(isSuperAdmin && votesResult
      ? [
          {
            label: "Voting Berlangsung",
            value: activeVotesCount,
            sub: `${votesResult.votes.length} total sesi voting rahasia`,
            href: "/admin/votes",
            icon: Vote,
            color: "bg-sky-50 text-[#0B4FA3]",
          },
        ]
      : []),
  ];

  const quickActions = [
    {
      href: "/admin/posts",
      label: "Tulis Berita Baru",
      icon: Plus,
      primary: true,
    },
    ...(isSuperAdmin
      ? [
          { href: "/admin/attendance", label: "Kelola Absensi Cepat", icon: ClipboardCheck, primary: false },
          { href: "/admin/votes", label: "Kelola Voting Rahasia", icon: Vote, primary: false },
          { href: "/admin/forms", label: "Kelola Formulir", icon: ClipboardList, primary: false },
        ]
      : []),
    { href: "/admin/members", label: "Tambah Pengurus", icon: Users, primary: false },
    { href: "/admin/gallery", label: "Tambah Dokumentasi", icon: Images, primary: false },
    { href: "/admin/events", label: "Tambah Agenda", icon: Calendar, primary: false },
    { href: "/admin/programs", label: "Kelola Program", icon: FolderKanban, primary: false },
    { href: "/admin/settings", label: "Pengaturan Website", icon: Settings, primary: false },
  ];

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Dasbor Pengurus"
      subtitle={`Selamat datang, ${admin.fullName}. Kelola konten website GenBI Komisariat PNL.`}
    >
      <div className="space-y-8">
        {/* Info Bar */}
        <div className="flex items-center gap-3 rounded-2xl bg-[#0A1F4D]/5 border border-[#0B4FA3]/15 px-5 py-3.5">
          <Gauge className="h-4 w-4 text-[#0B4FA3] shrink-0" />
          <span className="text-xs font-semibold text-[#0A1F4D]">
            {isSupabase ? "Database Cloud (Supabase) aktif — data tersinkronisasi secara real-time." : "Berjalan dalam Mode Lokal. Jalankan schema.sql di Supabase untuk migrasi ke cloud."}
          </span>
        </div>

        {/* Metrics Cards */}
        <div>
          <h2 className="mb-4 font-heading text-base font-bold text-[#0A1F4D]">Ringkasan Konten</h2>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  href={card.href}
                  className="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-[#3B82F6]/40 transition-all group"
                >
                  <div className={`flex h-9 w-9 items-center justify-center rounded-xl mb-3 ${card.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="font-heading text-2xl font-extrabold text-[#0A1F4D] group-hover:text-[#0B4FA3] transition-colors">
                    {card.value}
                  </p>
                  <p className="mt-0.5 text-[11px] font-bold text-slate-600 leading-tight">{card.label}</p>
                  <p className="mt-1 text-[10px] text-slate-400 line-clamp-1">{card.sub}</p>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="rounded-3xl bg-white p-6 border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">Aksi Cepat</h2>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold transition-all ${
                    action.primary
                      ? "btn-genbi-glow text-white"
                      : "bg-[#F1F5FB] text-[#0A1F4D] hover:bg-blue-100 border border-slate-200/80"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{action.label}</span>
                </Link>
              );
            })}
          </div>

          {data.posts.some((p) => p.status === "pending_review") && (
            <div className="mt-4 rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900">
              <p className="font-bold">⚠ Artikel Menunggu Tinjauan Editor</p>
              <ul className="mt-2 space-y-1">
                {data.posts
                  .filter((p) => p.status === "pending_review")
                  .slice(0, 3)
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

        {/* Upcoming Events */}
        {upcomingEvents.length > 0 && (
          <div className="rounded-3xl bg-white p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-[#0B4FA3]" />
                <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">Agenda Mendatang</h2>
              </div>
              <Link href="/admin/events" className="text-xs font-bold text-[#0B4FA3] hover:underline">
                Kelola Agenda →
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {upcomingEvents.slice(0, 3).map((ev) => (
                <div key={ev.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0A1F4D] truncate">{ev.title}</p>
                    <p className="text-xs text-slate-500">{ev.location ?? "Lokasi belum diatur"}</p>
                  </div>
                  <span className="text-[11px] shrink-0 bg-blue-50 text-[#0B4FA3] font-bold rounded-full px-2.5 py-1">
                    {new Date(ev.eventDate).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}

