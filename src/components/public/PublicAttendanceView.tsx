"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  HeartPulse,
  KeyRound,
  Loader2,
  Lock,
  MapPin,
  Search,
  Send,
  Upload,
  UserCheck,
  X,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import type {
  AttendanceAvailability,
} from "@/lib/attendance-utils";
import {
  formatAttendanceTimeWib,
  getAttendancePublicCode,
  getAttendanceStatusLabel,
} from "@/lib/attendance-utils";
import type { PublicAttendanceParticipant } from "@/lib/cms/attendance-store";
import { formatDateId, formatDateTimeId } from "@/lib/utils";
import type { AttendanceSession, AttendanceStatus } from "@/lib/types";

function LiveAttendanceCountdown({ targetIso }: { targetIso: string }) {
  const [text, setText] = useState("");

  useEffect(() => {
    const targetMs = new Date(targetIso).getTime();
    if (Number.isNaN(targetMs)) return;

    const update = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        setText("Waktu habis");
        return;
      }
      const totalSec = Math.floor(diff / 1000);
      const hrs = Math.floor(totalSec / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;
      setText(
        `${String(hrs).padStart(2, "0")}:${String(mins).padStart(
          2,
          "0"
        )}:${String(secs).padStart(2, "0")}`
      );
    };

    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  if (!text) return null;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-[#BAE6FD] backdrop-blur">
      <Clock className="h-3.5 w-3.5 shrink-0" />
      <span>
        Sisa Waktu: <span className="font-mono text-white">{text}</span>
      </span>
    </span>
  );
}

export function PublicAttendanceView({
  session,
  availability,
  participants: initialParticipants,
}: {
  session: Omit<AttendanceSession, "pinHash">;
  availability: AttendanceAvailability;
  participants: PublicAttendanceParticipant[];
}) {
  const prefersReduced = useReducedMotion();
  const statusSectionRef = useRef<HTMLDivElement | null>(null);

  const [participants, setParticipants] =
    useState<PublicAttendanceParticipant[]>(initialParticipants);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [status, setStatus] = useState<AttendanceStatus>("hadir");
  const [notes, setNotes] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [uploadingProof, setUploadingProof] = useState(false);
  const [pin, setPin] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    participantName: string;
    status: AttendanceStatus;
    isLate: boolean;
    recordedAt: string;
    updated: boolean;
  } | null>(null);

  const selectedParticipant = useMemo(
    () => participants.find((p) => p.participantKey === selectedKey) ?? null,
    [participants, selectedKey]
  );

  // Kelompokkan peserta per divisi dan filter real-time
  const groupedParticipants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map<string, PublicAttendanceParticipant[]>();

    for (const p of participants) {
      if (
        q &&
        !p.fullName.toLowerCase().includes(q) &&
        !p.divisionName.toLowerCase().includes(q)
      ) {
        continue;
      }
      const div = p.divisionName || "Umum";
      const list = map.get(div) ?? [];
      list.push(p);
      map.set(div, list);
    }

    return Array.from(map.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], "id")
    );
  }, [participants, searchQuery]);

  function handleSelectParticipant(p: PublicAttendanceParticipant) {
    if (p.alreadyAttended && !session.allowEdit) {
      setError(`${p.fullName} sudah tercatat absen pada sesi ini.`);
      return;
    }
    setSelectedKey(p.participantKey);
    setError(null);
    window.setTimeout(() => {
      statusSectionRef.current?.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: "nearest",
      });
    }, 60);
  }

  async function handleProofUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingProof(true);
    try {
      const fd = new FormData();
      fd.append("sessionCode", getAttendancePublicCode(session));
      fd.append("file", file);
      const res = await fetch("/api/public/attendance/proof", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal mengunggah foto bukti.");
        return;
      }
      setProofUrl(json.fileUrl as string);
    } catch {
      setError("Gagal mengunggah foto bukti.");
    } finally {
      setUploadingProof(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!selectedParticipant) {
      setError("Pilih nama Anda dari daftar terlebih dahulu.");
      return;
    }
    if ((status === "izin" || status === "sakit") && !notes.trim()) {
      setError("Tuliskan keterangan / alasan untuk status Izin atau Sakit.");
      return;
    }
    if (session.pinEnabled && !/^\d{4,6}$/.test(pin.trim())) {
      setError("Masukkan kode PIN sesi (4–6 digit angka) dari panitia.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/public/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.id,
          participantKey: selectedParticipant.participantKey,
          status,
          notes: status === "hadir" ? "" : notes.trim(),
          proofUrl: status === "hadir" ? "" : proofUrl,
          pin: pin.trim(),
          website: honeypot,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan kehadiran.");
        return;
      }

      setParticipants((prev) =>
        prev.map((p) =>
          p.participantKey === selectedParticipant.participantKey
            ? { ...p, alreadyAttended: true }
            : p
        )
      );

      setReceipt({
        participantName: json.participantName || selectedParticipant.fullName,
        status: json.status || status,
        isLate: Boolean(json.isLate),
        recordedAt: json.recordedAt || new Date().toISOString(),
        updated: Boolean(json.updated),
      });
    } catch {
      setError("Koneksi bermasalah saat mengirim absensi. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  // Kondisi 1: Belum dibuka
  if (availability.reason === "not_opened") {
    return (
      <div className="min-h-screen bg-[#F1F5FB] bg-tech-grid-light flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg rounded-3xl bg-white p-7 sm:p-9 text-center shadow-xl border border-slate-200 space-y-5">
          <div className="mx-auto w-24 h-24 relative">
            <Image
              src="/images/mascot-front.png"
              alt="Maskot GenBI PNL"
              fill
              className="object-contain"
            />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 border border-sky-200 px-3 py-1 text-xs font-bold text-sky-700">
            <CalendarClock className="h-3.5 w-3.5" />
            Belum Dibuka
          </span>
          <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-[#0A1F4D]">
            {session.title}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {availability.message}
          </p>
          {availability.opensAt && (
            <div className="rounded-2xl bg-[#F1F5FB] p-3 text-xs font-bold text-[#0B4FA3]">
              Jadwal Buka: {formatDateTimeId(availability.opensAt)} WIB
            </div>
          )}
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-[#0B4FA3] px-5 py-2.5 text-xs font-bold text-white"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  // Kondisi 2: Sudah ditutup / waktu habis
  if (!availability.open) {
    return (
      <div className="min-h-screen bg-[#F1F5FB] bg-tech-grid-light flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg rounded-3xl bg-white p-7 sm:p-9 text-center shadow-xl border border-slate-200 space-y-5">
          <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 border border-amber-200">
            <Lock className="h-8 w-8 text-amber-600" />
          </div>
          <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-[#0A1F4D]">
            {session.title}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {availability.message}
          </p>
          <p className="text-xs text-slate-500">
            Jika Anda berhalangan atau terlambat mengisi absensi, hubungi pengurus /
            Sekretaris Umum agar dapat ditandai secara manual.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-[#0B4FA3] px-5 py-2.5 text-xs font-bold text-white"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  // Kondisi 3: Layar Sukses
  if (receipt) {
    const statusBadgeClass =
      receipt.status === "hadir"
        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
        : receipt.status === "izin"
          ? "bg-amber-100 text-amber-800 border-amber-200"
          : "bg-rose-100 text-rose-800 border-rose-200";

    return (
      <div className="min-h-screen bg-[#F1F5FB] bg-tech-grid-light flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-md rounded-3xl bg-white p-7 sm:p-9 text-center shadow-xl border border-[#0B4FA3]/15 space-y-5"
        >
          <div className="mx-auto w-24 h-24 relative animate-float-slow">
            <Image
              src="/images/mascot-front.png"
              alt="Maskot GenBI PNL"
              fill
              className="object-contain"
            />
          </div>

          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>

          <div className="space-y-1.5">
            <h1 className="font-heading text-2xl font-extrabold text-[#0A1F4D]">
              {receipt.updated ? "Status Diperbarui!" : "Absensi Tercatat!"}
            </h1>
            <p className="text-sm font-bold text-[#0B4FA3]">
              {receipt.participantName}
            </p>
            <p className="text-xs text-slate-500">{session.title}</p>
          </div>

          <div className="rounded-2xl bg-[#F1F5FB] p-4 border border-slate-200 space-y-2">
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <span
                className={`rounded-full border px-3.5 py-1 text-xs font-extrabold ${statusBadgeClass}`}
              >
                Status: {getAttendanceStatusLabel(receipt.status)}
              </span>
              {receipt.status === "hadir" && (
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    receipt.isLate
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {receipt.isLate ? "Terlambat" : "Tepat Waktu"}
                </span>
              )}
            </div>
            <p className="text-xs font-semibold text-slate-600">
              Jam tercatat: {formatAttendanceTimeWib(receipt.recordedAt)}
            </p>
          </div>

          <div className="pt-1 flex flex-col sm:flex-row justify-center gap-2.5">
            {session.allowEdit && (
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="rounded-full border border-[#0B4FA3]/30 bg-white px-5 py-2.5 text-xs font-bold text-[#0B4FA3] hover:bg-blue-50"
              >
                Ubah Status Absensi
              </button>
            )}
            <Link
              href="/"
              className="rounded-full bg-[#0A1F4D] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0B4FA3]"
            >
              Ke Beranda
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F1F5FB] bg-tech-grid-light pb-14">
      {/* Header Kegiatan */}
      <div className="bg-hero-gradient text-white pt-8 pb-16 sm:pt-10 sm:pb-20 px-4">
        <div className="mx-auto max-w-2xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-[#BAE6FD]">
              <ClipboardCheck className="h-3.5 w-3.5" />
              Absensi Cepat GenBI PNL
            </span>
            {availability.closesAt && (
              <LiveAttendanceCountdown targetIso={availability.closesAt} />
            )}
          </div>

          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold leading-tight">
            {session.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-blue-100/90">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-[#38BDF8] shrink-0" />
              {formatDateId(session.eventDate)}
            </span>
            {session.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#38BDF8] shrink-0" />
                {session.location}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Konten Utama (3 Ketukan Cepat) */}
      <div className="mx-auto max-w-2xl px-4 -mt-10">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Ketukan 1: Cari & Pilih Nama */}
          <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-md border border-slate-200/80 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-base font-extrabold text-[#0A1F4D]">
                1. Pilih Nama Anda <span className="text-rose-500">*</span>
              </h2>
              <span className="text-xs font-bold text-[#0B4FA3]">
                {participants.length} nama
              </span>
            </div>

            {selectedParticipant ? (
              <div className="rounded-2xl bg-[#F1F5FB] border-2 border-[#0B4FA3] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B4FA3] text-white">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-heading text-sm sm:text-base font-extrabold text-[#0A1F4D] truncate">
                      {selectedParticipant.fullName}
                    </p>
                    <p className="text-xs font-semibold text-[#0B4FA3] truncate">
                      {selectedParticipant.divisionName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedKey(null);
                    setError(null);
                  }}
                  className="shrink-0 rounded-full bg-white border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Ganti
                </button>
              </div>
            ) : (
              <>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Ketik nama atau divisi Anda..."
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 pl-10 pr-10 py-3.5 text-sm sm:text-base font-medium text-[#0A1F4D] outline-none focus:bg-white focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Hapus pencarian"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
                  {groupedParticipants.length === 0 ? (
                    <p className="py-6 text-center text-xs sm:text-sm text-slate-500">
                      Nama &ldquo;{searchQuery}&rdquo; tidak ditemukan pada daftar peserta sesi ini.
                    </p>
                  ) : (
                    groupedParticipants.map(([divName, list]) => (
                      <div key={divName} className="space-y-1.5">
                        <p className="sticky top-0 z-10 bg-white/95 backdrop-blur py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#0B4FA3]">
                          {divName} ({list.length})
                        </p>
                        <div className="grid grid-cols-1 gap-1.5">
                          {list.map((p) => {
                            const lockedOut =
                              p.alreadyAttended && !session.allowEdit;
                            return (
                              <button
                                key={p.participantKey}
                                type="button"
                                disabled={lockedOut}
                                onClick={() => handleSelectParticipant(p)}
                                className={`w-full rounded-2xl border px-4 py-3 text-left flex items-center justify-between gap-2 transition-all ${
                                  lockedOut
                                    ? "bg-slate-50 border-slate-100 opacity-60 cursor-not-allowed"
                                    : "bg-white border-slate-200 hover:border-[#0B4FA3] hover:bg-[#F1F5FB]/60 active:scale-[0.99]"
                                }`}
                              >
                                <span className="text-sm font-bold text-[#0A1F4D]">
                                  {p.fullName}
                                </span>
                                {p.alreadyAttended && (
                                  <span
                                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                      session.allowEdit
                                        ? "bg-sky-50 text-sky-700"
                                        : "bg-emerald-50 text-emerald-700"
                                    }`}
                                  >
                                    {session.allowEdit
                                      ? "Sudah Absen (Ubah)"
                                      : "Sudah Absen"}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>

          {/* Honeypot */}
          <div aria-hidden="true" className="hidden">
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          {/* Ketukan 2: Status Kehadiran + Alasan / PIN */}
          <div
            ref={statusSectionRef}
            className="rounded-3xl bg-white p-5 sm:p-6 shadow-md border border-slate-200/80 space-y-4"
          >
            <h2 className="font-heading text-base font-extrabold text-[#0A1F4D]">
              2. Pilih Status Kehadiran <span className="text-rose-500">*</span>
            </h2>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              {(
                [
                  {
                    value: "hadir",
                    label: "Hadir",
                    icon: Check,
                    activeClass:
                      "border-emerald-600 bg-emerald-600 text-white shadow-lg shadow-emerald-600/25",
                    idleClass:
                      "border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100",
                  },
                  {
                    value: "izin",
                    label: "Izin",
                    icon: Clock,
                    activeClass:
                      "border-[#F5A800] bg-[#F5A800] text-[#0A1F4D] shadow-lg shadow-amber-500/25",
                    idleClass:
                      "border-amber-200 bg-amber-50/70 text-amber-800 hover:bg-amber-100",
                  },
                  {
                    value: "sakit",
                    label: "Sakit",
                    icon: HeartPulse,
                    activeClass:
                      "border-rose-600 bg-rose-600 text-white shadow-lg shadow-rose-600/25",
                    idleClass:
                      "border-rose-200 bg-rose-50/70 text-rose-800 hover:bg-rose-100",
                  },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = status === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setStatus(opt.value);
                      setError(null);
                    }}
                    className={`tap-scale min-h-[76px] rounded-2xl border-2 p-3 flex flex-col items-center justify-center gap-1.5 font-heading text-sm sm:text-base font-extrabold transition-all ${
                      active ? opt.activeClass : opt.idleClass
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {(status === "izin" || status === "sakit") && (
              <div className="space-y-3 pt-1">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="att-notes"
                      className="text-xs font-bold text-[#0A1F4D]"
                    >
                      Keterangan / Alasan <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] text-slate-400">
                      {notes.length}/200
                    </span>
                  </div>
                  <textarea
                    id="att-notes"
                    required
                    rows={3}
                    maxLength={200}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      status === "izin"
                        ? "Contoh: Sedang mengikuti jadwal kuliah / praktikum..."
                        : "Contoh: Demam dan sedang istirahat di rumah..."
                    }
                    className="w-full rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B82F6]"
                  />
                </div>

                {session.requireProof && (
                  <div className="rounded-2xl bg-[#F1F5FB] p-3.5 border border-slate-200 space-y-2">
                    <label className="block text-xs font-bold text-[#0A1F4D]">
                      Lampiran Foto Bukti / Surat (Opsional • Maks. 3 MB)
                    </label>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white border border-[#0B4FA3]/25 px-4 py-2 text-xs font-bold text-[#0B4FA3] hover:bg-blue-50">
                        {uploadingProof ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Mengunggah...
                          </>
                        ) : (
                          <>
                            <Upload className="h-3.5 w-3.5" />
                            Pilih Foto Bukti
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleProofUpload}
                          disabled={uploadingProof}
                          className="hidden"
                        />
                      </label>
                      {proofUrl && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" />
                          Bukti terunggah
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {session.pinEnabled && (
              <div className="rounded-2xl bg-indigo-50/70 border border-indigo-200/80 p-4 space-y-2">
                <label
                  htmlFor="att-pin-input"
                  className="flex items-center gap-1.5 text-xs font-extrabold text-[#0A1F4D]"
                >
                  <KeyRound className="h-4 w-4 text-[#0B4FA3]" />
                  Masukkan Kode PIN Sesi (dari Panitia di Lokasi){" "}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  id="att-pin-input"
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                  placeholder="4–6 digit PIN"
                  className="w-full rounded-xl border border-indigo-200 bg-white px-4 py-3 font-mono text-lg font-extrabold tracking-widest text-center text-[#0A1F4D] outline-none focus:border-[#0B4FA3]"
                />
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3 text-xs sm:text-sm font-semibold text-rose-700"
            >
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Ketukan 3: Kirim */}
          <button
            type="submit"
            disabled={submitting || uploadingProof}
            className="w-full tap-scale inline-flex items-center justify-center gap-2.5 rounded-full btn-genbi-glow px-8 py-4 text-base font-extrabold text-white shadow-lg disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Menyimpan Absensi...
              </>
            ) : (
              <>
                <Send className="h-5 w-5" />
                Kirim Absensi
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

