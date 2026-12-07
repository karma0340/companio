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

function resolveClearDomain(request: NextRequest): string | undefined {
  const scope = new URL(request.url).searchParams.get("scope");
  if (scope === "host") {
    return undefined;
  }
  const hostHeader = request.headers.get("x-forwarded-host") || request.headers.get("host");
  return getSessionCookieDomain(hostHeader);
}

function attachLogoutHeaders(request: NextRequest, response: NextResponse): NextResponse {
  const cookieDomain = resolveClearDomain(request);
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

  // Set exactly one authoritative Set-Cookie expiration per cookie name so serverless
  // runtimes that collapse headers by cookie name never overwrite `.meetzy.club` with `www.meetzy.club`.
  response.headers.delete("Set-Cookie");
  for (const cookieName of possibleCookies) {
    response.headers.append(
      "Set-Cookie",
      buildExpiredCookieHeader(cookieName, { domain: cookieDomain, secure: isSecure })
    );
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
  const scope = new URL(request.url).searchParams.get("scope");
  await clearSessionCookie(scope === "host");
  const redirectTo = resolveSafeRedirectPath(request);
  const response = NextResponse.json({
    success: true,
    redirectTo,
    message: "Logged out successfully",
  });
  return attachLogoutHeaders(request, response);
}

export async function GET(request: NextRequest) {
  const scope = new URL(request.url).searchParams.get("scope");
  await clearSessionCookie(scope === "host");
  const origin = new URL(request.url).origin;
  const targetPath = resolveSafeRedirectPath(request);
  const response = NextResponse.redirect(new URL(targetPath, origin));
  return attachLogoutHeaders(request, response);
}
