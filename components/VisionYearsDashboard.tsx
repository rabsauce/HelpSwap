'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Sparkles, Send, CheckCircle } from 'lucide-react'
import {
  VISION_YEARS_ELITE_HOURS,
  VISION_YEARS_ELITE_MIN_RATING,
} from '@/lib/constants'
import type { User } from '@/types/database'

interface VisionYearsDashboardProps {
  user: User
  teams: { id: string; name: string; description: string | null; max_members: number }[]
  onRefresh?: () => void
}

export function VisionYearsDashboard({ user, teams, onRefresh }: VisionYearsDashboardProps) {
  const [myTeams, setMyTeams] = useState<{ team_id: string; team_name: string }[]>([])
  const [loading, setLoading] = useState(true)

  const qualifies =
    (user.total_hours_worked || 0) >= VISION_YEARS_ELITE_HOURS &&
    (user.average_rating || 0) >= VISION_YEARS_ELITE_MIN_RATING

  useEffect(() => {
    if (!user?.id) return
    const supabase = createClient()
    void supabase
      .from('vision_team_members')
      .select('team_id, vision_teams(name)')
      .eq('user_id', user.id)
      .then(({ data }) => {
        const list = (data || []).map((r: { team_id: string; vision_teams: { name: string } | null }) => ({
          team_id: r.team_id,
          team_name: r.vision_teams?.name || 'Team',
        }))
        setMyTeams(list)
      })
      .then(() => setLoading(false), () => setLoading(false))
  }, [user?.id])

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Your eligibility</CardTitle>
          <CardDescription>
            Vision Years requires {VISION_YEARS_ELITE_HOURS}+ hours and {VISION_YEARS_ELITE_MIN_RATING}+ average rating.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center gap-2">
            {qualifies ? (
              <>
                <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <span>You qualify to join Vision Years teams.</span>
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5 text-amber-500" />
                <span>
                  You need {Math.max(0, VISION_YEARS_ELITE_HOURS - (user.total_hours_worked || 0))} more hours
                  and/or a {VISION_YEARS_ELITE_MIN_RATING}+ rating to qualify.
                </span>
              </>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Your stats: {user.total_hours_worked || 0} hours, {(user.average_rating || 0).toFixed(1)} avg rating
          </p>
        </CardContent>
      </Card>

      {!loading && myTeams.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Your teams</CardTitle>
            <CardDescription>You are a member of these Vision Years teams</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {myTeams.map((t) => (
                <Badge key={t.team_id} variant="secondary" className="text-sm">
                  {t.team_name}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {qualifies && teams.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Apply to a team</CardTitle>
            <CardDescription>
              Request to join an elite team. Team leads will review applications.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Team applications (e.g. apply button and approval flow) can be wired here once backend is ready.
            </p>
            <div className="flex flex-wrap gap-2">
              {teams.map((team) => (
                <Button key={team.id} variant="outline" size="sm" className="gap-2">
                  <Send className="h-4 w-4" />
                  Apply to {team.name}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
