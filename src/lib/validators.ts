import { z } from "zod";
import { isSafeProofUrl } from "@/lib/utils";

export const contactMessageSchema = z.object({
  senderName: z.string().min(2, "Nama minimal 2 karakter").max(100),
  senderEmail: z.string().email("Alamat email tidak valid"),
  senderAffiliation: z.string().max(120).optional().default(""),
  category: z.enum(["Aspirasi", "Pertanyaan Beasiswa", "Kolaborasi Mitra", "Buku Tamu"]),
  subject: z.string().min(4, "Subjek minimal 4 karakter").max(150),
  message: z.string().min(10, "Pesan minimal 10 karakter").max(2000),
  website: z.string().max(0, "Bot terdeteksi").optional().default(""), // honeypot
});

export const postSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(5, "Judul minimal 5 karakter").max(180),
  slug: z.string().min(3, "Slug minimal 3 karakter").max(180),
  excerpt: z.string().min(10, "Ringkasan minimal 10 karakter").max(400),
  content: z.string().min(20, "Konten minimal 20 karakter"),
  category: z.string().min(2, "Kategori wajib diisi"),
  tags: z.array(z.string()).default([]),
  coverImage: z.string().min(1, "Gambar sampul wajib diisi"),
  status: z.enum(["draft", "pending_review", "published", "scheduled"]),
  scheduledFor: z.string().optional().default(""),
});

export const programSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(3, "Judul minimal 3 karakter").max(150),
  slug: z.string().min(3, "Slug minimal 3 karakter").max(150),
  category: z.string().min(2),
  divisionName: z.string().min(2),
  summary: z.string().min(10, "Ringkasan minimal 10 karakter").max(400),
  description: z.string().min(20, "Deskripsi minimal 20 karakter"),
  location: z.string().min(2),
  eventDate: z.string().min(4),
  participantCount: z.coerce.number().int().min(0),
  impactMetric: z.string().min(2),
  coverImage: z.string().min(1),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
});

export const eventSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(3, "Judul agenda minimal 3 karakter").max(150),
  slug: z.string().min(3).max(150),
  description: z.string().min(10),
  eventDate: z.string().min(4),
  endDate: z.string().optional().default(""),
  location: z.string().min(2),
  category: z.string().min(2),
  status: z.enum(["upcoming", "completed", "cancelled"]),
  registrationUrl: z.string().optional().default(""),
  isHighlight: z.boolean().default(false),
  isPublished: z.boolean().default(true),
});

export const memberSchema = z.object({
  id: z.string().optional(),
  fullName: z.string().min(2, "Nama wajib diisi"),
  roleTitle: z.string().min(2, "Jabatan wajib diisi"),
  divisionName: z.string().min(2, "Divisi wajib diisi"),
  department: z.string().max(120).optional().default("Politeknik Negeri Lhokseumawe"),
  cohortPeriod: z.string().min(4, "Periode wajib diisi"),
  photoUrl: z.string().optional().default(""),
  instagramUrl: z.string().optional().default(""),
  bio: z.string().optional().default(""),
  isBph: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).default(1),
  isPublished: z.boolean().default(true),
});

export const galleryPhotoSchema = z.object({
  id: z.string(),
  url: z.string().min(1),
  caption: z.string().optional().default(""),
  mediaType: z.enum(["image", "video"]).optional().default("image"),
});

export const gallerySchema = z.object({
  id: z.string().optional(),
  slug: z.string().optional().default(""),
  title: z.string().min(3, "Judul album minimal 3 karakter"),
  activityName: z.string().min(2, "Kategori kegiatan wajib diisi"),
  location: z.string().optional().default(""),
  mediaType: z.enum(["image", "video"]).default("image"),
  mediaUrl: z.string().min(1, "Foto sampul wajib diisi"),
  caption: z.string().min(3, "Deskripsi singkat minimal 3 karakter"),
  capturedDate: z.string().min(4, "Tanggal kegiatan wajib diisi"),
  photos: z.array(galleryPhotoSchema).optional().default([]),
  isPublished: z.boolean().default(true),
});

export const achievementSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(3, "Judul penghargaan minimal 3 karakter"),
  recipient: z.string().min(2, "Nama penerima wajib diisi"),
  year: z.string().min(4, "Tahun wajib diisi"),
  level: z.string().min(2, "Tingkat wajib diisi"),
  description: z.string().min(5, "Deskripsi wajib diisi"),
  imageUrl: z.string().optional().default(""),
  isPublished: z.boolean().default(true),
});

export const testimonialSchema = z.object({
  id: z.string().optional(),
  personName: z.string().min(2, "Nama tokoh wajib diisi"),
  roleLabel: z.string().min(2, "Jabatan/peran wajib diisi"),
  cohort: z.string().min(2, "Angkatan wajib diisi"),
  quote: z.string().min(10, "Kutipan testimoni minimal 10 karakter"),
  avatarUrl: z.string().optional().default(""),
  isPublished: z.boolean().default(true),
});

export const literacySchema = z.object({
  id: z.string().optional(),
  title: z.string().min(4),
  slug: z.string().min(3),
  topic: z.string().min(2),
  summary: z.string().min(10),
  content: z.string().min(20),
  infographicUrl: z.string().optional().default(""),
  readTimeMinutes: z.coerce.number().int().min(1).max(60).default(4),
  isPublished: z.boolean().default(true),
});

export const loginSchema = z.object({
  email: z.string().email("Email tidak valid"),
  password: z.string().min(6, "Kata sandi minimal 6 karakter"),
});

export const formFieldOptionSchema = z.object({
  id: z.string().min(1).max(120),
  label: z.string().trim().min(1, "Label pilihan wajib diisi").max(300),
});

export const formFieldSchema = z
  .object({
    id: z.string().min(1).max(120),
    type: z.enum([
      "short_text",
      "paragraph",
      "multiple_choice",
      "checkbox",
      "dropdown",
      "date",
      "time",
      "number",
      "file",
      "section_header",
    ]),
    label: z.string().trim().min(1, "Label pertanyaan wajib diisi").max(500),
    description: z.string().max(1000).optional().default(""),
    required: z.boolean().default(false),
    options: z.array(formFieldOptionSchema).optional(),
    sortOrder: z.coerce.number().int().min(0),
  })
  .superRefine((field, ctx) => {
    if (["multiple_choice", "checkbox", "dropdown"].includes(field.type)) {
      if (!field.options || field.options.length === 0) {
        ctx.addIssue({
          code: "custom",
          message: `Pertanyaan "${field.label}" harus memiliki minimal 1 pilihan jawaban.`,
        });
      }
    }
  });

export const adminFormSaveSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(2, "Judul formulir minimal 2 karakter").max(200),
  description: z.string().max(2000).optional().default(""),
  status: z.enum(["draft", "published", "closed"]).optional(),
  fields: z.array(formFieldSchema).default([]),
  isActive: z.boolean().optional(),
  acceptingResponses: z.boolean().optional(),
  confirmationMessage: z
    .string()
    .max(1000)
    .optional()
    .default("Terima kasih! Respons Anda telah tercatat."),
  closedMessage: z
    .string()
    .max(1000)
    .optional()
    .default("Formulir ini sudah ditutup dan tidak lagi menerima jawaban."),
  limitOneResponsePerUser: z.boolean().optional().default(false),
  showProgressBar: z.boolean().optional().default(false),
  shuffleQuestions: z.boolean().optional().default(false),
  enableDeadline: z.boolean().optional().default(false),
  closeAt: z.string().optional().default(""),
  enableResponseLimit: z.boolean().optional().default(false),
  maxResponses: z.coerce.number().int().min(1).max(1000000).optional().nullable(),
  emailCollectionMode: z
    .enum(["none", "input", "google_verified"])
    .optional()
    .default("none"),
  allowResponseCopy: z.boolean().optional().default(false),
  autoSendResponseCopy: z.boolean().optional().default(false),
});

export const adminFormStatusPatchSchema = z.object({
  id: z.string().min(1, "ID formulir wajib disertakan"),
  status: z.enum(["draft", "published", "closed"]),
});

// ─────────── Voting System Validators ───────────
export const voteOptionSchema = z.object({
  id: z.string().min(1).max(120),
  label: z.string().trim().min(1, "Nama/label opsi wajib diisi").max(180),
  photoUrl: z.string().max(500).optional().default(""),
  description: z.string().max(600).optional().default(""),
  sortOrder: z.coerce.number().int().min(0),
});

export const adminVoteSaveSchema = z
  .object({
    id: z.string().optional(),
    title: z.string().trim().min(3, "Judul voting minimal 3 karakter").max(200),
    description: z.string().max(2500).optional().default(""),
    coverImage: z.string().max(500).optional().default(""),
    status: z.enum(["draft", "published", "closed"]).default("draft"),
    selectionMode: z.enum(["single", "multiple"]).default("single"),
    maxSelections: z.coerce.number().int().min(1).max(20).default(1),
    nameInputMode: z
      .enum(["free", "member_required", "free_flag_non_member"])
      .default("free"),
    shuffleOptions: z.boolean().optional().default(false),
    announceWinner: z.boolean().optional().default(false),
    opensAt: z.string().optional().default(""),
    closesAt: z.string().optional().default(""),
    maxRespondents: z.coerce.number().int().min(1).max(100000).optional().nullable(),
    options: z
      .array(voteOptionSchema)
      .min(2, "Voting harus memiliki minimal 2 opsi pilihan."),
  })
  .superRefine((v, ctx) => {
    if (v.selectionMode === "multiple" && v.maxSelections > v.options.length) {
      ctx.addIssue({
        code: "custom",
        message: "Maksimal pilihan tidak boleh melebihi jumlah opsi.",
      });
    }
    if (v.opensAt && v.closesAt) {
      const o = new Date(v.opensAt).getTime();
      const c = new Date(v.closesAt).getTime();
      if (!Number.isNaN(o) && !Number.isNaN(c) && o >= c) {
        ctx.addIssue({
          code: "custom",
          message: "Waktu tutup voting harus lebih akhir daripada waktu buka.",
        });
      }
    }
  });

export const adminVoteStatusPatchSchema = z.object({
  id: z.string().min(1, "ID voting wajib disertakan"),
  status: z.enum(["draft", "published", "closed"]),
});

export const publicVoteSubmitSchema = z.object({
  voteId: z.string().min(1, "ID voting wajib diisi"),
  voterName: z.string().min(3, "Nama lengkap minimal 3 karakter").max(80),
  optionIds: z
    .array(z.string().min(1))
    .min(1, "Pilih minimal satu opsi.")
    .max(20),
  memberId: z.string().optional().nullable(),
  website: z.string().max(0, "Permintaan ditolak").optional().default(""), // honeypot
});

// ─────────── Attendance System Validators ───────────
export const attendanceManualParticipantSchema = z.object({
  participantKey: z.string().min(1).max(140).optional(),
  memberId: z.string().optional(),
  fullName: z.string().trim().min(2, "Nama peserta minimal 2 karakter").max(120),
  divisionName: z.string().trim().max(100).optional().default("Umum"),
  roleTitle: z.string().trim().max(100).optional().default("Peserta"),
  sortOrder: z.coerce.number().int().min(0).optional().default(0),
});

export const adminAttendanceSaveSchema = z
  .object({
    id: z.string().optional(),
    agendaCode: z.string().trim().max(16).optional().default(""),
    title: z.string().trim().min(3, "Nama kegiatan minimal 3 karakter").max(200),
    description: z.string().max(2000).optional().default(""),
    eventDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal kegiatan wajib dipilih (YYYY-MM-DD)"),
    location: z.string().max(200).optional().default(""),
    opensAt: z.string().optional().default(""),
    closesAt: z.string().optional().default(""),
    lateAfter: z.string().optional().default(""),
    pin: z
      .string()
      .trim()
      .refine((v) => v === "" || /^\d{4,6}$/.test(v), "PIN sesi harus 4 sampai 6 digit angka.")
      .optional()
      .default(""),
    clearPin: z.boolean().optional().default(false),
    requireProof: z.boolean().optional().default(false),
    allowEdit: z.boolean().optional().default(true),
    participantSource: z
      .enum(["active_members", "divisions", "manual"])
      .default("active_members"),
    selectedDivisions: z.array(z.string()).optional().default([]),
    manualParticipants: z.array(attendanceManualParticipantSchema).optional().default([]),
    status: z.enum(["draft", "published", "closed"]).default("draft"),
  })
  .superRefine((s, ctx) => {
    if (s.participantSource === "divisions" && s.selectedDivisions.length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "Pilih minimal satu divisi peserta.",
      });
    }
    if (s.participantSource === "manual" && s.manualParticipants.length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "Tambahkan minimal satu peserta pada daftar manual.",
      });
    }
    if (s.opensAt && s.closesAt) {
      const o = new Date(s.opensAt).getTime();
      const c = new Date(s.closesAt).getTime();
      if (!Number.isNaN(o) && !Number.isNaN(c) && o >= c) {
        ctx.addIssue({
          code: "custom",
          message: "Waktu tutup absen harus lebih akhir daripada waktu buka.",
        });
      }
    }
  });

export const adminAttendanceStatusPatchSchema = z.object({
  id: z.string().min(1, "ID sesi absensi wajib disertakan"),
  status: z.enum(["draft", "published", "closed"]),
});

export const adminAttendanceManualRecordSchema = z
  .object({
    sessionId: z.string().min(1, "ID sesi wajib disertakan"),
    participantKey: z.string().min(1, "Peserta wajib dipilih"),
    status: z.enum(["hadir", "sakit", "izin", "alpa"]),
    notes: z.string().max(200, "Keterangan maksimal 200 karakter").optional().default(""),
    isLate: z.boolean().optional().default(false),
  })
  .superRefine((r, ctx) => {
    if ((r.status === "izin" || r.status === "sakit") && !r.notes.trim()) {
      ctx.addIssue({
        code: "custom",
        message: "Keterangan wajib diisi untuk status Izin atau Sakit.",
      });
    }
  });

export const adminAttendanceBulkAlpaSchema = z.object({
  sessionId: z.string().min(1, "ID sesi wajib disertakan"),
});

export const adminAttendanceRecapEntrySchema = z.object({
  participantKey: z.string().min(1, "Kunci peserta wajib ada").max(160),
  memberId: z.string().optional(),
  fullName: z.string().trim().min(2, "Nama peserta minimal 2 karakter").max(120),
  divisionName: z.string().trim().max(100).optional().default("Umum"),
  roleTitle: z.string().trim().max(100).optional().default("Anggota"),
  sortOrder: z.coerce.number().int().min(0).optional(),
  action: z.enum(["hadir", "sakit", "izin", "alpa", "belum", "tidak_ada"]),
  notes: z.string().max(200, "Keterangan maksimal 200 karakter").optional().default(""),
  isLate: z.boolean().optional().default(false),
});

export const adminAttendanceRecapBatchSchema = z.object({
  sessionId: z.string().min(1, "ID sesi wajib disertakan"),
  updates: z
    .array(adminAttendanceRecapEntrySchema)
    .min(1, "Minimal satu perubahan peserta diperlukan")
    .max(200),
});

export const publicAttendanceSubmitSchema = z
  .object({
    sessionId: z.string().min(1, "ID sesi absensi wajib diisi"),
    participantKey: z.string().min(1, "Pilih nama Anda dari daftar terlebih dahulu"),
    status: z.enum(["hadir", "izin", "sakit"]),
    notes: z.string().max(200, "Keterangan maksimal 200 karakter").optional().default(""),
    proofUrl: z
      .string()
      .trim()
      .max(500)
      .refine((v) => isSafeProofUrl(v), "URL foto bukti tidak valid atau tidak aman.")
      .optional()
      .default(""),
    pin: z.string().max(12).optional().default(""),
    website: z.string().max(0, "Permintaan ditolak").optional().default(""), // honeypot
  })
  .superRefine((r, ctx) => {
    if ((r.status === "izin" || r.status === "sakit") && !r.notes.trim()) {
      ctx.addIssue({
        code: "custom",
        message: "Keterangan / alasan wajib diisi untuk status Izin atau Sakit.",
      });
    }
  });

