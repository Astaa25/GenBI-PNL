import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicAttendanceByCode } from "@/lib/cms/attendance-store";
import { PublicAttendanceView } from "@/components/public/PublicAttendanceView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ kode: string }>;
}): Promise<Metadata> {
  const { kode } = await params;
  const found = await getPublicAttendanceByCode(kode);
  return {
    title: found
      ? `Absensi: ${found.session.title} — GenBI PNL`
      : "Sesi Absensi Tidak Ditemukan — GenBI PNL",
    description:
      found?.session.description ||
      "Halaman absensi cepat kegiatan GenBI Komisariat Politeknik Negeri Lhokseumawe.",
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function PublicAbsenKodePage({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  const { kode } = await params;
  const found = await getPublicAttendanceByCode(kode);
  if (!found) notFound();

  return (
    <PublicAttendanceView
      session={found.session}
      availability={found.availability}
      participants={found.participants}
    />
  );
}

