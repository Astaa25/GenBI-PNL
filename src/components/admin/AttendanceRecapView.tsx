"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, FileSpreadsheet, Search, Users } from "lucide-react";
import type { CrossSessionMemberRecap } from "@/lib/cms/attendance-store";
import { formatDateId } from "@/lib/utils";
import type { AttendanceSession } from "@/lib/types";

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

  const divisions = useMemo(
    () =>
      Array.from(
        new Set(initialRecap.map((m) => m.divisionName).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b, "id")),
    [initialRecap]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialRecap.filter((m) => {
      if (divisionFilter !== "all" && m.divisionName !== divisionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.divisionName.toLowerCase().includes(q)
      );
    });
  }, [initialRecap, searchQuery, divisionFilter]);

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
          Export Excel Lintas Sesi (.xlsx)
        </a>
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

      {/* Info Sesi Terhitung */}
      <div className="rounded-3xl bg-white p-5 border border-slate-200/90 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-sm font-extrabold text-[#0A1F4D] inline-flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#0B4FA3]" />
            Sesi yang Dihitung ({initialSessions.length})
          </h2>
        </div>
        {initialSessions.length === 0 ? (
          <p className="text-xs text-slate-500">
            Tidak ada sesi absensi pada rentang tanggal tersebut.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {initialSessions.map((s) => (
              <Link
                key={s.id}
                href={`/admin/attendance/${s.id}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FB] px-3 py-1 text-xs font-semibold text-[#0B4FA3] hover:bg-blue-100"
              >
                <span>{s.title}</span>
                <span className="text-slate-500">({formatDateId(s.eventDate)})</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Tabel Rekap Anggota */}
      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-base font-extrabold text-[#0A1F4D] inline-flex items-center gap-2">
            <Users className="h-4 w-4 text-[#0B4FA3]" />
            Persentase Kehadiran Anggota ({filtered.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari anggota..."
                className="rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs outline-none focus:border-[#3B82F6]"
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
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#F1F5FB] text-[11px] font-bold uppercase text-[#0A1F4D]">
              <tr>
                <th className="px-4 py-3">Nama Anggota</th>
                <th className="px-4 py-3">Divisi</th>
                <th className="px-4 py-3 text-center">Sesi</th>
                <th className="px-4 py-3 text-center">Hadir</th>
                <th className="px-4 py-3 text-center">Izin</th>
                <th className="px-4 py-3 text-center">Sakit</th>
                <th className="px-4 py-3 text-center">Belum</th>
                <th className="px-4 py-3">% Kehadiran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-slate-500">
                    Belum ada data rekap.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr key={m.participantKey} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-[#0A1F4D]">
                      {m.fullName}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{m.divisionName}</td>
                    <td className="px-4 py-3 text-center font-semibold">
                      {m.totalSessions}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-700">
                      {m.hadirCount}
                      {m.lateCount > 0 && (
                        <span className="ml-1 text-[10px] text-amber-700">
                          ({m.lateCount} telat)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-amber-700">
                      {m.izinCount}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-rose-600">
                      {m.sakitCount}
                    </td>
                    <td className="px-4 py-3 text-center text-slate-500">
                      {m.belumCount}
                    </td>
                    <td className="px-4 py-3 min-w-[140px]">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            style={{ width: `${m.attendanceRatePercent}%` }}
                            className={`h-full rounded-full ${
                              m.attendanceRatePercent >= 80
                                ? "bg-emerald-500"
                                : m.attendanceRatePercent >= 50
                                  ? "bg-[#F5A800]"
                                  : "bg-rose-500"
                            }`}
                          />
                        </div>
                        <span className="font-extrabold text-xs text-[#0A1F4D] w-11 text-right tabular-nums">
                          {m.attendanceRatePercent}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

