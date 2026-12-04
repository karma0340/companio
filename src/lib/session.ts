import { cookies, headers } from "next/headers";
import { signUserToken, verifyUserToken, UserTokenPayload } from "./auth";

export function getSessionCookieDomain(hostHeader?: string | null): string | undefined {
  const raw = (hostHeader || "").toLowerCase().split(":")[0].trim();
  if (raw === "meetzy.club" || raw.endsWith(".meetzy.club")) {
    return ".meetzy.club";
  }
  return undefined;
}

function resolveCurrentCookieDomain(): string | undefined {
  try {
    const hdrs = headers();
    const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
    return getSessionCookieDomain(host);
  } catch {
    return undefined;
  }
}

export function getSessionCookieName(): string {
  const name = process.env.SESSION_COOKIE_NAME || "companio_session";
  return name.replace(/^["']|["']$/g, "").trim();
}

export const SESSION_COOKIE_NAME = getSessionCookieName();

export async function setSessionCookie(payload: UserTokenPayload, expiresIn = "7d"): Promise<string> {
  const { iat, exp, nbf, jti, ...cleanPayload } = (payload as any) || {};
  const token = signUserToken(cleanPayload as UserTokenPayload, expiresIn as any);
  const cookieStore = cookies();
  const cookieName = getSessionCookieName();
  const cookieDomain = resolveCurrentCookieDomain();

  try {
    cookieStore.set(cookieName, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      ...(cookieDomain ? { domain: cookieDomain } : {}),
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });
  } catch (err) {
    console.warn("[SESSION COOKIE SET WARN]:", err);
  }

  return token;
}

export async function getSession(): Promise<UserTokenPayload | null> {
  const cookieStore = cookies();
  const cookieName = getSessionCookieName();
  const token = cookieStore.get(cookieName)?.value;
  if (!token) return null;
  return verifyUserToken(token);
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = cookies();
  const cookieName = getSessionCookieName();
  const cookieDomain = resolveCurrentCookieDomain();
  try {
    cookieStore.set(cookieName, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
      expires: new Date(0),
    });
    if (cookieDomain) {
      cookieStore.set(cookieName, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        domain: cookieDomain,
        maxAge: 0,
        expires: new Date(0),
      });
    }
    cookieStore.delete({
      name: cookieName,
      path: "/",
    });
  } catch (err) {
    console.warn("[SESSION COOKIE CLEAR WARN]:", err);
  }
}
