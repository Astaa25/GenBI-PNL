import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-hero-gradient text-white flex flex-col items-center justify-center px-4 py-16 text-center">
      <div className="relative max-w-lg w-full rounded-3xl glass-dark p-8 sm:p-10 shadow-2xl">
        <div className="mx-auto w-44 h-44 relative mb-4 animate-float-slow">
          <Image
            src="/images/mascot-front.png"
            alt="Maskot GenBI PNL"
            fill
            className="object-contain drop-shadow-2xl"
          />
        </div>
        <span className="inline-block rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#7DD3FC]">
          Error 404
        </span>
        <h1 className="mt-3 font-heading text-3xl sm:text-4xl font-extrabold">
          Ups, halaman tidak ditemukan
        </h1>
        <p className="mt-3 text-sm sm:text-base text-blue-100/90 leading-relaxed">
          Sepertinya tautan yang kamu buka sudah dipindahkan atau belum tersedia. Yuk kembali ke beranda GenBI PNL!
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#0A1F4D] hover:bg-[#BAE6FD] transition-colors"
          >
            <Home className="h-4 w-4" />
            Kembali ke Beranda
          </Link>
          <Link
            href="/berita"
            className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Lihat Berita
          </Link>
        </div>
      </div>
    </div>
  );
}

