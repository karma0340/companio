import crypto from "crypto";
import jwt from "jsonwebtoken";
import { NextRequest, NextResponse } from "next/server";
import { getJwtSecret } from "@/lib/auth";
import { getSessionCookieDomain } from "@/lib/session";

export const dynamic = "force-dynamic";

function sanitizeRedirectPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/dashboard";
  }
  return rawNext === "/login" ? "/dashboard" : rawNext;
}

function getRequestOrigin(req: NextRequest): string {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (host) {
    const isLocal = host.includes("localhost") || host.startsWith("127.0.0.1");
    const proto = req.headers.get("x-forwarded-proto") || (isLocal ? "http" : "https");
    return `${proto}://${host}`;
  }
  return req.nextUrl.origin;
}

function getRedirectUri(req: NextRequest): string {
  const envUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (envUrl && !envUrl.includes("localhost") && !envUrl.includes("127.0.0.1")) {
    return `${envUrl.replace(/\/$/, "")}/api/auth/google/callback`;
  }
  return `${getRequestOrigin(req)}/api/auth/google/callback`;
}

export async function GET(request: NextRequest) {
  const origin = getRequestOrigin(request);
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL(
        "/login?oauth_error=Google+Sign-In+is+not+configured+on+this+server",
        origin
      )
    );
  }

  const intent = request.nextUrl.searchParams.get("intent") === "host" ? "host" : "member";
  const nextPath = sanitizeRedirectPath(
    request.nextUrl.searchParams.get("next") || request.nextUrl.searchParams.get("redirect")
  );
  const referralCode = (request.nextUrl.searchParams.get("ref") || "")
    .trim()
    .toUpperCase()
    .slice(0, 16);

  const redirectUri = getRedirectUri(request);
  const nonce = crypto.randomBytes(16).toString("hex");
  const signedState = jwt.sign(
    {
      nonce,
      intent,
      next: nextPath,
      ref: referralCode,
      origin,
    },
    getJwtSecret(),
    { expiresIn: "10m" }
  );

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", signedState);
  authUrl.searchParams.set("access_type", "online");
  authUrl.searchParams.set("prompt", "select_account");

  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const cookieDomain = getSessionCookieDomain(host);

  const response = NextResponse.redirect(authUrl.toString());
  response.cookies.set(
    "companio_google_state",
    JSON.stringify({
      state: signedState,
      nonce,
      intent,
      next: nextPath,
      ref: referralCode,
      origin,
    }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      ...(cookieDomain ? { domain: cookieDomain } : {}),
      maxAge: 60 * 10,
    }
  );

  return response;
}
