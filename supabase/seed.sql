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
  "navbarSubtitle": "Politeknik Negeri Lhokseumawe",
  "tagline": "Energi untuk Negeri — Muda, Cerdas, dan Berdampak",
  "description": "Portal informasi resmi komunitas Generasi Baru Indonesia (GenBI) penerima Beasiswa Bank Indonesia di Politeknik Negeri Lhokseumawe.",
  "email": "sekretariat@genbi-pnl.org",
  "phone": "+62 811-6700-2026",
  "whatsappUrl": "",
  "address": "Kampus Politeknik Negeri Lhokseumawe, Jl. Banda Aceh–Medan Km. 280, Buketrata, Kec. Blang Mangat, Kota Lhokseumawe, Aceh 24301",
  "mapsUrl": "",
  "instagramHandle": "@genbi_pnl",
  "instagramUrl": "https://instagram.com/genbi_pnl",
  "youtubeUrl": "https://youtube.com/@genbipnl",
  "tiktokUrl": "https://tiktok.com/@genbi_pnl",
  "linkedinUrl": "https://linkedin.com",
  "registrationButtonLabel": "Info Beasiswa BI",
  "logoEmblemUrl": "/images/logo-emblem.png",
  "logoFullUrl": "/images/logo-genbi-pnl.png",
  "splashBadgeText": "Energi Untuk Negeri",
  "splashTitle": "GenBI Komisariat",
  "splashHighlight": "PNL",
  "splashSubtitle": "Politeknik Negeri Lhokseumawe • Bank Indonesia",
  "splashLoadingText": "Memuat portal...",
  "splashSkipText": "Lewati →",
  "footerExploreTitle": "Jelajahi",
  "footerServicesTitle": "Edukasi & Layanan",
  "footerContactTitle": "Kontak Resmi",
  "footerCopyrightText": "",
  "footerBottomNote": "Komisariat Politeknik Negeri Lhokseumawe • Pembinaan KPw Bank Indonesia Lhokseumawe",
  "navLabels": {
    "home": "Beranda",
    "about": "Tentang",
    "members": "Pengurus",
    "programs": "Program",
    "events": "Agenda",
    "news": "Berita",
    "literacy": "Literasi",
    "gallery": "Galeri",
    "contact": "Kontak",
    "achievements": "Prestasi & Testimoni",
    "mascot": "Profil Maskot Resmi",
    "recruitment": "Info Beasiswa Bank Indonesia"
  }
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
  "visionLinkLabel": "Kenali Visi, Misi & Makna Logo →",
  "mascotBadgeTag": "Maskot Resmi",
  "mascotBadgeTitle": "GenBI Komisariat PNL",
  "mascotPoseBtnLabel": "Lihat 3 Pose →",
  "mascotImageUrl": "/images/mascot-front.png"
}'::jsonb
),
(
  'about',
  '{
  "historyTitle": "Dari Kampus Vokasi Buketrata untuk Negeri",
  "historyParagraphs": [
    "Generasi Baru Indonesia (GenBI) Komisariat Politeknik Negeri Lhokseumawe (PNL) merupakan wadah resmi mahasiswa berprestasi penerima Beasiswa Bank Indonesia di lingkungan Politeknik Negeri Lhokseumawe, berada di bawah pembinaan Kantor Perwakilan Bank Indonesia (KPwBI) Lhokseumawe.",
    "Sejak dibentuk, GenBI Komisariat PNL memadukan keunggulan pendidikan vokasi yang aplikatif dengan peran strategis sebagai komunikator kebijakan Bank Indonesia, agen perubahan (agent of change), dan pemimpin masa depan (future leaders).",
    "Melalui lima divisi aktif—Pendidikan, Pengabdian Masyarakat, Lingkungan Hidup, Kewirausahaan, serta Publikasi dan Sosialisasi—pengurus dan anggota terus melahirkan program berdampak nyata bagi pelajar, UMKM, dan masyarakat pesisir Lhokseumawe serta Aceh Utara."
  ],
  "vision": "Menjadikan GenBI Komisariat Politeknik Negeri Lhokseumawe sebagai komunitas mahasiswa vokasi yang inovatif, kolaboratif, berintegritas, dan berdampak nyata dalam mengakselerasi literasi ekonomi serta pembangunan berkelanjutan di Aceh.",
  "missions": [
    "Menjadi garda terdepan (frontliners) dalam mensosialisasikan kebijakan Bank Indonesia, QRIS, Cinta Bangga Paham Rupiah, dan ekonomi digital kepada masyarakat.",
    "Mengembangkan kapasitas kepemimpinan, kompetensi vokasi, dan jiwa kewirausahaan anggota melalui program pelatihan terstruktur.",
    "Menyelenggarakan aksi nyata di bidang pendidikan, pengabdian masyarakat, dan pelestarian lingkungan hidup pesisir Lhokseumawe.",
    "Membangun jejaring strategis antara mahasiswa PNL, Bank Indonesia, akademisi, UMKM, sekolah binaan, dan komunitas pemuda."
  ],
  "logoMeanings": [
    {
      "id": "lm-1",
      "symbol": "Lima Figur Melingkar",
      "title": "Sinergi & Kolaborasi Generasi Muda",
      "description": "Lima siluet dinamis membentuk gerak melingkar melambangkan kesatuan lima divisi serta semangat gotong royong mahasiswa dari berbagai jurusan di PNL.",
      "accentColor": "#0B4FA3"
    },
    {
      "id": "lm-2",
      "symbol": "Lima Titik Merah",
      "title": "Energi, Keberanian & Dedikasi",
      "description": "Lima titik merah yang mengorbit setiap figur menggambarkan nyala semangat muda, integritas, dan keberanian berkarya bagi bangsa.",
      "accentColor": "#D9193F"
    },
    {
      "id": "lm-3",
      "symbol": "Bintang di Puncak",
      "title": "Cita-Cita Luhur & Prestasi",
      "description": "Bintang berujung lima memancarkan visi jauh ke depan untuk menjadi insan unggul berdaya saing nasional maupun global.",
      "accentColor": "#1E3A78"
    },
    {
      "id": "lm-4",
      "symbol": "Sepasang Rencong Aceh",
      "title": "Identitas Budaya & Kearifan Lokal",
      "description": "Ornamen rencong berwarna emas dan biru menegaskan akar budaya Aceh serta keteguhan karakter generasi muda Lhokseumawe.",
      "accentColor": "#F5A800"
    },
    {
      "id": "lm-5",
      "symbol": "Topi Toga Merah-Biru",
      "title": "Intelektualitas Mahasiswa Vokasi",
      "description": "Topi toga di inti logo melambangkan komitmen akademik, keahlian terapan Politeknik Negeri Lhokseumawe, dan tanggung jawab keilmuan.",
      "accentColor": "#0B4FA3"
    }
  ],
  "advisors": [
    {
      "id": "adv-pnl",
      "name": "Yenni Marlinda Lubis, S.Kom.",
      "roleLabel": "Pembina GenBI Komisariat Politeknik Negeri Lhokseumawe",
      "institution": "Politeknik Negeri Lhokseumawe",
      "nip": ""
    },
    {
      "id": "adv-bi",
      "name": "Iwit Karwito, S.Kom., M.M.",
      "roleLabel": "Pembina GenBI Lhokseumawe",
      "institution": "KPw Bank Indonesia Lhokseumawe",
      "nip": ""
    }
  ]
}'::jsonb
),
(
  'stats',
  '{
  "activeMembers": 56,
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
  'recruitment',
  '{
  "isOpen": true,
  "statusLabel": "Pantau Pengumuman Resmi — KPw Bank Indonesia Lhokseumawe",
  "periodLabel": "Periode 2026/2027",
  "formUrl": "https://www.instagram.com/bank_indonesia_lhokseumawe/",
  "headline": "Informasi Seleksi Beasiswa Bank Indonesia di PNL",
  "description": "Penerimaan Beasiswa Bank Indonesia dan pengumuman resminya diselenggarakan langsung oleh KPw Bank Indonesia Lhokseumawe bersama Bagian Kemahasiswaan Politeknik Negeri Lhokseumawe. GenBI Komisariat PNL membantu membagikan rincian syarat resmi BI dan estimasi jadwal agar mahasiswa PNL dapat bersiap.",
  "bannerNotice": "Open Recruitment & seleksi Beasiswa Bank Indonesia diselenggarakan oleh KPw Bank Indonesia Lhokseumawe bersama kemahasiswaan PNL — bukan dibuka langsung oleh pengurus GenBI PNL. Pantau pengumuman resmi melalui feed Instagram Bank Indonesia Lhokseumawe.",
  "ctaLabel": "Cek Feed IG BI Lhokseumawe",
  "benefitsBadge": "Keuntungan Menjadi GenBI",
  "benefitsTitle": "Manfaat Beasiswa & Komunitas",
  "requirementsBadge": "Persyaratan Umum",
  "requirementsTitle": "Kriteria Calon Penerima Beasiswa",
  "timelineBadge": "Informasi Waktu & Tahapan",
  "timelineTitle": "Alur Seleksi Beasiswa Bank Indonesia",
  "faqBadge": "Pertanyaan yang Sering Diajukan",
  "faqTitle": "FAQ Seputar Beasiswa & GenBI PNL",
  "timelineActiveBadge": "Tahap Aktif",
  "scholarshipBenefits": [
    "Bantuan biaya pendidikan & tunjangan studi rutin dari Bank Indonesia.",
    "Pelatihan eksklusif kepemimpinan, public speaking, dan literasi kebanksentralan bersama KPwBI Lhokseumawe.",
    "Otomatis bergabung dalam komunitas GenBI Komisariat Politeknik Negeri Lhokseumawe dan jejaring GenBI nasional.",
    "Pengalaman nyata sebagai Frontliners, Agent of Change, dan Future Leaders dalam program sosial & UMKM."
  ],
  "requirements": [
    {
      "id": "req-1",
      "title": "Mahasiswa Aktif D3 / D4 PNL",
      "detail": "Mahasiswa aktif jenjang Diploma 3 (D3) atau Diploma 4 / Sarjana Terapan (D4) Politeknik Negeri Lhokseumawe, dibuktikan dengan KTM atau Surat Keterangan Aktif Kuliah."
    },
    {
      "id": "req-2",
      "title": "Minimal Semester & SKS (Ketentuan BI)",
      "detail": "Jenjang D3 minimal telah menempuh 2 semester / 24 SKS; jenjang D4 minimal telah menempuh 3 semester / 40 SKS."
    },
    {
      "id": "req-3",
      "title": "IPK Minimal 3,00",
      "detail": "Memiliki Indeks Prestasi Kumulatif (IPK) minimal 3,00 (skala 4,00) yang dibuktikan dengan transkrip nilai resmi terbaru."
    },
    {
      "id": "req-4",
      "title": "Batas Usia Resmi BI",
      "detail": "Jenjang D3 berusia maksimal 22 tahun (belum 23 tahun); jenjang D4 berusia maksimal 23 tahun (belum 24 tahun) saat ditetapkan sebagai penerima beasiswa."
    },
    {
      "id": "req-5",
      "title": "Tidak Double Beasiswa & Non-Afiliasi BI",
      "detail": "Tidak sedang menerima beasiswa dari lembaga lain atau dalam status ikatan dinas, serta tidak memiliki hubungan keluarga langsung dengan pegawai/pejabat Bank Indonesia."
    },
    {
      "id": "req-6",
      "title": "Prioritas Ekonomi & Aktivitas Sosial",
      "detail": "Diutamakan berasal dari keluarga pra-sejahtera (SKTM/slip penghasilan orang tua), aktif di kegiatan sosial kemasyarakatan, serta berkomitmen aktif di komunitas GenBI."
    }
  ],
  "timeline": [
    {
      "id": "tl-1",
      "phase": "Pengumuman Resmi di IG BI Lhokseumawe",
      "dateRange": "Mengikuti Jadwal KPwBI Lhokseumawe",
      "description": "Pembukaan resmi, kuota, dan surat edaran diumumkan langsung oleh KPw Bank Indonesia Lhokseumawe dan Kemahasiswaan PNL.",
      "isCurrent": true
    },
    {
      "id": "tl-2",
      "phase": "Pengumpulan Berkas ke Kemahasiswaan PNL",
      "dateRange": "Sesuai Batas Waktu Pengumuman BI",
      "description": "Melengkapi formulir BI, pas foto, KTP/KTM, KK, transkrip nilai, SKTM/penghasilan orang tua, surat rekomendasi, dan motivation letter."
    },
    {
      "id": "tl-3",
      "phase": "Seleksi Administrasi & Wawancara BI",
      "dateRange": "Tahap Seleksi KPwBI Lhokseumawe",
      "description": "Verifikasi berkas oleh pihak kampus dilanjutkan wawancara langsung bersama tim KPw Bank Indonesia Lhokseumawe."
    },
    {
      "id": "tl-4",
      "phase": "Penetapan Penerima & Pengukuhan GenBI PNL",
      "dateRange": "Akhir Rangkaian Seleksi",
      "description": "Pengumuman resmi penerima Beasiswa Bank Indonesia sekaligus bergabung dalam kepengurusan GenBI Komisariat PNL."
    }
  ],
  "faqs": [
    {
      "id": "faq-1",
      "question": "Siapa yang membuka pendaftaran Beasiswa Bank Indonesia & GenBI?",
      "answer": "Pendaftaran dan seleksi resmi diselenggarakan oleh KPw Bank Indonesia Lhokseumawe bersama Bagian Kemahasiswaan PNL — bukan dibuka oleh pengurus GenBI PNL. Pengumuman resmi selalu diunggah di feed Instagram Bank Indonesia Lhokseumawe dan portal kampus PNL."
    },
    {
      "id": "faq-2",
      "question": "Apa perbedaan syarat D3 dan D4 sesuai aturan Bank Indonesia?",
      "answer": "Untuk jenjang D3 minimal sudah menempuh 2 semester (24 SKS) dengan batas usia maksimal 22 tahun saat penetapan. Untuk jenjang D4 minimal 3 semester (40 SKS) dengan batas usia maksimal 23 tahun. Keduanya wajib ber-IPK minimal 3,00."
    },
    {
      "id": "faq-3",
      "question": "Apakah penerima beasiswa lain (misalnya KIP-Kuliah) boleh mendaftar?",
      "answer": "Sesuai ketentuan resmi Bank Indonesia, pendaftar tidak diperkenankan sedang menerima beasiswa dari lembaga/instansi lain atau dalam status ikatan dinas."
    },
    {
      "id": "faq-4",
      "question": "Ke mana tombol informasi resmi pada halaman ini diarahkan?",
      "answer": "Tombol informasi resmi mengarah langsung ke feed Instagram Bank Indonesia Lhokseumawe sebagai kanal resmi pengumuman pembukaan dan jadwal seleksi."
    }
  ]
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
    "placeholderBadgeText": "Belum ada file logo",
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
    "placeholderBadgeText": "Belum ada file logo",
    "websiteUrl": "https://www.bi.go.id"
  }
]'::jsonb
),
(
  'mascot',
  '{
  "name": "Sobat GenBI",
  "subtitle": "Maskot Resmi GenBI Komisariat Politeknik Negeri Lhokseumawe",
  "heroIntroText": "Burung hantu cerdas berseragam GenBI PNL yang menjadi pemandu literasi & pengabdian.",
  "exploreBadge": "Pilih Sudut Pandang",
  "exploreTitle": "Eksplorasi Pose Maskot",
  "philosophyTitle": "Filosofi Burung Hantu",
  "philosophyText": "Melambangkan kecerdasan, ketajaman visi, dan kebijaksanaan mahasiswa penerima Beasiswa Bank Indonesia.",
  "uniformTitle": "Identitas Seragam",
  "uniformText": "Memadukan identitas nasional Indonesia, Bank Indonesia, dan kebanggaan almamater Politeknik Negeri Lhokseumawe.",
  "assistantName": "Sobat GenBI",
  "assistantAvatarUrl": "/images/mascot-front.png",
  "assistantTips": [
    {
      "text": "Halo, Sobat GenBI! Yuk jelajahi informasi resmi GenBI PNL!",
      "href": "/tentang"
    },
    {
      "text": "Tertarik Beasiswa Bank Indonesia? Cek syarat & jadwalnya!",
      "href": "/rekrutmen"
    },
    {
      "text": "Sudah paham QRIS & Cinta Bangga Paham Rupiah? Cek Pojok Literasi!",
      "href": "/literasi"
    },
    {
      "text": "Kenalan lebih dekat dengan aku di halaman Maskot GenBI PNL!",
      "href": "/maskot"
    }
  ],
  "poses": [
    {
      "id": "front",
      "label": "Tampak Depan",
      "imageUrl": "/images/mascot-front.png",
      "detail": "Seragam biru dongker dengan logo Bank Indonesia di dada, bendera Merah Putih di lengan kanan, dan badge Politeknik Negeri Lhokseumawe di lengan kiri."
    },
    {
      "id": "side",
      "label": "Tampak Samping",
      "imageUrl": "/images/mascot-side.png",
      "detail": "Ekspresi fokus dan siap bergerak dengan siluet burung hantu yang melambangkan kebijaksanaan, ketajaman analisis, serta literasi."
    },
    {
      "id": "back",
      "label": "Tampak Belakang",
      "imageUrl": "/images/mascot-back.png",
      "detail": "Bagian belakang seragam menampilkan identitas resmi komunitas GenBI Komisariat Politeknik Negeri Lhokseumawe beserta lambang komisariat."
    },
    {
      "id": "sheet",
      "label": "Tiga Pose Lengkap",
      "imageUrl": "/images/mascot-turnaround.png",
      "detail": "Lembar referensi penuh tampak belakang, samping, dan depan maskot resmi GenBI Komisariat PNL."
    }
  ]
}'::jsonb
),
(
  'pages',
  '{
  "home": {
    "countdownBadge": "Agenda Terdekat",
    "countdownBtnLabel": "Detail Agenda",
    "programsBadge": "Karya & Kontribusi",
    "programsTitle": "Program",
    "programsHighlight": "Unggulan Kami",
    "programsSubtitle": "Gerakan kolaboratif di bidang pendidikan, pengabdian pesisir, lingkungan hidup, dan kewirausahaan digital.",
    "programsCtaLabel": "Semua Program",
    "newsBadge": "Kabar Komisariat",
    "newsTitle": "Berita &",
    "newsHighlight": "Pengumuman Terbaru",
    "newsCtaLabel": "Arsip Berita",
    "literacyBadge": "Edukasi Bank Indonesia",
    "literacyTitle": "Pojok",
    "literacyHighlight": "Literasi Keuangan",
    "literacySubtitle": "Pelajari QRIS, Rupiah Digital, Cinta Bangga Paham Rupiah, pengendalian inflasi, hingga ekonomi syariah secara ringkas.",
    "literacyCtaLabel": "Buka Pojok Literasi",
    "showcaseBadge": "Jejak Prestasi",
    "showcaseTitle": "Penghargaan & Dampak",
    "showcaseCtaLabel": "Lihat Semua Prestasi & Testimoni",
    "instagramBannerBadge": "Feed Resmi",
    "instagramBannerTitle": "Ikuti Keseharian & Dokumentasi Terbaru Kami di Instagram",
    "instagramBannerSubtitle": "Sorotan reels, info beasiswa BI, dan aktivitas 5 divisi GenBI Komisariat PNL.",
    "instagramBannerCta": "Kunjungi Instagram",
    "partnersBadge": "Kolaborasi & Pembinaan",
    "partnersTitle": "Institusi & Pembina Resmi",
    "recruitmentPrimaryBtnLabel": "IG BI Lhokseumawe",
    "recruitmentSecondaryBtnLabel": "Syarat & Alur Seleksi"
  },
  "tentang": {
    "badge": "Profil Komisariat",
    "title": "Mengenal",
    "highlight": "GenBI Komisariat PNL",
    "subtitle": "Komunitas mahasiswa penerima Beasiswa Bank Indonesia di Politeknik Negeri Lhokseumawe yang bergerak sebagai frontliners, agen perubahan, dan pemimpin masa depan.",
    "breadcrumbLabel": "Tentang",
    "historyBadge": "Sejarah & Peran Strategis",
    "logoCardTitle": "Logo Resmi GenBI Komisariat PNL",
    "logoCardCaption": "Memadukan simbol nasional GenBI dengan kearifan lokal Aceh dan identitas akademik vokasi PNL.",
    "visionBadge": "Visi Komisariat",
    "visionFooterTag": "Energi untuk Negeri",
    "visionFooterLinkLabel": "Lihat Struktur Pengurus →",
    "missionBadge": "Misi Kami",
    "missionHeading": "Empat Pilar Gerak Nyata",
    "logoMeaningsBadge": "Filosofi Identitas",
    "logoMeaningsTitle": "Makna Setiap Elemen",
    "logoMeaningsHighlight": "Logo GenBI PNL",
    "partnersTitle": "Institusi & Pembina Resmi",
    "partnersSubtitle": "Sinergi perguruan tinggi vokasi dan bank sentral dalam mencetak SDM unggul.",
    "partnersCtaLabel": "Info Beasiswa Bank Indonesia"
  },
  "pengurus": {
    "badge": "Kepengurusan Komisariat",
    "title": "Struktur",
    "highlight": "Pengurus GenBI PNL",
    "subtitle": "Sinergi Badan Pengurus Harian bersama lima divisi penggerak: Pendidikan, Pengabdian Masyarakat, Lingkungan Hidup, Kewirausahaan, serta Publikasi dan Sosialisasi.",
    "breadcrumbLabel": "Struktur Pengurus",
    "orgChartBadge": "Bagan Hirarki Komisariat",
    "orgChartTitle": "Garis Struktur Organisasi Keseluruhan",
    "orgChartSubtitle": "Keterhubungan pembina resmi, Badan Pengurus Harian (BPH), serta lima divisi strategis GenBI Komisariat PNL.",
    "orgChartPatronTitle": "KPw Bank Indonesia Lhokseumawe & Politeknik Negeri Lhokseumawe",
    "orgChartPatronSub": "Pembina Resmi & Kampus Komisariat",
    "memberPeriods": [
      {
        "period": "2026-2027",
        "status": "coming_soon",
        "badgeLabel": "Coming Soon",
        "comingSoonTitle": "Kepengurusan Periode 2026-2027 Segera Hadir",
        "comingSoonDescription": "Struktur pengurus GenBI Komisariat Politeknik Negeri Lhokseumawe periode 2026-2027 akan diumumkan setelah rangkaian seleksi Beasiswa Bank Indonesia selesai ditetapkan.",
        "comingSoonNote": "Pantau pengumuman pembukaan seleksi Beasiswa Bank Indonesia melalui feed Instagram KPwBI Lhokseumawe."
      },
      {
        "period": "2025-2026",
        "status": "active",
        "badgeLabel": "Periode Aktif"
      },
      {
        "period": "2024-2025",
        "status": "archived",
        "badgeLabel": "Arsip / Demisioner"
      }
    ]
  },
  "program": {
    "badge": "Program Kerja & Dampak",
    "title": "Program &",
    "highlight": "Kegiatan GenBI PNL",
    "subtitle": "Dari ruang kelas hingga pesisir Lhokseumawe—setiap program dirancang untuk memberi manfaat terukur bagi masyarakat dan pelajar.",
    "breadcrumbLabel": "Program & Kegiatan"
  },
  "agenda": {
    "badge": "Kalender Komisariat",
    "title": "Agenda &",
    "highlight": "Jadwal Kegiatan",
    "subtitle": "Pantau jadwal sosialisasi beasiswa, aksi lingkungan, lokakarya UMKM, dan kegiatan GenBI PNL lainnya.",
    "breadcrumbLabel": "Agenda"
  },
  "berita": {
    "badge": "Publikasi Resmi",
    "title": "Berita &",
    "highlight": "Artikel GenBI PNL",
    "subtitle": "Liputan kegiatan komisariat, pengumuman beasiswa Bank Indonesia, serta tulisan inspiratif mahasiswa PNL.",
    "breadcrumbLabel": "Berita & Artikel"
  },
  "literasi": {
    "badge": "Edukasi Kebanksentralan",
    "title": "Pojok",
    "highlight": "Literasi Keuangan",
    "subtitle": "Materi ringkas dan infografis dari GenBI PNL seputar QRIS, Cinta Bangga Paham Rupiah, Rupiah Digital, inflasi daerah, hingga ekonomi syariah.",
    "breadcrumbLabel": "Pojok Literasi",
    "bannerBadge": "Sobat GenBI Berbagi Ilmu",
    "bannerTitle": "Pahami Sistem Pembayaran & Cinta Rupiah dengan Bahasa Ringan",
    "bannerSubtitle": "Seluruh topik di bawah disiapkan sebagai bahan edukasi publik bagi mahasiswa PNL, pelajar sekolah binaan, dan pelaku UMKM."
  },
  "rekrutmen": {
    "badge": "Info Beasiswa BI",
    "title": "Beasiswa",
    "highlight": "Bank Indonesia & GenBI",
    "subtitle": "Informasi syarat resmi jenjang D3/D4, estimasi alur seleksi KPw Bank Indonesia Lhokseumawe, dan manfaat menjadi bagian dari GenBI Komisariat PNL.",
    "breadcrumbLabel": "Info Beasiswa BI"
  },
  "galeri": {
    "badge": "Dokumentasi Publikasi",
    "title": "Galeri",
    "highlight": "Kegiatan GenBI PNL",
    "subtitle": "Arsip visual momen pengabdian, edukasi, aksi lingkungan, dan kebersamaan pengurus GenBI Komisariat PNL.",
    "breadcrumbLabel": "Galeri"
  },
  "prestasi": {
    "badge": "Rekam Jejak & Cerita",
    "title": "Prestasi &",
    "highlight": "Testimoni Anggota",
    "subtitle": "Apresiasi karya komisariat serta pengalaman nyata anggota dan alumni GenBI Komisariat Politeknik Negeri Lhokseumawe.",
    "breadcrumbLabel": "Prestasi & Testimoni",
    "achievementsBadge": "Penghargaan Komisariat & Anggota",
    "achievementsTitle": "Daftar Prestasi",
    "testimonialsBadge": "Suara Pengurus & Alumni",
    "testimonialsTitle": "Kisah & Testimoni"
  },
  "maskot": {
    "badge": "Identitas Visual",
    "title": "Maskot Resmi",
    "highlight": "GenBI Komisariat PNL",
    "subtitle": "Burung hantu berseragam biru dongker kebanggaan GenBI Komisariat Politeknik Negeri Lhokseumawe—simbol kecerdasan, kepekaan literasi, dan semangat pengabdian.",
    "breadcrumbLabel": "Maskot"
  },
  "kontak": {
    "badge": "Terhubung Bersama Kami",
    "title": "Kontak &",
    "highlight": "Ruang Aspirasi",
    "subtitle": "Punya pertanyaan seputar Beasiswa Bank Indonesia, ingin mengundang tim GenBI Mengajar, atau menyampaikan aspirasi? Hubungi kami di sini.",
    "breadcrumbLabel": "Kontak & Aspirasi",
    "officeTitle": "Sekretariat Resmi",
    "hoursTitle": "Jam Layanan Pengurus",
    "hoursDescription": "Senin – Jumat, pukul 09.00 – 16.30 WIB. Pesan di luar jam aktif akan dibalas pada hari kerja berikutnya.",
    "formTitle": "Kirim Aspirasi, Pertanyaan, atau Buku Tamu",
    "formSubtitle": "Pesan Anda langsung masuk ke kotak masuk pengurus GenBI Komisariat PNL.",
    "successTitle": "Terima kasih! Pesan Anda telah kami terima.",
    "successMessage": "Tim Publikasi & BPH GenBI PNL akan meninjau dan merespons melalui email Anda.",
    "submitLabel": "Kirim Pesan",
    "mapsLabel": "Buka Peta Lokasi",
    "whatsappLabel": "Chat WhatsApp Resmi"
  }
}'::jsonb
)
on conflict (key) do update set
  value = excluded.value,
  updated_at = now();

-- Divisions
insert into public.divisions (name, slug, short_label, description, head_name, icon_name, accent_color, sort_order) values
('Badan Pengurus Harian', 'bph', 'BPH', 'Memimpin koordinasi strategis komisariat, tata kelola administrasi, keuangan, serta komunikasi kelembagaan dengan PNL dan KPw Bank Indonesia Lhokseumawe.', 'Bintang Ramadhan', 'BphHand', '#0A1F4D', 1),
('Divisi Pendidikan', 'pendidikan', 'Pendidikan', 'Menggerakkan program literasi pelajar dan mahasiswa seperti GenBI Mengajar, pendampingan sekolah binaan, dan peningkatan kapasitas akademik.', 'Raisha Fathia', 'GraduationCap', '#0B4FA3', 2),
('Divisi Kewirausahaan', 'kewirausahaan', 'Kewirausahaan', 'Mengakselerasi kemandirian ekonomi mahasiswa dan mendampingi UMKM lokal mengadopsi pembayaran digital QRIS serta pemasaran modern.', 'Ukirna', 'CircleDollarSign', '#1E3A78', 3),
('Divisi Lingkungan Hidup', 'lingkungan-hidup', 'Lingkungan', 'Mendorong gerakan kampus hijau, konservasi pesisir, penanaman mangrove, serta pengelolaan sampah berkelanjutan di Lhokseumawe.', 'Syarifah Zahirah', 'Leaf', '#0E7490', 4),
('Divisi Pengabdian Masyarakat', 'pengabdian-masyarakat', 'Pengmas', 'Menghadirkan aksi sosial langsung di tengah masyarakat pesisir dan desa binaan melalui EduPlay, bakti sosial, dan layanan edukatif.', 'Faiq Ghiffaril Auliansyah Simatupang', 'HeartHandshake', '#2563EB', 5),
('Divisi Publikasi dan Sosialisasi', 'publikasi-sosialisasi', 'Pubsos', 'Mengelola komunikasi digital, dokumentasi kegiatan, desain kreatif, website resmi, serta kampanye kebijakan Bank Indonesia.', 'Abadan Syakira', 'Camera', '#38BDF8', 6)
on conflict (slug) do update set
  name = excluded.name,
  short_label = excluded.short_label,
  description = excluded.description,
  head_name = excluded.head_name,
  icon_name = excluded.icon_name,
  accent_color = excluded.accent_color,
  sort_order = excluded.sort_order;

-- Members (56 Pengurus Aktif Periode 2025-2026 + contoh Arsip 2024-2025)
-- Menggunakan CTE UPSERT agar aman dijalankan ulang sekaligus memperbarui foto, prodi, dan urutan
with seed_members (full_name, role_title, division_name, department, cohort_period, photo_url, bio, is_bph, sort_order, is_published) as (
values
('Bintang Ramadhan', 'Ketua Umum GenBI PNL', 'Badan Pengurus Harian', 'TI ''23 • PNL', '2025-2026', '/images/members/bintang-ramadhan.jpg', 'Memimpin arah gerak GenBI Komisariat PNL serta menjembatani kolaborasi bersama KPw Bank Indonesia Lhokseumawe.', true, 1, true),
('Zaki Habibi Akbar Gurandhi', 'Wakil Ketua Umum GenBI PNL', 'Badan Pengurus Harian', 'TKIM ''24 • PNL', '2025-2026', '/images/members/zaki-habibi-akbar-gurandhi.jpg', 'Mengawal koordinasi program lintas divisi dan penguatan sinergi internal pengurus GenBI PNL.', true, 2, true),
('Abrar Astafaraiz', 'Sekretaris Umum GenBI PNL', 'Badan Pengurus Harian', 'Teknik Informatika (TI ''24)', '2025-2026', '/images/members/abrar-astafaraiz.png', 'Mengelola tata persuratan, database anggota, dan administrasi kesekretariatan GenBI Komisariat PNL.', true, 3, true),
('Cut Thalia Adzikra', 'Bendahara Umum GenBI PNL', 'Badan Pengurus Harian', 'ALKS ''23 • PNL', '2025-2026', '/images/members/cut-thalia-adzikra.jpg', 'Bertanggung jawab atas perencanaan anggaran, transparansi kas, dan pelaporan keuangan komisariat.', true, 4, true),
('Raisha Fathia', 'Ketua Divisi Pendidikan', 'Divisi Pendidikan', 'AB ''24 • PNL', '2025-2026', '/images/members/raisha-fathia.png', '', false, 5, true),
('Adam Fahmi Aulia', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'TRIK ''24 • PNL', '2025-2026', '/images/members/adam-fahmi-aulia.jpg', '', false, 6, true),
('Aisya Chintia', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'TRKJJ ''23 • PNL', '2025-2026', '/images/members/aisya-chintia.jpg', '', false, 7, true),
('Alhadi Rafsanjani', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'TPMG ''24 • PNL', '2025-2026', '/images/members/alhadi-rafsanjani.jpg', '', false, 8, true),
('Alya Zahra Thursyna', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'TRKI ''23 • PNL', '2025-2026', '/images/members/alya-zahra-thursyna.jpg', '', false, 9, true),
('Ardiansyah Perdana', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'TRMM ''24 • PNL', '2025-2026', '/images/members/ardiansyah-perdana.jpg', '', false, 10, true),
('Cut Audya Satifa', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'TRMM ''24 • PNL', '2025-2026', '/images/members/cut-audya-satifa.jpg', '', false, 11, true),
('Gina Putri Nanyanti', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'TRKJJ ''23 • PNL', '2025-2026', '/images/members/gina-putri-nanyanti.jpg', '', false, 12, true),
('Muthiah Rahma Pasaribu', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'TI ''23 • PNL', '2025-2026', '/images/members/muthiah-rahma-pasaribu.png', '', false, 13, true),
('Mutyara Assyifa', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'TI ''24 • PNL', '2025-2026', '/images/members/mutyara-assyifa.jpg', '', false, 14, true),
('Syifa Ramadhani Al-Fata', 'Anggota Divisi Pendidikan', 'Divisi Pendidikan', 'TI ''23 • PNL', '2025-2026', '/images/members/syifa-ramadhani-al-fata.jpg', '', false, 15, true),
('Ukirna', 'Ketua Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'ALKS ''24 • PNL', '2025-2026', '/images/members/ukirna.png', '', false, 16, true),
('Aidilfansury', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'TI ''23 • PNL', '2025-2026', '/images/members/aidilfansury.jpg', '', false, 17, true),
('Aulia Syahrul Mubarak', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'TI ''23 • PNL', '2025-2026', '/images/members/aulia-syahrul-mubarak.jpg', '', false, 18, true),
('Jidanur Rizki', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'ALKS ''23 • PNL', '2025-2026', '/images/members/jidanur-rizki.jpg', '', false, 19, true),
('Muhammad Indra Kasyi', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'ALKS ''24 • PNL', '2025-2026', '/images/members/muhammad-indra-kasyi.jpg', '', false, 20, true),
('Muhammad Shaqil Akeyla', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'ALKS ''23 • PNL', '2025-2026', '/images/members/muhammad-shaqil-akeyla.jpg', '', false, 21, true),
('Nasywa Syahira', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'MKSP ''24 • PNL', '2025-2026', '/images/members/nasywa-syahira.jpg', '', false, 22, true),
('Rizkia Sabrina', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'TRKI ''24 • PNL', '2025-2026', '/images/members/rizkia-sabrina.jpg', '', false, 23, true),
('Sayyida Nafisa', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'ASP ''23 • PNL', '2025-2026', '/images/members/sayyida-nafisa.jpg', '', false, 24, true),
('Yulida Alvina', 'Anggota Divisi Kewirausahaan', 'Divisi Kewirausahaan', 'TI ''23 • PNL', '2025-2026', '/images/members/yulida-alvina.jpg', '', false, 25, true),
('Syarifah Zahirah', 'Ketua Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'TRKI ''24 • PNL', '2025-2026', '/images/members/syarifah-zahirah.png', '', false, 26, true),
('Ahmad Syibran Malasy', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'TRM ''23 • PNL', '2025-2026', '/images/members/ahmad-syibran-malasy.jpg', '', false, 27, true),
('Faiz Rusdy', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'TRIK ''24 • PNL', '2025-2026', '/images/members/faiz-rusdy.jpg', '', false, 28, true),
('Hiranyanargyana Bella Sahwahita', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'TI ''24 • PNL', '2025-2026', '/images/members/hiranyanargyana-bella-sahwahita.jpg', '', false, 29, true),
('Ilham Syahdienar', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'TI ''24 • PNL', '2025-2026', '/images/members/ilham-syahdienar.jpg', '', false, 30, true),
('M. Haris Azmi', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'TRKBG ''23 • PNL', '2025-2026', '/images/members/m-haris-azmi.jpg', '', false, 31, true),
('Nasywa Nazzala Qisty', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'AK ''24 • PNL', '2025-2026', '/images/members/nasywa-nazzala-qisty.jpg', '', false, 32, true),
('Tania Ananda Sari', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'TI ''24 • PNL', '2025-2026', '/images/members/tania-ananda-sari.jpg', '', false, 33, true),
('Tiara Arunissa', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'TI ''23 • PNL', '2025-2026', '/images/members/tiara-arunissa.jpg', '', false, 34, true),
('Haniffatu Azqa', 'Anggota Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'TPMG ''23 • PNL', '2025-2026', '/images/members/haniffatu-azqa.jpg', '', false, 35, true),
('Faiq Ghiffaril Auliansyah Simatupang', 'Ketua Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'TRKI ''24 • PNL', '2025-2026', '/images/members/faiq-ghiffaril-auliansyah-simatupang.png', '', false, 36, true),
('Adinda Rifki Hidayati', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'TRKJJ ''24 • PNL', '2025-2026', '/images/members/adinda-rifki-hidayati.jpg', '', false, 37, true),
('April Yandi Pratama', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'TRPE ''23 • PNL', '2025-2026', '/images/members/april-yandi-pratama.jpg', '', false, 38, true),
('M. Amharul Azhan', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'TI ''24 • PNL', '2025-2026', '/images/members/m-amharul-azhan.jpg', '', false, 39, true),
('Makfira Ramadhani', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'TI ''23 • PNL', '2025-2026', '/images/members/makfira-ramadhani.png', '', false, 40, true),
('Muhammad Aufar', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'TRKI ''23 • PNL', '2025-2026', '/images/members/muhammad-aufar.jpg', '', false, 41, true),
('Nafisya Husna', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'TI ''23 • PNL', '2025-2026', '/images/members/nafisya-husna.jpg', '', false, 42, true),
('Salsabila Putroe Ripasha', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'TRMT ''24 • PNL', '2025-2026', '/images/members/salsabila-putroe-ripasha.jpg', '', false, 43, true),
('Siti Munziratuljannah', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'ALKS ''24 • PNL', '2025-2026', '/images/members/siti-munziratuljannah.png', '', false, 44, true),
('Tania Humaira', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'TI ''23 • PNL', '2025-2026', '/images/members/tania-humaira.jpg', '', false, 45, true),
('Tasya Salsabila Kisra', 'Anggota Divisi Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'TI ''23 • PNL', '2025-2026', '/images/members/tasya-salsabila-kisra.jpg', '', false, 46, true),
('Abadan Syakira', 'Ketua Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'TI ''24 • PNL', '2025-2026', '/images/members/abadan-syakira.png', '', false, 47, true),
('Firdhila Ananda Syahputri', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'TI ''24 • PNL', '2025-2026', '/images/members/firdhila-ananda-syahputri.jpg', '', false, 48, true),
('Ikhsan Salsabily', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'TI ''24 • PNL', '2025-2026', '/images/members/ikhsan-salsabily.jpg', '', false, 49, true),
('Livia Safirani', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'TI ''23 • PNL', '2025-2026', '/images/members/livia-safirani.jpg', '', false, 50, true),
('Muhammad Faiz Al Rayyan', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'TRKJ ''24 • PNL', '2025-2026', '/images/members/muhammad-faiz-al-rayyan.jpg', '', false, 51, true),
('Muhammad Ramzi', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'TRIK ''24 • PNL', '2025-2026', '/images/members/muhammad-ramzi.jpg', '', false, 52, true),
('Najwa Ul Fikri', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'TRKBG ''23 • PNL', '2025-2026', '/images/members/najwa-ul-fikri.jpg', '', false, 53, true),
('Nasywa Fitria Nasution', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'TRKI ''23 • PNL', '2025-2026', '/images/members/nasywa-fitria-nasution.jpg', '', false, 54, true),
('Natasya Azkia', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'ASP ''23 • PNL', '2025-2026', '/images/members/natasya-azkia.jpg', '', false, 55, true),
('Nikmal Wakil Aizza', 'Anggota Divisi Publikasi dan Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'TI ''24 • PNL', '2025-2026', '/images/members/nikmal-wakil-aizza.jpg', '', false, 56, true),
('Hafizh Al-Kautsar', 'Ketua Komisariat', 'Badan Pengurus Harian', 'Politeknik Negeri Lhokseumawe', '2024-2025', '', 'Arsip contoh pengurus GenBI Komisariat PNL periode 2024-2025.', true, 1, true),
('Mutia Sari', 'Sekretaris Umum', 'Badan Pengurus Harian', 'Politeknik Negeri Lhokseumawe', '2024-2025', '', 'Arsip contoh pengurus GenBI Komisariat PNL periode 2024-2025.', true, 2, true),
('Alif Pratama', 'Bendahara Umum', 'Badan Pengurus Harian', 'Politeknik Negeri Lhokseumawe', '2024-2025', '', 'Arsip contoh pengurus GenBI Komisariat PNL periode 2024-2025.', true, 3, true),
('Dinda Khairunnisa', 'Ketua Divisi Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'Politeknik Negeri Lhokseumawe', '2024-2025', '', 'Arsip contoh pengurus GenBI Komisariat PNL periode 2024-2025.', false, 4, true)
),
updated as (
  update public.members m
  set
    role_title = s.role_title,
    division_name = s.division_name,
    department = s.department,
    photo_url = case
      when coalesce(s.photo_url, '') <> '' then s.photo_url
      else m.photo_url
    end,
    bio = case
      when coalesce(m.bio, '') = '' and coalesce(s.bio, '') <> '' then s.bio
      else m.bio
    end,
    is_bph = s.is_bph,
    sort_order = s.sort_order,
    is_published = s.is_published,
    updated_at = now()
  from seed_members s
  where m.full_name = s.full_name
    and m.cohort_period = s.cohort_period
  returning m.full_name, m.cohort_period
)
insert into public.members (full_name, role_title, division_name, department, cohort_period, photo_url, bio, is_bph, sort_order, is_published)
select s.full_name, s.role_title, s.division_name, s.department, s.cohort_period, s.photo_url, s.bio, s.is_bph, s.sort_order, s.is_published
from seed_members s
where not exists (
  select 1 from public.members m
  where m.full_name = s.full_name and m.cohort_period = s.cohort_period
);

-- Programs (5 Program Unggulan + 16 Program Kerja Divisi PDF Periode 2025-2026)
insert into public.programs (title, slug, category, division_name, summary, description, location, event_date, participant_count, impact_metric, cover_image, is_featured, is_published) values
('GenBI Mengajar: Literasi Digital & CBP Rupiah', 'genbi-mengajar-literasi-digital', 'Pendidikan', 'Divisi Pendidikan', 'Program edukasi interaktif ke sekolah-sekolah di Lhokseumawe dan Aceh Utara seputar Cinta, Bangga, Paham Rupiah serta literasi digital aman.', '<p><strong>GenBI Mengajar</strong> merupakan program unggulan Divisi Pendidikan yang menghadirkan mahasiswa penerima Beasiswa Bank Indonesia ke ruang-ruang kelas SMA/SMK dan SMP mitra di wilayah Lhokseumawe.</p><h3>Fokus Materi</h3><ul><li>Pengenalan ciri keaslian uang Rupiah dengan metode 3D (Dilihat, Diraba, Diterawang).</li><li>Kebiasaan menabung cerdas serta pengenalan ekosistem pembayaran non-tunai.</li><li>Motivasi studi lanjut pendidikan tinggi vokasi dan peluang beasiswa.</li></ul><p>Sepanjang penyelenggaraan, kegiatan ini memadukan kuis interaktif, simulasi transaksi, dan pembagian modul edukasi bagi siswa.</p>', 'SMKN 1 & SMAN 1 Lhokseumawe', '2026-10-24', 340, '340+ Siswa Teredukasi di 6 Sekolah', '/images/covers/genbi-mengajar.svg', true, true),
('EduPlay & Dongeng Finansial Anak Pesisir', 'eduplay-dongeng-finansial', 'Pengabdian Masyarakat', 'Divisi Pengabdian Masyarakat', 'Belajar sambil bermain untuk anak-anak di kawasan pesisir Lhokseumawe tentang nilai menabung, berbagi, dan menjaga kebersihan lingkungan.', '<p><strong>EduPlay</strong> dirancang dengan pendekatan <em>gamification</em> agar anak-anak usia sekolah dasar memahami pentingnya merencanakan uang jajan dan gemar menabung sejak dini.</p><h3>Rangkaian Aktivitas</h3><ul><li>Permainan papan literasi keuangan dan tebak pecahan mata uang Rupiah.</li><li>Pojok baca mini dan pembagian paket alat tulis sekolah.</li><li>Sesi bercerita interaktif bersama maskot kebanggaan GenBI PNL.</li></ul>', 'Desa Ujong Blang, Kec. Banda Sakti, Lhokseumawe', '2026-11-07', 165, '165 Anak & 40 Relawan Terlibat', '/images/covers/eduplay.svg', true, true),
('GenBI UMKM Connect: Akselerasi QRIS Buketrata', 'umkm-connect-akselerasi-qris', 'Kewirausahaan', 'Divisi Kewirausahaan', 'Pendampingan langsung pelaku usaha mikro di sekitar kampus PNL dan pasar rakyat untuk mendaftar QRIS serta pembukuan keuangan sederhana.', '<p>Melalui <strong>GenBI UMKM Connect</strong>, Divisi Kewirausahaan membantu pelaku usaha kuliner, kedai kopi, dan pedagang harian di sekitar Buketrata naik kelas secara digital.</p><h3>Dampak Nyata</h3><ul><li>Pendampingan aktivasi QRIS agar transaksi lebih cepat, aman, dan tercatat otomatis.</li><li>Edukasi pencatatan arus kas harian terpisah dari keuangan pribadi.</li><li>Pelatihan foto produk sederhana menggunakan ponsel pintar untuk promosi media sosial.</li></ul>', 'Kawasan Niaga Buketrata & Krueng Geukueh', '2026-10-12', 85, '52 UMKM Baru Terhubung QRIS', '/images/covers/qris-umkm.svg', true, true),
('Capacity Building & Leadership Camp 2026', 'capacity-building-leadership-camp', 'Pengembangan SDM', 'Badan Pengurus Harian', 'Pelatihan intensif kepemimpinan, public speaking, manajemen organisasi, dan pemahaman kebanksentralan bagi seluruh anggota GenBI PNL.', '<p><strong>Capacity Building</strong> menjadi fondasi pembinaan internal pengurus dan anggota GenBI Komisariat PNL agar siap menjadi duta komunikasi Bank Indonesia yang profesional.</p><p>Kegiatan menghadirkan narasumber dari KPwBI Lhokseumawe, dosen pembina kemahasiswaan PNL, serta alumni GenBI yang berkarier di industri strategis.</p>', 'Auditorium Politeknik Negeri Lhokseumawe', '2026-09-26', 75, '75 Anggota Tersertifikasi Kepemimpinan', '/images/covers/capacity-building.svg', false, true),
('GenBI Hijau: Tanam Mangrove & Bersih Pantai', 'genbi-hijau-tanam-mangrove', 'Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'Aksi pelestarian ekosistem pesisir Lhokseumawe melalui penanaman ratusan bibit mangrove serta kampanye pengurangan plastik sekali pakai.', '<p><strong>GenBI Hijau</strong> menjawab tantangan abrasi pesisir dan pengelolaan sampah plastik melalui kolaborasi lintas komunitas pemuda di Kota Lhokseumawe.</p><p>Selain aksi bersih pantai, peserta diajak memilah sampah bernilai ekonomis untuk mendukung gerakan ekonomi sirkular lokal.</p>', 'Pesisir Pantai Rancong & Ujong Blang', '2026-11-15', 120, '500 Bibit Mangrove Tertanam', '/images/covers/hijau-pesisir.svg', false, true),
('Explore With GenBI', 'explore-with-genbi', 'Pendidikan', 'Divisi Pendidikan', 'Kunjungan edukatif ke situs sejarah Makam Sultan Malikussaleh dan UMKM sekitar untuk mengenalkan budaya lokal serta mendorong digitalisasi QRIS.', '<p><strong>Explore With GenBI</strong> merupakan kunjungan edukatif Divisi Pendidikan ke situs sejarah sekaligus pelaku UMKM di sekitar lokasi guna mengenalkan nilai budaya lokal dan mendukung adopsi pembayaran digital QRIS.</p><ul><li><strong>Tujuan:</strong> Meningkatkan kepedulian terhadap sejarah, mendukung UMKM, dan menghasilkan konten edukatif.</li><li><strong>Divisi Terkait:</strong> Publikasi dan Sosialisasi serta 1 orang perwakilan seluruh divisi.</li><li><strong>Sumber Dana:</strong> KAS GenBI.</li><li><strong>Penanggung Jawab (PJ):</strong> Adam Fahmi Aulia, Alhadi Rafsanjani, Cut Audya Satifa.</li></ul>', 'Makam Sultan Malikussaleh & UMKM Sekitar', '2026-09-27', 60, 'Situs Sejarah & UMKM Teredukasi QRIS', '/images/covers/qris-umkm.svg', true, true),
('One Minute With GenBI', 'one-minute-with-genbi', 'Pendidikan', 'Divisi Pendidikan', 'Edukasi interaktif tentang Bank Indonesia, CBP Rupiah, dan GenBI melalui kuis publik, wawancara singkat, serta Pojok Literasi di Ahad Festival.', '<p><strong>One Minute With GenBI</strong> menghadirkan edukasi ringan berdurasi cepat tentang peran Bank Indonesia, Cinta Bangga Paham (CBP) Rupiah, dan komunitas GenBI kepada masyarakat di arena publik.</p><ul><li><strong>Tujuan:</strong> Meningkatkan pemahaman masyarakat, mendorong partisipasi, dan menyebarluaskan edukasi melalui media sosial.</li><li><strong>Jadwal Pelaksanaan:</strong> 13 September &amp; 13 Desember 2026 (Ahad Festival).</li><li><strong>Divisi Terkait:</strong> Publikasi dan Sosialisasi.</li><li><strong>Sumber Dana:</strong> KAS GenBI.</li><li><strong>Penanggung Jawab (PJ):</strong> Muthiah Rahma Pasaribu, Mutyara Assyifa.</li></ul>', 'Ahad Festival, Kota Lhokseumawe', '2026-12-13', 150, '150+ Pengunjung Ahad Festival Teredukasi', '/images/covers/literasi-keuangan.svg', true, true),
('GenBI EduPlay', 'genbi-eduplay', 'Pendidikan', 'Divisi Pendidikan', 'Edukasi kebanksentralan Bank Indonesia dan literasi keuangan bagi pelajar SMA di Kecamatan Sawang melalui permainan dan aktivitas interaktif.', '<p><strong>GenBI EduPlay</strong> dirancang untuk menjangkau pelajar SMA melalui pendekatan permainan edukatif seputar pengenalan Bank Indonesia dan kebiasaan literasi keuangan sehat sejak bangku sekolah.</p><ul><li><strong>Tujuan:</strong> Meningkatkan literasi keuangan dan menciptakan pembelajaran yang menyenangkan.</li><li><strong>Divisi Terkait:</strong> Publikasi dan Sosialisasi serta 1 orang perwakilan seluruh divisi.</li><li><strong>Sumber Dana:</strong> KAS GenBI.</li><li><strong>Penanggung Jawab (PJ):</strong> Alya Zahra Thursyna, Ardiansyah Perdana, Syifa Ramadhani Al-Fata.</li></ul>', 'SMA Kecamatan Sawang, Aceh Utara', '2026-11-02', 120, '120+ Pelajar SMA Kecamatan Sawang', '/images/covers/eduplay.svg', true, true),
('Sosialisasi BI', 'sosialisasi-bi-pnl', 'Pendidikan', 'Divisi Pendidikan', 'Sosialisasi menyeluruh mengenai peran, fungsi, serta program Bank Indonesia dan GenBI kepada mahasiswa Politeknik Negeri Lhokseumawe.', '<p><strong>Sosialisasi BI</strong> menjadi jembatan pengenalan langsung mengenai mandat Bank Indonesia, literasi kebanksentralan, serta program GenBI kepada sivitas mahasiswa Politeknik Negeri Lhokseumawe.</p><ul><li><strong>Tujuan:</strong> Mengenalkan program BI serta mendorong keterlibatan aktif mahasiswa dalam program Bank Indonesia.</li><li><strong>Divisi Terkait:</strong> Publikasi dan Sosialisasi.</li><li><strong>Sumber Dana:</strong> KAS GenBI.</li><li><strong>Penanggung Jawab (PJ):</strong> Aisya Chintia, Gina Putri Nanyanti.</li></ul>', 'Politeknik Negeri Lhokseumawe', '2027-02-01', 200, '200+ Mahasiswa PNL Mengenal Program BI', '/images/covers/genbi-mengajar.svg', false, true),
('GenPromote', 'genpromote-umkm-anggota', 'Kewirausahaan', 'Divisi Kewirausahaan', 'Program promosi berkelanjutan selama masa kepengurusan untuk memasarkan produk usaha dan UMKM milik anggota GenBI melalui media sosial resmi.', '<p><strong>GenPromote</strong> adalah inisiatif pemasaran digital berkelanjutan sepanjang masa kepengurusan untuk membantu mempromosikan unit usaha maupun produk kreatif milik anggota GenBI PNL.</p><ul><li><strong>Tujuan:</strong> Memperluas pasar jualan anggota GenBI dan mengasah kemampuan digital marketing.</li><li><strong>Sasaran:</strong> Pengguna media sosial, mahasiswa, dan masyarakat umum.</li><li><strong>Penanggung Jawab (PJ):</strong> Aidilfansury, Rizkia Sabrina.</li></ul>', 'Media Sosial GenBI PNL & Kampus PNL', '2026-11-01', 50, 'Promosi Berkelanjutan Produk UMKM Anggota', '/images/covers/literasi-keuangan.svg', false, true),
('GenCraft', 'gencraft-kerajinan-inovatif', 'Kewirausahaan', 'Divisi Kewirausahaan', 'Pelatihan rutin sebulan sekali untuk melatih keterampilan anggota merancang produk kerajinan tangan inovatif bernilai jual dan menambah kas divisi.', '<p><strong>GenCraft</strong> mengajak anggota GenBI PNL mengasah keterampilan produksi kerajinan tangan kreatif (1 kali sebulan) agar menghasilkan karya bernilai ekonomi sekaligus menopang kas divisi.</p><ul><li><strong>Tujuan:</strong> Mengembangkan kreativitas anggota dan membuat produk yang keuntungannya dapat menambah uang kas divisi.</li><li><strong>Estimasi RAB:</strong> Rp200.000,- / bulan (modal pembelian bahan baku).</li><li><strong>Sumber Dana:</strong> KAS GenBI.</li><li><strong>Penanggung Jawab (PJ):</strong> Aulia Syahrul Mubarak, Sayyida Nafisa, Yulida Alvina.</li></ul>', 'Lingkungan Kampus Lhokseumawe', '2026-11-20', 35, 'Produk Kreatif Rutin & Tambahan Kas Divisi', '/images/covers/capacity-building.svg', false, true),
('GenMarket', 'genmarket-bazar-qris', 'Kewirausahaan', 'Divisi Kewirausahaan', 'Bazar interaktif GenBI PNL yang menghadirkan aneka kuliner dan produk kreatif dengan memfasilitasi transaksi pembayaran digital non-tunai (QRIS).', '<p><strong>GenMarket</strong> adalah bazar/stand kewirausahaan langsung tempat anggota GenBI PNL memasarkan makanan, minuman, hingga produk kreatif sekaligus mengedukasi pengunjung bertransaksi via QRIS.</p><ul><li><strong>Tujuan:</strong> Melatih mental berwirausaha anggota secara langsung, berinteraksi dengan konsumen, serta mendukung program Bank Indonesia dalam sosialisasi penggunaan QRIS.</li><li><strong>Estimasi RAB:</strong> Rp1.500.000,- s.d. Rp2.000.000,- (modal operasional stan, bahan, barcode/akomodasi QRIS, dan transportasi).</li><li><strong>Sumber Dana:</strong> KAS GenBI.</li><li><strong>Penanggung Jawab (PJ):</strong> Ukirna, Jidanur Rizki, Muhammad Indra Kasyi.</li></ul>', 'Bazar / Stand GenBI Lhokseumawe', '2026-12-19', 250, 'Bazar Produk Anggota Terintegrasi QRIS', '/images/covers/qris-umkm.svg', true, true),
('GenTalk', 'gentalk-seminar-bisnis', 'Kewirausahaan', 'Divisi Kewirausahaan', 'Seminar dan edukasi interaktif membahas dunia bisnis, strategi digital marketing, dan langkah praktis menjadi pengusaha muda di lingkungan kampus.', '<p><strong>GenTalk</strong> menghadirkan diskusi bisnis dan seminar inspiratif seputar kewirausahaan muda, pemasaran digital, dan praktik membangun usaha di Gedung Serbaguna PNL maupun secara daring melalui Zoom Meeting.</p><ul><li><strong>Tujuan:</strong> Membekali peserta dengan strategi digital marketing dan kiat sukses menjadi pengusaha muda.</li><li><strong>Estimasi RAB:</strong> Rp2.000.000,- (kebutuhan pemateri, platform/gedung, dan sertifikat).</li><li><strong>Sumber Dana:</strong> KAS GenBI + Pendaftaran Peserta.</li><li><strong>Penanggung Jawab (PJ):</strong> Muhammad Shaqil Akeyla, Nasywa Syahira.</li></ul>', 'Gedung Serbaguna PNL / Zoom Meeting', '2026-12-05', 180, '180+ Peserta Seminar Kewirausahaan Digital', '/images/covers/capacity-building.svg', false, true),
('Tungku Pembakaran Rendah Asap', 'tungku-pembakaran-rendah-asap', 'Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'Program edukasi serta pembuatan tungku pembakaran sampah rendah asap bagi masyarakat guna menekan pencemaran udara akibat pembakaran terbuka.', '<p><strong>Tungku Pembakaran Rendah Asap</strong> merupakan solusi rekayasa lingkungan terapan bersama masyarakat untuk menggantikan pembakaran sampah terbuka agar emisi asap jauh berkurang.</p><ul><li><strong>Tujuan:</strong> Mengurangi pencemaran udara akibat pembakaran sampah terbuka.</li><li><strong>Divisi Terkait:</strong> Publikasi dan Sosialisasi, Pendidikan, Pengabdian Masyarakat.</li><li><strong>Sumber Dana:</strong> KAS GenBI.</li><li><strong>Penanggung Jawab (PJ):</strong> Haniffatu Azqa, M. Haris Azmi.</li></ul>', 'Wilayah Mitra Masyarakat, Lhokseumawe', '2027-01-15', 75, 'Instalasi Tungku Ramah Asap Berbasis Warga', '/images/covers/hijau-pesisir.svg', true, true),
('GenBI Green School', 'genbi-green-school', 'Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'Edukasi lingkungan hidup di sekolah pelosok tentang pengolahan sampah, gaya hidup hijau, serta kreativitas daur ulang sampah bekas bernilai jual.', '<p><strong>GenBI Green School</strong> mengunjungi sekolah-sekolah pelosok untuk mengedukasi siswa cara memilah sampah, menerapkan gaya hidup hijau, dan mengolah limbah bekas menjadi kerajinan bernilai ekonomi tinggi.</p><ul><li><strong>Tujuan:</strong> Meningkatkan kesadaran siswa terhadap pentingnya lingkungan dan mengolah sampah menjadi barang dengan harga jual tinggi.</li><li><strong>Divisi Terkait:</strong> Publikasi dan Sosialisasi, Pendidikan.</li><li><strong>Sumber Dana:</strong> KAS GenBI.</li><li><strong>Penanggung Jawab (PJ):</strong> Faiz Rusdy, Ilham Syahdienar.</li></ul>', 'Sekolah Mitra Pelosok, Aceh Utara', '2026-11-22', 140, '140+ Siswa Sekolah Pelosok Teredukasi Daur Ulang', '/images/covers/genbi-mengajar.svg', true, true),
('Green Contest', 'green-contest-daur-ulang', 'Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'Kompetisi poster, video kreatif, dan inovasi daur ulang bertema lingkungan hidup bagi siswa/i untuk mendorong kepedulian terhadap alam.', '<p><strong>Green Contest</strong> mengajak pelajar berkreasi melalui lomba poster, video kampanye hijau, dan karya inovasi daur ulang guna menumbuhkan kesadaran akan pentingnya lingkungan yang nyaman dan lestari.</p><ul><li><strong>Tujuan:</strong> Mendorong kreativitas dan kepedulian lingkungan di kalangan siswa/i.</li><li><strong>Divisi Terkait:</strong> Publikasi dan Sosialisasi, Pendidikan, Pengabdian Masyarakat.</li><li><strong>Sumber Dana:</strong> KAS GenBI.</li><li><strong>Penanggung Jawab (PJ):</strong> Tiara Arunissa.</li></ul>', 'Lhokseumawe & Aceh Utara', '2027-04-15', 120, 'Kompetisi Karya Kreatif & Daur Ulang Pelajar', '/images/covers/hijau-pesisir.svg', false, true),
('EcoPoint', 'ecopoint-bank-sampah-warga', 'Lingkungan Hidup', 'Divisi Lingkungan Hidup', 'Program pengumpulan poin dari aksi ramah lingkungan yang dapat ditukar reward, serta mengolah sampah plastik warga menjadi produk berguna seperti batako.', '<p><strong>EcoPoint</strong> menggerakkan partisipasi warga desa binaan GenSOS untuk mengumpulkan sampah bernilai guna yang dikonversi menjadi poin hadiah sekaligus diolah menjadi produk produktif seperti batako ramah lingkungan.</p><ul><li><strong>Tujuan:</strong> Membantu mengurangi timbulan sampah serta mendampingi warga mengolah sampah plastik menjadi produk bernilai usaha.</li><li><strong>Divisi Terkait:</strong> Publikasi dan Sosialisasi, Pendidikan, Pengabdian Masyarakat.</li><li><strong>Sumber Dana:</strong> KAS GenBI.</li><li><strong>Penanggung Jawab (PJ):</strong> Ahmad Syibran Malasy, Syarifah Zahirah.</li></ul>', 'Kampung Binaan Program Sosial GenBI PNL', '2027-01-25', 95, 'Konversi Poin Sampah & Olahan Batako Plastik', '/images/covers/hijau-pesisir.svg', false, true),
('Konten Bulanan', 'konten-bulanan-sosmed', 'Publikasi & Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'Produksi rutin 10 konten media sosial per bulan (6 Feed dan 4 Video Reels) setiap 3 hari sekali untuk mengedukasi program Bank Indonesia dan GenBI PNL.', '<p><strong>Konten Bulanan</strong> adalah program publikasi terjadwal Divisi Publikasi dan Sosialisasi dengan target 10 konten per bulan (6 Feed &amp; 4 Video Reels) yang diunggah setiap 3 hari sekali untuk menjangkau publik luas.</p><ul><li><strong>Tujuan:</strong> Mensosialisasikan program Bank Indonesia kepada masyarakat melalui konten media sosial yang segar dan komunikatif.</li><li><strong>Divisi Terkait:</strong> Seluruh Divisi.</li><li><strong>Sumber Dana:</strong> KAS GenBI.</li><li><strong>Penanggung Jawab (PJ):</strong> Firdhila Ananda Syahputri, Livia Safirani, Natasya Azkia.</li></ul>', 'Media Sosial Resmi GenBI PNL', '2026-11-01', 1000, '10 Konten Rutin/Bulan (6 Feed & 4 Reels)', '/images/covers/literasi-keuangan.svg', false, true),
('Peringatan Hari Nasional', 'peringatan-hari-nasional', 'Publikasi & Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'Publikasi desain dan konten visual bulanan dalam memperingati hari-hari besar nasional Indonesia bersama GenBI Komisariat PNL.', '<p><strong>Peringatan Hari Nasional</strong> hadir setiap bulan untuk menghadirkan apresiasi visual dan narasi sejarah di kanal resmi GenBI PNL pada momen hari besar nasional Indonesia.</p><ul><li><strong>Tujuan:</strong> Mengajak audiens dan generasi muda mengingat serta memaknai hari-hari besar nasional Indonesia.</li><li><strong>Sumber Dana:</strong> KAS GenBI.</li><li><strong>Penanggung Jawab (PJ):</strong> Ikhsan Salsabily, Nikmal Wakil Aizza.</li></ul>', 'Media Sosial Resmi GenBI PNL', '2026-11-10', 500, 'Kampanye Visual Hari Besar Nasional Setiap Bulan', '/images/covers/capacity-building.svg', false, true),
('Documentation Ranger', 'documentation-ranger', 'Publikasi & Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'Tim pendokumentasian lintas divisi yang bertugas mengabadikan seluruh agenda GenBI PNL agar arsip foto, video, dan publikasi kegiatan selalu mutakhir.', '<p><strong>Documentation Ranger</strong> berkolaborasi dengan seluruh divisi untuk mendokumentasikan setiap kegiatan GenBI PNL secara terstruktur agar masyarakat dapat memantau program yang sedang dan telah terlaksana.</p><ul><li><strong>Tujuan:</strong> Menghasilkan dokumentasi berkualitas untuk dipublikasikan ke media sosial serta portal resmi GenBI PNL.</li><li><strong>Divisi Terkait:</strong> Seluruh Divisi.</li><li><strong>Sumber Dana:</strong> KAS GenBI.</li><li><strong>Penanggung Jawab (PJ):</strong> Nasywa Fitria Nasution, Najwa Ul Fikri.</li></ul>', 'Seluruh Lokasi Agenda GenBI PNL', '2026-11-05', 150, 'Dokumentasi Real-Time Program Lintas Divisi', '/images/covers/genbi-mengajar.svg', false, true),
('Seminar Online', 'seminar-online-genbi-pnl', 'Publikasi & Sosialisasi', 'Divisi Publikasi dan Sosialisasi', 'Penyelenggaraan seminar edukatif berbasis live streaming (minimal sekali per 6 bulan) untuk mensosialisasikan program Bank Indonesia ke masyarakat luas.', '<p><strong>Seminar Online</strong> menghadirkan diskusi tematik melalui siaran langsung media sosial GenBI PNL minimal sekali setiap 6 bulan sebagai sarana sosialisasi program Bank Indonesia secara inklusif.</p><ul><li><strong>Tujuan:</strong> Mensosialisasikan program Bank Indonesia kepada seluruh lapisan masyarakat melalui media sosial live streaming.</li><li><strong>Divisi Terkait:</strong> Divisi Pendidikan.</li><li><strong>Sumber Dana:</strong> KAS GenBI.</li><li><strong>Penanggung Jawab (PJ):</strong> Muhammad Ramzi, Muhammad Faiz Al Rayyan.</li></ul>', 'Live Streaming Media Sosial GenBI PNL', '2027-03-01', 300, '300+ Pemirsa Seminar Live Streaming', '/images/covers/capacity-building.svg', false, true)
on conflict (slug) do update set
  title = excluded.title,
  category = excluded.category,
  division_name = excluded.division_name,
  summary = excluded.summary,
  description = excluded.description,
  location = excluded.location,
  event_date = excluded.event_date,
  participant_count = excluded.participant_count,
  impact_metric = excluded.impact_metric,
  cover_image = excluded.cover_image,
  is_featured = excluded.is_featured,
  is_published = excluded.is_published,
  updated_at = now();

-- Events
insert into public.events (title, slug, description, event_date, end_date, location, category, status, registration_url, is_highlight, is_published) values
('One Minute with GenBI #1', 'one-minute-with-genbi-1', 'Kegiatan One Minute with GenBI #1 GenBI Komisariat Politeknik Negeri Lhokseumawe.', '2026-09-13T00:00:00+07:00', null, '-', 'Publikasi & Sosialisasi', 'completed', '', false, true),
('Explore With GenBI', 'explore-with-genbi', 'Kegiatan Explore With GenBI GenBI Komisariat Politeknik Negeri Lhokseumawe.', '2026-11-07T00:00:00+07:00', null, '-', 'Kegiatan', 'completed', '', false, true),
('GenBI EduPlay', 'genbi-eduplay', 'Kegiatan GenBI EduPlay GenBI Komisariat Politeknik Negeri Lhokseumawe.', '2026-11-07T00:00:00+07:00', null, '-', 'Pendidikan', 'completed', '', false, true),
('GenMarket #1', 'genmarket-1', 'Kegiatan GenMarket #1 GenBI Komisariat Politeknik Negeri Lhokseumawe.', '2026-11-19T00:00:00+07:00', null, '-', 'Kewirausahaan', 'completed', '', false, true),
('Green School', 'green-school', 'Kegiatan Green School GenBI Komisariat Politeknik Negeri Lhokseumawe.', '2026-11-27T00:00:00+07:00', null, '-', 'Lingkungan Hidup', 'completed', '', false, true),
('Kuliah Umum Kebanksentralan 2026', 'kuliah-umum-kebanksentralan-2026', 'Kegiatan Kuliah Umum Kebanksentralan 2026 GenBI Komisariat Politeknik Negeri Lhokseumawe.', '2026-12-02T07:30:00+07:00', null, 'Politeknik Negeri Lhokseumawe', 'Kegiatan', 'upcoming', '', true, true)
on conflict (slug) do update set
  title = excluded.title,
  description = excluded.description,
  event_date = excluded.event_date,
  end_date = excluded.end_date,
  location = excluded.location,
  category = excluded.category,
  status = excluded.status,
  registration_url = excluded.registration_url,
  is_highlight = excluded.is_highlight,
  is_published = excluded.is_published,
  updated_at = now();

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
-- Seed Data Contoh: Sistem Voting & Absensi Cepat (Idempoten)
-- Membutuhkan migrasi 20261204_votes_system.sql & 20261204_attendance_system.sql
-- ============================================================================

do $$
declare
  v_vote_id uuid;
  v_resp_id uuid;
  v_mem record;
begin
  -- 1. VOTING CONTOH (VOTE26PNL1)
  if to_regclass('public.votes') is not null then
    select id into v_vote_id from public.votes where code = 'VOTE26PNL1' limit 1;
    if v_vote_id is null then
      insert into public.votes (
        code, slug, title, description, cover_image, status,
        selection_mode, max_selections, name_input_mode,
        shuffle_options, announce_winner, opens_at, closes_at,
        max_respondents, published_at
      ) values (
        'VOTE26PNL1',
        'VOTE26PNL1',
        'Pemilihan Fokus Program Unggulan GenBI PNL Semester Genap 2026/2027',
        'Salurkan suara Anda untuk menentukan prioritas program kolaborasi lintas divisi GenBI Komisariat PNL pada semester genap.',
        '/images/covers/capacity-building.svg',
        'published',
        'single',
        1,
        'free_flag_non_member',
        false,
        false,
        '2026-12-01T08:00:00+07:00',
        '2027-01-31T23:59:00+07:00',
        100,
        '2026-12-01T08:00:00+07:00'
      )
      returning id into v_vote_id;
    end if;

    insert into public.vote_options (id, vote_id, label, photo_url, description, sort_order) values
      ('vopt-seed-1', v_vote_id, 'GenBI Mengajar & Edukasi CBP Rupiah 10 Sekolah', '/images/covers/genbi-mengajar.svg', 'Perluasan jangkauan edukasi kebanksentralan & QRIS ke SMA/SMK wilayah Lhokseumawe dan Aceh Utara.', 0),
      ('vopt-seed-2', v_vote_id, 'Akselerasi Ekosistem UMKM QRIS & Kemasan Digital', '/images/covers/qris-umkm.svg', 'Pendampingan menyeluruh merchant QRIS baru serta pelatihan pemasaran digital bagi UMKM sekitar kampus.', 1),
      ('vopt-seed-3', v_vote_id, 'GenBI Hijau: Konservasi Mangrove & Sekolah Adiwiyata', '/images/covers/hijau-pesisir.svg', 'Aksi pelestarian pesisir Rancong terpadu dengan kampanye bebas plastik sekali pakai di sekolah binaan.', 2)
    on conflict (id) do nothing;

    -- Contoh suara sah dari anggota (dinamis mencari UUID dari tabel members)
    for v_mem in
      select id, full_name,
        case
          when full_name = 'Abrar Astafaraiz' then 'vopt-seed-2'
          else 'vopt-seed-1'
        end as chosen_opt
      from public.members
      where full_name in ('Bintang Ramadhan', 'Abrar Astafaraiz', 'Cut Thalia Adzikra')
        and cohort_period = '2025-2026'
    loop
      if not exists (
        select 1 from public.vote_responses
        where vote_id = v_vote_id
          and normalized_name = lower(regexp_replace(trim(v_mem.full_name), '\s+', ' ', 'g'))
          and status = 'valid'
      ) then
        insert into public.vote_responses (
          vote_id, voter_name, normalized_name, member_id, is_member_match, status, flagged
        ) values (
          v_vote_id,
          v_mem.full_name,
          lower(regexp_replace(trim(v_mem.full_name), '\s+', ' ', 'g')),
          v_mem.id,
          true,
          'valid',
          false
        )
        returning id into v_resp_id;

        insert into public.vote_response_choices (response_id, option_id, vote_id)
        values (v_resp_id, v_mem.chosen_opt, v_vote_id)
        on conflict do nothing;
      end if;
    end loop;

    -- Contoh suara terflag non-anggota untuk uji moderasi Super Admin
    if not exists (
      select 1 from public.vote_responses
      where vote_id = v_vote_id and normalized_name = 'pengunjung tamu' and status = 'valid'
    ) then
      insert into public.vote_responses (
        vote_id, voter_name, normalized_name, is_member_match, status, flagged, flag_reason
      ) values (
        v_vote_id, 'Pengunjung Tamu', 'pengunjung tamu', false, 'valid', true, 'Tidak cocok dengan daftar anggota'
      )
      returning id into v_resp_id;

      insert into public.vote_response_choices (response_id, option_id, vote_id)
      values (v_resp_id, 'vopt-seed-3', v_vote_id)
      on conflict do nothing;
    end if;
  end if;

  -- 2. ABSENSI REKAP SPREADSHEET (12 Sesi: U1..U7 & D1..D5, Status H/S/I/A)
  if to_regclass('public.attendance_sessions') is not null then
    -- Bersihkan contoh dummy lama agar Rekap Lintas Sesi cocok 100% dengan spreadsheet
    delete from public.attendance_sessions where code in ('ABSEN26PNL', 'RAPAT26NOV');

    drop table if exists pg_temp._tmp_sheet_agendas;
    create temp table _tmp_sheet_agendas (
      idx int, agenda_code text, sess_code text, event_date date, title text, start_ts timestamptz, end_ts timestamptz
    ) on commit drop;

    insert into _tmp_sheet_agendas (idx, agenda_code, sess_code, event_date, title, start_ts, end_ts) values
      (1, 'U1', 'GENBI26U1', '2026-06-24', 'Rapat Perdana dan Pemilihan Struktural', '2026-06-24T09:00:00+07:00', '2026-06-24T12:00:00+07:00'),
      (2, 'U2', 'GENBI26U2', '2026-08-17', 'Upacara Perayaan HUT RI Ke 81', '2026-08-17T09:00:00+07:00', '2026-08-17T12:00:00+07:00'),
      (3, 'U3', 'GENBI26U3', '2026-08-30', 'Rapat Kerja GenBI Komisariat PNL 2026', '2026-08-30T09:00:00+07:00', '2026-08-30T12:00:00+07:00'),
      (4, 'D1', 'GENBI26D1', '2026-09-13', 'Kegiatan One Minute With GenBI (Divisi Pendidikan + 2 Divisi Publikasi dan Dokumentasi)', '2026-09-13T09:00:00+07:00', '2026-09-13T12:00:00+07:00'),
      (5, 'D2', 'GENBI26D2', '2026-09-26', 'Kegiatan Explore with GenBI (Divisi Pendidikan + 2 Anggota Divisi Lain)', '2026-09-26T09:00:00+07:00', '2026-09-26T12:00:00+07:00'),
      (6, 'U4', 'GENBI26U4', '2026-10-10', 'Capacity Building semua GenBI Komisariat Lhokseumawe', '2026-10-10T09:00:00+07:00', '2026-10-10T12:00:00+07:00'),
      (7, 'D3', 'GENBI26D3', '2026-11-07', 'Kegiatan GenBI EduPlay (Divisi Pendidikan + 3 Anggota Divisi Lain)', '2026-11-07T09:00:00+07:00', '2026-11-07T12:00:00+07:00'),
      (8, 'U5', 'GENBI26U5', '2026-11-09', 'Rapat Pembentukan Panitia Kuliah Umum Kebanksentralan', '2026-11-09T09:00:00+07:00', '2026-11-09T12:00:00+07:00'),
      (9, 'D4', 'GENBI26D4', '2026-11-19', 'Kegiatan GenMarket (Divisi Kewirausahaan + 2 Divisi Publikasi dan Dokumentasi)', '2026-11-19T09:00:00+07:00', '2026-11-19T12:00:00+07:00'),
      (10, 'D5', 'GENBI26D5', '2026-11-27', 'Kegiatan Green School (Divisi Lingkungan Hidup + 2 Anggota Divisi Lain)', '2026-11-27T09:00:00+07:00', '2026-11-27T12:00:00+07:00'),
      (11, 'U6', 'GENBI26U6', '2026-12-02', 'Kuliah Umum Kebanksentralan 2026', '2026-12-02T09:00:00+07:00', '2026-12-02T12:00:00+07:00'),
      (12, 'U7', 'GENBI26U7', '2026-12-02', 'Rapat Evaluasi Kepengurusan GenBI Komisariat PNL', '2026-12-02T14:00:00+07:00', '2026-12-02T17:00:00+07:00');

    drop table if exists pg_temp._tmp_sheet_rows;
    create temp table _tmp_sheet_rows (
      row_no int, full_name text, statuses text[]
    ) on commit drop;

    insert into _tmp_sheet_rows (row_no, full_name, statuses) values
      (1, 'Bintang Ramadhan', array['H','H','H','H','H','H','H','H','H','I','H','H']::text[]),
      (2, 'Zaki Habibi Akbar Gurandhi', array['H','H','H','I','I','H','H','H','H','I','H','H']::text[]),
      (3, 'Abrar Astafaraiz', array['H','H','H','H','H','H','I','H','H','H','H','H']::text[]),
      (4, 'Cut Thalia Adzikra', array['H','S','H','I','H','H','H','H','H','H','H','H']::text[]),
      (5, 'Raisha Fathia', array['I','H','H','H','H','H','H','H',null,null,'H','H']::text[]),
      (6, 'Adam Fahmi Aulia', array['H','H','H','S','H','H','H','H','H',null,'H','H']::text[]),
      (7, 'Aisya Chintia', array['H','H','H','H','H','H','H','H',null,null,'H','H']::text[]),
      (8, 'Alhadi Rafsanjani', array['H','H','H','H','H','H','H','H',null,'H','H','H']::text[]),
      (9, 'Alya Zahra Thursyna', array['H','H','H','H','H','H','H','H','H','H','H',null]::text[]),
      (10, 'Ardiansyah Perdana', array['H','H','H','H','H','H','H','H','H','A','H','H']::text[]),
      (11, 'Cut Audya Satifa', array['H','H','H','I','H','H','H','H',null,null,'H','H']::text[]),
      (12, 'Gina Putri Nanyanti', array['H','H','H','H','H','H','H','H',null,null,'H','H']::text[]),
      (13, 'Muthiah Rahma Pasaribu', array['H','A','I','H','H','H','H','H',null,null,'I',null]::text[]),
      (14, 'Mutyara Assyifa', array['H','I','H','H','H','H','H','H',null,null,'H','H']::text[]),
      (15, 'Syifa Ramadhani Al-Fata', array['H','H','H','H','H','H','H','H',null,'H','H','H']::text[]),
      (16, 'Ukirna', array['H','H','H',null,'H','H',null,'H','H',null,'H','H']::text[]),
      (17, 'Aidilfansury', array['H','I','I',null,null,'H',null,'H','I',null,'I',null]::text[]),
      (18, 'Aulia Syahrul Mubarak', array['H','I','I',null,null,'H',null,'A','A',null,'I',null]::text[]),
      (19, 'Jidanur Rizki', array['H','I','H',null,null,'H','H','A','H',null,'H','H']::text[]),
      (20, 'Muhammad Indra Kasyi', array['H','H','H',null,null,'H','H','H','H',null,'H','H']::text[]),
      (21, 'Muhammad Shaqil Akeyla', array['H','I','H',null,null,'H','H','H','H',null,'H','H']::text[]),
      (22, 'Nasywa Syahira', array['H','H','H',null,null,'H',null,'H','H',null,'H','H']::text[]),
      (23, 'Rizkia Sabrina', array['H','H','H',null,'H','H',null,'H','H','H','H','H']::text[]),
      (24, 'Sayyida Nafisa', array['H','A','I',null,null,'H',null,'H','I',null,'H','H']::text[]),
      (25, 'Yulida Alvina', array['H','H','H',null,null,'I',null,'H','H',null,'H','H']::text[]),
      (26, 'Syarifah Zahirah', array['H','H','H',null,'H','H',null,'H',null,'H','H','H']::text[]),
      (27, 'Ahmad Syibran Malasy', array['H','I','H',null,null,'H','A','A',null,'A','A',null]::text[]),
      (28, 'Faiz Rusdy', array['H','H','H',null,null,'H',null,'H',null,'H','H','H']::text[]),
      (29, 'Haniffatu Azqa', array['H','I','H',null,'H',null,null,null,null,null,null,null]::text[]),
      (30, 'Hiranyanargyana Bella Sahwahita', array['H','H','H',null,null,'I',null,'A',null,'I','I',null]::text[]),
      (31, 'Ilham Syahdienar', array['H','I','I',null,null,'H','H','H',null,'H','H','H']::text[]),
      (32, 'M. Haris Azmi', array['H','I','H',null,null,'H',null,'H',null,'H','H','H']::text[]),
      (33, 'Nasywa Nazzala Qisty', array['H','I','H',null,null,'H',null,'H',null,'H','H',null]::text[]),
      (34, 'Tania Ananda Sari', array[null,null,null,null,null,'H',null,'H',null,'H','H','H']::text[]),
      (35, 'Tiara Arunissa', array['H','H','H',null,null,'H','H','H',null,'H','I',null]::text[]),
      (36, 'Faiq Ghiffaril Auliansyah Simatupang', array['H','A','H',null,null,'H','A','H',null,null,'H','H']::text[]),
      (37, 'Adinda Rifki Hidayati', array['H','I','H',null,null,'H',null,'H',null,null,'H','H']::text[]),
      (38, 'April Yandi Pratama', array['H','I','I',null,null,'H',null,'H',null,null,'A',null]::text[]),
      (39, 'M. Amharul Azhan', array['H','H','H',null,'H','H',null,'H',null,null,'H','H']::text[]),
      (40, 'Makfira Ramadhani', array['H','H','I',null,null,'H','H','H',null,null,'H','H']::text[]),
      (41, 'Muhammad Aufar', array['A','A','H',null,null,'H',null,'H',null,null,'H',null]::text[]),
      (42, 'Nafisya Husna', array['H','A','I',null,null,'H',null,'H',null,null,'H','H']::text[]),
      (43, 'Salsabila Putroe Ripasha', array['H','H','H',null,null,'H',null,'A',null,null,'S',null]::text[]),
      (44, 'Siti Munziratuljannah', array['H','H','H',null,null,'H',null,'H',null,'I','H','H']::text[]),
      (45, 'Tania Humaira', array['H','A','I',null,null,'H',null,'H',null,null,'H','H']::text[]),
      (46, 'Tasya Salsabila Kisra', array['H','H','H',null,'H','H',null,'H',null,'S','H','H']::text[]),
      (47, 'Abadan Syakira', array['H','H','H',null,null,'H','H','H',null,null,'H','H']::text[]),
      (48, 'Firdhila Ananda Syahputri', array['H','H','H','H',null,'H','H','H',null,null,'H','H']::text[]),
      (49, 'Ikhsan Salsabily', array['H','H','H',null,null,'H','H','H',null,null,'H','H']::text[]),
      (50, 'Livia Safirani', array['H','I','I',null,null,'H',null,'H',null,null,'I',null]::text[]),
      (51, 'Muhammad Faiz Al Rayyan', array['H','A','H',null,null,'H',null,'H','H',null,'H','H']::text[]),
      (52, 'Muhammad Ramzi', array['H','H','H','H',null,'H',null,'H','H','H','H','H']::text[]),
      (53, 'Najwa Ul Fikri', array['A','A','H',null,null,'H',null,'H',null,null,'H','H']::text[]),
      (54, 'Nasywa Fitria Nasution', array['H','H','H',null,'H','H',null,'H',null,null,'H','H']::text[]),
      (55, 'Natasya Azkia', array['H','A','I','H',null,'H',null,'H',null,null,'I',null]::text[]),
      (56, 'Nikmal Wakil Aizza', array['H','H','H',null,'H','H',null,'H',null,'H','H','H']::text[]);

    declare
      v_ag record;
      v_sess_id uuid;
      v_part_id uuid;
      v_row record;
      v_code_char text;
      v_mapped_status text;
    begin
      for v_ag in select * from _tmp_sheet_agendas order by idx loop
        select id into v_sess_id from public.attendance_sessions where code = v_ag.sess_code limit 1;
        if v_sess_id is null then
          insert into public.attendance_sessions (
            code, agenda_code, slug, title, description, event_date, location,
            opens_at, closes_at, late_after, pin_enabled, require_proof,
            allow_edit, participant_source, active_period, status, published_at, created_at, updated_at
          ) values (
            v_ag.sess_code, v_ag.agenda_code, v_ag.sess_code, v_ag.title,
            case when v_ag.agenda_code like 'D%' then 'Kegiatan Divisi • Kode ' || v_ag.agenda_code else 'Kegiatan Umum • Kode ' || v_ag.agenda_code end,
            v_ag.event_date, 'Politeknik Negeri Lhokseumawe',
            v_ag.start_ts, v_ag.end_ts, null, false, false,
            false, 'manual', '2025-2026', 'closed', v_ag.start_ts, v_ag.start_ts, v_ag.end_ts
          ) returning id into v_sess_id;
        else
          update public.attendance_sessions set
            agenda_code = v_ag.agenda_code,
            title = v_ag.title,
            event_date = v_ag.event_date,
            participant_source = 'manual',
            status = 'closed'
          where id = v_sess_id;
        end if;

        for v_row in
          select distinct on (r.row_no)
            r.row_no, r.full_name, r.statuses[v_ag.idx] as st,
            m.id as mem_id, m.division_name, m.role_title
          from _tmp_sheet_rows r
          join public.members m
            on lower(trim(m.full_name)) = lower(trim(r.full_name))
           and m.cohort_period = '2025-2026'
          where r.statuses[v_ag.idx] is not null
          order by r.row_no asc, m.sort_order asc
        loop
          v_code_char := v_row.st;
          v_mapped_status := case v_code_char
            when 'H' then 'hadir'
            when 'S' then 'sakit'
            when 'I' then 'izin'
            else 'alpa'
          end;

          insert into public.attendance_participants (
            session_id, member_id, participant_key, full_name, division_name, role_title, sort_order
          ) values (
            v_sess_id, v_row.mem_id, 'member:' || v_row.mem_id::text,
            v_row.full_name, v_row.division_name, v_row.role_title, v_row.row_no
          )
          on conflict (session_id, participant_key) do update set
            sort_order = excluded.sort_order,
            full_name = excluded.full_name,
            division_name = excluded.division_name,
            role_title = excluded.role_title
          returning id into v_part_id;

          insert into public.attendance_records (
            session_id, member_id, participant_id, participant_key, participant_name, division_name, role_title,
            status, notes, is_late, edited_by_admin, created_at, updated_at
          ) values (
            v_sess_id, v_row.mem_id, v_part_id, 'member:' || v_row.mem_id::text,
            v_row.full_name, v_row.division_name, v_row.role_title,
            v_mapped_status,
            case v_mapped_status
              when 'sakit' then 'Sakit'
              when 'izin' then 'Izin/Magang'
              when 'alpa' then 'Tanpa Keterangan/Alpa'
              else ''
            end,
            false, false, v_ag.start_ts, v_ag.start_ts
          )
          on conflict (session_id, participant_key) do update set
            participant_id = excluded.participant_id,
            status = excluded.status,
            notes = excluded.notes;
        end loop;
      end loop;
    end;
  end if;
end $$;

-- ============================================================================
-- Cara Membuat Akun Admin (BPH = super_admin & Pubsos = editor) TANPA COPY UUID:
-- 1. Buka Supabase Dashboard -> Authentication -> Users -> Add user -> Create new user
--    (Contoh email: bph@genbi-pnl.org, centang "Auto Confirm User")
-- 2. Setelah user ada di Authentication -> Users, jalankan query ini:
--
-- insert into public.profiles (id, email, full_name, role, division_label, is_active)
-- select u.id, u.email, 'Pengurus BPH GenBI PNL', 'super_admin', 'BPH', true
-- from auth.users u
-- where lower(u.email) = 'bph@genbi-pnl.org'
-- on conflict (id) do update set
--   email = excluded.email,
--   full_name = excluded.full_name,
--   role = 'super_admin',
--   division_label = 'BPH',
--   is_active = true;
-- ============================================================================
