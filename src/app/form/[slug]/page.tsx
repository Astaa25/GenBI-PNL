import { notFound } from "next/navigation";
import { readLocalDatabase } from "@/lib/cms/local-store";
import { evaluateFormAvailability } from "@/lib/cms/form-store";
import { getServerVerifiedGoogleEmail } from "@/lib/cms/form-email-auth";
import { PublicFormView } from "@/components/public/PublicFormView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = await readLocalDatabase();
  const form = (db.forms ?? []).find((f) => f.slug === slug && f.isActive);
  return {
    title: form ? `${form.title} — GenBI Komisariat PNL` : "Formulir — GenBI Komisariat PNL",
    description: form?.description ?? "Isi formulir dari GenBI Komisariat PNL.",
  };
}

export default async function PublicFormSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = await readLocalDatabase();
  const form = (db.forms ?? []).find((f) => f.slug === slug && f.isActive);
  if (!form) notFound();

  const availability = evaluateFormAvailability(form, db.formResponses ?? []);
  const verifiedGoogle = await getServerVerifiedGoogleEmail();
  const { spreadsheetUrl: _s, ...safeForm } = form;
  void _s;

  return (
    <PublicFormView
      form={safeForm}
      availability={availability}
      initialVerifiedGoogle={verifiedGoogle}
      currentPath={`/form/${slug}`}
    />
  );
}

