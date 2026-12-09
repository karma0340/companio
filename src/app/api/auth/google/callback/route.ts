import jwt from "jsonwebtoken";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getJwtSecret, signUserToken, UserTokenPayload } from "@/lib/auth";
import { getSessionCookieDomain, getSessionCookieName } from "@/lib/session";
import { ensureUserWallet, generateReferralCode } from "@/lib/wallet";

export const dynamic = "force-dynamic";

interface GoogleStatePayload {
  state?: string;
  nonce?: string;
  intent?: "member" | "host";
  next?: string;
  ref?: string;
  origin?: string;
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

function redirectWithError(origin: string, message: string) {
  const url = new URL("/login", origin);
  url.searchParams.set("oauth_error", message);
  const res = NextResponse.redirect(url.toString());
  res.cookies.delete("companio_google_state");
  return res;
}

export async function GET(request: NextRequest) {
  let targetOrigin = getRequestOrigin(request);
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    return redirectWithError(targetOrigin, "Google Sign-In is not configured on this server.");
  }

  const oauthError = request.nextUrl.searchParams.get("error");
  if (oauthError) {
    return redirectWithError(targetOrigin, "Google sign-in was cancelled.");
  }

  const code = request.nextUrl.searchParams.get("code");
  const returnedState = request.nextUrl.searchParams.get("state");
  const rawStateCookie = request.cookies.get("companio_google_state")?.value;

  if (!code || !returnedState) {
    return redirectWithError(targetOrigin, "Google sign-in session expired. Please try again.");
  }

  // Primary stateless verification (works seamlessly across www.meetzy.club & meetzy.club)
  let parsedState: GoogleStatePayload | null = null;
  try {
    const decoded = jwt.verify(returnedState, getJwtSecret()) as GoogleStatePayload;
    if (decoded && decoded.nonce) {
      parsedState = decoded;
      if (decoded.origin && decoded.origin.startsWith("http")) {
        targetOrigin = decoded.origin;
      }
    }
  } catch {
    // Fallback to cookie state if non-JWT state was used
    if (rawStateCookie) {
      try {
        const cookieState = JSON.parse(rawStateCookie) as GoogleStatePayload;
        if (cookieState?.state && cookieState.state === returnedState) {
          parsedState = cookieState;
          if (cookieState.origin && cookieState.origin.startsWith("http")) {
            targetOrigin = cookieState.origin;
          }
        }
      } catch {
        // ignore
      }
    }
  }

  if (!parsedState) {
    return redirectWithError(targetOrigin, "Google sign-in session expired. Please try again.");
  }

  try {
    const redirectUri = getRedirectUri(request);
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenData?.access_token) {
      console.error("[GOOGLE OAUTH TOKEN ERROR]:", tokenData);
      return redirectWithError(
        targetOrigin,
        tokenData?.error_description || "Failed to authenticate with Google."
      );
    }

    const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    });

    const profile = await userInfoRes.json().catch(() => ({}));
    const googleId = String(profile?.sub || "").trim();
    const email = String(profile?.email || "").trim().toLowerCase();
    const googleName = String(profile?.name || "").trim();
    const picture = String(profile?.picture || "").trim() || null;

    if (!googleId || !email) {
      return redirectWithError(origin, "Google did not return a verified email account.");
    }

    let dbUser = await prisma.user.findFirst({
      where: {
        OR: [{ googleId }, { email }],
      },
      include: {
        companion: {
          include: { city: true },
        },
        passes: {
          where: { status: "ACTIVE" },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (dbUser) {
      if (dbUser.isSuspended) {
        return NextResponse.redirect(new URL("/login?error=account_suspended", origin));
      }
      dbUser = await prisma.user.update({
        where: { id: dbUser.id },
        data: {
          googleId: dbUser.googleId || googleId,
          email: dbUser.email || email,
          emailVerified: true,
          ...((!dbUser.name || dbUser.name === "Member") && googleName ? { name: googleName } : {}),
          ...(!dbUser.avatarUrl && picture ? { avatarUrl: picture } : {}),
        },
        include: {
          companion: {
            include: { city: true },
          },
          passes: {
            where: { status: "ACTIVE" },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      });
    } else {
      let referredById: string | null = null;
      if (parsedState.ref) {
        const referrer = await prisma.user.findUnique({
          where: { referralCode: parsedState.ref },
          select: { id: true },
        });
        referredById = referrer?.id || null;
      }

      dbUser = await prisma.user.create({
        data: {
          googleId,
          email,
          emailVerified: true,
          name: googleName || "Member",
          avatarUrl: picture,
          phone: null,
          role: "MEMBER",
          walletBalance: 0,
          coinBalance: 50,
          creditBalance: 50,
          referralCode: generateReferralCode(),
          referredById,
          isUnlocked: false,
        },
        include: {
          companion: {
            include: { city: true },
          },
          passes: {
            where: { status: "ACTIVE" },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      });
    }

    await ensureUserWallet(dbUser.id);

    const latestPass = dbUser.passes?.[0];
    const isPassValid =
      latestPass && (!latestPass.validUntil || new Date(latestPass.validUntil) > new Date());
    const isUnlocked = Boolean(dbUser.isUnlocked) || Boolean(isPassValid);
    const activePassTier = isUnlocked
      ? dbUser.activePassTier || (latestPass ? String(latestPass.tier) : "ONE_MONTH")
      : null;
    const passExpiresAt = latestPass?.validUntil || dbUser.passExpiresAt;

    const intent = parsedState.intent === "host" ? "host" : "member";
    const hasCompanion = Boolean(dbUser.companion);
    const resolvedRole =
      dbUser.role === "ADMIN"
        ? "ADMIN"
        : intent === "host" && hasCompanion
        ? "COMPANION"
        : dbUser.role === "COMPANION" && intent === "host"
        ? "COMPANION"
        : "MEMBER";

    const sessionPayload: UserTokenPayload = {
      userId: dbUser.id,
      phone: dbUser.phone || "",
      phoneVerified: Boolean(dbUser.phone && !dbUser.googleId && !dbUser.emailVerified),
      email: dbUser.email || email,
      name: dbUser.name || googleName || "Member",
      role: resolvedRole as "MEMBER" | "COMPANION" | "ADMIN",
      activeRole: resolvedRole === "COMPANION" ? "host" : "member",
      avatarUrl: dbUser.companion?.avatarUrl || dbUser.avatarUrl || picture || null,
      isUnlocked,
      activePassTier,
      passExpiresAt: passExpiresAt ? passExpiresAt.toISOString() : null,
    };

    const token = signUserToken(sessionPayload, "7d");

    // Enforce member onboarding if profile or gender hasn't been completed yet
    // TODO: Re-enable SMS OTP / phone check when DLT/WhatsApp is active:
    // (!dbUser.onboardingCompleted || !dbUser.gender || !dbUser.phone);
    const needsOnboarding =
      intent !== "host" &&
      dbUser.role === "MEMBER" &&
      (!dbUser.onboardingCompleted || !dbUser.gender);

    let destination = "/dashboard";
    if (intent === "host") {
      destination = hasCompanion ? "/companion/dashboard" : "/become-a-companion/apply";
    } else if (needsOnboarding) {
      destination = "/onboarding/member";
    } else if (
      parsedState.next &&
      parsedState.next.startsWith("/") &&
      !parsedState.next.startsWith("//") &&
      parsedState.next !== "/login"
    ) {
      destination = parsedState.next;
    }

    const hostHeader = request.headers.get("x-forwarded-host") || request.headers.get("host");
    const cookieDomain = getSessionCookieDomain(hostHeader);

    const response = NextResponse.redirect(new URL(destination, targetOrigin).toString());
    response.cookies.set(getSessionCookieName(), token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      ...(cookieDomain ? { domain: cookieDomain } : {}),
      maxAge: 7 * 24 * 60 * 60,
    });
    response.cookies.delete("companio_google_state");

    return response;
  } catch (err) {
    console.error("[GOOGLE OAUTH CALLBACK ERROR]:", err);
    return redirectWithError(targetOrigin, "Failed to complete Google sign-in. Please try again.");
  }
}
