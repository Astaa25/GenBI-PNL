"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Lock,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
  Users,
  Vote as VoteIcon,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { VoteAvailability } from "@/lib/vote-utils";
import { validateVoterName } from "@/lib/vote-utils";
import { formatDateTimeId } from "@/lib/utils";
import type {
  VoteItem,
  VoteMemberSuggestion,
  VoteOption,
} from "@/lib/types";

function seededShuffleOptions(options: VoteOption[], seed: number): VoteOption[] {
  const sorted = [...options].sort((a, b) => a.sortOrder - b.sortOrder);
  if (sorted.length <= 1) return sorted;

  let state = seed >>> 0 || 1;
  const nextRand = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };

  for (let i = sorted.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [sorted[i], sorted[j]] = [sorted[j], sorted[i]];
  }
  return sorted;
}

function LiveWibCountdown({ targetIso, label }: { targetIso: string; label: string }) {
  const [remainingText, setRemainingText] = useState<string>("");

  useEffect(() => {
    const targetMs = new Date(targetIso).getTime();
    if (Number.isNaN(targetMs)) return;

    const update = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        setRemainingText("Waktu habis");
        return;
      }
      const totalSec = Math.floor(diff / 1000);
      const days = Math.floor(totalSec / 86400);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;
      const parts: string[] = [];
      if (days > 0) parts.push(`${days} hari`);
      parts.push(
        `${String(hours).padStart(2, "0")}:${String(mins).padStart(
          2,
          "0"
        )}:${String(secs).padStart(2, "0")}`
      );
      setRemainingText(parts.join(" "));
    };

    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  if (!remainingText) return null;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-[#BAE6FD] backdrop-blur">
      <Clock className="h-3.5 w-3.5 shrink-0" />
      <span>
        {label}: <span className="font-mono text-white">{remainingText}</span>
      </span>
    </span>
  );
}

export function PublicVoteView({
  vote,
  availability,
  memberSuggestions = [],
  shuffleSeed = 1,
}: {
  vote: VoteItem;
  availability: VoteAvailability;
  memberSuggestions?: VoteMemberSuggestion[];
  shuffleSeed?: number;
}) {
  const prefersReduced = useReducedMotion();

  const orderedOptions = useMemo(
    () =>
      vote.shuffleOptions
        ? seededShuffleOptions(vote.options, shuffleSeed)
        : [...vote.options].sort((a, b) => a.sortOrder - b.sortOrder),
    [vote.options, vote.shuffleOptions, shuffleSeed]
  );

  const [voterName, setVoterName] = useState("");
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [memberDropdownOpen, setMemberDropdownOpen] = useState(false);
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([]);
  const [honeypot, setHoneypot] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const localVotedBefore = useSyncExternalStore(
    (onStoreChange) => {
      const handler = () => onStoreChange();
      window.addEventListener("storage", handler);
      window.addEventListener("genbi-vote-local", handler);
      return () => {
        window.removeEventListener("storage", handler);
        window.removeEventListener("genbi-vote-local", handler);
      };
    },
    () => {
      try {
        return window.localStorage.getItem(`genbi_voted_${vote.id}`) === "1";
      } catch {
        return false;
      }
    },
    () => false
  );

  const filteredMembers = useMemo(() => {
    if (memberSuggestions.length === 0) return [];
    const q = voterName.trim().toLowerCase();
    if (!q) return memberSuggestions.slice(0, 40);
    return memberSuggestions
      .filter(
        (m) =>
          m.fullName.toLowerCase().includes(q) ||
          m.divisionName.toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [memberSuggestions, voterName]);

  const selectedOptions = orderedOptions.filter((o) =>
    selectedOptionIds.includes(o.id)
  );

  function toggleOption(optionId: string) {
    setError(null);
    if (vote.selectionMode === "single") {
      setSelectedOptionIds([optionId]);
      return;
    }

    setSelectedOptionIds((prev) => {
      if (prev.includes(optionId)) {
        return prev.filter((id) => id !== optionId);
      }
      if (prev.length >= vote.maxSelections) {
        setError(
          `Anda hanya dapat memilih maksimal ${vote.maxSelections} opsi pada voting ini.`
        );
        return prev;
      }
      return [...prev, optionId];
    });
  }

  function handlePreSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const nameCheck = validateVoterName(voterName);
    if (!nameCheck.ok) {
      setError(nameCheck.error);
      return;
    }

    if (vote.nameInputMode === "member_required" && !selectedMemberId) {
      const exactMatch = memberSuggestions.find(
        (m) =>
          m.fullName.trim().toLowerCase().replace(/\s+/g, " ") ===
          nameCheck.normalizedName
      );
      if (exactMatch) {
        setSelectedMemberId(exactMatch.id);
      } else {
        setError(
          "Silakan pilih nama Anda langsung dari daftar anggota aktif GenBI PNL."
        );
        return;
      }
    }

    if (selectedOptionIds.length === 0) {
      setError("Pilih minimal satu kandidat / opsi sebelum mengirim.");
      return;
    }

    setConfirmOpen(true);
  }

  async function submitConfirmedVote() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/public/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          voteId: vote.id,
          voterName: voterName.trim(),
          optionIds: selectedOptionIds,
          memberId: selectedMemberId,
          website: honeypot,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setConfirmOpen(false);
        setError(json.error || "Gagal mengirimkan suara.");
        return;
      }

      try {
        window.localStorage.setItem(`genbi_voted_${vote.id}`, "1");
        window.dispatchEvent(new Event("genbi-vote-local"));
      } catch {
        // abaikan
      }

      setConfirmOpen(false);
      setSubmittedAt(json.submittedAt || new Date().toISOString());
    } catch {
      setConfirmOpen(false);
      setError("Koneksi terputus saat mengirim suara. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  // Kondisi 1: Sesi belum dibuka sesuai jadwal
  if (availability.reason === "not_opened") {
    return (
      <div className="min-h-screen bg-[#F1F5FB] bg-tech-grid-light flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg rounded-3xl bg-white p-7 sm:p-9 text-center shadow-xl border border-slate-200 space-y-5">
          <div className="mx-auto w-28 h-28 relative">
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
            {vote.title}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {availability.message}
          </p>
          {availability.opensAt && (
            <div className="rounded-2xl bg-[#F1F5FB] p-3 text-xs font-bold text-[#0B4FA3]">
              Jadwal Buka: {formatDateTimeId(availability.opensAt)} WIB
            </div>
          )}
          <div className="pt-2 flex flex-wrap justify-center gap-2.5">
            <Link
              href="/vote"
              className="rounded-full bg-[#0B4FA3] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0A1F4D]"
            >
              Lihat Voting Lainnya
            </Link>
            <Link
              href="/"
              className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Ke Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Kondisi 2: Sesi ditutup (manual, waktu habis, atau kuota penuh)
  if (!availability.open) {
    const winners = availability.winnerLabels ?? [];
    return (
      <div className="min-h-screen bg-[#F1F5FB] bg-tech-grid-light flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg rounded-3xl bg-white p-7 sm:p-9 text-center shadow-xl border border-slate-200 space-y-5">
          <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 border border-amber-200">
            <Lock className="h-8 w-8 text-amber-600" />
          </div>
          <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-[#0A1F4D]">
            {vote.title}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {availability.message}
          </p>

          {winners.length > 0 && (
            <div className="rounded-2xl bg-[#F1F5FB] border border-[#0B4FA3]/20 p-4 space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0B4FA3]">
                <Crown className="h-4 w-4 text-[#F5A800]" />
                {winners.length > 1 ? "Pemenang (Seri)" : "Pemenang Voting"}
              </span>
              <p className="font-heading text-lg font-extrabold text-[#0A1F4D]">
                {winners.join(" & ")}
              </p>
            </div>
          )}

          <div className="pt-2 flex flex-wrap justify-center gap-2.5">
            <Link
              href="/vote"
              className="rounded-full bg-[#0B4FA3] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0A1F4D]"
            >
              Lihat Voting Terbuka
            </Link>
            <Link
              href="/"
              className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Ke Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Kondisi 3: Sudah pernah memilih atau baru saja berhasil kirim (TIDAK menampilkan hasil!)
  if (submittedAt || availability.alreadyVoted || localVotedBefore) {
    return (
      <div className="min-h-screen bg-[#F1F5FB] bg-tech-grid-light flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-lg rounded-3xl bg-white p-7 sm:p-10 text-center shadow-xl border border-[#0B4FA3]/15 space-y-5"
        >
          <div className="mx-auto w-28 h-28 relative animate-float-slow">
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

          <div className="space-y-2">
            <h1 className="font-heading text-2xl font-extrabold text-[#0A1F4D]">
              {submittedAt ? "Suara Anda Telah Tercatat!" : "Anda Sudah Memberikan Suara"}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {submittedAt
                ? `Terima kasih telah berpartisipasi pada "${vote.title}". Hasil bersifat rahasia dan akan direkapitulasi oleh pengurus BPH GenBI Komisariat PNL.`
                : `Perangkat ini sudah tercatat mengirimkan suara pada "${vote.title}". Satu pemilih hanya dapat mengirimkan satu suara.`}
            </p>
            {submittedAt && (
              <p className="text-xs font-semibold text-[#0B4FA3]">
                Waktu tercatat: {formatDateTimeId(submittedAt)} WIB
              </p>
            )}
          </div>

          <div className="pt-2 flex flex-wrap justify-center gap-2.5">
            <Link
              href="/vote"
              className="rounded-full bg-[#0B4FA3] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0A1F4D]"
            >
              Kembali ke Daftar Voting
            </Link>
            <Link
              href="/"
              className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Ke Beranda
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F1F5FB] bg-tech-grid-light pb-16">
      {/* Header Hero */}
      <div className="bg-hero-gradient text-white pt-10 pb-20 sm:pt-12 sm:pb-24 px-4">
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              href="/vote"
              className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3.5 py-1.5 text-xs font-bold text-[#BAE6FD] hover:bg-white/20 transition-colors"
            >
              <VoteIcon className="h-3.5 w-3.5" />
              E-Voting GenBI PNL
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              {availability.closesAt && (
                <LiveWibCountdown
                  targetIso={availability.closesAt}
                  label="Sisa Waktu"
                />
              )}
              {availability.hasQuotaLimit &&
                availability.remainingSlots !== null &&
                availability.remainingSlots !== undefined && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                    <Users className="h-3.5 w-3.5 text-[#38BDF8]" />
                    Sisa Kuota: {availability.remainingSlots} suara
                  </span>
                )}
            </div>
          </div>

          <h1 className="font-heading text-2xl sm:text-4xl font-extrabold leading-tight">
            {vote.title}
          </h1>
          {vote.description && (
            <p className="text-sm sm:text-base text-blue-100/95 leading-relaxed max-w-2xl">
              {vote.description}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3 text-xs text-blue-100/85 pt-1">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-4 w-4 text-[#38BDF8]" />
              Pilihan Anda bersifat rahasia &amp; hanya direkap BPH
            </span>
            {availability.closesAt && (
              <span>Tutup: {formatDateTimeId(availability.closesAt)} WIB</span>
            )}
          </div>
        </div>
      </div>

      {/* Form Kontainer Utama */}
      <div className="mx-auto max-w-3xl px-4 -mt-12 sm:-mt-14">
        <form onSubmit={handlePreSubmit} className="space-y-5">
          {/* Gambar Sampul Opsional */}
          {vote.coverImage && (
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-md">
              <div className="relative aspect-[21/9] w-full bg-[#0A1F4D]">
                <Image
                  src={vote.coverImage}
                  alt={vote.title}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
            </div>
          )}

          {/* Field Nama Pemilih */}
          <div className="rounded-3xl bg-white p-5 sm:p-7 shadow-md border border-slate-200/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="voter-name-input"
                className="block font-heading text-base font-extrabold text-[#0A1F4D]"
              >
                Nama Lengkap Anda <span className="text-rose-500">*</span>
              </label>
              {vote.nameInputMode !== "free" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-2.5 py-0.5 text-[11px] font-bold text-[#0B4FA3]">
                  <UserCheck className="h-3 w-3" />
                  {vote.nameInputMode === "member_required"
                    ? "Wajib dari Daftar Anggota Aktif"
                    : "Tersedia Saran Anggota Aktif"}
                </span>
              )}
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="voter-name-input"
                type="text"
                required
                minLength={3}
                maxLength={60}
                autoComplete="name"
                value={voterName}
                onFocus={() => {
                  if (memberSuggestions.length > 0) setMemberDropdownOpen(true);
                }}
                onChange={(e) => {
                  setVoterName(e.target.value);
                  setSelectedMemberId(null);
                  setError(null);
                  if (memberSuggestions.length > 0) setMemberDropdownOpen(true);
                }}
                placeholder={
                  vote.nameInputMode === "member_required"
                    ? "Ketik untuk mencari & memilih nama Anda..."
                    : "Masukkan nama lengkap (min. 3 huruf)..."
                }
                className="w-full rounded-2xl border border-slate-200 bg-white pl-10 pr-10 py-3.5 text-sm sm:text-base font-medium text-[#0A1F4D] outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
              />
              {voterName && (
                <button
                  type="button"
                  onClick={() => {
                    setVoterName("");
                    setSelectedMemberId(null);
                    setMemberDropdownOpen(true);
                  }}
                  aria-label="Hapus nama"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              )}

              {memberDropdownOpen && filteredMembers.length > 0 && (
                <div className="mt-2 max-h-60 overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl divide-y divide-slate-100">
                  {filteredMembers.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setVoterName(m.fullName);
                        setSelectedMemberId(m.id);
                        setMemberDropdownOpen(false);
                        setError(null);
                      }}
                      className="w-full px-4 py-2.5 text-left hover:bg-[#F1F5FB] flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="text-sm font-bold text-[#0A1F4D]">
                        {m.fullName}
                      </span>
                      <span className="text-[11px] font-semibold text-[#0B4FA3] bg-[#F1F5FB] px-2.5 py-0.5 rounded-full shrink-0">
                        {m.divisionName}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {selectedMemberId ? (
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Terverifikasi cocok dengan daftar anggota aktif GenBI PNL.
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                Gunakan nama asli (3–60 huruf, tanpa angka). Setiap nama hanya bisa memilih 1 kali.
              </p>
            )}
          </div>

          {/* Honeypot Anti-Bot */}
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

          {/* Kartu Pilihan Kandidat / Opsi */}
          <div className="rounded-3xl bg-white p-5 sm:p-7 shadow-md border border-slate-200/80 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-base sm:text-lg font-extrabold text-[#0A1F4D]">
                  Pilih Kandidat / Opsi Suara <span className="text-rose-500">*</span>
                </h2>
                <p className="text-xs text-slate-500">
                  {vote.selectionMode === "multiple"
                    ? `Anda dapat memilih hingga ${vote.maxSelections} opsi (${selectedOptionIds.length}/${vote.maxSelections} dipilih).`
                    : "Ketuk kartu di bawah untuk memilih 1 opsi."}
                </p>
              </div>
              {vote.selectionMode === "multiple" && (
                <span className="rounded-full bg-[#F1F5FB] px-3 py-1 text-xs font-extrabold text-[#0B4FA3]">
                  {selectedOptionIds.length} / {vote.maxSelections} dipilih
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {orderedOptions.map((opt) => {
                const selected = selectedOptionIds.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleOption(opt.id)}
                    className={`group relative rounded-2xl border-2 p-4 text-left transition-all flex flex-col gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
                      selected
                        ? "border-[#0B4FA3] bg-[#F1F5FB] shadow-md"
                        : "border-slate-200 bg-white hover:border-[#3B82F6]/50 hover:bg-slate-50/70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        {opt.photoUrl && (
                          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                            <Image
                              src={opt.photoUrl}
                              alt={opt.label}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="font-heading text-sm sm:text-base font-extrabold text-[#0A1F4D] leading-snug">
                            {opt.label}
                          </h3>
                          {opt.description && (
                            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                              {opt.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                          selected
                            ? "border-[#0B4FA3] bg-[#0B4FA3] text-white"
                            : "border-slate-300 bg-white text-transparent"
                        }`}
                      >
                        <Check className="h-4 w-4" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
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

          {/* Tombol Kirim Besar Mobile-Friendly */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full tap-scale inline-flex items-center justify-center gap-2.5 rounded-full btn-genbi-glow px-8 py-4 text-base font-extrabold text-white shadow-lg disabled:opacity-60"
          >
            <Send className="h-5 w-5" />
            Kirim Suara Sekarang
          </button>
        </form>
      </div>

      {/* Dialog Konfirmasi Sebelum Kirim */}
      <AnimatePresence>
        {confirmOpen && (
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="vote-confirm-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1F4D]/75 p-4 backdrop-blur-sm"
            onClick={() => !submitting && setConfirmOpen(false)}
          >
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReduced ? undefined : { opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5"
            >
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Konfirmasi Akhir
                </span>
                <h2
                  id="vote-confirm-title"
                  className="font-heading text-xl font-extrabold text-[#0A1F4D]"
                >
                  Yakin memilih pilihan ini?
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Suara yang sudah dikirim <strong>tidak dapat diubah atau ditarik kembali</strong>.
                </p>
              </div>

              <div className="rounded-2xl bg-[#F1F5FB] p-4 border border-[#0B4FA3]/15 space-y-1.5">
                <p className="text-xs font-semibold text-slate-500">
                  Pemilih: <span className="text-[#0A1F4D] font-bold">{voterName}</span>
                </p>
                <p className="text-xs font-semibold text-slate-500">Pilihan Anda:</p>
                <ul className="space-y-1">
                  {selectedOptions.map((o) => (
                    <li
                      key={o.id}
                      className="text-sm font-extrabold text-[#0B4FA3] flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      {o.label}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirmOpen(false)}
                  className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Periksa Ulang
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={submitConfirmedVote}
                  className="rounded-full btn-genbi-glow px-6 py-2.5 text-xs font-bold text-white disabled:opacity-60"
                >
                  {submitting ? "Mengirim..." : "Ya, Kirim Suara"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

