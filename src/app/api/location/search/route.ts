import { NextRequest, NextResponse } from "next/server";
import { CITIES } from "@/lib/data/cities";
import { normalizeCityDescriptor } from "@/lib/city-resolver";

export const dynamic = "force-dynamic";

export interface LocationSearchSuggestion {
  value: string;
  label: string;
  sublabel: string;
  cityName: string;
  state: string;
  slug: string;
}

function dedupeSuggestions(items: LocationSearchSuggestion[], limit = 8): LocationSearchSuggestion[] {
  const seen = new Set<string>();
  const out: LocationSearchSuggestion[] = [];
  for (const item of items) {
    const key = `${item.value.toLowerCase()}|${item.state.toLowerCase()}`;
    if (!item.value || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

async function fetchNominatimIndia(
  query: string,
  mode: "city" | "place"
): Promise<LocationSearchSuggestion[]> {
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 3200);
    const params = new URLSearchParams({
      q: query,
      countrycodes: "in",
      format: "jsonv2",
      addressdetails: "1",
      limit: "8",
      ...(mode === "city" ? { featuretype: "city" } : {}),
    });

    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      headers: {
        "User-Agent": "MeetzyClub/1.0 (meetzyclub@gmail.com)",
        Accept: "application/json",
      },
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(tid);
    if (!res.ok) return [];

    const rawList = await res.json();
    if (!Array.isArray(rawList)) return [];

    const mapped: LocationSearchSuggestion[] = [];
    for (const item of rawList) {
      const addr = item.address || {};
      if (mode === "city") {
        const cityName =
          addr.city ||
          addr.town ||
          addr.village ||
          addr.municipality ||
          addr.state_district ||
          addr.county ||
          item.name ||
          "";
        if (!cityName) continue;
        const state = addr.state || "India";
        const norm = normalizeCityDescriptor(cityName, state);
        mapped.push({
          value: norm.name,
          label: norm.name,
          sublabel: norm.state,
          cityName: norm.name,
          state: norm.state,
          slug: norm.slug,
        });
      } else {
        const placeName =
          item.name ||
          addr.amenity ||
          addr.shop ||
          addr.leisure ||
          addr.suburb ||
          addr.neighbourhood ||
          addr.road ||
          "";
        const area = addr.suburb || addr.neighbourhood || addr.road || "";
        const cityName = addr.city || addr.town || addr.state_district || "";
        const state = addr.state || "";
        if (!placeName) continue;
        const shortLabel =
          area && area.toLowerCase() !== placeName.toLowerCase()
            ? `${placeName}, ${area}`
            : cityName && cityName.toLowerCase() !== placeName.toLowerCase()
            ? `${placeName}, ${cityName}`
            : placeName;
        const sublabel = [area, cityName, state].filter(Boolean).join(", ");
        mapped.push({
          value: shortLabel,
          label: placeName,
          sublabel: sublabel || "Public place",
          cityName,
          state,
          slug: normalizeCityDescriptor(cityName || placeName, state).slug,
        });
      }
    }
    return mapped;
  } catch {
    return [];
  }
}

async function fetchPhotonIndia(
  query: string,
  mode: "city" | "place"
): Promise<LocationSearchSuggestion[]> {
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 3000);
    const params = new URLSearchParams({
      q: query,
      limit: "8",
      lat: "22.5",
      lon: "78.9",
    });
    const res = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(tid);
    if (!res.ok) return [];

    const data = await res.json();
    const features = Array.isArray(data?.features) ? data.features : [];
    const out: LocationSearchSuggestion[] = [];

    for (const f of features) {
      const props = f?.properties || {};
      const cc = String(props.countrycode || "").toUpperCase();
      if (cc && cc !== "IN") continue;

      if (mode === "city") {
        const cityName = props.city || props.name || props.county || "";
        if (!cityName) continue;
        const state = props.state || "India";
        const norm = normalizeCityDescriptor(cityName, state);
        out.push({
          value: norm.name,
          label: norm.name,
          sublabel: norm.state,
          cityName: norm.name,
          state: norm.state,
          slug: norm.slug,
        });
      } else {
        const name = props.name || props.street || props.district || "";
        const area = props.district || props.locality || props.street || "";
        const cityName = props.city || "";
        const state = props.state || "";
        if (!name) continue;
        const value =
          area && area.toLowerCase() !== name.toLowerCase()
            ? `${name}, ${area}`
            : cityName && cityName.toLowerCase() !== name.toLowerCase()
            ? `${name}, ${cityName}`
            : name;
        out.push({
          value,
          label: name,
          sublabel: [area, cityName, state].filter(Boolean).join(", ") || "India",
          cityName,
          state,
          slug: normalizeCityDescriptor(cityName || name, state).slug,
        });
      }
    }
    return out;
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawQuery = (searchParams.get("q") || "").trim();
  const mode = searchParams.get("mode") === "place" ? "place" : "city";
  const cityContext = (searchParams.get("city") || "").trim();

  if (rawQuery.length < 2) {
    if (mode === "city") {
      return NextResponse.json({
        success: true,
        results: CITIES.slice(0, 8).map((c) => ({
          value: c.name,
          label: c.name,
          sublabel: c.state,
          cityName: c.name,
          state: c.state,
          slug: c.slug,
        })),
      });
    }
    return NextResponse.json({ success: true, results: [] });
  }

  const qLower = rawQuery.toLowerCase();
  const localMatches: LocationSearchSuggestion[] =
    mode === "city"
      ? CITIES.filter(
          (c) =>
            c.name.toLowerCase().includes(qLower) ||
            c.slug.toLowerCase().includes(qLower) ||
            c.state.toLowerCase().includes(qLower)
        ).map((c) => ({
          value: c.name,
          label: c.name,
          sublabel: c.state,
          cityName: c.name,
          state: c.state,
          slug: c.slug,
        }))
      : [];

  const searchQuery =
    mode === "place" && cityContext && !qLower.includes(cityContext.toLowerCase())
      ? `${rawQuery}, ${cityContext}`
      : rawQuery;

  const [nominatimResults, photonResults] = await Promise.all([
    fetchNominatimIndia(searchQuery, mode),
    fetchPhotonIndia(searchQuery, mode),
  ]);

  const results = dedupeSuggestions([...localMatches, ...nominatimResults, ...photonResults], 8);
  return NextResponse.json({ success: true, results });
}
