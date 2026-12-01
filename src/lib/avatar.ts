export function isCustomHostPhoto(url?: string | null): boolean {
  const clean = (url || "").trim();
  if (!clean) return false;
  if (clean.startsWith("/avatars/")) return false;
  if (clean.includes("lh3.googleusercontent.com")) return false;
  if (clean.includes("images.unsplash.com/photo-1534528741775-53994a69daeb")) return false;
  return clean.startsWith("http") || clean.startsWith("data:image/") || clean.startsWith("/");
}

export function getHostInitial(name?: string | null): string {
  const clean = (name || "").trim();
  if (!clean) return "M";
  const match = clean.match(/[a-zA-Z0-9]/);
  return (match ? match[0] : clean.charAt(0)).toUpperCase();
}

export function getGenderMeta(gender?: string | null): {
  shortCode: "M" | "F" | "O";
  label: "Male" | "Female" | "Other";
  gradientClass: string;
  pillClass: string;
} {
  const g = (gender || "").trim().toLowerCase();
  if (g === "male" || g === "m") {
    return {
      shortCode: "M",
      label: "Male",
      gradientClass: "from-[#D8ECFF] via-[#E8DEFF] to-[#FFF3D1]",
      pillClass: "bg-[#D8ECFF] text-ink",
    };
  }
  if (g === "female" || g === "f") {
    return {
      shortCode: "F",
      label: "Female",
      gradientClass: "from-[#FFE0EC] via-[#F3E8FF] to-[#FFF3D1]",
      pillClass: "bg-[#FFE0EC] text-ink",
    };
  }
  return {
    shortCode: "O",
    label: "Other",
    gradientClass: "from-[#E4F8C7] via-[#FFF6D6] to-[#E8DEFF]",
    pillClass: "bg-[#E4F8C7] text-ink",
  };
}

export interface HostAvatarVisualTheme {
  backdropClass: string;
  tileBgClass: string;
  accentDotClass: string;
  iconIndex: number;
}

const AVATAR_THEMES = [
  {
    backdropClass: "from-[#E0F2FE] via-[#EDE9FE] to-[#FEF3C7]",
    tileBgClass: "bg-sunny",
    accentDotClass: "bg-[#7B5CF0]/20",
  },
  {
    backdropClass: "from-[#FFE4EC] via-[#F3E8FF] to-[#FFF6D6]",
    tileBgClass: "bg-[#FFD1EA]",
    accentDotClass: "bg-[#FF7AC6]/25",
  },
  {
    backdropClass: "from-[#DCFCE7] via-[#E0F2FE] to-[#FEF9C3]",
    tileBgClass: "bg-[#C6F432]",
    accentDotClass: "bg-[#34D399]/25",
  },
  {
    backdropClass: "from-[#FFEDD5] via-[#FFE4E6] to-[#F3E8FF]",
    tileBgClass: "bg-[#FFEDD5]",
    accentDotClass: "bg-[#FB923C]/25",
  },
  {
    backdropClass: "from-[#EDE9FE] via-[#E0E7FF] to-[#DCFCE7]",
    tileBgClass: "bg-[#E5DEFF]",
    accentDotClass: "bg-[#7B5CF0]/20",
  },
  {
    backdropClass: "from-[#E0F2FE] via-[#CCFBF1] to-[#FEF3C7]",
    tileBgClass: "bg-[#E0F2FE]",
    accentDotClass: "bg-[#38BDF8]/25",
  },
];

export function getHostAvatarTheme(name?: string | null, gender?: string | null): HostAvatarVisualTheme {
  const seed = `${(name || "host").trim().toLowerCase()}:${(gender || "").trim().toLowerCase()}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash);
  const palette = AVATAR_THEMES[idx % AVATAR_THEMES.length];
  return {
    ...palette,
    iconIndex: idx,
  };
}
