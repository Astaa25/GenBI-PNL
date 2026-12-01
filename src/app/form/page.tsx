import Link from "next/link";
import { ArrowRight, CalendarClock, CheckCircle2, ClipboardList, Users } from "lucide-react";
import { getPublicCmsData } from "@/lib/cms/store";
import { getPublicFormsWithCounts } from "@/lib/cms/form-store";
import { getFormPublicCode } from "@/lib/form-validation";
import { formatDateTimeId } from "@/lib/utils";
import { PublicShell } from "@/components/public/PublicShell";
import { FuturisticBackdrop } from "@/components/ui/FuturisticBackdrop";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Formulir Resmi — GenBI Komisariat PNL",
  description:
    "Daftar formulir pendaftaran, survei, dan pendataan resmi GenBI Komisariat Politeknik Negeri Lhokseumawe.",
};

export default async function PublicFormIndexPage() {
  const [data, publicForms] = await Promise.all([
    getPublicCmsData(),
    getPublicFormsWithCounts(),
  ]);

  return (
    <PublicShell settings={data.settings}>
      <section className="relative bg-hero-gradient pt-28 pb-14 sm:pt-32 sm:pb-18 text-white overflow-hidden">
        <FuturisticBackdrop />
        <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold text-[#BAE6FD] backdrop-blur">
            <ClipboardList className="h-4 w-4" />
            Layanan Formulir Online
          </span>
          <h1 className="mt-4 font-heading text-3xl sm:text-5xl font-extrabold">
            Formulir &amp; Pendataan GenBI PNL
          </h1>
          <p className="mt-3 text-sm sm:text-base text-blue-100 max-w-2xl mx-auto leading-relaxed">
            Pilih formulir yang tersedia di bawah ini untuk mengisi pendaftaran, survei
            kegiatan, atau pendataan resmi GenBI Komisariat Politeknik Negeri
            Lhokseumawe.
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-[#F1F5FB] bg-tech-grid-light min-h-[55vh]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          {publicForms.length === 0 ? (
            <div className="rounded-3xl bg-white p-10 sm:p-14 text-center border border-slate-200 shadow-sm max-w-2xl mx-auto">
              <ClipboardList className="h-12 w-12 mx-auto text-slate-300 mb-3" />
              <h2 className="font-heading text-lg sm:text-xl font-bold text-[#0A1F4D]">
                Belum Ada Formulir Aktif
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Saat ini belum ada formulir yang dibuka untuk pengisian publik. Silakan
                periksa kembali nanti atau gunakan tautan kode formulir langsung.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {publicForms.map(({ form, availability }) => {
                const publicCode = getFormPublicCode(form);
                const questionCount = form.fields.filter(
                  (f) => f.type !== "section_header"
                ).length;

                return (
                  <Link
                    key={form.id}
                    href={`/form/${publicCode}`}
                    className="group rounded-3xl bg-white p-6 sm:p-7 border border-slate-200/80 shadow-sm hover:shadow-xl hover:border-[#3B82F6]/40 transition-all flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FB] px-3 py-1 text-xs font-bold text-[#0B4FA3]">
                          <ClipboardList className="h-3.5 w-3.5 shrink-0" />
                          {questionCount} Pertanyaan
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3 shrink-0" />
                          Aktif &bull; Dibuka
                        </span>
                      </div>

                      <div>
                        <h2 className="font-heading text-lg sm:text-xl font-bold text-[#0A1F4D] group-hover:text-[#0B4FA3] transition-colors leading-snug">
                          {form.title}
                        </h2>
                        {form.description && (
                          <p className="mt-1.5 text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                            {form.description}
                          </p>
                        )}
                      </div>

                      {(form.enableDeadline && form.closeAt) ||
                      availability.maxResponses ? (
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-slate-600">
                          {form.enableDeadline && form.closeAt && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200/70 px-2.5 py-1 font-semibold text-amber-800">
                              <CalendarClock className="h-3 w-3 shrink-0" />
                              Batas: {formatDateTimeId(form.closeAt)} WIB
                            </span>
                          )}
                          {availability.maxResponses && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                              <Users className="h-3 w-3 shrink-0" />
                              Kuota: {availability.currentCount}/{availability.maxResponses}
                            </span>
                          )}
                        </div>
                      ) : null}
                    </div>

                    <div className="flex items-center justify-between pt-3.5 border-t border-slate-100">
                      <span className="inline-flex items-center gap-2 rounded-full bg-[#0B4FA3] px-4 py-2 text-xs font-bold text-white group-hover:bg-[#0A1F4D] transition-colors">
                        Isi Formulir
                        <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-slate-400">
                        /{publicCode}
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
