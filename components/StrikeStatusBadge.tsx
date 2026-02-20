'use client'

import { Badge } from '@/components/ui/badge'
import { AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { STRIKE_CAPS } from '@/lib/constants'

interface StrikeStatusBadgeProps {
  strikes: number
  className?: string
  showCap?: boolean
}

export function StrikeStatusBadge({ strikes, className, showCap = true }: StrikeStatusBadgeProps) {
  const cap = STRIKE_CAPS[strikes as keyof typeof STRIKE_CAPS] ?? STRIKE_CAPS[3]
  const hasStrikes = strikes > 0

  return (
    <div className={cn('flex items-center gap-2', className)}>
      {hasStrikes ? (
        <Badge
          variant="destructive"
          className="gap-1"
        >
          <AlertTriangle className="h-3 w-3" />
          {strikes} strike{strikes !== 1 ? 's' : ''}
        </Badge>
      ) : (
        <Badge variant="secondary" className="text-muted-foreground">
          No strikes
        </Badge>
      )}
      {showCap && hasStrikes && cap != null && (
        <span className="text-xs text-muted-foreground">
          Cap: {cap}h/week
        </span>
      )}
    </div>
  )
}
