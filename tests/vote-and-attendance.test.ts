import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import {
  aggregateVoteResults,
  detectSuspiciousVote,
  evaluateVoteAvailability,
  normalizeVoterName,
  validateVoterName,
} from "../src/lib/vote-utils";
import {
  aggregateAttendanceStats,
  buildAttendanceCodePreview,
  calculateWeightedAttendanceMetrics,
  evaluateAttendanceAvailability,
  evaluateAttendanceWarning,
  formatWhatsappAttendanceSummary,
  suggestNextAgendaCodes,
} from "../src/lib/attendance-utils";
import {
  applySuperAdminRecapSessionUpdates,
  getCrossSessionAttendanceRecap,
  markRemainingBelumAsAlpa,
  saveAdminAttendanceSession,
} from "../src/lib/cms/attendance-store";
import { generateAttendancePublicCode } from "../src/lib/cms/code-generator";
import { submitPublicVoteAtomic } from "../src/lib/cms/vote-store";
import { INITIAL_CMS_DATA } from "../src/lib/seed-data";
import type {
  AttendanceParticipantItem,
  AttendanceRecord,
  AttendanceSession,
  VoteItem,
  VoteResponseItem,
} from "../src/lib/types";

describe("Voting Utils: Normalisasi & Validasi Nama", () => {
  it("menormalisasi spasi ganda, huruf besar, dan whitespace menjadi konsisten", () => {
    assert.equal(normalizeVoterName("  Bintang   Ramadhan  "), "bintang ramadhan");
    assert.equal(normalizeVoterName("Cut   Thalia  Adzikra"), "cut thalia adzikra");
    assert.equal(normalizeVoterName("Ma'ruf   Al-Fajr"), "ma'ruf al-fajr");
  });

  it("menerima nama sah dengan titik, apostrof, dan tanda hubung", () => {
    const res = validateVoterName("  M. Arief   Al-Fajr 'Jr.  ");
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.voterName, "M. Arief Al-Fajr 'Jr.");
      assert.equal(res.normalizedName, "m. arief al-fajr 'jr.");
    }
  });

  it("menolak nama terlalu pendek, berisi angka, atau simbol tidak wajar", () => {
    assert.equal(validateVoterName("Al").ok, false);
    assert.equal(validateVoterName("Budi 123").ok, false);
    assert.equal(validateVoterName("Admin@Bot!").ok, false);
    assert.equal(validateVoterName("...").ok, false);
  });
});

describe("Voting Utils: Aturan Kuota, Jadwal & Deteksi Mencurigakan", () => {
  const sampleVote: VoteItem = {
    id: "v-1",
    code: "VOTE123456",
    slug: "VOTE123456",
    title: "Pemilihan Ketua",
    status: "published",
    selectionMode: "single",
    maxSelections: 1,
    nameInputMode: "free_flag_non_member",
    shuffleOptions: false,
    announceWinner: false,
    opensAt: "2026-12-05T08:00:00+07:00",
    closesAt: "2026-12-05T17:00:00+07:00",
    maxRespondents: 10,
    options: [
      { id: "o1", label: "Kandidat A", sortOrder: 0 },
      { id: "o2", label: "Kandidat B", sortOrder: 1 },
    ],
    createdAt: "2026-12-04T10:00:00+07:00",
    updatedAt: "2026-12-04T10:00:00+07:00",
  };

  it("mengevaluasi belum dibuka, terbuka, waktu habis, kuota penuh, dan ditutup manual", () => {
    const beforeOpen = evaluateVoteAvailability(sampleVote, 0, {
      now: new Date("2026-12-05T07:59:00+07:00"),
    });
    assert.equal(beforeOpen.open, false);
    assert.equal(beforeOpen.reason, "not_opened");

    const openNow = evaluateVoteAvailability(sampleVote, 4, {
      now: new Date("2026-12-05T10:00:00+07:00"),
    });
    assert.equal(openNow.open, true);
    assert.equal(openNow.remainingSlots, 6);

    const quotaFull = evaluateVoteAvailability(sampleVote, 10, {
      now: new Date("2026-12-05T10:00:00+07:00"),
    });
    assert.equal(quotaFull.open, false);
    assert.equal(quotaFull.reason, "limit_reached");

    const afterClose = evaluateVoteAvailability(sampleVote, 2, {
      now: new Date("2026-12-05T17:00:00+07:00"),
    });
    assert.equal(afterClose.open, false);
    assert.equal(afterClose.reason, "deadline_passed");
  });

  it("menandai nama karakter berulang, terlalu pendek, non-anggota, & perangkat sama", () => {
    const rep = detectSuspiciousVote({
      voterName: "aaaaaaa",
      isMemberMatch: true,
      nameInputMode: "free",
    });
    assert.equal(rep.flagged, true);

    const nonMemberRapid = detectSuspiciousVote({
      voterName: "Tamu Luar",
      isMemberMatch: false,
      nameInputMode: "free_flag_non_member",
      recentSameDeviceCount: 2,
    });
    assert.equal(nonMemberRapid.flagged, true);
    assert.equal(nonMemberRapid.reasons.length, 2);

    const clean = detectSuspiciousVote({
      voterName: "Bintang Ramadhan",
      isMemberMatch: true,
      nameInputMode: "free_flag_non_member",
      recentSameDeviceCount: 0,
    });
    assert.equal(clean.flagged, false);
  });

  it("mengagregasi hasil sah saja, mengabaikan status removed, dan menangani seri", () => {
    const responses: VoteResponseItem[] = [
      {
        id: "r1",
        voteId: "v-1",
        voterName: "Adi",
        normalizedName: "adi",
        isMemberMatch: true,
        optionIds: ["o1"],
        status: "valid",
        flagged: false,
        createdAt: "2026-12-05T09:00:00+07:00",
      },
      {
        id: "r2",
        voteId: "v-1",
        voterName: "Budi",
        normalizedName: "budi",
        isMemberMatch: true,
        optionIds: ["o2"],
        status: "valid",
        flagged: false,
        createdAt: "2026-12-05T09:05:00+07:00",
      },
      {
        id: "r3",
        voteId: "v-1",
        voterName: "Bot Palsu",
        normalizedName: "bot palsu",
        isMemberMatch: false,
        optionIds: ["o1"],
        status: "removed",
        flagged: true,
        createdAt: "2026-12-05T09:06:00+07:00",
      },
    ];

    const summary = aggregateVoteResults(sampleVote, responses);
    assert.equal(summary.totalValidVotes, 2);
    assert.equal(summary.totalRemovedVotes, 1);
    assert.equal(summary.isTie, true);
    assert.deepEqual(summary.winnerOptionIds, ["o1", "o2"]);
    assert.equal(summary.options[0]?.percentageOfVoters, 50);
  });
});

describe("Absensi Cepat Utils: Jadwal, Rekap Divisi & Format WhatsApp", () => {
  const session: AttendanceSession = {
    id: "s-1",
    code: "ABSEN26TST",
    slug: "ABSEN26TST",
    title: "Rapat Evaluasi",
    eventDate: "2026-12-04",
    location: "Sekretariat PNL",
    opensAt: "2026-12-04T08:00:00+07:00",
    closesAt: "2026-12-04T12:00:00+07:00",
    lateAfter: "2026-12-04T08:30:00+07:00",
    pinEnabled: false,
    requireProof: false,
    allowEdit: true,
    participantSource: "active_members",
    selectedDivisions: [],
    activePeriod: "2025-2026",
    status: "published",
    createdAt: "2026-12-04T07:00:00+07:00",
    updatedAt: "2026-12-04T07:00:00+07:00",
  };

  it("mengevaluasi jendela waktu buka/tutup absensi WIB", () => {
    assert.equal(
      evaluateAttendanceAvailability(session, new Date("2026-12-04T07:45:00+07:00")).reason,
      "not_opened"
    );
    assert.equal(
      evaluateAttendanceAvailability(session, new Date("2026-12-04T09:00:00+07:00")).open,
      true
    );
    assert.equal(
      evaluateAttendanceAvailability(session, new Date("2026-12-04T12:00:00+07:00")).reason,
      "deadline_passed"
    );
  });

  it("mengagregasi Hadir/Izin/Sakit/Belum Absen, peringatan perangkat ganda, dan teks WA", () => {
    const participants: AttendanceParticipantItem[] = [
      { participantKey: "member:1", fullName: "Ani", divisionName: "Pendidikan", roleTitle: "Anggota" },
      { participantKey: "member:2", fullName: "Budi", divisionName: "Pendidikan", roleTitle: "Ketua" },
      { participantKey: "member:3", fullName: "Citra", divisionName: "Pubsos", roleTitle: "Anggota" },
      { participantKey: "member:4", fullName: "Dodi", divisionName: "Pubsos", roleTitle: "Anggota" },
    ];
    const records: AttendanceRecord[] = [
      {
        id: "ar1",
        sessionId: "s-1",
        participantKey: "member:1",
        participantName: "Ani",
        divisionName: "Pendidikan",
        roleTitle: "Anggota",
        status: "hadir",
        notes: "",
        isLate: true,
        deviceHash: "dev-xyz",
        editedByAdmin: false,
        createdAt: "2026-12-04T08:40:00+07:00",
        updatedAt: "2026-12-04T08:40:00+07:00",
      },
      {
        id: "ar2",
        sessionId: "s-1",
        participantKey: "member:2",
        participantName: "Budi",
        divisionName: "Pendidikan",
        roleTitle: "Ketua",
        status: "izin",
        notes: "Ujian kuliah",
        isLate: false,
        deviceHash: "dev-xyz",
        editedByAdmin: false,
        createdAt: "2026-12-04T08:41:00+07:00",
        updatedAt: "2026-12-04T08:41:00+07:00",
      },
      {
        id: "ar3",
        sessionId: "s-1",
        participantKey: "member:3",
        participantName: "Citra",
        divisionName: "Pubsos",
        roleTitle: "Anggota",
        status: "sakit",
        notes: "Demam",
        isLate: false,
        editedByAdmin: false,
        createdAt: "2026-12-04T08:45:00+07:00",
        updatedAt: "2026-12-04T08:45:00+07:00",
      },
    ];

    const sum = aggregateAttendanceStats(participants, records);
    assert.equal(sum.totalParticipants, 4);
    assert.equal(sum.hadirCount, 1);
    assert.equal(sum.lateCount, 1);
    assert.equal(sum.izinCount, 1);
    assert.equal(sum.sakitCount, 1);
    assert.equal(sum.belumAbsenCount, 1);
    assert.equal(sum.attendanceRatePercent, 25);
    assert.equal(sum.sharedDeviceWarnings.get("dev-xyz"), 2);

    const wa = formatWhatsappAttendanceSummary(session, sum, "all");
    assert.match(wa, /\*REKAP ABSENSI: Rapat Evaluasi\*/);
    assert.match(wa, /Ani \(Pendidikan\) — 08:40 WIB \[Terlambat\]/);
    assert.match(wa, /Belum Absen \(1\)/);
  });

  it("menghitung bobot H=100%, S=50%, I=30%, A=0%, aturan SP 1/2/3, dan sorotan <70%", () => {
    assert.equal(evaluateAttendanceWarning(0), "Aman");
    assert.equal(evaluateAttendanceWarning(1), "Aman");
    assert.equal(evaluateAttendanceWarning(2), "SP 1");
    assert.equal(evaluateAttendanceWarning(3), "SP 1");
    assert.equal(evaluateAttendanceWarning(4), "SP 2");
    assert.equal(evaluateAttendanceWarning(5), "SP 2");
    assert.equal(evaluateAttendanceWarning(6), "SP 3");
    assert.equal(evaluateAttendanceWarning(8), "SP 3");

    const row1 = calculateWeightedAttendanceMetrics({
      hadirCount: 11,
      sakitCount: 0,
      izinCount: 1,
      alpaCount: 0,
    });
    assert.equal(row1.total, 12);
    assert.equal(row1.nilai, 11.3);
    assert.equal(row1.persentase, 94.17);
    assert.equal(row1.warning, "Aman");
    assert.equal(row1.isLowAttendance, false);

    const row27 = calculateWeightedAttendanceMetrics({
      hadirCount: 3,
      sakitCount: 0,
      izinCount: 1,
      alpaCount: 4,
    });
    assert.equal(row27.total, 8);
    assert.equal(row27.nilai, 3.3);
    assert.equal(row27.persentase, 41.25);
    assert.equal(row27.warning, "SP 2");
    assert.equal(row27.isLowAttendance, true);

    const row24 = calculateWeightedAttendanceMetrics({
      hadirCount: 5,
      sakitCount: 0,
      izinCount: 2,
      alpaCount: 1,
    });
    assert.equal(row24.persentase, 70);
    assert.equal(row24.isLowAttendance, false);
  });
});

describe("Seed Spreadsheet & Aksi Alpa Masal (Mode Lokal)", () => {
  let tempDir: string;

  before(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "genbi-att-seed-"));
    const dataDir = path.join(tempDir, "data");
    await fs.mkdir(dataDir, { recursive: true });
    process.env.GENBI_LOCAL_DATA_DIR = dataDir;
    await fs.writeFile(
      path.join(dataDir, "local-cms.json"),
      JSON.stringify(INITIAL_CMS_DATA, null, 2),
      "utf8"
    );
  });

  after(async () => {
    delete process.env.GENBI_LOCAL_DATA_DIR;
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it("rekap lintas sesi dari seed spreadsheet cocok persis dengan 12 agenda & 56 anggota", async () => {
    const { sessions, membersRecap } = await getCrossSessionAttendanceRecap();
    assert.equal(sessions.length, 12);
    assert.equal(membersRecap.length, 56);
    assert.equal(sessions[0]?.agendaCode, "U1");
    assert.equal(sessions[0]?.title, "Rapat Perdana dan Pemilihan Struktural");
    assert.equal(sessions[11]?.agendaCode, "U7");
    assert.equal(
      sessions[11]?.title,
      "Rapat Evaluasi Kepengurusan GenBI Komisariat PNL"
    );

    const bintang = membersRecap.find((m) => m.fullName === "Bintang Ramadhan");
    assert.ok(bintang);
    assert.equal(bintang.hadirCount, 11);
    assert.equal(bintang.izinCount, 1);
    assert.equal(bintang.totalSessions, 12);
    assert.equal(bintang.weightedScore, 11.3);
    assert.equal(bintang.attendanceRatePercent, 94.17);
    assert.equal(bintang.warningLevel, "Aman");
    assert.equal(bintang.isLowAttendance, false);

    const cutThalia = membersRecap.find((m) => m.fullName === "Cut Thalia Adzikra");
    assert.ok(cutThalia);
    assert.equal(cutThalia.sakitCount, 1);
    assert.equal(cutThalia.weightedScore, 10.8);
    assert.equal(cutThalia.attendanceRatePercent, 90);

    const syibran = membersRecap.find((m) => m.fullName === "Ahmad Syibran Malasy");
    assert.ok(syibran);
    assert.equal(syibran.alpaCount, 4);
    assert.equal(syibran.warningLevel, "SP 2");
    assert.equal(syibran.attendanceRatePercent, 41.25);
    assert.equal(syibran.isLowAttendance, true);

    const lowList = membersRecap.filter((m) => m.isLowAttendance);
    assert.equal(lowList.length, 8);
    const spList = membersRecap.filter((m) => m.warningLevel !== "Aman");
    assert.equal(spList.length, 5);

    const haniffatu = membersRecap.find((m) => m.fullName === "Haniffatu Azqa");
    assert.ok(haniffatu);
    assert.equal(haniffatu.batchStatus, "batch_1_only");
    assert.equal(haniffatu.sessionStatuses["att-sheet-u4"], "non_batch");
    assert.equal(haniffatu.weightedScore, 3.3);
    assert.equal(haniffatu.attendanceRatePercent, 82.5);

    const tania = membersRecap.find((m) => m.fullName === "Tania Ananda Sari");
    assert.ok(tania);
    assert.equal(tania.batchStatus, "batch_2_only");
    assert.equal(tania.sessionStatuses["att-sheet-u1"], "non_batch");
    assert.equal(tania.weightedScore, 5);
    assert.equal(tania.attendanceRatePercent, 100);
  });

  it("menandai seluruh peserta Belum Absen menjadi Alpa secara atomik", async () => {
    const dbCopy = structuredClone(INITIAL_CMS_DATA);
    dbCopy.attendanceSessions.push({
      id: "att-bulk-test",
      code: "BULKALPA26",
      agendaCode: "U8",
      slug: "BULKALPA26",
      title: "Rapat Uji Bulk Alpa",
      eventDate: "2026-12-05",
      pinEnabled: false,
      requireProof: false,
      allowEdit: false,
      participantSource: "manual",
      selectedDivisions: [],
      activePeriod: "2025-2026",
      status: "published",
      manualParticipants: [
        {
          participantKey: "member:mem-1",
          memberId: "mem-1",
          fullName: "Bintang Ramadhan",
          divisionName: "Badan Pengurus Harian",
          roleTitle: "Ketua Umum GenBI PNL",
          sortOrder: 1,
        },
        {
          participantKey: "member:mem-2",
          memberId: "mem-2",
          fullName: "Zaki Habibi Akbar Gurandhi",
          divisionName: "Badan Pengurus Harian",
          roleTitle: "Wakil Ketua Umum GenBI PNL",
          sortOrder: 2,
        },
      ],
      createdAt: "2026-12-05T08:00:00+07:00",
      updatedAt: "2026-12-05T08:00:00+07:00",
    });

    const dataDir = process.env.GENBI_LOCAL_DATA_DIR!;
    await fs.writeFile(
      path.join(dataDir, "local-cms.json"),
      JSON.stringify(dbCopy, null, 2),
      "utf8"
    );

    const count = await markRemainingBelumAsAlpa("att-bulk-test", {
      id: "admin-1",
      email: "admin@genbi-pnl.org",
      fullName: "Admin Uji",
      role: "super_admin",
      isActive: true,
      createdAt: "2026-12-01T00:00:00Z",
      updatedAt: "2026-12-01T00:00:00Z",
    });
    assert.equal(count, 2);

    const savedDb = JSON.parse(
      await fs.readFile(path.join(dataDir, "local-cms.json"), "utf8")
    ) as typeof dbCopy;
    const bulkRecs = savedDb.attendanceRecords.filter(
      (r) => r.sessionId === "att-bulk-test"
    );
    assert.equal(bulkRecs.length, 2);
    assert.ok(bulkRecs.every((r) => r.status === "alpa"));
  });

  it("mengizinkan hanya Super Admin mengisi manual daftar anggota & keterangan di rekap", async () => {
    const editorActor = {
      id: "admin-ed",
      email: "pubsos@genbi-pnl.org",
      fullName: "Editor Pubsos",
      role: "editor" as const,
      isActive: true,
      createdAt: "2026-12-01T00:00:00Z",
      updatedAt: "2026-12-01T00:00:00Z",
    };

    await assert.rejects(
      () =>
        applySuperAdminRecapSessionUpdates(
          {
            sessionId: "att-sheet-u7",
            updates: [
              {
                participantKey: "member:mem-1",
                memberId: "mem-1",
                fullName: "Bintang Ramadhan",
                action: "hadir",
              },
            ],
          },
          editorActor
        ),
      /Hanya Super Admin/
    );

    const superActor = {
      id: "admin-bph",
      email: "bph@genbi-pnl.org",
      fullName: "Ketua BPH",
      role: "super_admin" as const,
      isActive: true,
      createdAt: "2026-12-01T00:00:00Z",
      updatedAt: "2026-12-01T00:00:00Z",
    };

    const updated = await applySuperAdminRecapSessionUpdates(
      {
        sessionId: "att-sheet-u7",
        updates: [
          {
            participantKey: "member:mem-1",
            memberId: "mem-1",
            fullName: "Bintang Ramadhan",
            divisionName: "Badan Pengurus Harian",
            roleTitle: "Ketua Umum GenBI PNL",
            sortOrder: 1,
            action: "izin",
            notes: "Mengikuti forum nasional",
          },
          {
            participantKey: "manual:tamu-khusus",
            fullName: "Tamu Khusus Pembina",
            divisionName: "Pembina",
            roleTitle: "Tamu",
            sortOrder: 99,
            action: "hadir",
          },
        ],
      },
      superActor
    );
    assert.equal(updated, 2);

    const nextRecap = await getCrossSessionAttendanceRecap();
    const bintangAfter = nextRecap.membersRecap.find(
      (m) => m.fullName === "Bintang Ramadhan"
    );
    assert.ok(bintangAfter);
    assert.equal(bintangAfter.sessionStatuses["att-sheet-u7"], "izin");
    assert.equal(
      bintangAfter.sessionNotes["att-sheet-u7"],
      "Mengikuti forum nasional"
    );
    assert.equal(bintangAfter.hadirCount, 10);
    assert.equal(bintangAfter.izinCount, 2);

    const guestRow = nextRecap.membersRecap.find(
      (m) => m.fullName === "Tamu Khusus Pembina"
    );
    assert.ok(guestRow);
    assert.equal(guestRow.hadirCount, 1);
  });

  it("membentuk kode otomatis /GENBI26__ dari Kode Agenda saat membuat sesi absensi baru", async () => {
    assert.equal(buildAttendanceCodePreview("u8"), "GENBI26U8");
    assert.equal(buildAttendanceCodePreview("d-6"), "GENBI26D6");
    assert.equal(buildAttendanceCodePreview(""), "GENBI26__");

    const { sessions } = await getCrossSessionAttendanceRecap();
    // Test sebelumnya ("att-bulk-test") menambah agendaCode U8 ke local-cms.json
    assert.deepEqual(suggestNextAgendaCodes(sessions), {
      nextUmum: "U9",
      nextDivisi: "D6",
    });

    const used = new Set(["GENBI26U8"]);
    assert.equal(generateAttendancePublicCode(used, "d6"), "GENBI26D6");
    const collisionFallback = generateAttendancePublicCode(used, "U8");
    assert.notEqual(collisionFallback, "GENBI26U8");
    assert.match(collisionFallback, /^GENBI26U8[A-Z0-9]+$/);
    assert.match(generateAttendancePublicCode(used, ""), /^GENBI26[A-Z0-9]{2}$/);

    const superActor = {
      id: "admin-bph",
      email: "bph@genbi-pnl.org",
      fullName: "Ketua BPH",
      role: "super_admin" as const,
      isActive: true,
      createdAt: "2026-12-01T00:00:00Z",
      updatedAt: "2026-12-01T00:00:00Z",
    };

    const createdPublished = await saveAdminAttendanceSession(
      {
        agendaCode: "u9",
        title: "Rapat Pleno Akhir Tahun",
        eventDate: "2026-12-10",
        participantSource: "active_members",
        status: "published",
      },
      superActor
    );
    assert.equal(createdPublished.agendaCode, "U9");
    assert.equal(createdPublished.code, "GENBI26U9");
    assert.equal(createdPublished.slug, "GENBI26U9");

    const createdDraft = await saveAdminAttendanceSession(
      {
        agendaCode: "d6",
        title: "Kegiatan Divisi Kewirausahaan",
        eventDate: "2026-12-12",
        participantSource: "active_members",
        status: "draft",
      },
      superActor
    );
    assert.equal(createdDraft.agendaCode, "D6");
    assert.equal(createdDraft.code, "GENBI26D6");
    assert.equal(createdDraft.slug, "GENBI26D6");

    const createdCollision = await saveAdminAttendanceSession(
      {
        agendaCode: "u9",
        title: "Rapat Lanjutan U9",
        eventDate: "2026-12-13",
        participantSource: "active_members",
        status: "published",
      },
      superActor
    );
    assert.notEqual(createdCollision.code, "GENBI26U9");
    assert.match(createdCollision.code ?? "", /^GENBI26U9[A-Z0-9]+$/);
  });
});

describe("Uji Konkurensi / Race Condition Kuota Voting (Mode Lokal Atomik)", () => {
  let prevCwd: string;
  let tempDir: string;

  before(async () => {
    prevCwd = process.cwd();
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "genbi-vote-race-"));
    const dataDir = path.join(tempDir, "data");
    await fs.mkdir(dataDir, { recursive: true });
    process.env.GENBI_LOCAL_DATA_DIR = dataDir;

    const cloned = structuredClone(INITIAL_CMS_DATA);
    cloned.votes = [
      {
        id: "vote-race-test",
        code: "RACE123456",
        slug: "RACE123456",
        title: "Uji Kuota Konkuren",
        description: "Test race condition",
        status: "published",
        selectionMode: "single",
        maxSelections: 1,
        nameInputMode: "free",
        shuffleOptions: false,
        announceWinner: false,
        maxRespondents: 5,
        options: [
          { id: "opt-a", label: "Opsi A", sortOrder: 0 },
          { id: "opt-b", label: "Opsi B", sortOrder: 1 },
        ],
        createdAt: "2026-12-04T00:00:00+07:00",
        updatedAt: "2026-12-04T00:00:00+07:00",
      },
    ];
    cloned.voteResponses = [];
    await fs.writeFile(
      path.join(dataDir, "local-cms.json"),
      JSON.stringify(cloned, null, 2),
      "utf8"
    );
    process.chdir(tempDir);
  });

  after(async () => {
    delete process.env.GENBI_LOCAL_DATA_DIR;
    process.chdir(prevCwd);
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it("menjamin kuota 5 responden tidak terlampaui saat 20 permintaan dikirim bersamaan", async () => {
    const names = [
      "Peserta Satu",
      "Peserta Dua",
      "Peserta Tiga",
      "Peserta Empat",
      "Peserta Lima",
      "Peserta Enam",
      "Peserta Tujuh",
      "Peserta Delapan",
      "Peserta Sembilan",
      "Peserta Sepuluh",
      "Peserta Sebelas",
      "Peserta Duabelas",
      "Peserta Tigabelas",
      "Peserta Empatbelas",
      "Peserta Limabelas",
      "Peserta Enambelas",
      "Peserta Tujuhbelas",
      "Peserta Delapanbelas",
      "Peserta Sembilanbelas",
      "Peserta Duapuluh",
    ];

    const results = await Promise.all(
      names.map((name, i) =>
        submitPublicVoteAtomic({
          voteId: "vote-race-test",
          voterName: name,
          optionIds: [i % 2 === 0 ? "opt-a" : "opt-b"],
          responderToken: `tok-${i}`,
          deviceHash: `hash-${i}`,
        })
      )
    );

    const succeeded = results.filter((r) => r.ok);
    const failed = results.filter((r) => !r.ok);
    assert.equal(succeeded.length, 5);
    assert.equal(failed.length, 15);
    assert.ok(failed.every((f) => !f.ok && f.status === 403));

    // Pastikan nama duplikat tetap ditolak walau masih ada kuota pada voting terpisah
    const dup1 = await submitPublicVoteAtomic({
      voteId: "vote-race-test",
      voterName: "Peserta Satu",
      optionIds: ["opt-a"],
      responderToken: "tok-other",
      deviceHash: "hash-other",
    });
    assert.equal(dup1.ok, false);
  });
});
