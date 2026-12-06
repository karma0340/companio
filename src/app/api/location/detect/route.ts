import { NextRequest, NextResponse } from "next/server";
import { normalizeCityDescriptor, resolveOrCreateCityInDb } from "@/lib/city-resolver";

export const dynamic = "force-dynamic";

interface CityMapping {
  slug: string;
  name: string;
  state: string;
  lat: number;
  lng: number;
  defaultArea: string;
}

const CITY_COORDINATES: CityMapping[] = [
  { slug: "mohali", name: "Mohali", state: "Punjab", lat: 30.6942, lng: 76.7179, defaultArea: "Phase 7" },
  { slug: "chandigarh", name: "Chandigarh", state: "Punjab/Haryana", lat: 30.7333, lng: 76.7794, defaultArea: "Sector 17" },
  { slug: "delhi", name: "Delhi NCR", state: "Delhi", lat: 28.6139, lng: 77.2090, defaultArea: "Connaught Place" },
  { slug: "bengaluru", name: "Bengaluru", state: "Karnataka", lat: 12.9716, lng: 77.5946, defaultArea: "Indiranagar" },
  { slug: "mumbai", name: "Mumbai", state: "Maharashtra", lat: 19.0760, lng: 72.8777, defaultArea: "Bandra West" },
  { slug: "pune", name: "Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567, defaultArea: "Koregaon Park" },
  { slug: "hyderabad", name: "Hyderabad", state: "Telangana", lat: 17.3850, lng: 78.4867, defaultArea: "Jubilee Hills" },
  { slug: "jaipur", name: "Jaipur", state: "Rajasthan", lat: 26.9124, lng: 75.7873, defaultArea: "C-Scheme" },
  { slug: "kolkata", name: "Kolkata", state: "West Bengal", lat: 22.5726, lng: 88.3639, defaultArea: "Park Street" },
  { slug: "chennai", name: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707, defaultArea: "Adyar" },
  { slug: "ahmedabad", name: "Ahmedabad", state: "Gujarat", lat: 23.0225, lng: 72.5714, defaultArea: "Bodakdev" },
  { slug: "surat", name: "Surat", state: "Gujarat", lat: 21.1702, lng: 72.8311, defaultArea: "Vesu" },
];

function getDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function extractClientIp(req: NextRequest): string {
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first && first !== "::1" && first !== "127.0.0.1") {
      return first;
    }
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp && realIp !== "::1" && realIp !== "127.0.0.1") {
    return realIp;
  }
  return "";
}

async function detectCityViaOpenIpApi(clientIp: string): Promise<{ city: string; region: string } | null> {
  // Open IP Geolocation APIs (ipwho.is -> geojs fallback, no API keys required)
  const ipPath = clientIp ? encodeURIComponent(clientIp) : "";
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`https://ipwho.is/${ipPath}`, { signal: controller.signal, cache: "no-store" });
    clearTimeout(tid);
    if (res.ok) {
      const data = await res.json();
      if (data?.success && data?.city) {
        return { city: String(data.city), region: String(data.region || data.country || "India") };
      }
    }
  } catch {
    // try geojs next
  }

  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 2500);
    const url = clientIp
      ? `https://get.geojs.io/v1/ip/geo/${encodeURIComponent(clientIp)}.json`
      : `https://get.geojs.io/v1/ip/geo.json`;
    const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
    clearTimeout(tid);
    if (res.ok) {
      const data = await res.json();
      if (data?.city) {
        return { city: String(data.city), region: String(data.region || data.country || "India") };
      }
    }
  } catch {
    // ignore
  }

  return null;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const latStr = searchParams.get("lat");
    const lngStr = searchParams.get("lng");

    let detectedCitySlug = "";
    let detectedCityName = "";
    let detectedState = "India";
    let detectedArea = "";
    let source: "gps" | "ip" | "nearest" = "gps";

    // Path A: GPS coordinates provided -> Reverse geocode via OpenStreetMap Nominatim
    if (latStr && lngStr) {
      const lat = parseFloat(latStr);
      const lng = parseFloat(lngStr);

      if (isNaN(lat) || isNaN(lng)) {
        return NextResponse.json(
          { success: false, error: "Invalid coordinates format" },
          { status: 400 }
        );
      }

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);

        const geoRes = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1`,
          {
            headers: {
              "User-Agent": "MeetzyClub/1.0 (meetzyclub@gmail.com)",
              Accept: "application/json",
            },
            signal: controller.signal,
          }
        );
        clearTimeout(timeoutId);

        if (geoRes.ok) {
          const geoData = await geoRes.json();
          const address = geoData.address || {};
          const rawCity =
            address.city ||
            address.town ||
            address.city_district ||
            address.municipality ||
            address.county ||
            address.state_district ||
            address.village ||
            "";
          const rawState = address.state || "India";

          if (rawCity) {
            const norm = normalizeCityDescriptor(rawCity, rawState);
            detectedCitySlug = norm.slug;
            detectedCityName = norm.name;
            detectedState = norm.state;
          }

          detectedArea =
            address.suburb ||
            address.neighbourhood ||
            address.residential ||
            address.road ||
            address.quarter ||
            "";
        }
      } catch {
        // Nominatim timeout or unreachable -> nearest hub fallback below
      }

      if (!detectedCityName) {
        let closest = CITY_COORDINATES[0];
        let minDistance = getDistanceKm(lat, lng, closest.lat, closest.lng);
        for (let i = 1; i < CITY_COORDINATES.length; i++) {
          const dist = getDistanceKm(lat, lng, CITY_COORDINATES[i].lat, CITY_COORDINATES[i].lng);
          if (dist < minDistance) {
            minDistance = dist;
            closest = CITY_COORDINATES[i];
          }
        }
        detectedCitySlug = closest.slug;
        detectedCityName = closest.name;
        detectedState = closest.state;
        detectedArea = detectedArea || closest.defaultArea;
        source = "nearest";
      }
    } else {
      // Path B: Edge IP City detection or Open IP Geolocation API (no guessed fallback)
      source = "ip";
      const ipCityRaw = decodeURIComponent(req.headers.get("x-vercel-ip-city") || "").trim();
      const ipRegionRaw = decodeURIComponent(req.headers.get("x-vercel-ip-country-region") || "").trim();

      if (ipCityRaw) {
        const norm = normalizeCityDescriptor(ipCityRaw, ipRegionRaw || "India");
        detectedCitySlug = norm.slug;
        detectedCityName = norm.name;
        detectedState = norm.state;
      } else {
        const clientIp = extractClientIp(req);
        const openIpGeo = await detectCityViaOpenIpApi(clientIp);
        if (openIpGeo?.city) {
          const norm = normalizeCityDescriptor(openIpGeo.city, openIpGeo.region || "India");
          detectedCitySlug = norm.slug;
          detectedCityName = norm.name;
          detectedState = norm.state;
        }
      }
    }

    if (!detectedCityName || !detectedCitySlug) {
      return NextResponse.json({
        success: false,
        source,
        city: "",
        cityName: "",
        state: "",
        area: "",
        error: "Unable to detect location automatically. Type or select your city.",
      });
    }

    // Automatically ensure detected city exists in PostgreSQL
    try {
      const cityRecord = await resolveOrCreateCityInDb(detectedCityName, detectedState);
      detectedCitySlug = cityRecord.slug;
      detectedCityName = cityRecord.name;
      detectedState = cityRecord.state;
    } catch {
      // Proceed even if DB write skipped
    }

    return NextResponse.json({
      success: true,
      source,
      city: detectedCitySlug,
      cityName: detectedCityName,
      state: detectedState,
      area: detectedArea,
    });
  } catch (error) {
    console.error("[LOCATION DETECT ERROR]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to detect live location" },
      { status: 500 }
    );
  }
}
