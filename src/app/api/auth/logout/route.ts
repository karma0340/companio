import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, getSessionCookieDomain, getSessionCookieName } from "@/lib/session";

export const dynamic = "force-dynamic";

function buildExpiredCookieHeader(
  name: string,
  options: { domain?: string; secure: boolean }
): string {
  const parts = [
    `${name}=`,
    "Path=/",
    "Max-Age=0",
    "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (options.domain) {
    parts.push(`Domain=${options.domain}`);
  }
  if (options.secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

function attachLogoutHeaders(request: NextRequest, response: NextResponse): NextResponse {
  const hostHeader = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const cookieDomain = getSessionCookieDomain(hostHeader);
  const proto = request.headers.get("x-forwarded-proto") || "";
  const isSecure = process.env.NODE_ENV === "production" || proto === "https";

  const possibleCookies = Array.from(
    new Set([
      getSessionCookieName(),
      "companio_session",
      "companio_google_state",
      "auth_token",
      "session",
      "token",
    ])
  );

  const domainsToClear: Array<string | undefined> = [undefined];
  if (cookieDomain) {
    domainsToClear.push(cookieDomain, "meetzy.club", "www.meetzy.club");
  }

  for (const cookieName of possibleCookies) {
    for (const domain of Array.from(new Set(domainsToClear))) {
      response.headers.append(
        "Set-Cookie",
        buildExpiredCookieHeader(cookieName, { domain, secure: isSecure })
      );
    }
  }

  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  response.headers.set("Pragma", "no-cache");
  return response;
}

function resolveSafeRedirectPath(request: NextRequest): string {
  const url = new URL(request.url);
  const raw = (url.searchParams.get("next") || url.searchParams.get("redirect") || "/login").trim();
  if (raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\")) {
    return raw;
  }
  return "/login";
}

export async function POST(request: NextRequest) {
  await clearSessionCookie();
  const redirectTo = resolveSafeRedirectPath(request);
  const response = NextResponse.json({
    success: true,
    redirectTo,
    message: "Logged out successfully",
  });
  return attachLogoutHeaders(request, response);
}

export async function GET(request: NextRequest) {
  await clearSessionCookie();
  const origin = new URL(request.url).origin;
  const targetPath = resolveSafeRedirectPath(request);
  const response = NextResponse.redirect(new URL(targetPath, origin));
  return attachLogoutHeaders(request, response);
}
