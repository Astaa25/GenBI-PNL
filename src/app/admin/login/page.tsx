import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/cms/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isSupabaseSchemaReady } from "@/lib/supabase/health";
import { LoginForm } from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ reason?: string }>;
}) {
  const admin = await getCurrentAdmin();
  if (admin) {
    redirect("/admin");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const supabaseConfigured = isSupabaseConfigured();
  const isSupabase = await isSupabaseSchemaReady();

  return (
    <div className="min-h-screen bg-hero-gradient flex items-center justify-center px-4 py-12">
      <LoginForm
        isSupabase={isSupabase}
        supabasePendingSetup={supabaseConfigured && !isSupabase}
        idleExpired={resolvedParams.reason === "idle"}
      />
    </div>
  );
}

