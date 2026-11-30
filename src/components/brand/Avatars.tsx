import React from "react";

export interface AvatarOption {
  id: string;
  label: string;
  bg: string;
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  { id: "avatar-1", label: "Raka (Peci Emerald)", bg: "#D1FAE5" },
  { id: "avatar-2", label: "Nayla (Hijab Mint)", bg: "#A7F3D0" },
  { id: "avatar-3", label: "Zaki (Kacamata)", bg: "#FEF3C7" },
  { id: "avatar-4", label: "Aisyah (Hijab Amber)", bg: "#FDE68A" },
  { id: "avatar-5", label: "Fajar (Hoodie)", bg: "#E0F2FE" },
  { id: "avatar-6", label: "Salma (Bintang)", bg: "#EDE9FE" },
];

export function AvatarSvg({
  avatarId = "avatar-1",
  className = "h-12 w-12",
}: {
  avatarId?: string | null;
  className?: string;
}) {
  const safeId = AVATAR_OPTIONS.some((a) => a.id === avatarId)
    ? avatarId!
    : "avatar-1";

  switch (safeId) {
    case "avatar-2":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Avatar Nayla">
          <circle cx="32" cy="32" r="32" fill="#A7F3D0" />
          <path d="M16 54C16 42 23 36 32 36C41 36 48 42 48 54" fill="#047857" />
          <path d="M18 32C18 19 24 14 32 14C40 14 46 19 46 32C46 39 42 45 32 45C22 45 18 39 18 32Z" fill="#065F46" />
          <circle cx="32" cy="29" r="10" fill="#FDE68A" />
          <circle cx="28.5" cy="28" r="1.5" fill="#0F172A" />
          <circle cx="35.5" cy="28" r="1.5" fill="#0F172A" />
          <path d="M29 33C30.5 34.5 33.5 34.5 35 33" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      );
    case "avatar-3":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Avatar Zaki">
          <circle cx="32" cy="32" r="32" fill="#FEF3C7" />
          <path d="M16 56C16 44 23 38 32 38C41 38 48 44 48 56" fill="#0F172A" />
          <circle cx="32" cy="29" r="11" fill="#FDBA74" />
          <path d="M21 25C21 18 26 15 32 15C38 15 43 18 43 25H21Z" fill="#047857" />
          <rect x="24" y="26" width="6.5" height="5" rx="2" stroke="#0F172A" strokeWidth="1.6" fill="#FFFFFF" fillOpacity="0.6" />
          <rect x="33.5" y="26" width="6.5" height="5" rx="2" stroke="#0F172A" strokeWidth="1.6" fill="#FFFFFF" fillOpacity="0.6" />
          <line x1="30.5" y1="28.5" x2="33.5" y2="28.5" stroke="#0F172A" strokeWidth="1.6" />
          <path d="M29 34.5C31 36 33 36 35 34.5" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      );
    case "avatar-4":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Avatar Aisyah">
          <circle cx="32" cy="32" r="32" fill="#FDE68A" />
          <path d="M16 55C16 43 23 37 32 37C41 37 48 43 48 55" fill="#F59E0B" />
          <path d="M18 31C18 18 24 13 32 13C40 13 46 18 46 31C46 39 41 44 32 44C23 44 18 39 18 31Z" fill="#D97706" />
          <circle cx="32" cy="29" r="10" fill="#FED7AA" />
          <circle cx="28.5" cy="28" r="1.5" fill="#0F172A" />
          <circle cx="35.5" cy="28" r="1.5" fill="#0F172A" />
          <path d="M29 33C31 34.8 33 34.8 35 33" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      );
    case "avatar-5":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Avatar Fajar">
          <circle cx="32" cy="32" r="32" fill="#E0F2FE" />
          <path d="M15 56C15 43 22 37 32 37C42 37 49 43 49 56" fill="#047857" />
          <circle cx="32" cy="29" r="11" fill="#FDBA74" />
          <path d="M20 26C20 18 25 14 32 14C39 14 44 18 44 26C41 22 37 21 32 21C27 21 23 22 20 26Z" fill="#0F172A" />
          <circle cx="28" cy="29" r="1.5" fill="#0F172A" />
          <circle cx="36" cy="29" r="1.5" fill="#0F172A" />
          <path d="M29 34C31 35.5 33 35.5 35 34" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      );
    case "avatar-6":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Avatar Salma">
          <circle cx="32" cy="32" r="32" fill="#EDE9FE" />
          <path d="M16 55C16 43 23 37 32 37C41 37 48 43 48 55" fill="#10B981" />
          <path d="M18 32C18 19 24 14 32 14C40 14 46 19 46 32C46 39 41 44 32 44C23 44 18 39 18 32Z" fill="#047857" />
          <circle cx="32" cy="29" r="10" fill="#FDE68A" />
          <circle cx="28.5" cy="28" r="1.5" fill="#0F172A" />
          <circle cx="35.5" cy="28" r="1.5" fill="#0F172A" />
          <path d="M29 33C31 34.5 33 34.5 35 33" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          <path d="M46 16L47.5 19L50.5 19.5L48.2 21.5L48.8 24.5L46 23L43.2 24.5L43.8 21.5L41.5 19.5L44.5 19L46 16Z" fill="#F59E0B" />
        </svg>
      );
    case "avatar-1":
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Avatar Raka">
          <circle cx="32" cy="32" r="32" fill="#D1FAE5" />
          <path d="M16 56C16 44 23 38 32 38C41 38 48 44 48 56" fill="#047857" />
          <circle cx="32" cy="29" r="11" fill="#FDBA74" />
          <rect x="22" y="16" width="20" height="8" rx="3" fill="#0F172A" />
          <circle cx="28" cy="29" r="1.5" fill="#0F172A" />
          <circle cx="36" cy="29" r="1.5" fill="#0F172A" />
          <path d="M29 34C31 35.5 33 35.5 35 34" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      );
  }
}
