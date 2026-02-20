'use client'

import { useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { AvailabilitySlot, Session } from '@/types/database'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

interface CalendarViewProps {
  slots: AvailabilitySlot[]
  sessions: Session[]
  onSlotsChange?: (slots: AvailabilitySlot[]) => void
  onRefresh?: () => void
}

export function CalendarView({ slots, sessions, onSlotsChange, onRefresh }: CalendarViewProps) {
  const [current, setCurrent] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })

  const monthLabel = current.toLocaleString('default', { month: 'long', year: 'numeric' })
  const daysInMonth = useMemo(() => {
    const start = new Date(current.getFullYear(), current.getMonth(), 1)
    const end = new Date(current.getFullYear(), current.getMonth() + 1, 0)
    const firstDow = start.getDay()
    const total = end.getDate()
    const pad = Array(firstDow).fill(null)
    const days = Array.from({ length: total }, (_, i) => i + 1)
    return [...pad, ...days]
  }, [current])

  const hasSessionOn = (day: number) => {
    if (!day) return false
    const d = new Date(current.getFullYear(), current.getMonth(), day)
    const dateStr = d.toISOString().slice(0, 10)
    return sessions.some((s) => {
      const start = s.started_at ? new Date(s.started_at) : null
      return start && start.toISOString().slice(0, 10) === dateStr
    })
  }

  const hasSlotOn = (day: number) => {
    if (!day) return false
    const d = new Date(current.getFullYear(), current.getMonth(), day)
    const dateStr = d.toISOString().slice(0, 10)
    return slots.some((s) => {
      const start = new Date(s.start_at)
      return start.toISOString().slice(0, 10) === dateStr
    })
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg flex items-center gap-2">
          <CalendarDays className="h-5 w-5" />
          Weekly view
        </CardTitle>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCurrent(new Date(current.getFullYear(), current.getMonth() - 1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium min-w-[140px] text-center">{monthLabel}</span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCurrent(new Date(current.getFullYear(), current.getMonth() + 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          {onRefresh && (
            <Button variant="ghost" size="sm" onClick={onRefresh}>
              Refresh
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground mb-2">
          {WEEKDAYS.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {daysInMonth.map((day, i) => (
            <div
              key={i}
              className={cn(
                'min-h-[80px] p-2 rounded-lg border',
                day
                  ? 'bg-card'
                  : 'bg-muted/30 border-transparent'
              )}
            >
              {day ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{day}</span>
                    <div className="flex gap-0.5">
                      {hasSessionOn(day) && (
                        <Badge variant="default" className="text-[10px] px-1 py-0">
                          Session
                        </Badge>
                      )}
                      {hasSlotOn(day) && (
                        <Badge variant="secondary" className="text-[10px] px-1 py-0">
                          Slot
                        </Badge>
                      )}
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-4">
          Add availability from settings or when posting as a partner. Session times appear when you have scheduled sessions.
        </p>
      </CardContent>
    </Card>
  )
}
