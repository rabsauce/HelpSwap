'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useAuthStore } from '@/store/useAuthStore'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { RequestCard } from '@/components/RequestCard'
import { AssistantCard } from '@/components/AssistantCard'
import { CreditBalance } from '@/components/CreditBalance'
import { LevelBadge } from '@/components/LevelBadge'
import { CategoryImageCard } from '@/components/CategoryImageCard'
import { APP_NAME, CATEGORIES, getLevelProgress, getNextLevel } from '@/lib/constants'
import { Progress } from '@/components/ui/progress'
import {
  Plus,
  ArrowRight,
  TrendingUp,
  Clock,
  Star,
  Compass,
  Users,
  ScrollText,
  Map,
} from 'lucide-react'
import type { RequestWithSeeker, User } from '@/types/database'

// ── Curated Unsplash images per category ────────────────────────────────────
const CATEGORY_IMAGES: Record<string, { url: string; alt: string }> = {
  tech: {
    url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&h=224&fit=crop&q=80',
    alt: 'Circuit board macro — technology category',
  },
  design: {
    url: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=400&h=224&fit=crop&q=80',
    alt: 'Paint brushes with vivid colors — design category',
  },
  writing: {
    url: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=400&h=224&fit=crop&q=80',
    alt: 'Fountain pen on paper — writing category',
  },
  fitness: {
    url: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=400&h=224&fit=crop&q=80',
    alt: 'Hikers on mountain trail — fitness category',
  },
  advice: {
    url: 'https://images.unsplash.com/photo-1631852393003-1d8953875441?w=400&h=224&fit=crop&q=80',
    alt: 'Glowing lantern in dark forest — mentorship category',
  },
  language: {
    url: 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?w=400&h=224&fit=crop&q=80',
    alt: 'Wall of open book pages — language category',
  },
  music: {
    url: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=400&h=224&fit=crop&q=80',
    alt: 'Guitar room with warm sunlight — music category',
  },
  business: {
    url: 'https://images.unsplash.com/photo-1529699211952-734e80c4d42b?w=400&h=224&fit=crop&q=80',
    alt: 'Wooden chess pieces — business category',
  },
}

const EXPLORER_QUOTES = [
  { text: 'Not all those who wander are lost.', author: 'J.R.R. Tolkien' },
  { text: 'The greatest adventure is what lies ahead.', author: 'J.R.R. Tolkien' },
  { text: 'A ship in harbor is safe, but that is not what ships are for.', author: 'John A. Shedd' },
  { text: 'Life is either a daring adventure or nothing at all.', author: 'Helen Keller' },
  { text: 'We shall not cease from exploration.', author: 'T.S. Eliot' },
  { text: 'The world is a book, and those who do not travel read only one page.', author: 'Saint Augustine' },
]

function getDailyQuote() {
  const day = new Date().getDate()
  return EXPLORER_QUOTES[day % EXPLORER_QUOTES.length]
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuthStore()
  const [recentRequests, setRecentRequests] = useState<RequestWithSeeker[]>([])
  const [topAssistants, setTopAssistants] = useState<User[]>([])
  const [stats, setStats] = useState({
    activeRequests: 0,
    completedSessions: 0,
    totalEarnings: 0,
  })
  const [loading, setLoading] = useState(true)
  const quote = getDailyQuote()

  useEffect(() => {
    fetchDashboardData()
  }, [user])

  const fetchDashboardData = async () => {
    const supabase = createClient()
    setLoading(true)

    try {
      const { data: requests } = await supabase
        .from('requests')
        .select('*, seeker:users!requests_seeker_id_fkey(*)')
        .eq('status', 'open')
        .order('created_at', { ascending: false })
        .limit(3)

      if (requests) setRecentRequests(requests as RequestWithSeeker[])

      const { data: assistants } = await supabase
        .from('users')
        .select('*')
        .gt('total_hours_worked', 0)
        .order('average_rating', { ascending: false })
        .limit(4)

      if (assistants) setTopAssistants(assistants)

      if (user) {
        const { count: activeCount } = await supabase
          .from('requests')
          .select('*', { count: 'exact', head: true })
          .eq('seeker_id', user.id)
          .eq('status', 'open')

        const { count: completedCount } = await supabase
          .from('sessions')
          .select('*', { count: 'exact', head: true })
          .or(`seeker_id.eq.${user.id},assistant_id.eq.${user.id}`)
          .eq('status', 'completed')

        const { data: earnings } = await supabase
          .from('transactions')
          .select('amount')
          .eq('user_id', user.id)
          .eq('type', 'earned')

        const totalEarnings =
          (earnings as { amount: number }[] | null)?.reduce((sum, t) => sum + t.amount, 0) || 0

        setStats({
          activeRequests: activeCount || 0,
          completedSessions: completedCount || 0,
          totalEarnings,
        })
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (authLoading) return <DashboardSkeleton />

  const levelProgress = user
    ? getLevelProgress(user.total_hours_worked, user.average_rating, user.reputation_level)
    : { hoursProgress: 0, ratingProgress: 0 }
  const nextLevel = user ? getNextLevel(user.reputation_level) : null
  const isGuest = !user

  return (
    <div className="space-y-0">
      {/* ── Map Hero Banner ──────────────────────────────────────────── */}
      <div className="relative h-44 sm:h-56 w-full overflow-hidden">
        <Image
          src="https://images.unsplash.com/photo-1488628278511-2177a435414d?w=1600&q=80&fit=crop"
          alt="Compass and map on wooden table"
          fill
          className="object-cover object-center"
          priority
        />
        {/* Gradient overlay: top-to-bottom + slight warm tint */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/20 to-background" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/30 to-transparent" />

        {/* Quote overlay */}
        <div className="absolute bottom-0 left-0 right-0 px-4 pb-4 sm:px-8 sm:pb-6">
          <div className="flex items-start gap-2 max-w-xl">
            <Compass className="h-4 w-4 text-amber-300 mt-0.5 shrink-0" />
            <p className="text-sm text-white/90 italic drop-shadow-sm">
              &ldquo;{quote.text}&rdquo;
              <span className="not-italic font-medium text-amber-200"> — {quote.author}</span>
            </p>
          </div>
        </div>
      </div>

      {/* ── Page content ─────────────────────────────────────────────── */}
      <div className="container px-4 py-6 space-y-6">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold font-display">
              {isGuest
                ? `Welcome to ${APP_NAME}`
                : `Hail, ${user?.full_name?.split(' ')[0] || 'Adventurer'}!`}
            </h1>
            <p className="text-muted-foreground mt-1">
              {isGuest
                ? 'Browse open quests and partners. Sign in to post, apply, or earn credits.'
                : "Here's a look at your adventure so far."}
            </p>
          </div>
          {isGuest ? (
            <Link href="/login">
              <Button className="gap-2">Sign in to begin</Button>
            </Link>
          ) : (
            <Link href="/post-request">
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Post a Quest
              </Button>
            </Link>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-indigo-100 dark:bg-indigo-900/50">
                  <Map className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{isGuest ? '—' : stats.activeRequests}</p>
                  <p className="text-xs text-muted-foreground">Active Quests</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/50">
                  <Clock className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{isGuest ? '—' : stats.completedSessions}</p>
                  <p className="text-xs text-muted-foreground">Quests Done</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/50">
                  <TrendingUp className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{isGuest ? '—' : stats.totalEarnings.toFixed(1)}</p>
                  <p className="text-xs text-muted-foreground">Credits Earned</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/50">
                  <Star className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{user?.average_rating?.toFixed(1) ?? '—'}</p>
                  <p className="text-xs text-muted-foreground">Avg Rating</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Column */}
          <div className="space-y-6">
            {isGuest ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg font-display">Begin Your Journey</CardTitle>
                  <CardDescription>
                    Create an account to post quests, apply to help, earn credits, and manage your treasury.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Link href="/login" className="block">
                    <Button className="w-full">Sign in</Button>
                  </Link>
                  <Link href="/signup" className="block">
                    <Button variant="outline" className="w-full">
                      Create account
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Treasury */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg font-display">Your Treasury</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Balance</span>
                      <CreditBalance amount={user?.credit_balance || 0} size="lg" />
                    </div>
                    <div className="flex gap-2">
                      <Link href="/wallet" className="flex-1">
                        <Button variant="outline" className="w-full">View Treasury</Button>
                      </Link>
                      <Link href="/wallet?tab=buy" className="flex-1">
                        <Button className="w-full bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600">
                          Buy Credits
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>

                {/* Rank Progress */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg font-display">Your Rank</CardTitle>
                      <LevelBadge level={user?.reputation_level || 1} />
                    </div>
                    <CardDescription>
                      {nextLevel
                        ? `Journey to ${nextLevel.name}`
                        : "You've reached the pinnacle — Legend status!"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {nextLevel && (
                      <>
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span>Hours in the Field</span>
                            <span className="text-muted-foreground">
                              {user?.total_hours_worked || 0} / {nextLevel.minHours}h
                            </span>
                          </div>
                          <Progress value={levelProgress.hoursProgress} className="h-2 progress-quest" />
                        </div>
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span>Reputation Score</span>
                            <span className="text-muted-foreground">
                              {user?.average_rating.toFixed(1) || '0.0'} / {nextLevel.minRating}
                            </span>
                          </div>
                          <Progress value={levelProgress.ratingProgress} className="h-2 progress-quest" />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Reach <span className="font-medium text-foreground">{nextLevel.name}</span> to
                          charge up to {nextLevel.maxRate}× credits/hour.
                        </p>
                      </>
                    )}
                    {!nextLevel && (
                      <p className="text-sm text-amber-600 dark:text-amber-400">
                        You have reached Legend status and may charge up to 2.0× credits/hour.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </>
            )}

            {/* Quest Disciplines — image cards */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-display">Quest Disciplines</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-2">
                  {CATEGORIES.slice(0, 6).map((category) => {
                    const img = CATEGORY_IMAGES[category.id]
                    if (img) {
                      return (
                        <CategoryImageCard
                          key={category.id}
                          id={category.id}
                          name={category.name}
                          icon={category.icon}
                          imageUrl={img.url}
                          imageAlt={img.alt}
                        />
                      )
                    }
                    // Fallback to plain button if no image
                    const Icon = category.icon
                    return (
                      <Link key={category.id} href={`/requests?category=${category.id}`}>
                        <Button variant="outline" className="w-full justify-start gap-2 h-auto py-3">
                          <Icon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                          <span className="text-xs truncate">{category.name}</span>
                        </Button>
                      </Link>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right 2/3 */}
          <div className="lg:col-span-2 space-y-6">
            {/* Open Quests */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-display flex items-center gap-2">
                    <ScrollText className="h-5 w-5" />
                    Open Quests
                  </CardTitle>
                  <CardDescription>Adventurers seeking assistance in your realm</CardDescription>
                </div>
                <Link href="/requests">
                  <Button variant="ghost" size="sm" className="gap-1">
                    View all
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-40 w-full" />
                    ))}
                  </div>
                ) : recentRequests.length > 0 ? (
                  <div className="space-y-4">
                    {recentRequests.map((request) => (
                      <RequestCard key={request.id} request={request} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <ScrollText className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                    <p className="text-muted-foreground">No open quests yet</p>
                    <Link href="/post-request" className="mt-4 inline-block">
                      <Button>Post the first quest</Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Renowned Adventurers */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-display flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Renowned Adventurers
                  </CardTitle>
                  <CardDescription>Highest-rated partners in the realm</CardDescription>
                </div>
                <Link href="/partners">
                  <Button variant="ghost" size="sm" className="gap-1">
                    View all
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {[1, 2, 3, 4].map((i) => (
                      <Skeleton key={i} className="h-64 w-full" />
                    ))}
                  </div>
                ) : topAssistants.length > 0 ? (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {topAssistants.map((assistant) => (
                      <AssistantCard key={assistant.id} assistant={assistant} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                    <p className="text-muted-foreground">No adventurers yet</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Complete quests to earn your renown!
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-0">
      <Skeleton className="h-44 sm:h-56 w-full rounded-none" />
      <div className="container px-4 py-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-48 mt-2" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="space-y-6">
            <Skeleton className="h-48" />
            <Skeleton className="h-64" />
          </div>
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="h-96" />
            <Skeleton className="h-80" />
          </div>
        </div>
      </div>
    </div>
  )
}
