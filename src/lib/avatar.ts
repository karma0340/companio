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
