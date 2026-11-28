import {
  Banknote,
  Camera,
  CircleDollarSign,
  Coins,
  GraduationCap,
  HeartHandshake,
  Leaf,
  Megaphone,
  Rocket,
  ShieldCheck,
  Users,
} from "lucide-react";

export function InstagramIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function YoutubeIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3v6Z" />
    </svg>
  );
}

export function TikTokIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

export function LinkedinIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

/**
 * Custom raised gripping hand pointing upward icon for Badan Pengurus Harian (BPH).
 */
export function BphHandIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M6.1 11.2V7.5a1.5 1.5 0 0 1 3 0v3.5" />
      <path d="M9.1 11V6.2a1.5 1.5 0 0 1 3 0V11" />
      <path d="M12.1 11V6.8a1.5 1.5 0 0 1 3 0V11" />
      <path d="M15.1 11.4V8.2a1.4 1.4 0 0 1 2.8 0v4.3" />
      <path d="M8.6 11h5.3a1.4 1.4 0 0 1 0 2.8H9.2" />
      <path d="M6.1 11.2c0 2.8 1.2 4.8 2.7 6V21.5h6.4v-4.2c1.7-1 2.7-2.8 2.7-4.8" />
    </svg>
  );
}

export const DIVISION_ICON_OPTIONS = [
  { value: "BphHand", label: "Tangan Menggenggam ke Atas (BPH)" },
  { value: "GraduationCap", label: "Topi Toga (Pendidikan)" },
  { value: "CircleDollarSign", label: "Uang / Dolar (Kewirausahaan)" },
  { value: "Banknote", label: "Uang Kertas (Kewirausahaan)" },
  { value: "Coins", label: "Koin (Kewirausahaan)" },
  { value: "Leaf", label: "Daun (Lingkungan Hidup)" },
  { value: "HeartHandshake", label: "Jabat Tangan (Pengabdian Masyarakat)" },
  { value: "Camera", label: "Kamera (Publikasi & Dokumentasi / PDD)" },
  { value: "ShieldCheck", label: "Perisai (Pengurus)" },
  { value: "Rocket", label: "Roket (Inovasi)" },
  { value: "Megaphone", label: "Megafon (Sosialisasi)" },
  { value: "Users", label: "Umum (Anggota)" },
] as const;

const DIVISION_ICON_MAP = {
  BphHand: BphHandIcon,
  RaisedFist: BphHandIcon,
  CircleDollarSign,
  Banknote,
  Coins,
  Camera,
  GraduationCap,
  HeartHandshake,
  Leaf,
  ShieldCheck,
  Rocket,
  Megaphone,
  Users,
} as const;

export function DivisionIcon({
  iconName,
  className = "h-5 w-5",
}: {
  iconName?: string;
  className?: string;
}) {
  const IconComp =
    (iconName ? DIVISION_ICON_MAP[iconName as keyof typeof DIVISION_ICON_MAP] : undefined) ??
    Users;
  return <IconComp className={className} />;
}

