import { notFound } from "next/navigation";
import { readLocalDatabase } from "@/lib/cms/local-store";
import { PublicFormView } from "@/components/public/PublicFormView";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await readLocalDatabase();
  const form = (db.forms ?? []).find((f) => f.slug === slug && f.isActive);
  return {
    title: form ? `${form.title} — GenBI Komisariat PNL` : "Formulir — GenBI Komisariat PNL",
    description: form?.description ?? "Isi formulir dari GenBI Komisariat PNL.",
  };
}

export default async function PublicFormPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await readLocalDatabase();
  const form = (db.forms ?? []).find((f) => f.slug === slug && f.isActive);
  if (!form) notFound();
  return <PublicFormView form={form} />;
}

