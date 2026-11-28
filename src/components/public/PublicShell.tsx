import type { ReactNode } from "react";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { MascotAssistant } from "@/components/ui/MascotAssistant";
import { PageSlide } from "@/components/ui/PageTransition";
import type { SiteSettings } from "@/lib/types";

export function PublicShell({
  settings,
  children,
}: {
  settings: SiteSettings;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar general={settings.general} />
      <PageSlide>
        <main className="flex-1">{children}</main>
        <Footer
          general={settings.general}
          partners={settings.partners}
          mapsLabel={settings.pages.kontak.mapsLabel}
          whatsappLabel={settings.pages.kontak.whatsappLabel}
        />
      </PageSlide>
      <MascotAssistant
        customGreeting={settings.hero.mascotGreeting}
        mascot={settings.mascot}
      />
    </div>
  );
}
