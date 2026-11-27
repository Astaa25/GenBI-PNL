-- ============================================================================
-- Seed Data Lengkap GenBI Komisariat Politeknik Negeri Lhokseumawe
-- Jalankan setelah supabase/schema.sql di Supabase SQL Editor
-- ============================================================================

insert into public.site_settings (key, value) values
(
  'general',
  '{
    "siteName": "GenBI Komisariat Politeknik Negeri Lhokseumawe",
    "shortName": "GenBI Komisariat PNL",
    "tagline": "Energi untuk Negeri — Muda, Cerdas, dan Berdampak",
    "description": "Portal informasi resmi komunitas Generasi Baru Indonesia (GenBI) penerima Beasiswa Bank Indonesia di Politeknik Negeri Lhokseumawe.",
    "email": "sekretariat@genbi-pnl.org",
    "phone": "+62 811-6700-2026",
    "address": "Kampus Politeknik Negeri Lhokseumawe, Jl. Banda Aceh–Medan Km. 280, Buketrata, Kec. Blang Mangat, Kota Lhokseumawe, Aceh 24301",
    "instagramHandle": "@genbi_pnl",
    "instagramUrl": "https://instagram.com/genbi_pnl",
    "youtubeUrl": "https://youtube.com/@genbipnl",
    "tiktokUrl": "https://tiktok.com/@genbi_pnl",
    "linkedinUrl": "https://linkedin.com",
    "registrationButtonLabel": "Info Beasiswa BI",
    "logoEmblemUrl": "/images/logo-emblem.png",
    "logoFullUrl": "/images/logo-genbi-pnl.png",
    "navbarSubtitle": "Politeknik Negeri Lhokseumawe"
  }'::jsonb
),
(
  'hero',
  '{
    "badgeText": "Komunitas Penerima Beasiswa Bank Indonesia • Politeknik Negeri Lhokseumawe",
    "headline": "Energi Baru Mahasiswa Vokasi untuk",
    "highlightText": "Negeri & Ekonomi Digital",
    "subheadline": "Generasi Baru Indonesia (GenBI) Komisariat Politeknik Negeri Lhokseumawe hadir sebagai frontliners Bank Indonesia dalam menggerakkan literasi keuangan, kepemimpinan muda, dan pengabdian masyarakat di Aceh.",
    "primaryCtaLabel": "Info Beasiswa BI",
    "primaryCtaHref": "/rekrutmen",
    "secondaryCtaLabel": "Jelajahi Program",
    "secondaryCtaHref": "/program",
    "mascotGreeting": "Halo, Sobat GenBI! Yuk jelajahi program & info beasiswa BI di PNL!",
    "mascotImageUrl": "/images/mascot-front.png"
  }'::jsonb
),
(
  'stats',
  '{
    "activeMembers": 55,
    "activeMembersLabel": "Anggota Aktif GenBI",
    "activeMembersSub": "BPH & 5 Divisi • PNL",
    "totalPrograms": 28,
    "totalProgramsLabel": "Program & Aksi Nyata",
    "totalProgramsSub": "Lintas 5 Divisi Strategis",
    "partnerSchools": 16,
    "partnerSchoolsLabel": "Sekolah & Mitra Binaan",
    "partnerSchoolsSub": "Lhokseumawe & Aceh Utara",
    "beneficiariesCount": 2400,
    "beneficiariesLabel": "Penerima Manfaat",
    "beneficiariesSub": "Pelajar, UMKM & Masyarakat",
    "foundedYear": 2018
  }'::jsonb
),
(
  'partners',
  '[
    {
      "id": "partner-pnl",
      "name": "Politeknik Negeri Lhokseumawe",
      "shortName": "PNL",
      "role": "Institusi Kampus Komisariat",
      "description": "Perguruan tinggi vokasi negeri tempat bernaungnya Komisariat GenBI PNL dan pembinaan kemahasiswaan.",
      "logoUrl": "",
      "isPlaceholder": true,
      "websiteUrl": "https://pnl.ac.id"
    },
    {
      "id": "partner-bi",
      "name": "Bank Indonesia (KPwBI Lhokseumawe)",
      "shortName": "Bank Indonesia",
      "role": "Pembina & Pemberi Beasiswa",
      "description": "Bank sentral Republik Indonesia yang membina GenBI sebagai frontliners literasi ekonomi, Rupiah, dan digitalisasi.",
      "logoUrl": "",
      "isPlaceholder": true,
      "websiteUrl": "https://www.bi.go.id"
    }
  ]'::jsonb
)
on conflict (key) do update set value = excluded.value;

-- Divisions
insert into public.divisions (name, slug, short_label, description, head_name, icon_name, accent_color, sort_order) values
('Badan Pengurus Harian', 'bph', 'BPH', 'Memimpin koordinasi strategis komisariat, tata kelola administrasi, keuangan, serta komunikasi kelembagaan dengan PNL dan KPw Bank Indonesia Lhokseumawe.', 'Bintang Ramadhan', 'ShieldCheck', '#0A1F4D', 1),
('Divisi Pendidikan', 'pendidikan', 'Pendidikan', 'Menggerakkan program literasi pelajar dan mahasiswa seperti GenBI Mengajar, pendampingan sekolah binaan, dan peningkatan kapasitas akademik.', 'Raisha Fathia', 'GraduationCap', '#0B4FA3', 2),
('Divisi Kewirausahaan', 'kewirausahaan', 'Kewirausahaan', 'Mengakselerasi kemandirian ekonomi mahasiswa dan mendampingi UMKM lokal mengadopsi pembayaran digital QRIS serta pemasaran modern.', 'Ukirna', 'Rocket', '#1E3A78', 3),
('Divisi Lingkungan Hidup', 'lingkungan-hidup', 'Lingkungan', 'Mendorong gerakan kampus hijau, konservasi pesisir, penanaman mangrove, serta pengelolaan sampah berkelanjutan di Lhokseumawe.', 'Syarifah Zahirah', 'Leaf', '#0E7490', 4),
('Divisi Pengabdian Masyarakat', 'pengabdian-masyarakat', 'Pengmas', 'Menghadirkan aksi sosial langsung di tengah masyarakat pesisir dan desa binaan melalui EduPlay, bakti sosial, dan layanan edukatif.', 'Faiq Ghiffaril Auliansyah Simatupang', 'HeartHandshake', '#2563EB', 5),
('Divisi Publikasi dan Sosialisasi', 'publikasi-sosialisasi', 'Pubsos', 'Mengelola komunikasi digital, dokumentasi kegiatan, desain kreatif, website resmi, serta kampanye kebijakan Bank Indonesia.', 'Abadan Syakira', 'Megaphone', '#38BDF8', 6)
on conflict (slug) do nothing;

-- Members (55 Pengurus Aktif Periode 2025-2026 + contoh Arsip 2024-2025)
insert into public.members (full_name, role_title, division_name, department, cohort_period, photo_url, bio, is_bph, sort_order, is_published) values
('Bintang Ramadhan', 'Ketua Umum GenBI PNL', 'Badan Pengurus Harian', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', 'Memimpin arah gerak GenBI Komisariat PNL serta menjembatani kolaborasi bersama KPw Bank Indonesia Lhokseumawe.', true, 1, true),
('Zaki Habibi Akbar Gurandhi', 'Wakil Ketua Umum GenBI PNL', 'Badan Pengurus Harian', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', 'Mengawal koordinasi program lintas divisi dan penguatan sinergi internal pengurus GenBI PNL.', true, 2, true),
('Abrar Astafaraiz', 'Sekretaris Umum GenBI PNL', 'Badan Pengurus Harian', 'Teknik Informatika (TI ''24)', '2025-2026', '/images/members/abrar-astafaraiz.png', 'Mengelola tata persuratan, database anggota, dan administrasi kesekretariatan GenBI Komisariat PNL.', true, 3, true),
('Cut Thalia Adzikra', 'Bendahara Umum GenBI PNL', 'Badan Pengurus Harian', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', 'Bertanggung jawab atas perencanaan anggaran, transparansi kas, dan pelaporan keuangan komisariat.', true, 4, true),
('Raisha Fathia', 'Ketua Divisi Pendidikan', 'Divisi Pendidikan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 5, true),
('Adam Fahmi Aulia', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 6, true),
('Aisya Chintia', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 7, true),
('Alhadi Rafsanjani', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 8, true),
('Alya Zahra Thursyna', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 9, true),
('Ardiansyah Perdana', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 10, true),
('Cut Audya Satifa', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 11, true),
('Gina Putri Nanyanti', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 12, true),
('Muthiah Rahma Pasaribu', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 13, true),
('Mutyara Assyifa', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 14, true),
('Syifa Ramadhani Al-Fata', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 15, true),
('Ukirna', 'Ketua Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 16, true),
('Aidilfansury', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 17, true),
('Aulia Syahrul Mubarak', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 18, true),
('Jidanur Rizki', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 19, true),
('Muhammad Indra Kasyi', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 20, true),
('Muhammad Shaqil Akeyla', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 21, true),
('Nasywa Syahira', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 22, true),
('Rizkia Sabrina', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 23, true),
('Sayyida Nafisa', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 24, true),
('Yulida Alvina', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 25, true),
('Syarifah Zahirah', 'Ketua Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 26, true),
('Ahmad Syibran Malasy', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 27, true),
('Faiz Rusdy', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 28, true),
('Hiranyanargyana Bella Sahwahita', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 29, true),
('Ilham Syahdienar', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 30, true),
('M. Haris Azmi', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 31, true),
('Nasywa Nazzala Qisty', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 32, true),
('Tania Ananda Sari', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 33, true),
('Tiara Arunissa', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 34, true),
('Faiq Ghiffaril Auliansyah Simatupang', 'Ketua Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 35, true),
('Adinda Rifki Hidayati', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 36, true),
('April Yandi Pratama', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 37, true),
('M. Amharul Azhan', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 38, true),
('Makfira Ramadhani', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 39, true),
('Muhammad Aufar', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 40, true),
('Nafisya Husna', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 41, true),
('Salsabila Putroe Ripasha', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 42, true),
('Siti Munziratuljannah', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 43, true),
('Tania Humaira', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 44, true),
('Tasya Salsabila Kisra', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 45, true),
('Abadan Syakira', 'Ketua Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 46, true),
('Firdhila Ananda Syahputri', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 47, true),
('Ikhsan Salsabily', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 48, true),
('Livia Safirani', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 49, true),
('Muhammad Faiz Al Rayyan', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 50, true),
('Muhammad Ramzi', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 51, true),
('Najwa Ul Fikri', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 52, true),
('Nasywa Fitria Nasution', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 53, true),
('Natasya Azkia', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 54, true),
('Nikmal Wakil Aizza', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'Politeknik Negeri Lhokseumawe', '2025-2026', '', '', false, 55, true),
('Hafizh Al-Kautsar', 'Ketua Komisariat', 'Badan Pengurus Harian', 'Politeknik Negeri Lhokseumawe', '2024-2025', '', 'Arsip contoh pengurus GenBI Komisariat PNL periode 2024-2025.', true, 1, true),
('Mutia Sari', 'Sekretaris Umum', 'Badan Pengurus Harian', 'Politeknik Negeri Lhokseumawe', '2024-2025', '', 'Arsip contoh pengurus GenBI Komisariat PNL periode 2024-2025.', true, 2, true),
('Alif Pratama', 'Bendahara Umum', 'Badan Pengurus Harian', 'Politeknik Negeri Lhokseumawe', '2024-2025', '', 'Arsip contoh pengurus GenBI Komisariat PNL periode 2024-2025.', true, 3, true),
('Dinda Khairunnisa', 'Ketua Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'Politeknik Negeri Lhokseumawe', '2024-2025', '', 'Arsip contoh pengurus GenBI Komisariat PNL periode 2024-2025.', false, 4, true);

-- Programs
insert into public.programs (title, slug, category, division_name, summary, description, location, event_date, participant_count, impact_metric, cover_image, is_featured, is_published) values
('GenBI Mengajar: Literasi Digital & CBP Rupiah', 'genbi-mengajar-literasi-digital', 'Pendidikan', 'Divisi Pendidikan', 'Program edukasi interaktif ke sekolah-sekolah di Lhokseumawe dan Aceh Utara seputar Cinta, Bangga, Paham Rupiah serta literasi digital aman.', '<p><strong>GenBI Mengajar</strong> merupakan program unggulan Divisi Pendidikan yang menghadirkan mahasiswa penerima Beasiswa Bank Indonesia ke ruang-ruang kelas SMA/SMK dan SMP mitra di wilayah Lhokseumawe.</p>', 'SMKN 1 & SMAN 1 Lhokseumawe', '2026-10-24', 340, '340+ Siswa Teredukasi di 6 Sekolah', '/images/covers/genbi-mengajar.svg', true, true),
('EduPlay & Dongeng Finansial Anak Pesisir', 'eduplay-dongeng-finansial', 'Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'Belajar sambil bermain untuk anak-anak di kawasan pesisir Lhokseumawe tentang nilai menabung, berbagi, dan menjaga kebersihan lingkungan.', '<p><strong>EduPlay</strong> dirancang dengan pendekatan gamification agar anak-anak usia sekolah dasar gemar menabung sejak dini.</p>', 'Desa Ujong Blang, Lhokseumawe', '2026-11-07', 165, '165 Anak & 40 Relawan Terlibat', '/images/covers/eduplay.svg', true, true),
('GenBI UMKM Connect: Akselerasi QRIS Buketrata', 'umkm-connect-akselerasi-qris', 'Kewirausahaan', 'Divisi Kewirausahaan', 'Pendampingan langsung pelaku usaha mikro di sekitar kampus PNL dan pasar rakyat untuk mendaftar QRIS serta pembukuan keuangan sederhana.', '<p>Melalui <strong>GenBI UMKM Connect</strong>, Divisi Kewirausahaan membantu pelaku usaha sekitar Buketrata naik kelas secara digital.</p>', 'Kawasan Niaga Buketrata', '2026-10-12', 85, '52 UMKM Baru Terhubung QRIS', '/images/covers/qris-umkm.svg', true, true)
on conflict (slug) do nothing;

-- Events
insert into public.events (title, slug, description, event_date, end_date, location, category, status, registration_url, is_highlight, is_published) values
('Sharing Session Persiapan Beasiswa Bank Indonesia — GenBI PNL', 'sharing-session-persiapan-beasiswa-bi-2026', 'Sesi berbagi informasi seputar persyaratan resmi D3/D4, tips menyusun motivation letter, serta pengenalan komunitas GenBI Komisariat PNL. Pengumuman resmi pendaftaran tetap melalui IG Bank Indonesia Lhokseumawe.', '2026-12-12T09:00:00+07:00', '2026-12-12T12:00:00+07:00', 'Auditorium Lantai 3, Politeknik Negeri Lhokseumawe', 'Sosialisasi & Edukasi', 'upcoming', '/rekrutmen', true, true),
('GenBI QRIS Experience & Klinik UMKM Kampus', 'genbi-qris-experience-klinik-umkm', 'Lokakarya praktis pembayaran digital QRIS, pembukuan UMKM mahasiswa, dan bazar kewirausahaan muda di pelataran Gedung Kuliah PNL.', '2026-12-19T08:30:00+07:00', '2026-12-19T15:30:00+07:00', 'Pelataran Gedung Utama PNL, Buketrata', 'Kewirausahaan', 'upcoming', '/kontak', false, true),
('GenBI Mengajar Jilid IV: Sekolah Cerdas Finansial', 'genbi-mengajar-jilid-iv', 'Kunjungan edukatif tim pengajar GenBI PNL untuk membekali siswa sekolah menengah pemahaman Rupiah Digital dan pencegahan pinjaman daring ilegal.', '2027-01-16T08:00:00+07:00', '2027-01-16T13:00:00+07:00', 'SMA Negeri Modal Bangsa Arun, Lhokseumawe', 'Pendidikan', 'upcoming', '', false, true)
on conflict (slug) do nothing;

-- Posts
insert into public.posts (title, slug, excerpt, content, category, tags, cover_image, status, published_at, author_name, views_count) values
('GenBI PNL Sukses Edukasi 340 Pelajar Lhokseumawe Lewat GenBI Mengajar 2026', 'genbi-pnl-sukses-edukasi-340-pelajar-lewat-genbi-mengajar', 'Puluhan mahasiswa penerima Beasiswa Bank Indonesia PNL turun langsung ke enam sekolah binaan untuk menanamkan semangat Cinta, Bangga, dan Paham Rupiah.', '<p>Generasi Baru Indonesia (GenBI) Komisariat Politeknik Negeri Lhokseumawe kembali membuktikan komitmennya dalam mencerdaskan generasi muda melalui rangkaian program GenBI Mengajar 2026.</p>', 'Berita Kegiatan', array['GenBI Mengajar', 'CBP Rupiah', 'Pendidikan'], '/images/covers/genbi-mengajar.svg', 'published', '2026-11-20T10:00:00+07:00', 'Abadan Syakira', 412),
('Panduan Syarat & Persiapan Beasiswa Bank Indonesia bagi Mahasiswa PNL', 'panduan-syarat-persiapan-beasiswa-bi-pnl', 'Mahasiswa aktif PNL jenjang D3 dan D4 dapat menyimak rincian syarat resmi Bank Indonesia serta memantau pengumuman pembukaan melalui IG KPwBI Lhokseumawe.', '<p>Pengumuman pembukaan dan proses seleksi Beasiswa Bank Indonesia diselenggarakan resmi oleh KPw Bank Indonesia Lhokseumawe bersama Kemahasiswaan PNL.</p>', 'Pengumuman', array['Beasiswa BI', 'KPwBI Lhokseumawe', 'Mahasiswa PNL'], '/images/covers/capacity-building.svg', 'published', '2026-11-25T08:00:00+07:00', 'Pengurus BPH GenBI PNL', 685)
on conflict (slug) do nothing;

-- Literacy Articles
insert into public.literacy_articles (title, slug, topic, summary, content, infographic_url, read_time_minutes, is_published) values
('Mengenal QRIS: Satu Kode QR untuk Semua Pembayaran Digital', 'mengenal-qris-satu-kode-qr-semua-pembayaran', 'QRIS', 'Pahami keunggulan CeMuMuAH (Cepat, Mudah, Murah, Aman, dan Andal) pada standar QRIS Bank Indonesia bagi mahasiswa dan UMKM.', '<p><strong>QRIS</strong> menyatukan berbagai QR dari beragam Penyelenggara Jasa Sistem Pembayaran dalam satu kode QR terstandar dari Bank Indonesia.</p>', '/images/covers/qris-umkm.svg', 4, true),
('Cinta, Bangga, Paham Rupiah & Cara Cek Keaslian Uang 3D', 'cinta-bangga-paham-rupiah-dan-metode-3d', 'Keaslian Uang', 'Kenali makna filosofis pahlawan pada uang Rupiah serta langkah mengecek keaslian uang dengan metode 3D.', '<p>Terapkan <strong>Cinta, Bangga, dan Paham Rupiah</strong> serta metode 3D (Dilihat, Diraba, Diterawang) pada setiap transaksi tunai.</p>', '/images/covers/literasi-keuangan.svg', 5, true),
('Mengenal Proyek Garuda & Konsep Rupiah Digital Bank Indonesia', 'proyek-garuda-konsep-rupiah-digital', 'Rupiah Digital', 'Apa itu Central Bank Digital Currency (CBDC) Indonesia dan bagaimana perbedaannya dengan uang elektronik maupun aset kripto?', '<p><strong>Rupiah Digital</strong> merupakan uang Rupiah dalam format digital yang diterbitkan langsung oleh Bank Indonesia.</p>', '/images/covers/capacity-building.svg', 6, true)
on conflict (slug) do nothing;

-- Gallery Albums
insert into public.gallery_items (slug, title, activity_name, location, media_type, media_url, caption, captured_date, photos, is_published) values
(
  'genbi-mengajar-2026',
  'GenBI Mengajar: Literasi & CBP Rupiah',
  'GenBI Mengajar',
  'SMKN 1 & SMAN 1 Lhokseumawe',
  'image',
  '/images/covers/genbi-mengajar.svg',
  'Rangkaian dokumentasi edukasi Cinta, Bangga, Paham Rupiah bersama 340+ siswa SMA/SMK.',
  '2026-10-24',
  '[
    {"id":"gal-1-p1","url":"/images/covers/genbi-mengajar.svg","caption":"Penyampaian materi Cinta, Bangga, Paham Rupiah di kelas XI SMKN 1 Lhokseumawe."},
    {"id":"gal-1-p2","url":"/images/covers/literasi-keuangan.svg","caption":"Simulasi metode 3D (Dilihat, Diraba, Diterawang) dan kuis transaksi aman."}
  ]'::jsonb,
  true
),
(
  'umkm-connect-qris-buketrata',
  'Pendampingan Merchant QRIS Buketrata',
  'UMKM Connect QRIS',
  'Kawasan Niaga Buketrata & Krueng Geukueh',
  'image',
  '/images/covers/qris-umkm.svg',
  'Dokumentasi lapangan Divisi Kewirausahaan membantu instalasi QRIS pelaku UMKM sekitar kampus PNL.',
  '2026-10-12',
  '[
    {"id":"gal-2-p1","url":"/images/covers/qris-umkm.svg","caption":"Aktivasi kode QRIS bersama pelaku UMKM kuliner di sekitar PNL."},
    {"id":"gal-2-p2","url":"/images/covers/literasi-keuangan.svg","caption":"Pendampingan pencatatan arus kas harian usaha."}
  ]'::jsonb,
  true
),
(
  'identitas-maskot-genbi-komisariat-pnl',
  'Peluncuran Maskot Resmi GenBI Komisariat PNL',
  'Identitas & Maskot',
  'Politeknik Negeri Lhokseumawe',
  'image',
  '/images/mascot-turnaround.png',
  'Tiga sudut pandang desain resmi maskot burung hantu berseragam GenBI Komisariat Politeknik Negeri Lhokseumawe.',
  '2026-11-01',
  '[
    {"id":"gal-6-p1","url":"/images/mascot-turnaround.png","caption":"Lembar referensi lengkap tampak belakang, samping, dan depan maskot."},
    {"id":"gal-6-p2","url":"/images/mascot-front.png","caption":"Pose depan maskot GenBI Komisariat PNL."},
    {"id":"gal-6-p3","url":"/images/mascot-side.png","caption":"Pose tampak samping maskot."},
    {"id":"gal-6-p4","url":"/images/mascot-back.png","caption":"Pose tampak belakang maskot."}
  ]'::jsonb,
  true
)
on conflict (slug) do nothing;

-- Achievements & Testimonials
insert into public.achievements (title, recipient, year, level, description, is_published) values
('Komisariat Terbaik Kategori Publikasi & Literasi Digital Regional Aceh', 'GenBI Komisariat Politeknik Negeri Lhokseumawe', '2026', 'Regional Aceh', 'Penghargaan atas konsistensi kampanye QRIS, CBP Rupiah, dan kreativitas konten edukasi publik sepanjang tahun program.', true),
('Juara 1 Inovasi Pengabdian Masyarakat Vokasi', 'Tim EduPlay & Divisi Pengmas GenBI PNL', '2025', 'Nasional', 'Apresiasi atas integrasi permainan edukatif literasi keuangan pada komunitas anak pesisir.', true);

insert into public.testimonials (person_name, role_label, cohort, quote, is_published) values
('Hafizh Al-Kautsar', 'Alumni GenBI PNL & Engineer Industri Migas', 'Angkatan 2024/2025', 'Di GenBI PNL saya belajar bahwa mahasiswa teknik tidak cukup hanya jago di laboratorium—kemampuan memimpin proyek sosial dan berkomunikasi di depan publik justru terbentuk di komunitas ini.', true),
('Raisha Fathia', 'Ketua Divisi Pendidikan GenBI PNL', 'Periode 2025/2026', 'Melihat antusiasme pelajar Lhokseumawe saat GenBI Mengajar memberi energi luar biasa. Beasiswa Bank Indonesia bukan hanya dukungan studi, tapi ruang tumbuh bersama orang-orang hebat.', true);

-- ============================================================================
-- Cara Membuat Akun Admin (Hanya BPH = super_admin & Pubsos = editor):
-- 1. Buka Supabase Dashboard -> Authentication -> Users -> Add user
-- 2. Salin User UID yang baru dibuat, lalu jalankan query berikut:
--
-- insert into public.profiles (id, email, full_name, role, division_label, is_active)
-- values ('ISI-UUID-USER-DARI-AUTH', 'bph@genbi-pnl.org', 'Pengurus BPH GenBI PNL', 'super_admin', 'BPH', true);
-- ============================================================================
