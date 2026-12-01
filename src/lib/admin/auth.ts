import crypto from "crypto";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { getJwtSecret } from "@/lib/auth";

export const ADMIN_COOKIE_NAME = "meetzy_admin_session";
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

export interface AdminTokenPayload {
  role: "ADMIN";
  email: string;
}

function getAdminConfig() {
  const email = (process.env.ADMIN_EMAIL || "").replace(/^["']|["']$/g, "").trim().toLowerCase();
  const passwordHash = (process.env.ADMIN_PASSWORD_HASH || "").replace(/^["']|["']$/g, "").trim();
  const accessKey = (process.env.ADMIN_ACCESS_KEY || "").replace(/^["']|["']$/g, "").trim();
  return { email, passwordHash, accessKey };
}

export function isAdminConfigured(): boolean {
  const { email, passwordHash, accessKey } = getAdminConfig();
  return Boolean(email && passwordHash.includes(":") && accessKey.length >= 16);
}

export function verifyAdminAccessKey(providedKey: string | null | undefined): boolean {
  const { accessKey } = getAdminConfig();
  const candidate = String(providedKey || "").trim();
  if (!accessKey || accessKey.length < 16 || !candidate) {
    return false;
  }
  try {
    const a = Buffer.from(accessKey, "utf8");
    const b = Buffer.from(candidate, "utf8");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function verifyAdminCredentials(email: string, password: string): boolean {
  const { email: expectedEmail, passwordHash } = getAdminConfig();
  if (!expectedEmail || !passwordHash.includes(":")) {
    return false;
  }
  if (String(email || "").trim().toLowerCase() !== expectedEmail) {
    return false;
  }
  const [saltHex, expectedHex] = passwordHash.split(":");
  if (!saltHex || !expectedHex) return false;
  try {
    const expectedBuf = Buffer.from(expectedHex, "hex");
    const derivedBuf = crypto.scryptSync(String(password || ""), saltHex, 64);
    if (expectedBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, derivedBuf);
  } catch {
    return false;
  }
}

export function checkAdminRateLimit(clientKey: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const entry = failedAttempts.get(clientKey);
  if (!entry || now > entry.resetAt) return { allowed: true };
  if (entry.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true };
}

export function recordAdminAuthFailure(clientKey: string): void {
  const now = Date.now();
  const entry = failedAttempts.get(clientKey);
  if (!entry || now > entry.resetAt) {
    failedAttempts.set(clientKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return;
  }
  entry.count += 1;
}

export function clearAdminAuthFailures(clientKey: string): void {
  failedAttempts.delete(clientKey);
}

export async function setAdminSessionCookie(email: string): Promise<string> {
  const token = jwt.sign({ role: "ADMIN", email }, getJwtSecret(), { expiresIn: "24h" });
  const cookieStore = cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 24 * 60 * 60,
  });
  return token;
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
}

export async function getAdminSession(): Promise<AdminTokenPayload | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as AdminTokenPayload;
    if (decoded?.role !== "ADMIN" || !decoded?.email) return null;
    return decoded;
  } catch {
    return null;
  }
}

export async function requireAdminApi(): Promise<
  { ok: true; session: AdminTokenPayload } | { ok: false; response: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { ok: true, session };
}

export async function requireAdminPage(searchParams?: {
  key?: string | string[];
}): Promise<AdminTokenPayload> {
  const session = await getAdminSession();
  if (session) return session;

  const rawKey = Array.isArray(searchParams?.key) ? searchParams?.key[0] : searchParams?.key;
  if (verifyAdminAccessKey(rawKey)) {
    redirect(`/admin/login?key=${encodeURIComponent(rawKey as string)}`);
  }

  notFound();
}
