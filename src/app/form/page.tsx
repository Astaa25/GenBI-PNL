import Link from "next/link";
import { ArrowRight, ClipboardList, Lock } from "lucide-react";
import { getPublicCmsData } from "@/lib/cms/store";
import { getPublicFormsWithCounts } from "@/lib/cms/form-store";
import { PublicShell } from "@/components/public/PublicShell";
import { FuturisticBackdrop } from "@/components/ui/FuturisticBackdrop";
import { FormIntroGate } from "@/components/public/FormIntroGate";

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
    <FormIntroGate>
      <PublicShell settings={data.settings}>
        <section className="relative bg-hero-gradient pt-28 pb-16 sm:pt-32 sm:pb-20 text-white overflow-hidden">
          <FuturisticBackdrop />
          <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold text-[#BAE6FD] backdrop-blur">
              <ClipboardList className="h-4 w-4" />
              Layanan Formulir Online
            </span>
            <h1 className="mt-4 font-heading text-3xl sm:text-5xl font-extrabold">
              Formulir &amp; Pendataan GenBI PNL
            </h1>
            <p className="mt-3 text-sm sm:text-base text-blue-100 max-w-2xl mx-auto">
              Pilih formulir yang tersedia di bawah ini untuk mengisi pendaftaran, survei kegiatan, atau pendataan resmi.
            </p>
          </div>
        </section>

        <section className="py-12 sm:py-16 bg-[#F1F5FB] bg-tech-grid-light min-h-[50vh]">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            {publicForms.length === 0 ? (
              <div className="rounded-3xl bg-white p-10 text-center border border-slate-200 shadow-sm">
                <ClipboardList className="h-12 w-12 mx-auto text-slate-300 mb-3" />
                <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
                  Belum Ada Formulir Aktif
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Saat ini belum ada formulir yang dibuka untuk pengisian publik.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 grid-cols-1 sm:grid-cols-2">
                {publicForms.map(({ form, availability }) => (
                  <Link
                    key={form.id}
                    href={`/form/${form.slug}`}
                    className="group rounded-3xl bg-white p-6 border border-slate-200/80 shadow-sm hover:shadow-xl hover:border-[#3B82F6]/40 transition-all flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FB] px-3 py-1 text-xs font-bold text-[#0B4FA3]">
                          <ClipboardList className="h-3.5 w-3.5" />
                          {form.fields.filter((f) => f.type !== "section_header").length} Pertanyaan
                        </span>
                        <div className="flex items-center gap-1.5">
                          {availability.maxResponses && (
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                              {availability.currentCount}/{availability.maxResponses}
                            </span>
                          )}
                          {availability.open ? (
                            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                              Dibuka
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                              <Lock className="h-3 w-3" />
                              Ditutup
                            </span>
                          )}
                        </div>
                      </div>
                      <h2 className="font-heading text-lg font-bold text-[#0A1F4D] group-hover:text-[#0B4FA3] transition-colors">
                        {form.title}
                      </h2>
                      {form.description && (
                        <p className="mt-1.5 text-xs sm:text-sm text-slate-600 line-clamp-2">
                          {form.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-bold text-[#0B4FA3]">
                      <span>
                        {availability.open ? "Isi Formulir Sekarang" : "Lihat Status Formulir"}
                      </span>
                      <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </PublicShell>
    </FormIntroGate>
  );
}
