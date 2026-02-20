'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Play, Pause, Square, Clock } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SessionTimerProps {
  isActive: boolean
  startTime: Date | null
  totalMinutes: number
  onStart: () => void
  onPause: () => void
  onEnd: () => void
  disabled?: boolean
  className?: string
}

export function SessionTimer({
  isActive,
  startTime,
  totalMinutes,
  onStart,
  onPause,
  onEnd,
  disabled = false,
  className,
}: SessionTimerProps) {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null

    if (isActive && startTime) {
      // Calculate initial elapsed time
      const initialElapsed = Math.floor(
        (Date.now() - new Date(startTime).getTime()) / 1000
      )
      setElapsed(initialElapsed)

      interval = setInterval(() => {
        setElapsed((prev) => prev + 1)
      }, 1000)
    } else {
      setElapsed(totalMinutes * 60)
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [isActive, startTime, totalMinutes])

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const totalSeconds = totalMinutes * 60 + elapsed
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)

  return (
    <div className={cn('flex flex-col items-center gap-4', className)}>
      {/* Timer Display */}
      <div className="flex items-center gap-2">
        <Clock className={cn(
          'h-6 w-6',
          isActive ? 'text-emerald-500 animate-pulse' : 'text-muted-foreground'
        )} />
        <span className={cn(
          'text-4xl font-mono font-bold tabular-nums',
          isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'
        )}>
          {formatTime(isActive ? totalMinutes * 60 + elapsed : totalMinutes * 60)}
        </span>
      </div>

      {/* Status */}
      <div className="flex items-center gap-2 text-sm">
        <div className={cn(
          'w-2 h-2 rounded-full',
          isActive ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground'
        )} />
        <span className="text-muted-foreground">
          {isActive ? 'Session in progress' : 'Session paused'}
        </span>
      </div>

      {/* Total Time */}
      <p className="text-sm text-muted-foreground">
        Total: {hours > 0 ? `${hours}h ` : ''}{minutes}m logged
      </p>

      {/* Controls */}
      <div className="flex gap-2">
        {!isActive ? (
          <Button
            onClick={onStart}
            disabled={disabled}
            className="gap-2 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600"
          >
            <Play className="h-4 w-4" />
            {totalMinutes > 0 ? 'Resume' : 'Start'} Timer
          </Button>
        ) : (
          <Button
            onClick={onPause}
            disabled={disabled}
            variant="outline"
            className="gap-2"
          >
            <Pause className="h-4 w-4" />
            Pause
          </Button>
        )}
        <Button
          onClick={onEnd}
          disabled={disabled || (!isActive && totalMinutes === 0)}
          variant="destructive"
          className="gap-2"
        >
          <Square className="h-4 w-4" />
          End Session
        </Button>
      </div>
    </div>
  )
}
