import { z } from "zod";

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

