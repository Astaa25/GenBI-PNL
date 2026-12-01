import crypto from "node:crypto";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getPublicFormByCode } from "@/lib/cms/form-store";
import { getServerVerifiedGoogleEmail } from "@/lib/cms/form-email-auth";
import { PublicFormView } from "@/components/public/PublicFormView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const found = await getPublicFormByCode(slug);
  return {
    title: found
      ? `${found.form.title} — GenBI Komisariat PNL`
      : "Formulir — GenBI Komisariat PNL",
    description:
      found?.form.description || "Isi formulir resmi GenBI Komisariat PNL.",
  };
}

export default async function PublicFormSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cookieStore = await cookies();
  const responderKey = cookieStore.get("genbi_form_responder")?.value;

  const found = await getPublicFormByCode(slug, responderKey);
  if (!found) notFound();

  const verifiedGoogle = await getServerVerifiedGoogleEmail();
  const shuffleSeed = crypto.randomInt(1, 2147483647);

  return (
    <PublicFormView
      form={found.form}
      availability={found.availability}
      initialVerifiedGoogle={verifiedGoogle}
      currentPath={`/form/${found.form.code || found.form.slug}`}
      shuffleSeed={shuffleSeed}
    />
  );
}
