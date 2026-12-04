import { formatDateTimeId } from "@/lib/utils";
import type {
  VoteItem,
  VoteNameInputMode,
  VoteOption,
  VoteResponseItem,
} from "@/lib/types";

/**
 * Menghapus tag HTML / karakter kontrol dan merapikan spasi berlebih pada input teks bebas.
 */
export function sanitizePlainText(input: string, maxLength = 300): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

/**
 * Menormalisasi nama pemilih agar pengecekan duplikat konsisten (lowercase, trim, 1 spasi).
 */
export function normalizeVoterName(name: string): string {
  return name
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

const VALID_VOTER_NAME_REGEX = /^[\p{L}\s.'-]+$/u;
const HAS_LETTER_REGEX = /\p{L}/gu;

/**
 * Validasi nama pemilih: 3..60 karakter, hanya huruf, spasi, titik, apostrof, dan tanda hubung.
 */
export function validateVoterName(
  rawName: string
):
  | { ok: true; voterName: string; normalizedName: string }
  | { ok: false; error: string } {
  const cleaned = rawName.normalize("NFKC").trim().replace(/\s+/g, " ");
  if (cleaned.length < 3) {
    return { ok: false, error: "Nama lengkap minimal 3 karakter." };
  }
  if (cleaned.length > 60) {
    return { ok: false, error: "Nama lengkap maksimal 60 karakter." };
  }
  if (!VALID_VOTER_NAME_REGEX.test(cleaned)) {
    return {
      ok: false,
      error: "Nama hanya boleh berisi huruf, spasi, titik, apostrof, dan tanda hubung.",
    };
  }
  const letters = cleaned.match(HAS_LETTER_REGEX) ?? [];
  if (letters.length < 2) {
    return { ok: false, error: "Masukkan nama lengkap yang valid." };
  }

  return {
    ok: true,
    voterName: cleaned,
    normalizedName: normalizeVoterName(cleaned),
  };
}

/**
 * Deteksi respons voting mencurigakan secara otomatis (hanya penanda bagi admin, tidak menghapus otomatis).
 */
export function detectSuspiciousVote(input: {
  voterName: string;
  isMemberMatch: boolean;
  nameInputMode: VoteNameInputMode;
  recentSameDeviceCount?: number;
}): { flagged: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const trimmed = input.voterName.trim().replace(/\s+/g, " ");
  const lettersOnly = trimmed.replace(/[^a-zA-Z\p{L}]/gu, "");

  if (lettersOnly.length < 4) {
    reasons.push("Nama sangat pendek");
  }

  if (/[^\p{L}\s.'-]/u.test(trimmed)) {
    reasons.push("Mengandung angka atau simbol tidak wajar");
  }

  // Karakter berulang (contoh: "aaaa", "zzzz", atau hampir semua huruf sama)
  if (/(.)\1{2,}/iu.test(lettersOnly)) {
    reasons.push("Pola karakter berulang tidak wajar");
  } else if (lettersOnly.length >= 4) {
    const distinctCount = new Set(lettersOnly.toLowerCase()).size;
    if (distinctCount <= 2) {
      reasons.push("Variasi huruf sangat minim");
    }
  }

  if (input.nameInputMode === "free_flag_non_member" && !input.isMemberMatch) {
    reasons.push("Tidak cocok dengan daftar anggota");
  }

  if ((input.recentSameDeviceCount ?? 0) >= 1) {
    reasons.push("Beberapa suara dalam waktu singkat dari perangkat/jaringan sama");
  }

  return {
    flagged: reasons.length > 0,
    reasons,
  };
}

export interface VoteAvailability {
  open: boolean;
  reason?: "inactive" | "not_opened" | "closed_manual" | "deadline_passed" | "limit_reached";
  message?: string;
  opensAt?: string | null;
  closesAt?: string | null;
  maxRespondents?: number | null;
  hasQuotaLimit?: boolean;
  remainingSlots?: number | null;
  alreadyVoted?: boolean;
  winnerLabels?: string[];
}

export function evaluateVoteAvailability(
  vote: VoteItem,
  validCount: number,
  options?: {
    alreadyVoted?: boolean;
    now?: Date;
    winnerLabels?: string[];
  }
): VoteAvailability {
  const nowMs = (options?.now ?? new Date()).getTime();
  const alreadyVoted = Boolean(options?.alreadyVoted);
  const maxResp =
    typeof vote.maxRespondents === "number" && vote.maxRespondents > 0
      ? vote.maxRespondents
      : null;

  if (vote.status === "draft") {
    return {
      open: false,
      reason: "inactive",
      message: "Sesi voting masih berstatus draf dan belum dipublikasikan.",
      opensAt: vote.opensAt || null,
      closesAt: vote.closesAt || null,
      maxRespondents: maxResp,
      hasQuotaLimit: maxResp !== null,
      remainingSlots: maxResp !== null ? Math.max(0, maxResp - validCount) : null,
      alreadyVoted,
    };
  }

  if (vote.status === "closed") {
    return {
      open: false,
      reason: "closed_manual",
      message: "Sesi voting ini telah ditutup oleh pengurus GenBI PNL.",
      opensAt: vote.opensAt || null,
      closesAt: vote.closesAt || null,
      maxRespondents: maxResp,
      hasQuotaLimit: maxResp !== null,
      remainingSlots: maxResp !== null ? Math.max(0, maxResp - validCount) : null,
      alreadyVoted,
      winnerLabels: vote.announceWinner ? options?.winnerLabels ?? [] : [],
    };
  }

  if (vote.opensAt) {
    const openMs = new Date(vote.opensAt).getTime();
    if (!Number.isNaN(openMs) && nowMs < openMs) {
      return {
        open: false,
        reason: "not_opened",
        message: `Sesi voting belum dibuka. Jadwal mulai: ${formatDateTimeId(vote.opensAt)} WIB.`,
        opensAt: vote.opensAt,
        closesAt: vote.closesAt || null,
        maxRespondents: maxResp,
        hasQuotaLimit: maxResp !== null,
        remainingSlots: maxResp !== null ? Math.max(0, maxResp - validCount) : null,
        alreadyVoted,
      };
    }
  }

  if (vote.closesAt) {
    const closeMs = new Date(vote.closesAt).getTime();
    if (!Number.isNaN(closeMs) && nowMs >= closeMs) {
      return {
        open: false,
        reason: "deadline_passed",
        message: "Waktu pengisian voting ini telah berakhir.",
        opensAt: vote.opensAt || null,
        closesAt: vote.closesAt,
        maxRespondents: maxResp,
        hasQuotaLimit: maxResp !== null,
        remainingSlots: maxResp !== null ? Math.max(0, maxResp - validCount) : null,
        alreadyVoted,
        winnerLabels: vote.announceWinner ? options?.winnerLabels ?? [] : [],
      };
    }
  }

  if (maxResp !== null && validCount >= maxResp) {
    return {
      open: false,
      reason: "limit_reached",
      message: "Kuota responden untuk sesi voting ini telah penuh.",
      opensAt: vote.opensAt || null,
      closesAt: vote.closesAt || null,
      maxRespondents: maxResp,
      hasQuotaLimit: true,
      remainingSlots: 0,
      alreadyVoted,
      winnerLabels: vote.announceWinner ? options?.winnerLabels ?? [] : [],
    };
  }

  return {
    open: true,
    opensAt: vote.opensAt || null,
    closesAt: vote.closesAt || null,
    maxRespondents: maxResp,
    hasQuotaLimit: maxResp !== null,
    remainingSlots: maxResp !== null ? Math.max(0, maxResp - validCount) : null,
    alreadyVoted,
  };
}

export interface VoteOptionResultStat {
  option: VoteOption;
  count: number;
  percentageOfVoters: number;
  percentageOfChoices: number;
  isWinner: boolean;
}

export interface VoteResultsSummary {
  totalValidVotes: number;
  totalRemovedVotes: number;
  flaggedValidCount: number;
  nonMemberMatchCount: number;
  totalOptionSelections: number;
  lastVotedAt: string | null;
  topCount: number;
  winnerOptionIds: string[];
  winnerLabels: string[];
  isTie: boolean;
  options: VoteOptionResultStat[];
}

export function aggregateVoteResults(
  vote: VoteItem,
  responses: VoteResponseItem[]
): VoteResultsSummary {
  const validResponses = responses.filter((r) => r.status === "valid");
  const removedResponses = responses.filter((r) => r.status === "removed");

  const optionCounts = new Map<string, number>();
  for (const opt of vote.options) {
    optionCounts.set(opt.id, 0);
  }

  let totalOptionSelections = 0;
  for (const resp of validResponses) {
    const seenInResp = new Set<string>();
    for (const optId of resp.optionIds) {
      if (!seenInResp.has(optId) && optionCounts.has(optId)) {
        seenInResp.add(optId);
        optionCounts.set(optId, (optionCounts.get(optId) ?? 0) + 1);
        totalOptionSelections += 1;
      }
    }
  }

  let topCount = 0;
  for (const count of optionCounts.values()) {
    if (count > topCount) topCount = count;
  }

  const totalValidVotes = validResponses.length;
  const round1 = (v: number) => Math.round(v * 10) / 10;

  const sortedOptions = [...vote.options].sort((a, b) => a.sortOrder - b.sortOrder);
  const stats: VoteOptionResultStat[] = sortedOptions.map((option) => {
    const count = optionCounts.get(option.id) ?? 0;
    const isWinner = topCount > 0 && count === topCount;
    return {
      option,
      count,
      percentageOfVoters: totalValidVotes > 0 ? round1((count / totalValidVotes) * 100) : 0,
      percentageOfChoices:
        totalOptionSelections > 0 ? round1((count / totalOptionSelections) * 100) : 0,
      isWinner,
    };
  });

  const winnerStats = stats.filter((s) => s.isWinner);
  const lastVotedAt =
    validResponses.length > 0
      ? [...validResponses].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )[0]?.createdAt ?? null
      : null;

  return {
    totalValidVotes,
    totalRemovedVotes: removedResponses.length,
    flaggedValidCount: validResponses.filter((r) => r.flagged).length,
    nonMemberMatchCount: validResponses.filter((r) => !r.isMemberMatch).length,
    totalOptionSelections,
    lastVotedAt,
    topCount,
    winnerOptionIds: winnerStats.map((w) => w.option.id),
    winnerLabels: winnerStats.map((w) => w.option.label),
    isTie: winnerStats.length > 1,
    options: stats,
  };
}

export function getVotePublicCode(vote: Pick<VoteItem, "code" | "slug">): string {
  return vote.code?.trim() || vote.slug?.trim() || "";
}

