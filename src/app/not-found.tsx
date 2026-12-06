import Link from "next/link";
import { ArrowLeft, Compass, Home, Sparkles } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <Navbar />

      <main className="flex-1 min-h-[calc(100dvh-64px)] flex items-center justify-center px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="w-full max-w-3xl text-center space-y-5 sm:space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-sunny px-3.5 py-1 text-xs font-black uppercase tracking-wider shadow-brutal-xs">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} />
            <span>Off The Map · Error 404</span>
          </div>

          <div className="mx-auto max-w-xs sm:max-w-md md:max-w-lg py-1">
            <img
              src="/assets/404-cartoon.png"
              alt="Meetzy explorer lost off the map - 404 Page Not Found"
              className="mx-auto w-full h-auto max-h-[34dvh] sm:max-h-[42dvh] md:max-h-[46dvh] object-contain animate-float-brutal select-none bg-transparent drop-shadow-xl"
            />
          </div>

          <div className="space-y-2 max-w-xl mx-auto">
            <h1 className="font-display text-2xl sm:text-4xl font-black tracking-tight text-ink">
              Looks like this meetup spot doesn&apos;t exist!
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-ink-soft leading-relaxed">
              The page or companion link you opened might have moved or expired. Head back home or explore verified local companions in your city.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/explore"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border-3 border-ink bg-lime px-6 py-3 font-display text-sm font-black text-ink shadow-brutal btn-press"
            >
              <Compass className="h-4 w-4" strokeWidth={2.5} />
              <span>Explore Companions</span>
            </Link>
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border-3 border-ink bg-white px-6 py-3 font-display text-sm font-black text-ink shadow-brutal btn-press"
            >
              <Home className="h-4 w-4" strokeWidth={2.5} />
              <span>Back to Home</span>
            </Link>
            <Link
              href="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-ink bg-paper-deep px-4 py-3 text-xs font-black text-ink hover:bg-sunny transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Dashboard</span>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
