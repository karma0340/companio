import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, HeartHandshake, Compass, ArrowRight, Lock, CheckCircle2, Users } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "About Meetzy.club — India's Verified Platonic Companion Platform",
  // Previous: builds safe, mobile OTP-verified, strictly platonic social meetups...
  description:
    "Learn how Meetzy.club (Surat, Gujarat) builds safe, Google-verified, strictly platonic social meetups in public venues across India with escrow and 4-digit Start PIN protection.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col justify-between">
      <Navbar />

      <main className="flex-1 py-16 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl space-y-12">
          {/* Header */}
          <div className="border-brutal shadow-brutal bg-sunny p-8 sm:p-12 text-center">
            <span className="inline-block border-2 border-ink bg-white px-3 py-1 text-xs font-black uppercase tracking-wider mb-4">
              Our Mission
            </span>
            <h1 className="text-3xl sm:text-5xl font-black uppercase text-ink tracking-tight">
              Never Go Alone.
              <br />
              Find a Buddy, Not a Date.
            </h1>
            <p className="mt-4 text-sm sm:text-base font-bold text-ink/80 max-w-2xl mx-auto leading-relaxed">
              Meetzy Club is India&apos;s verified on-demand platonic companionship marketplace. We connect urban adults for respectful, safe, in-person social activities across major metropolitan cities.
            </p>
          </div>

          {/* Core Values Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="border-brutal shadow-brutal bg-white p-6">
              <div className="flex h-12 w-12 items-center justify-center border-2 border-ink bg-lime mb-4">
                <ShieldCheck className="h-6 w-6 text-ink" />
              </div>
              <h3 className="text-lg font-black uppercase text-ink">100% Platonic</h3>
              <p className="mt-2 text-xs font-bold text-ink/70 leading-relaxed">
                Zero tolerance for solicitation, romance, or dating. Meetzy Club is exclusively for genuine social company: coffee, gym, concerts, and exploring the city.
              </p>
            </div>

            <div className="border-brutal shadow-brutal bg-white p-6">
              <div className="flex h-12 w-12 items-center justify-center border-2 border-ink bg-pink/40 mb-4">
                <Lock className="h-6 w-6 text-ink" />
              </div>
              <h3 className="text-lg font-black uppercase text-ink">Public Venues Only</h3>
              <p className="mt-2 text-xs font-bold text-ink/70 leading-relaxed">
                All meetups must take place in verified public spaces such as cafes, museums, shopping malls, and parks. Private residences are strictly prohibited.
              </p>
            </div>

            <div className="border-brutal shadow-brutal bg-white p-6">
              <div className="flex h-12 w-12 items-center justify-center border-2 border-ink bg-lavender mb-4">
                <Users className="h-6 w-6 text-ink" />
              </div>
              <h3 className="text-lg font-black uppercase text-ink">OTP Verified &amp; Private</h3>
              <p className="mt-2 text-xs font-bold text-ink/70 leading-relaxed">
                Every host and member completes live SMS OTP mobile verification and photo review before connecting, with zero Aadhaar or biometric storage required.
              </p>
            </div>
          </div>

          {/* Story & Background */}
          <div className="border-brutal shadow-brutal bg-white p-8 sm:p-10 space-y-6">
            <h2 className="text-2xl font-black uppercase text-ink tracking-tight">
              Why We Built Meetzy Club
            </h2>
            <div className="space-y-4 text-xs sm:text-sm font-medium text-ink/80 leading-relaxed">
              <p>
                In fast-growing metropolitan cities across India - Bengaluru, Delhi NCR, Mumbai, Hyderabad - millions of ambitious students and professionals move away from home. While our careers grow, our casual social circles often shrink.
              </p>
              <p>
                Existing apps push users into romantic dates or sterile networking groups. Meetzy Club bridges the gap: safe, on-demand, reliable companionship for ordinary everyday activities. Whether you need a gym spotter, a shopping opinion, a partner for a newly opened art exhibition, or just friendly conversation over a cup of specialty coffee, you never have to go alone.
              </p>
            </div>

            <div className="pt-6 border-t-2 border-ink flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase text-ink">Brand, Ownership &amp; Community</p>
                <p className="text-xs font-bold text-ink/60">
                  Meetzy.club &middot;{' '}
                  <a
                    href="https://www.instagram.com/meetzy.club/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-ink"
                  >
                    @meetzy.club
                  </a>{' '}
                  &middot; Surat, Gujarat, India
                </p>
              </div>
              <Link
                href="/explore"
                className="border-2 border-ink bg-ink px-6 py-3 text-xs font-black uppercase tracking-wider text-white shadow-brutal btn-press inline-flex items-center gap-2"
              >
                <span>Explore Companions</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

          <p className="text-[11px] font-medium text-ink/55 pt-2">
            Interactive character animations powered by Rive Community assets (CC BY 4.0) by AnggaMotion, atakano.design, and piesurface.
          </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
