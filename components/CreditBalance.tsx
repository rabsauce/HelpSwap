'use client'

import { Coins } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatCredits } from '@/lib/constants'

interface CreditBalanceProps {
  amount: number
  size?: 'sm' | 'md' | 'lg'
  showIcon?: boolean
  className?: string
}

export function CreditBalance({
  amount,
  size = 'md',
  showIcon = true,
  className,
}: CreditBalanceProps) {
  const sizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
  }

  const iconSizes = {
    sm: 'h-3.5 w-3.5',
    md: 'h-4 w-4',
    lg: 'h-5 w-5',
  }

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 font-semibold',
        sizeClasses[size],
        className
      )}
    >
      {showIcon && (
        <Coins className={cn(iconSizes[size], 'text-amber-500')} />
      )}
      <span>{formatCredits(amount)}</span>
      <span className="text-muted-foreground font-normal">credits</span>
    </div>
  )
}

interface CreditAmountProps {
  amount: number
  type?: 'positive' | 'negative' | 'neutral'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function CreditAmount({
  amount,
  type = 'neutral',
  size = 'md',
  className,
}: CreditAmountProps) {
  const sizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
  }

  const typeClasses = {
    positive: 'text-emerald-600 dark:text-emerald-400',
    negative: 'text-red-600 dark:text-red-400',
    neutral: 'text-foreground',
  }

  const prefix = type === 'positive' ? '+' : type === 'negative' ? '-' : ''

  return (
    <span
      className={cn(
        'font-semibold',
        sizeClasses[size],
        typeClasses[type],
        className
      )}
    >
      {prefix}{formatCredits(Math.abs(amount))} credits
    </span>
  )
}
