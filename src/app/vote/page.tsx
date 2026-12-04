import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Users,
  Vote,
} from "lucide-react";
import { getPublicCmsData } from "@/lib/cms/store";
import { getPublicVotesCatalog } from "@/lib/cms/vote-store";
import { getVotePublicCode } from "@/lib/vote-utils";
import { formatDateTimeId } from "@/lib/utils";
import { PublicShell } from "@/components/public/PublicShell";
import { FuturisticBackdrop } from "@/components/ui/FuturisticBackdrop";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "E-Voting Resmi — GenBI Komisariat PNL",
  description:
    "Daftar sesi pemilihan dan pemungutan suara resmi GenBI Komisariat Politeknik Negeri Lhokseumawe.",
};

export default async function PublicVoteCatalogPage() {
  const [data, publicVotes] = await Promise.all([
    getPublicCmsData(),
    getPublicVotesCatalog(),
  ]);

  return (
    <PublicShell settings={data.settings}>
      <section className="relative bg-hero-gradient pt-28 pb-14 sm:pt-32 sm:pb-18 text-white overflow-hidden">
        <FuturisticBackdrop />
        <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold text-[#BAE6FD] backdrop-blur">
            <Vote className="h-4 w-4" />
            Pemungutan Suara Online
          </span>
          <h1 className="mt-4 font-heading text-3xl sm:text-5xl font-extrabold">
            E-Voting GenBI Komisariat PNL
          </h1>
          <p className="mt-3 text-sm sm:text-base text-blue-100 max-w-2xl mx-auto leading-relaxed">
            Salurkan suara Anda pada sesi voting resmi GenBI PNL yang sedang berlangsung.
            Suara Anda terjaga kerahasiaannya.
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-[#F1F5FB] bg-tech-grid-light min-h-[55vh]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          {publicVotes.length === 0 ? (
            <div className="rounded-3xl bg-white p-10 sm:p-14 text-center border border-slate-200 shadow-sm max-w-2xl mx-auto space-y-4">
              <div className="mx-auto w-24 h-24 relative">
                <Image
                  src="/images/mascot-front.png"
                  alt="Maskot GenBI PNL"
                  fill
                  className="object-contain"
                />
              </div>
              <h2 className="font-heading text-lg sm:text-xl font-bold text-[#0A1F4D]">
                Belum Ada Sesi Voting Aktif
              </h2>
              <p className="text-sm text-slate-500">
                Saat ini belum ada pemungutan suara yang dibuka untuk publik. Jika Anda
                memiliki tautan atau QR Code khusus voting, buka tautan tersebut secara
                langsung.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {publicVotes.map(({ vote, availability }) => {
                const code = getVotePublicCode(vote);
                const isScheduled = availability.reason === "not_opened";

                return (
                  <Link
                    key={vote.id}
                    href={`/vote/${code}`}
                    className="group rounded-3xl bg-white p-6 sm:p-7 border border-slate-200/80 shadow-sm hover:shadow-xl hover:border-[#3B82F6]/40 transition-all flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FB] px-3 py-1 text-xs font-bold text-[#0B4FA3]">
                          <Vote className="h-3.5 w-3.5" />
                          {vote.optionsCount ?? 0} Pilihan
                        </span>
                        {isScheduled ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[11px] font-bold text-sky-700">
                            <Clock className="h-3 w-3" />
                            Segera Dibuka
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Dibuka
                          </span>
                        )}
                      </div>

                      <div>
                        <h2 className="font-heading text-lg sm:text-xl font-bold text-[#0A1F4D] group-hover:text-[#0B4FA3] transition-colors">
                          {vote.title}
                        </h2>
                        {vote.description && (
                          <p className="mt-1.5 text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                            {vote.description}
                          </p>
                        )}
                      </div>

                      {(vote.closesAt || vote.opensAt || vote.maxRespondents) && (
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                          {isScheduled && vote.opensAt ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-200/70 px-2.5 py-1 font-semibold text-sky-800">
                              <CalendarClock className="h-3 w-3" />
                              Buka: {formatDateTimeId(vote.opensAt)} WIB
                            </span>
                          ) : vote.closesAt ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200/70 px-2.5 py-1 font-semibold text-amber-800">
                              <CalendarClock className="h-3 w-3" />
                              Batas: {formatDateTimeId(vote.closesAt)} WIB
                            </span>
                          ) : null}
                          {vote.maxRespondents && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                              <Users className="h-3 w-3" />
                              Kuota: Maks. {vote.maxRespondents} pemilih
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-3.5 border-t border-slate-100">
                      <span className="inline-flex items-center gap-2 rounded-full bg-[#0B4FA3] px-4 py-2 text-xs font-bold text-white group-hover:bg-[#0A1F4D] transition-colors">
                        {isScheduled ? "Lihat Jadwal" : "Pilih Sekarang"}
                        <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-slate-400">
                        /{code}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </PublicShell>
  );
}

