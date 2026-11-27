import { redirect } from "next/navigation";
import { getCurrentAdmin, LOCAL_DEMO_CREDENTIALS } from "@/lib/cms/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isSupabaseSchemaReady } from "@/lib/supabase/health";
import { LoginForm } from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const admin = await getCurrentAdmin();
  if (admin) {
    redirect("/admin");
  }

  const supabaseConfigured = isSupabaseConfigured();
  const isSupabase = await isSupabaseSchemaReady();

  return (
    <div className="min-h-screen bg-hero-gradient flex items-center justify-center px-4 py-12">
      <LoginForm
        isSupabase={isSupabase}
        supabasePendingSetup={supabaseConfigured && !isSupabase}
        demoAccounts={isSupabase ? [] : LOCAL_DEMO_CREDENTIALS}
      />
    </div>
  );
}

