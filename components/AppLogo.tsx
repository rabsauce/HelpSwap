'use client'

import { cn } from '@/lib/utils'

/**
 * HelpSwap logo: compass rose.
 * North needle = forest green (primary), south needle = faded.
 * Scales cleanly from 16px to 64px.
 */
export function AppLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('text-primary', className)}
      aria-hidden
    >
      {/* Outer bezel ring */}
      <circle cx="24" cy="24" r="22" stroke="currentColor" strokeWidth="1.5" />

      {/* Inner decoration ring */}
      <circle cx="24" cy="24" r="16" stroke="currentColor" strokeWidth="0.6" opacity="0.35" />

      {/* Cardinal tick marks */}
      <line x1="24" y1="2"  x2="24" y2="7"  stroke="currentColor" strokeWidth="2"   strokeLinecap="round" />
      <line x1="24" y1="41" x2="24" y2="46" stroke="currentColor" strokeWidth="2"   strokeLinecap="round" />
      <line x1="2"  y1="24" x2="7"  y2="24" stroke="currentColor" strokeWidth="2"   strokeLinecap="round" />
      <line x1="41" y1="24" x2="46" y2="24" stroke="currentColor" strokeWidth="2"   strokeLinecap="round" />

      {/* Diagonal ticks (intercardinal) */}
      <line x1="9.5"  y1="9.5"  x2="11.8" y2="11.8" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity="0.45" />
      <line x1="38.5" y1="9.5"  x2="36.2" y2="11.8" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity="0.45" />
      <line x1="9.5"  y1="38.5" x2="11.8" y2="36.2" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity="0.45" />
      <line x1="38.5" y1="38.5" x2="36.2" y2="36.2" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity="0.45" />

      {/* North needle — solid forest green */}
      <path d="M24 24 L21.2 29 L24 6 L26.8 29 Z" fill="currentColor" />

      {/* South needle — semi-transparent (dimmed) */}
      <path d="M24 24 L26.8 19 L24 42 L21.2 19 Z" fill="currentColor" fillOpacity="0.30" />

      {/* East / West mini wings for classic compass look */}
      <path d="M24 24 L19 22 L8 24 L19 26 Z"  fill="currentColor" fillOpacity="0.20" />
      <path d="M24 24 L29 22 L40 24 L29 26 Z" fill="currentColor" fillOpacity="0.20" />

      {/* Center gem */}
      <circle cx="24" cy="24" r="3"   fill="currentColor" />
      <circle cx="24" cy="24" r="1.4" fill="oklch(0.984 0.014 80)" />
    </svg>
  )
}

/** Backward-compat re-export for any remaining PartnerUpLogo references. */
export { AppLogo as PartnerUpLogo }
