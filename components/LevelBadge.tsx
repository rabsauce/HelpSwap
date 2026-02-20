'use client'

import { Badge } from '@/components/ui/badge'
import { REPUTATION_LEVELS } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { Award, Sparkles, Star, Crown, Trophy } from 'lucide-react'

interface LevelBadgeProps {
  level: number
  showName?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const levelIcons = {
  1: Star,
  2: Sparkles,
  3: Award,
  4: Crown,
  5: Trophy,
}

export function LevelBadge({
  level,
  showName = true,
  size = 'md',
  className,
}: LevelBadgeProps) {
  const levelData = REPUTATION_LEVELS[level - 1] || REPUTATION_LEVELS[0]
  const Icon = levelIcons[level as keyof typeof levelIcons] || Star

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-1',
    lg: 'text-base px-3 py-1.5',
  }

  const iconSizes = {
    sm: 'h-3 w-3',
    md: 'h-3.5 w-3.5',
    lg: 'h-4 w-4',
  }

  const levelColors: Record<number, string> = {
    // Level 1 – Wanderer: worn stone
    1: 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300 border-stone-300 dark:border-stone-600',
    // Level 2 – Scout: forest green
    2: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700',
    // Level 3 – Ranger: sapphire blue
    3: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300 border-blue-300 dark:border-blue-700',
    // Level 4 – Champion: arcane purple
    4: 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300 border-purple-300 dark:border-purple-700',
    // Level 5 – Legend: treasure gold
    5: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300 border-amber-300 dark:border-amber-700',
  }

  return (
    <Badge
      variant="outline"
      className={cn(
        'font-medium gap-1 border',
        sizeClasses[size],
        levelColors[level] || levelColors[1],
        className
      )}
    >
      <Icon className={iconSizes[size]} />
      {showName && (
        <span>
          Lv.{level} {levelData.name}
        </span>
      )}
      {!showName && <span>Lv.{level}</span>}
    </Badge>
  )
}
