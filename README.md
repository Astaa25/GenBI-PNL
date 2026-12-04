# Website Resmi GenBI Komisariat Politeknik Negeri Lhokseumawe

Portal digital resmi Generasi Baru Indonesia (GenBI) Komisariat Politeknik Negeri Lhokseumawe (PNL) yang dibangun dengan Next.js App Router, TypeScript, Tailwind CSS, Framer Motion, Tiptap, dan dukungan backend Supabase (dengan mode fallback lokal otomatis).

## Fitur Utama

### Halaman Publik
- **Beranda (`/`)**: Hero futuristik biru-putih dengan partikel kanvas & maskot melayang, hitung mundur agenda terdekat, statistik dampak beranimasi, program unggulan, berita terbaru, Pojok Literasi, prestasi & testimoni, sorotan Instagram, serta slot mitra PNL & Bank Indonesia.
- **Tentang (`/tentang`)**: Sejarah komisariat, visi, misi, filosofi elemen logo GenBI PNL, dan mitra resmi.
- **Struktur Pengurus (`/pengurus`)**: Filter periode kepengurusan & divisi (BPH, Pendidikan, Pengabdian Masyarakat, Lingkungan Hidup, Kewirausahaan, Publikasi dan Sosialisasi).
- **Program & Kegiatan (`/program`, `/program/[slug]`)**: Filter kategori, detail program, metrik dampak, serta tombol berbagi.
- **Agenda (`/agenda`)**: Kalender bulanan interaktif dan daftar kegiatan mendatang maupun lampau.
- **Berita & Artikel (`/berita`, `/berita/[slug]`)**: Pencarian kata kunci, filter kategori/tag, tampilan artikel kaya teks, dan berbagi ke WhatsApp.
- **Pojok Literasi Keuangan (`/literasi`)**: Materi edukasi QRIS, Cinta Bangga Paham Rupiah (3D), Rupiah Digital, Inflasi, dan Ekonomi Syariah.
- **Rekrutmen & Beasiswa (`/rekrutmen`)**: Status pembukaan, manfaat, syarat pendaftaran, timeline seleksi, FAQ, dan tombol eksternal **Gabung GenBI**.
- **Galeri (`/galeri`)**: Dokumentasi dengan filter kegiatan dan pratinjau lightbox.
- **Maskot (`/maskot`)**: Eksplorasi 3 pose maskot resmi dengan efek 3D tilt dan unduhan PNG.
- **Kontak & Aspirasi (`/kontak`)**: Formulir aspirasi & buku tamu bervalidasi Zod, anti-spam honeypot, serta rate limiting.
- **Formulir Mandiri (`/form`, `/form/[kode]`)**: Formulir dengan kode unik `[A-Z0-9]` 10 karakter, analitik grafik SVG, dan ekspor Excel.
- **E-Voting (`/vote`, `/vote/[kode]`)**: Pemilihan/voting publik berkode unik dengan pencegahan suara ganda, opsi autocomplete dari daftar anggota aktif, batas waktu/kuota atomik, dan hasil rahasia khusus Super Admin.
- **Absensi Cepat (`/absen`, `/absen/[kode]`)**: Pencatatan kehadiran 3 ketukan (Hadir / Izin / Sakit), pencarian peserta terkelompok per divisi, dukungan PIN sesi, foto bukti, dan penanda keterlambatan (WIB).

### Panel Admin (`/admin`)
- Tersembunyi dari navigasi publik (`/admin/login`).
- Hanya memiliki 2 akun peran pengurus: **BPH (`super_admin`)** dan **Pubsos (`editor`)**.
- Editor berita berbasis **Tiptap**, pratinjau sebelum terbit, penjadwalan terbit, manajemen program/agenda/pengurus/galeri/literasi, pengaturan info Beasiswa BI (mengarah ke IG KPwBI Lhokseumawe) & hero, kotak masuk aspirasi + ekspor CSV, pustaka media, formulir mandiri, serta audit log.
- **Voting Rahasia (`/admin/votes`) — khusus BPH (`super_admin`)**: Pembuat sesi voting, QR Code lokal, grafik SVG hasil real-time, deteksi otomatis respons mencurigakan, moderasi (hapus/pulihkan/permanen), serta ekspor Excel (`.xlsx`) & CSV.
- **Absensi Cepat (`/admin/attendance`, `/admin/attendance/recap`) — BPH & Pubsos**: Pembuat sesi absensi dengan QR proyektor layar penuh, pantauan kehadiran live, edit manual, salin rekap teks siap tempel WhatsApp, rekap persentase kehadiran lintas sesi, serta ekspor Excel & CSV.

## Menjalankan Secara Lokal (Mode Demo Tanpa Setup Supabase)

```bash
pnpm install
pnpm dev
```

Pengujian logika inti dapat dijalankan dengan:

```bash
pnpm test
```

Buka `http://localhost:3000`. Saat variabel `.env.local` belum diisi, aplikasi otomatis berjalan menggunakan `data/local-cms.json` dan akun pengujian lokal tersedia langsung di halaman `/admin/login`.

## Menghubungkan ke Supabase (Produksi)

1. Buat project baru di Supabase.
2. Jalankan isi [`supabase/schema.sql`](./supabase/schema.sql) diikuti [`supabase/seed.sql`](./supabase/seed.sql) di SQL Editor Supabase (atau jalankan file migrasi berurutan di `supabase/migrations/`: `20261201_forms_system.sql`, `20261204_votes_system.sql`, dan `20261204_attendance_system.sql` bila database sudah aktif sebelumnya).
3. Salin `.env.example` menjadi `.env.local` lalu isi:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Buat user admin di Supabase Auth dan daftarkan UUID-nya ke tabel `public.profiles` dengan peran `super_admin` (BPH) atau `editor` (Pubsos).

## Catatan Aset Resmi
- Logo resmi Politeknik Negeri Lhokseumawe dan Bank Indonesia saat ini ditampilkan sebagai placeholder terstruktur (`isPlaceholder: true`). Unggah file resmi (PNG transparan atau SVG) melalui **Panel Admin → Pustaka Media → Pengaturan Situs → Logo Mitra PNL & BI**.
