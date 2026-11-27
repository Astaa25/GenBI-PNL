import type { Metadata } from "next";
import { MotionConfig } from "framer-motion";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/space-grotesk/latin-600.css";
import "@fontsource/space-grotesk/latin-700.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "@fontsource/poppins/latin-800.css";
import "@fontsource/caveat/latin-600.css";
import "@fontsource/caveat/latin-700.css";
import "./globals.css";
import { SplashScreen } from "@/components/ui/SplashScreen";
import { ScrollProgressBar } from "@/components/ui/ScrollProgressBar";
import { TapFeedbackLayer } from "@/components/ui/TapFeedbackLayer";
import { PageTransition } from "@/components/ui/PageTransition";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "GenBI Komisariat PNL | Generasi Baru Indonesia Politeknik Negeri Lhokseumawe",
    template: "%s | GenBI Komisariat PNL",
  },
  description:
    "Website resmi Generasi Baru Indonesia (GenBI) Komisariat Politeknik Negeri Lhokseumawe — komunitas penerima Beasiswa Bank Indonesia, program literasi keuangan, agenda, berita, dan rekrutmen.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "GenBI Komisariat PNL",
    title: "GenBI Komisariat Politeknik Negeri Lhokseumawe",
    description:
      "Pusat informasi resmi komunitas penerima Beasiswa Bank Indonesia di Politeknik Negeri Lhokseumawe.",
    images: [
      {
        url: "/images/logo-genbi-pnl.jpg",
        width: 1024,
        height: 1024,
        alt: "Logo GenBI Komisariat PNL",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="antialiased bg-white text-[#0A1F4D] selection:bg-[#38BDF8]/30 selection:text-[#0A1F4D]">
        <MotionConfig reducedMotion="user">
          <SplashScreen />
          <ScrollProgressBar />
          <TapFeedbackLayer />
          <PageTransition>{children}</PageTransition>
        </MotionConfig>
      </body>
    </html>
  );
}
