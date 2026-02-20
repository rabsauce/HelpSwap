'use client'

import Image from 'next/image'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'

interface CategoryImageCardProps {
  id: string
  name: string
  icon: LucideIcon
  imageUrl: string
  imageAlt: string
  className?: string
}

export function CategoryImageCard({
  id,
  name,
  icon: Icon,
  imageUrl,
  imageAlt,
  className,
}: CategoryImageCardProps) {
  return (
    <Link href={`/requests?category=${id}`}>
      <div
        className={cn(
          'group relative h-28 rounded-lg overflow-hidden cursor-pointer',
          'ring-1 ring-border hover:ring-2 hover:ring-primary transition-all duration-200',
          className
        )}
      >
        {/* Background photo */}
        <Image
          src={imageUrl}
          alt={imageAlt}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          sizes="(max-width: 768px) 50vw, 200px"
        />

        {/* Dark overlay — lighter on hover */}
        <div className="absolute inset-0 bg-black/55 group-hover:bg-black/40 transition-colors duration-200" />

        {/* Warm parchment tint at bottom */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

        {/* Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 p-2">
          <div className="p-1.5 rounded-full bg-white/15 backdrop-blur-sm">
            <Icon className="h-4 w-4 text-white" />
          </div>
          <span className="text-white text-xs font-medium text-center leading-tight drop-shadow-sm">
            {name}
          </span>
        </div>
      </div>
    </Link>
  )
}
