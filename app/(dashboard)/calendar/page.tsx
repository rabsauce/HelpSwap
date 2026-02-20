'use client'

import { useEffect, useState } from 'react'
import { useAuthStore } from '@/store/useAuthStore'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CalendarView } from '@/components/CalendarView'
import { Skeleton } from '@/components/ui/skeleton'
import { Calendar, CalendarPlus, Link2 } from 'lucide-react'
import type { AvailabilitySlot, Session } from '@/types/database'

export default function CalendarPage() {
  const { user, loading: authLoading } = useAuthStore()
  const [slots, setSlots] = useState<AvailabilitySlot[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) {
      fetchCalendarData()
    } else {
      setLoading(false)
    }
  }, [user])

  const fetchCalendarData = async () => {
    if (!user) return
    const supabase = createClient()
    setLoading(true)
    try {
      const [slotsRes, sessionsRes] = await Promise.all([
        supabase
          .from('availability_slots')
          .select('*')
          .eq('user_id', user.id)
          .order('start_at', { ascending: true }),
        supabase
          .from('sessions')
          .select('*')
          .or(`seeker_id.eq.${user.id},assistant_id.eq.${user.id}`)
          .in('status', ['pending', 'active'])
          .order('started_at', { ascending: true }),
      ])
      if (!slotsRes.error) setSlots(slotsRes.data || [])
      if (!sessionsRes.error) setSessions(sessionsRes.data || [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="container px-4 py-6 space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="container px-4 py-12 text-center">
        <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">Sign in to view your calendar</h2>
        <p className="text-muted-foreground mb-4">
          Sync availability and see your sessions in one place.
        </p>
        <Button asChild>
          <a href="/login">Sign in</a>
        </Button>
      </div>
    )
  }

  return (
    <div className="container px-4 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Calendar className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
            Calendar
          </h1>
          <p className="text-muted-foreground mt-1">
            Your availability and upcoming sessions. Connect Google or Apple Calendar to sync.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Connect calendar</CardTitle>
          <CardDescription>
            Sync availability and block times. Session links can be added automatically.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button variant="outline" className="gap-2" disabled>
            <Link2 className="h-4 w-4" />
            Google Calendar (coming soon)
          </Button>
          <Button variant="outline" className="gap-2" disabled>
            <Link2 className="h-4 w-4" />
            Apple Calendar (coming soon)
          </Button>
          <p className="text-xs text-muted-foreground w-full">
            Calendar API integration placeholder. Use availability slots below for now.
          </p>
        </CardContent>
      </Card>

      <CalendarView
        slots={slots}
        sessions={sessions}
        onSlotsChange={setSlots}
        onRefresh={fetchCalendarData}
      />
    </div>
  )
}
