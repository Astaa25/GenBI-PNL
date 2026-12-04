"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  FileSpreadsheet,
  Filter,
  Search,
  Users,
} from "lucide-react";
import {
  ATTENDANCE_SPREADSHEET_COLORS,
  formatPercentId,
  getAttendanceShortCode,
} from "@/lib/attendance-utils";
import type { CrossSessionMemberRecap } from "@/lib/cms/attendance-store";
import { formatDateId } from "@/lib/utils";
import type { AttendanceSession } from "@/lib/types";

type WarningFilter =
  | "all"
  | "low_pct"
  | "any_sp"
  | "Aman"
  | "SP 1"
  | "SP 2"
  | "SP 3";

type SortMode = "order" | "pct_asc" | "pct_desc" | "alpa_desc" | "name_asc";

function formatShortHeaderDate(dateIso: string): string {
  const parts = dateIso.split("-");
  if (parts.length !== 3) return dateIso;
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  const m = parseInt(parts[1], 10);
  const d = parts[2];
  return `${d}-${months[m - 1] ?? parts[1]}`;
}

export function AttendanceRecapView({
  initialSessions,
  initialRecap,
  initialFrom,
  initialTo,
  initialSessionIds,
}: {
  initialSessions: AttendanceSession[];
  initialRecap: CrossSessionMemberRecap[];
  initialFrom?: string;
  initialTo?: string;
  initialSessionIds?: string[];
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [divisionFilter, setDivisionFilter] = useState("all");
  const [warningFilter, setWarningFilter] = useState<WarningFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("order");

  const divisions = useMemo(
    () =>
      Array.from(
        new Set(initialRecap.map((m) => m.divisionName).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b, "id")),
    [initialRecap]
  );

  const overviewStats = useMemo(() => {
    const total = initialRecap.length;
    const lowCount = initialRecap.filter((m) => m.isLowAttendance).length;
    const sp1 = initialRecap.filter((m) => m.warningLevel === "SP 1").length;
    const sp2 = initialRecap.filter((m) => m.warningLevel === "SP 2").length;
    const sp3 = initialRecap.filter((m) => m.warningLevel === "SP 3").length;
    const avgPct =
      total > 0
        ? Math.round(
            (initialRecap.reduce((acc, m) => acc + m.attendanceRatePercent, 0) /
              total) *
              100
          ) / 100
        : 0;
    return { total, lowCount, sp1, sp2, sp3, avgPct };
  }, [initialRecap]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = initialRecap.filter((m) => {
      if (divisionFilter !== "all" && m.divisionName !== divisionFilter) {
        return false;
      }
      if (warningFilter === "low_pct" && !m.isLowAttendance) return false;
      if (warningFilter === "any_sp" && m.warningLevel === "Aman") return false;
      if (
        (warningFilter === "Aman" ||
          warningFilter === "SP 1" ||
          warningFilter === "SP 2" ||
          warningFilter === "SP 3") &&
        m.warningLevel !== warningFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.divisionName.toLowerCase().includes(q) ||
        m.warningLevel.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (sortMode === "pct_asc") {
      sorted.sort((a, b) => a.attendanceRatePercent - b.attendanceRatePercent);
    } else if (sortMode === "pct_desc") {
      sorted.sort((a, b) => b.attendanceRatePercent - a.attendanceRatePercent);
    } else if (sortMode === "alpa_desc") {
      sorted.sort(
        (a, b) =>
          b.alpaCount - a.alpaCount ||
          a.attendanceRatePercent - b.attendanceRatePercent
      );
    } else if (sortMode === "name_asc") {
      sorted.sort((a, b) => a.fullName.localeCompare(b.fullName, "id"));
    } else {
      sorted.sort(
        (a, b) =>
          a.memberSortOrder - b.memberSortOrder ||
          a.fullName.localeCompare(b.fullName, "id")
      );
    }
    return sorted;
  }, [initialRecap, searchQuery, divisionFilter, warningFilter, sortMode]);

  const exportParams = new URLSearchParams();
  if (initialFrom) exportParams.set("from", initialFrom);
  if (initialTo) exportParams.set("to", initialTo);
  if (initialSessionIds && initialSessionIds.length > 0) {
    exportParams.set("sessionIds", initialSessionIds.join(","));
  }
  const exportHref = `/api/admin/attendance/recap/export?${exportParams.toString()}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/attendance"
          className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-bold text-[#0A1F4D] hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Daftar Sesi
        </Link>

        <a
          href={exportHref}
          className="inline-flex items-center gap-1.5 rounded-full btn-genbi-glow px-5 py-2.5 text-xs font-bold text-white"
        >
          <FileSpreadsheet className="h-4 w-4" />
          Export Excel Rekap Lengkap (.xlsx)
        </a>
      </div>

      {/* Ringkasan Statistik Rekap */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-3xl bg-white p-5 border border-slate-200/90 shadow-sm">
          <p className="text-xs font-bold text-slate-500">Total Anggota Terevaluasi</p>
          <p className="mt-2 font-heading text-3xl font-extrabold text-[#0A1F4D]">
            {overviewStats.total}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Dari {initialSessions.length} sesi aktif/selesai
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 border border-[#6AA84F]/45 shadow-sm">
          <p className="text-xs font-bold text-[#14532D]">Rata-rata Persentase Nilai</p>
          <p className="mt-2 font-heading text-3xl font-extrabold text-[#14532D]">
            {formatPercentId(overviewStats.avgPct)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            H=100%, S=50%, I=30%, A=0%
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setWarningFilter((f) => (f === "low_pct" ? "all" : "low_pct"))
          }
          className="text-left rounded-3xl bg-white p-5 border border-amber-300 shadow-sm hover:bg-yellow-50/50 transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#0A1F4D]">Di Bawah 70%</p>
            <span
              className="rounded px-2 py-0.5 text-[10px] font-extrabold text-[#0A1F4D]"
              style={{ backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.nameStabilo.bg }}
            >
              Stabilo Kuning
            </span>
          </div>
          <p className="mt-2 font-heading text-3xl font-extrabold text-[#B45309]">
            {overviewStats.lowCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Klik untuk filter nama &lt; 70%</p>
        </button>

        <button
          type="button"
          onClick={() =>
            setWarningFilter((f) => (f === "any_sp" ? "all" : "any_sp"))
          }
          className="text-left rounded-3xl bg-white p-5 border border-rose-200 shadow-sm hover:bg-rose-50/40 transition-colors"
        >
          <p className="text-xs font-bold text-rose-700 inline-flex items-center gap-1">
            <AlertTriangle className="h-3.5 w-3.5" />
            Peringatan Alpa (SP)
          </p>
          <p className="mt-2 font-heading text-3xl font-extrabold text-rose-700">
            {overviewStats.sp1 + overviewStats.sp2 + overviewStats.sp3}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-slate-600">
            SP 1: {overviewStats.sp1} • SP 2: {overviewStats.sp2} • SP 3: {overviewStats.sp3}
          </p>
        </button>
      </div>

      {/* Filter Tanggal Server-side */}
      <form
        method="GET"
        className="rounded-3xl bg-white p-5 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-end gap-3"
      >
        <div className="flex-1">
          <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
            Dari Tanggal
          </label>
          <input
            type="date"
            name="from"
            defaultValue={initialFrom ?? ""}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex-1">
          <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
            Sampai Tanggal
          </label>
          <input
            type="date"
            name="to"
            defaultValue={initialTo ?? ""}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="rounded-xl bg-[#0B4FA3] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0A1F4D]"
          >
            Terapkan Rentang
          </button>
          {(initialFrom || initialTo) && (
            <Link
              href="/admin/attendance/recap"
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Reset
            </Link>
          )}
        </div>
      </form>

      {/* Legenda Warna, Bobot Nilai & Aturan SP */}
      <div className="rounded-3xl bg-white p-5 border border-slate-200/90 shadow-sm flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-extrabold text-[#0A1F4D] mr-1">Warna &amp; Bobot:</span>
          {(
            ["hadir", "sakit", "izin", "alpa", "tidak_ada", "non_batch"] as const
          ).map((key) => {
            const c = ATTENDANCE_SPREADSHEET_COLORS[key];
            return (
              <span
                key={key}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300/70 px-2.5 py-1 font-bold"
                style={{ backgroundColor: c.bg, color: c.text }}
              >
                {c.shortCode ? `[${c.shortCode}] ` : ""}
                {c.label}
                {c.weightLabel !== "-" ? ` (${c.weightLabel})` : ""}
              </span>
            );
          })}
          <span
            className="inline-flex items-center gap-1.5 rounded-lg border border-yellow-500 px-2.5 py-1 font-bold"
            style={{
              backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.nameStabilo.bg,
              color: ATTENDANCE_SPREADSHEET_COLORS.nameStabilo.text,
            }}
          >
            Nama &lt; 70% = Kuning Stabilo
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-bold">
          <span className="text-[#0A1F4D]">Aturan Warning:</span>
          <span className="rounded-md bg-[#FFD966] px-2 py-0.5 text-[#713F12]">
            2 Alpa = SP 1
          </span>
          <span className="rounded-md bg-[#E06666] px-2 py-0.5 text-white">
            4 Alpa = SP 2
          </span>
          <span className="rounded-md bg-red-700 px-2 py-0.5 text-white">
            6 Alpa = SP 3
          </span>
        </div>
      </div>

      {/* Matriks Rekap Absensi Kehadiran */}
      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-base font-extrabold text-[#0A1F4D] inline-flex items-center gap-2">
            <Users className="h-4 w-4 text-[#0B4FA3]" />
            Matriks Rekap Absensi Kehadiran ({filtered.length} anggota)
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari anggota..."
                className="rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs outline-none focus:border-[#3B82F6] w-44 sm:w-52"
              />
            </div>

            <select
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0A1F4D]"
            >
              <option value="all">Semua Divisi</option>
              {divisions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5">
              <Filter className="h-3.5 w-3.5 text-[#0B4FA3]" />
              <select
                value={warningFilter}
                onChange={(e) => setWarningFilter(e.target.value as WarningFilter)}
                className="bg-transparent text-xs font-semibold text-[#0A1F4D] outline-none"
              >
                <option value="all">Semua Status</option>
                <option value="low_pct">Persentase &lt; 70% (Stabilo)</option>
                <option value="any_sp">Semua Warning (SP 1-3)</option>
                <option value="SP 1">SP 1 (2-3 Alpa)</option>
                <option value="SP 2">SP 2 (4-5 Alpa)</option>
                <option value="SP 3">SP 3 (6+ Alpa)</option>
                <option value="Aman">Aman</option>
              </select>
            </div>

            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0A1F4D]"
            >
              <option value="order">Urutan Pengurus</option>
              <option value="pct_asc">Persentase Terendah</option>
              <option value="pct_desc">Persentase Tertinggi</option>
              <option value="alpa_desc">Alpa Terbanyak</option>
              <option value="name_asc">Nama (A-Z)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr
                className="text-[11px] font-extrabold text-[#0A1F4D]"
                style={{ backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.headerPrimary.bg }}
              >
                <th
                  rowSpan={3}
                  className="sticky left-0 z-20 border border-slate-700/40 px-2.5 py-2 text-center w-10"
                  style={{ backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.headerPrimary.bg }}
                >
                  No
                </th>
                <th
                  rowSpan={3}
                  className="sticky left-10 z-20 border border-slate-700/40 px-3 py-2 min-w-[210px] shadow-[2px_0_6px_rgba(0,0,0,0.06)]"
                  style={{ backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.headerPrimary.bg }}
                >
                  Nama Lengkap
                </th>
                {initialSessions.length > 0 && (
                  <th
                    colSpan={initialSessions.length}
                    className="border border-slate-700/40 px-2 py-1.5 text-center"
                  >
                    Rekap Absensi Kehadiran
                  </th>
                )}
                <th
                  colSpan={4}
                  rowSpan={2}
                  className="border border-slate-700/40 px-2 py-1.5 text-center"
                >
                  Keterangan
                </th>
                <th rowSpan={3} className="border border-slate-700/40 px-2.5 py-2 text-center">
                  Total
                </th>
                <th rowSpan={3} className="border border-slate-700/40 px-2.5 py-2 text-center">
                  Nilai
                </th>
                <th rowSpan={3} className="border border-slate-700/40 px-3 py-2 text-center">
                  Warning
                </th>
                <th rowSpan={3} className="border border-slate-700/40 px-3 py-2 text-center">
                  Persentase
                </th>
              </tr>

              {initialSessions.length > 0 && (
                <tr
                  className="text-[10px] font-bold text-[#0A1F4D]"
                  style={{ backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.headerSecondary.bg }}
                >
                  {initialSessions.map((s) => (
                    <th
                      key={`${s.id}-date`}
                      className="border border-slate-700/40 px-1.5 py-1 text-center whitespace-nowrap"
                    >
                      {formatShortHeaderDate(s.eventDate)}
                    </th>
                  ))}
                </tr>
              )}

              <tr className="text-[11px] font-extrabold text-[#0A1F4D]">
                {initialSessions.map((s, idx) => (
                  <th
                    key={`${s.id}-code`}
                    title={`${s.agendaCode || s.code || `S${idx + 1}`}: ${s.title} (${formatDateId(s.eventDate)})`}
                    className="border border-slate-700/40 px-1.5 py-1 text-center whitespace-nowrap"
                    style={{ backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.headerPrimary.bg }}
                  >
                    <Link
                      href={`/admin/attendance/${s.id}`}
                      className="underline-offset-2 hover:underline"
                    >
                      {s.agendaCode || s.code || `S${idx + 1}`}
                    </Link>
                  </th>
                ))}
                <th
                  className="border border-slate-700/40 px-2.5 py-1 text-center"
                  style={{
                    backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.hadir.bg,
                    color: ATTENDANCE_SPREADSHEET_COLORS.hadir.text,
                  }}
                >
                  H
                </th>
                <th
                  className="border border-slate-700/40 px-2.5 py-1 text-center"
                  style={{
                    backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.sakit.bg,
                    color: ATTENDANCE_SPREADSHEET_COLORS.sakit.text,
                  }}
                >
                  S
                </th>
                <th
                  className="border border-slate-700/40 px-2.5 py-1 text-center"
                  style={{
                    backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.izin.bg,
                    color: ATTENDANCE_SPREADSHEET_COLORS.izin.text,
                  }}
                >
                  I
                </th>
                <th
                  className="border border-slate-700/40 px-2.5 py-1 text-center"
                  style={{
                    backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.alpa.bg,
                    color: ATTENDANCE_SPREADSHEET_COLORS.alpa.text,
                  }}
                >
                  A
                </th>
              </tr>
            </thead>

            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={10 + initialSessions.length}
                    className="px-6 py-10 text-center text-slate-500"
                  >
                    Belum ada data rekap untuk filter ini.
                  </td>
                </tr>
              ) : (
                filtered.map((m, idx) => {
                  const rowBgName = m.isLowAttendance
                    ? ATTENDANCE_SPREADSHEET_COLORS.nameStabilo.bg
                    : "#FFFFFF";
                  return (
                    <tr key={m.participantKey} className="hover:brightness-95">
                      <td className="sticky left-0 z-10 border border-slate-300 bg-white px-2.5 py-2 text-center font-semibold text-[#0A1F4D] tabular-nums">
                        {idx + 1}
                      </td>
                      <td
                        className="sticky left-10 z-10 border border-slate-300 px-3 py-2 font-bold text-[#0A1F4D] shadow-[2px_0_6px_rgba(0,0,0,0.05)] whitespace-nowrap"
                        style={{ backgroundColor: rowBgName }}
                        title={
                          m.isLowAttendance
                            ? `${m.fullName} — Persentase di bawah 70% (${formatPercentId(m.attendanceRatePercent)})`
                            : `${m.fullName} (${m.divisionName})`
                        }
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span>{m.fullName}</span>
                          <div className="flex items-center gap-1">
                            {m.batchStatus === "batch_1_only" && (
                              <span className="rounded bg-[#434343] px-1.5 py-0.5 text-[9px] font-bold text-white">
                                Batch 1
                              </span>
                            )}
                            {m.batchStatus === "batch_2_only" && (
                              <span className="rounded bg-[#434343] px-1.5 py-0.5 text-[9px] font-bold text-white">
                                Batch 2
                              </span>
                            )}
                            {m.isLowAttendance && (
                              <span className="rounded bg-[#0A1F4D]/10 px-1.5 py-0.5 text-[9px] font-extrabold text-[#0A1F4D]">
                                &lt;70%
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {initialSessions.map((s) => {
                        const st = m.sessionStatuses[s.id] ?? "tidak_ada";
                        const token = ATTENDANCE_SPREADSHEET_COLORS[st];
                        return (
                          <td
                            key={`${m.participantKey}-${s.id}`}
                            className="border border-slate-300 px-2 py-2 text-center font-bold tabular-nums"
                            style={{ backgroundColor: token.bg, color: token.text }}
                            title={`${m.fullName} • ${s.agendaCode || s.title}: ${token.label}`}
                          >
                            {getAttendanceShortCode(st)}
                          </td>
                        );
                      })}

                      <td
                        className="border border-slate-300 px-2.5 py-2 text-center font-bold tabular-nums"
                        style={{
                          backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.hadir.bg,
                          color: ATTENDANCE_SPREADSHEET_COLORS.hadir.text,
                        }}
                      >
                        {m.hadirCount}
                      </td>
                      <td
                        className="border border-slate-300 px-2.5 py-2 text-center font-bold tabular-nums"
                        style={{
                          backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.sakit.bg,
                          color: ATTENDANCE_SPREADSHEET_COLORS.sakit.text,
                        }}
                      >
                        {m.sakitCount}
                      </td>
                      <td
                        className="border border-slate-300 px-2.5 py-2 text-center font-bold tabular-nums"
                        style={{
                          backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.izin.bg,
                          color: ATTENDANCE_SPREADSHEET_COLORS.izin.text,
                        }}
                      >
                        {m.izinCount}
                      </td>
                      <td
                        className="border border-slate-300 px-2.5 py-2 text-center font-bold tabular-nums"
                        style={{
                          backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.alpa.bg,
                          color: ATTENDANCE_SPREADSHEET_COLORS.alpa.text,
                        }}
                      >
                        {m.alpaCount}
                      </td>

                      <td className="border border-slate-300 bg-white px-2.5 py-2 text-center font-bold text-[#0A1F4D] tabular-nums">
                        {m.totalSessions}
                      </td>
                      <td className="border border-slate-300 bg-white px-2.5 py-2 text-center font-bold text-[#0A1F4D] tabular-nums">
                        {m.weightedScore.toFixed(1).replace(".", ",")}
                      </td>
                      <td
                        className={`border border-slate-300 px-3 py-2 text-center font-extrabold whitespace-nowrap ${
                          m.warningLevel === "SP 3"
                            ? "bg-red-700 text-white"
                            : m.warningLevel === "SP 2"
                              ? "bg-[#E06666] text-white"
                              : m.warningLevel === "SP 1"
                                ? "bg-[#FFD966] text-[#713F12]"
                                : "bg-white text-[#0A1F4D]"
                        }`}
                      >
                        {m.warningLevel}
                      </td>
                      <td
                        className="border border-slate-300 px-3 py-2 text-center font-extrabold tabular-nums whitespace-nowrap"
                        style={{
                          backgroundColor: m.isLowAttendance
                            ? ATTENDANCE_SPREADSHEET_COLORS.pctLow.bg
                            : ATTENDANCE_SPREADSHEET_COLORS.pctPass.bg,
                          color: "#0A1F4D",
                        }}
                      >
                        {formatPercentId(m.attendanceRatePercent)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Daftar Kode, Tanggal & Agenda (Mengikuti Kolom Referensi PDF/Excel) */}
      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-sm sm:text-base font-extrabold text-[#0A1F4D] inline-flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#0B4FA3]" />
            Daftar Agenda Kegiatan ({initialSessions.length})
          </h2>
          <span className="text-[11px] font-semibold text-slate-500">
            U[Nomor] = Kegiatan Umum • D[Nomor] = Kegiatan Divisi
          </span>
        </div>

        {initialSessions.length === 0 ? (
          <p className="p-6 text-xs text-slate-500">
            Tidak ada sesi absensi pada rentang tanggal tersebut.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead
                className="font-extrabold text-[#0A1F4D]"
                style={{ backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.headerPrimary.bg }}
              >
                <tr>
                  <th className="px-4 py-2.5 w-20 text-center">Kode</th>
                  <th className="px-4 py-2.5 w-40">Tanggal</th>
                  <th className="px-4 py-2.5">Agenda</th>
                  <th className="px-4 py-2.5 w-28 text-center">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialSessions.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-center font-mono font-extrabold text-[#0A1F4D]">
                      {s.agendaCode || s.code || `S${idx + 1}`}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                      {formatDateId(s.eventDate)}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-[#0A1F4D]">
                      {s.title}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <Link
                        href={`/admin/attendance/${s.id}`}
                        className="inline-flex rounded-full bg-[#F1F5FB] px-3 py-1 text-[11px] font-bold text-[#0B4FA3] hover:bg-blue-100"
                      >
                        Buka Sesi
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
