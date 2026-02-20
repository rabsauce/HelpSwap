'use client'

import { cn } from '@/lib/utils'

/**
 * PartnerUp logo: simple stick-figure fist-bump style.
 * Indigo + emerald scheme, non-phallic, clean.
 */
export function PartnerUpLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('text-indigo-600 dark:text-indigo-400', className)}
      aria-hidden
    >
      {/* Left figure - arm and fist */}
      <circle cx="12" cy="10" r="4" className="fill-current" />
      <path
        d="M12 14 v8 M8 22 h8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M12 22 L6 28 M12 22 L12 26 L8 28"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right figure - arm and fist */}
      <circle cx="36" cy="10" r="4" className="fill-current" />
      <path
        d="M36 14 v8 M32 22 h8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M36 22 L42 28 M36 22 L36 26 L40 28"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Fist bump connection - overlapping fists in center */}
      <circle
        cx="24"
        cy="28"
        r="5"
        className="fill-emerald-500 dark:fill-emerald-400 opacity-90"
      />
      <path
        d="M20 28 h8 M24 24 v8"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        className="text-indigo-700 dark:text-indigo-300"
      />
    </svg>
  )
}
