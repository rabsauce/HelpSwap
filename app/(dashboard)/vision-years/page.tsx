'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuthStore } from '@/store/useAuthStore'
import { createClient } from '@/lib/supabase/client'
import { VisionYearsDashboard } from '@/components/VisionYearsDashboard'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Sparkles, Users, Briefcase } from 'lucide-react'
import {
  VISION_YEARS_ELITE_HOURS,
  VISION_YEARS_ELITE_MIN_RATING,
  VISION_YEARS_PREMIUM_MULTIPLIER,
  APP_NAME,
} from '@/lib/constants'

export default function VisionYearsPage() {
  const { user, loading: authLoading } = useAuthStore()
  const [teams, setTeams] = useState<{ id: string; name: string; description: string | null; max_members: number }[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchTeams()
  }, [])

  const fetchTeams = async () => {
    const supabase = createClient()
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('vision_teams')
        .select('id, name, description, max_members')
        .order('name')
      if (!error && data) setTeams(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  if (authLoading) {
    return (
      <div className="container px-4 py-6 space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="container px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <Sparkles className="h-8 w-8 text-amber-500 dark:text-amber-400" />
          Vision Years
        </h1>
        <p className="text-muted-foreground mt-1">
          Elite teams of top partners. Businesses hire teams for ideation and quick help at a premium rate.
        </p>
      </div>

      <Card className="border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20">
        <CardHeader>
          <CardTitle className="text-lg">How it works</CardTitle>
          <CardDescription>
            Partners who reach {VISION_YEARS_ELITE_HOURS}+ hours and {VISION_YEARS_ELITE_MIN_RATING}+ avg rating
            can join Vision Years teams. Businesses post team projects and pay {VISION_YEARS_PREMIUM_MULTIPLIER}x
            credits. Family-owned businesses may get different pricing.
          </CardDescription>
        </CardHeader>
      </Card>

      {user ? (
        <VisionYearsDashboard user={user} teams={teams} onRefresh={fetchTeams} />
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold text-lg mb-2">Sign in to join or hire teams</h3>
            <p className="text-muted-foreground mb-4">
              Create an account to apply for Vision Years teams or post a team hire request.
            </p>
            <div className="flex gap-3 justify-center">
              <Button asChild>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/signup">Create account</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : teams.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5" />
              Teams
            </CardTitle>
            <CardDescription>Browse and request to join elite teams</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {teams.map((team) => (
                <li
                  key={team.id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-card"
                >
                  <div>
                    <p className="font-medium">{team.name}</p>
                    {team.description && (
                      <p className="text-sm text-muted-foreground">{team.description}</p>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">Up to {team.max_members} members</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
