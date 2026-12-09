import type { Metadata } from "next";
import dynamic from "next/dynamic";
import localFont from "next/font/local";
import { AuthProvider } from "@/context/auth-context";
import { ToastProvider } from "@/components/ui/toast";
import { ScrollManager } from "@/components/layout/scroll-manager";
import { MotionProvider } from "@/components/motion/motion-provider";
import { getInitialAuthSnapshot } from "@/lib/server-auth";
import { SITE_URL, DEFAULT_OG_IMAGE } from "@/lib/seo";
import "./globals.css";

const CelebrationOverlay = dynamic(
  () => import("@/components/ui/celebration").then((m) => m.CelebrationOverlay),
  { ssr: false }
);
const CompareTray = dynamic(
  () => import("@/components/companion/compare-tray").then((m) => m.CompareTray),
  { ssr: false }
);
const RouteProgressLoader = dynamic(
  () => import("@/components/layout/route-progress-loader").then((m) => m.RouteProgressLoader),
  { ssr: false }
);

const caveat = localFont({
  src: "./fonts/caveat-latin.woff2",
  weight: "400 700",
  variable: "--font-caveat",
  display: "swap",
});

const outfit = localFont({
  src: "./fonts/outfit-latin.woff2",
  weight: "100 900",
  variable: "--font-outfit",
  display: "swap",
});

const bricolage = localFont({
  src: "./fonts/bricolage-grotesque-latin.woff2",
  weight: "400 800",
  variable: "--font-bricolage",
  display: "swap",
});

const dmSans = localFont({
  src: "./fonts/dm-sans-latin.woff2",
  weight: "400 700",
  variable: "--font-dmsans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "Meetzy.club",
  title: {
    default: "Meetzy.club — Find a Buddy, Not a Date | Verified Local Companions in India",
    template: "%s | Meetzy.club",
  },
  // Previous: Connect with mobile OTP-verified local hosts across India.
  description:
    "Looking for a gym partner, movie buddy, coffee companion, or city guide? Connect with Google-verified local hosts across India. 100% platonic, escrow-safe, public venues only.",
  keywords: [
    "platonic companion India",
    "rent a friend India",
    "gym partner Chandigarh",
    "movie buddy Delhi NCR",
    "coffee companion Bengaluru",
    "city walk buddy Mumbai",
    "event plus one India",
    "Meetzy.club",
  ],
  authors: [{ name: "Meetzy.club" }],
  creator: "Meetzy.club",
  publisher: "Meetzy.club",
  manifest: "/manifest.json",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: "Meetzy.club",
    title: "Meetzy.club — Find a Buddy, Not a Date | Verified Local Companions",
    // Previous: Book mobile OTP-verified local companions...
    description:
      "Book Google-verified local companions for coffee chats, movies, gym spotting, and city walks across India. 100% platonic, public places only, escrow protected.",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 512,
        height: 512,
        alt: "Meetzy Club — Verified Platonic Companions Across India",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Meetzy Club — Find a Buddy, Not a Date",
    description:
      "Verified local companions for coffee chats, movies, gym, and food walks across India. 100% platonic, public venues only.",
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico" },
      { url: "/favicon.png", type: "image/png", sizes: "32x32" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

const ORGANIZATION_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Meetzy.club",
      legalName: "Meetzy.club",
      url: SITE_URL,
      logo: `${SITE_URL}/icon.png`,
      sameAs: ["https://www.instagram.com/meetzy.club/"],
      address: {
        "@type": "PostalAddress",
        addressLocality: "Surat",
        addressRegion: "Gujarat",
        addressCountry: "IN",
      },
      description:
        "India's verified platonic companionship directory for gym partners, movie buddies, coffee chats, and public social meetups.",
      contactPoint: {
        "@type": "ContactPoint",
        email: "meetzyclub@gmail.com",
        contactType: "customer support",
        areaServed: "IN",
      },
    },
    {
      "@type": "WebSite",
      name: "Meetzy Club",
      url: SITE_URL,
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/explore?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialAuth = await getInitialAuthSnapshot();

  return (
    <html
      lang="en"
      className={`${caveat.variable} ${outfit.variable} ${bricolage.variable} ${dmSans.variable}`}
    >
      <head>
        <meta name="facebook-domain-verification" content="ipafxic58zkb3k9f26z4jpmoe4xlfe" />
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
      </head>
      <body className="min-h-screen bg-paper text-ink antialiased font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_JSON_LD) }}
        />
        <AuthProvider initialAuth={initialAuth}>
          <MotionProvider>
            <ToastProvider>
              <RouteProgressLoader />
              <ScrollManager />
              <CelebrationOverlay />
              {children}
              <CompareTray />
            </ToastProvider>
          </MotionProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
