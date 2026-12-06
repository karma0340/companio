import { prisma } from "@/lib/prisma";

interface CityAliasSpec {
  slug: string;
  name: string;
  state: string;
  keywords: string[];
}

const KNOWN_CITY_ALIASES: CityAliasSpec[] = [
  { slug: "mohali", name: "Mohali", state: "Punjab", keywords: ["mohali", "sas nagar", "sahibzada ajit singh", "kharar"] },
  { slug: "chandigarh", name: "Chandigarh", state: "Punjab/Haryana", keywords: ["chandigarh", "panchkula", "zirakpur", "tricity"] },
  { slug: "delhi", name: "Delhi NCR", state: "Delhi", keywords: ["delhi", "new delhi", "gurgaon", "gurugram", "noida", "faridabad", "ghaziabad", "ncr"] },
  { slug: "bengaluru", name: "Bengaluru", state: "Karnataka", keywords: ["bengaluru", "bangalore"] },
  { slug: "mumbai", name: "Mumbai", state: "Maharashtra", keywords: ["mumbai", "thane", "navi mumbai", "bombay"] },
  { slug: "pune", name: "Pune", state: "Maharashtra", keywords: ["pune", "pimpri", "chinchwad"] },
  { slug: "hyderabad", name: "Hyderabad", state: "Telangana", keywords: ["hyderabad", "secunderabad", "cyberabad"] },
  { slug: "jaipur", name: "Jaipur", state: "Rajasthan", keywords: ["jaipur", "pink city"] },
  { slug: "kolkata", name: "Kolkata", state: "West Bengal", keywords: ["kolkata", "calcutta", "howrah", "salt lake"] },
  { slug: "chennai", name: "Chennai", state: "Tamil Nadu", keywords: ["chennai", "madras"] },
  { slug: "ahmedabad", name: "Ahmedabad", state: "Gujarat", keywords: ["ahmedabad", "gandhinagar"] },
];

export function slugifyCity(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function titleCaseCity(raw: string): string {
  return raw
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export function normalizeCityDescriptor(
  cityInput: string,
  stateHint?: string
): { slug: string; name: string; state: string } {
  const clean = (cityInput || "").trim();
  const lower = clean.toLowerCase();

  for (const spec of KNOWN_CITY_ALIASES) {
    if (
      spec.slug === lower ||
      spec.name.toLowerCase() === lower ||
      spec.keywords.some((kw) => lower.includes(kw))
    ) {
      return { slug: spec.slug, name: spec.name, state: spec.state };
    }
  }

  const slug = slugifyCity(clean);
  const name = clean.includes("-") ? titleCaseCity(clean.replace(/-/g, " ")) : titleCaseCity(clean);
  return {
    slug,
    name,
    state: (stateHint || "").trim() || "India",
  };
}

export async function resolveOrCreateCityInDb(
  cityInput: string,
  stateHint?: string
): Promise<{ id: string; slug: string; name: string; state: string; isActive: boolean }> {
  const normalized = normalizeCityDescriptor(cityInput, stateHint);
  if (!normalized.slug || !normalized.name) {
    throw new Error("City name is required.");
  }

  const existing = await prisma.city.findFirst({
    where: {
      OR: [
        { slug: normalized.slug },
        { name: { equals: normalized.name, mode: "insensitive" } },
      ],
    },
  });

  if (existing) {
    return existing;
  }

  try {
    return await prisma.city.create({
      data: {
        name: normalized.name,
        slug: normalized.slug,
        state: normalized.state,
        isActive: true,
      },
    });
  } catch {
    // Handle concurrent creation race safely
    const retry = await prisma.city.findFirst({
      where: {
        OR: [
          { slug: normalized.slug },
          { name: { equals: normalized.name, mode: "insensitive" } },
        ],
      },
    });
    if (retry) return retry;
    throw new Error(`Could not resolve or create city "${normalized.name}"`);
  }
}
