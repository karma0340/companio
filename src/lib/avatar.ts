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
} {
  const g = (gender || "").trim().toLowerCase();
  if (g === "male" || g === "m") {
    return { shortCode: "M", label: "Male" };
  }
  if (g === "female" || g === "f") {
    return { shortCode: "F", label: "Female" };
  }
  return { shortCode: "O", label: "Other" };
}

const AVATAR_GRADIENTS = [
  "linear-gradient(135deg, #EC4899 0%, #DB2777 100%)", // Vibrant Pink
  "linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)", // Royal Indigo
  "linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)", // Rich Violet
  "linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%)", // Ocean Blue
  "linear-gradient(135deg, #10B981 0%, #059669 100%)", // Emerald Green
  "linear-gradient(135deg, #F97316 0%, #EA580C 100%)", // Warm Coral
];

export function getHostAvatarBackground(name?: string | null, gender?: string | null): string {
  const seed = `${(name || "host").trim().toLowerCase()}:${(gender || "").trim().toLowerCase()}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}
