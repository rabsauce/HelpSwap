import Image from 'next/image'
import { AppLogo } from '@/components/AppLogo'
import { APP_NAME, APP_TAGLINE } from '@/lib/constants'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex">
      {/* ── Left panel: adventure image (desktop only) ───────────────── */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-3/5 relative flex-col">
        {/* Background photo */}
        <Image
          src="https://images.unsplash.com/photo-1488628278511-2177a435414d?w=1400&q=85&fit=crop"
          alt="Explorer's compass and map"
          fill
          className="object-cover"
          priority
        />

        {/* Dark gradient overlay for legibility */}
        <div className="absolute inset-0 bg-gradient-to-br from-black/65 via-black/40 to-black/20" />

        {/* Foreground content */}
        <div className="relative z-10 flex flex-col justify-between h-full p-10 text-white">
          {/* Logo + name */}
          <div className="flex items-center gap-3">
            <AppLogo className="h-9 w-9 text-amber-300" />
            <span className="text-2xl font-bold font-display tracking-wide text-amber-100">
              {APP_NAME}
            </span>
          </div>

          {/* Tagline block */}
          <div className="space-y-4 max-w-md">
            <blockquote className="text-3xl font-display font-semibold leading-snug">
              Every great adventure begins with a single quest.
            </blockquote>
            <p className="text-white/75 text-base leading-relaxed">
              {APP_TAGLINE}
            </p>

            {/* Stats strip */}
            <div className="flex gap-8 pt-4 border-t border-white/20">
              <div>
                <p className="text-2xl font-bold text-amber-300">1 cr</p>
                <p className="text-xs text-white/60 uppercase tracking-wide">= 1 hour</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-amber-300">5 cr</p>
                <p className="text-xs text-white/60 uppercase tracking-wide">Free on sign-up</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-amber-300">5</p>
                <p className="text-xs text-white/60 uppercase tracking-wide">Rank tiers</p>
              </div>
            </div>
          </div>

          {/* Photo credit */}
          <p className="text-xs text-white/30">
            Photo by Chris Lawton on Unsplash
          </p>
        </div>
      </div>

      {/* ── Right panel: form ────────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-amber-50 via-background to-indigo-50/40 dark:from-stone-900 dark:via-background dark:to-indigo-950/30 p-6">
        {children}
      </div>
    </div>
  )
}
