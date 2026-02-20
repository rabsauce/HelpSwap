'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/store/useAuthStore'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { StarRating } from '@/components/StarRating'
import { LevelBadge } from '@/components/LevelBadge'
import { CreditBalance } from '@/components/CreditBalance'
import { RequestCard } from '@/components/RequestCard'
import {
  REPUTATION_LEVELS,
  getLevelProgress,
  getNextLevel,
} from '@/lib/constants'
import {
  Calendar,
  Clock,
  MapPin,
  Star,
  MessageCircle,
  Settings,
  Award,
  TrendingUp,
  Coins,
} from 'lucide-react'
import Link from 'next/link'
import type { User, Request, Review, ReviewWithUsers, RequestWithSeeker } from '@/types/database'

export default function ProfilePage() {
  const params = useParams()
  const userId = params.id as string
  const { user: currentUser } = useAuthStore()
  const isOwnProfile = currentUser?.id === userId

  const [profile, setProfile] = useState<User | null>(null)
  const [reviews, setReviews] = useState<ReviewWithUsers[]>([])
  const [requests, setRequests] = useState<RequestWithSeeker[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchProfile()
  }, [userId])

  const fetchProfile = async () => {
    const supabase = createClient()
    setLoading(true)

    try {
      // Fetch user profile
      const { data: profileData } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single()

      if (profileData) {
        setProfile(profileData)
      }

      // Fetch reviews for this user
      const { data: reviewsData } = await supabase
        .from('reviews')
        .select('*, reviewer:users!reviews_reviewer_id_fkey(*), reviewee:users!reviews_reviewee_id_fkey(*)')
        .eq('reviewee_id', userId)
        .order('created_at', { ascending: false })
        .limit(10)

      if (reviewsData) {
        setReviews(reviewsData as ReviewWithUsers[])
      }

      // Fetch user's requests
      const { data: requestsData } = await supabase
        .from('requests')
        .select('*, seeker:users!requests_seeker_id_fkey(*)')
        .eq('seeker_id', userId)
        .order('created_at', { ascending: false })
        .limit(5)

      if (requestsData) {
        setRequests(requestsData as RequestWithSeeker[])
      }
    } catch (error) {
      console.error('Error fetching profile:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <ProfileSkeleton />
  }

  if (!profile) {
    return (
      <div className="container px-4 py-12 text-center">
        <h1 className="text-2xl font-bold mb-2">User not found</h1>
        <p className="text-muted-foreground">This profile doesn&apos;t exist or has been removed.</p>
      </div>
    )
  }

  const initials = profile.full_name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase() || '?'

  const levelProgress = getLevelProgress(
    profile.total_hours_worked,
    profile.average_rating,
    profile.reputation_level
  )
  const nextLevel = getNextLevel(profile.reputation_level)
  const currentLevelData = REPUTATION_LEVELS[profile.reputation_level - 1]

  return (
    <div className="container px-4 py-6 space-y-6">
      {/* Profile Header */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-6">
            {/* Avatar and basic info */}
            <div className="flex flex-col items-center md:items-start gap-4">
              <Avatar className="h-32 w-32 ring-4 ring-offset-4 ring-indigo-100 dark:ring-indigo-900">
                <AvatarImage src={profile.avatar_url || undefined} />
                <AvatarFallback className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300 text-3xl">
                  {initials}
                </AvatarFallback>
              </Avatar>
              {isOwnProfile && (
                <Link href="/settings">
                  <Button variant="outline" size="sm" className="gap-2">
                    <Settings className="h-4 w-4" />
                    Edit Profile
                  </Button>
                </Link>
              )}
            </div>

            {/* Profile details */}
            <div className="flex-1 text-center md:text-left">
              <div className="flex flex-col md:flex-row md:items-center gap-2 mb-2">
                <h1 className="text-2xl sm:text-3xl font-bold">
                  {profile.full_name || 'Anonymous User'}
                </h1>
                <LevelBadge level={profile.reputation_level} />
              </div>

              <div className="flex flex-wrap justify-center md:justify-start gap-4 text-sm text-muted-foreground mb-4">
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  <span>Joined {new Date(profile.created_at).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  <span>{profile.total_hours_worked} hours worked</span>
                </div>
                <div className="flex items-center gap-1">
                  <Coins className="h-4 w-4 text-amber-500" />
                  <span>{profile.current_rate}x rate</span>
                </div>
              </div>

              <div className="flex items-center justify-center md:justify-start gap-2 mb-4">
                <StarRating rating={profile.average_rating} size="md" showValue />
                <span className="text-sm text-muted-foreground">
                  ({reviews.length} reviews)
                </span>
              </div>

              {profile.bio && (
                <p className="text-muted-foreground mb-4 max-w-2xl">{profile.bio}</p>
              )}

              {/* Skills */}
              {profile.skills.length > 0 && (
                <div className="flex flex-wrap justify-center md:justify-start gap-2">
                  {profile.skills.map((skill) => (
                    <Badge key={skill} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>
              )}

              {!isOwnProfile && (
                <div className="flex gap-2 mt-4 justify-center md:justify-start">
                  <Link href={`/requests?category=all`}>
                    <Button className="gap-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600">
                      <MessageCircle className="h-4 w-4" />
                      Browse Their Quests
                    </Button>
                  </Link>
                </div>
              )}
            </div>

            {/* Stats sidebar */}
            <div className="flex flex-row md:flex-col gap-4 justify-center">
              <div className="text-center p-4 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg">
                <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                  {profile.total_hours_worked}
                </p>
                <p className="text-xs text-muted-foreground">Hours Worked</p>
              </div>
              <div className="text-center p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg">
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {profile.average_rating.toFixed(1)}
                </p>
                <p className="text-xs text-muted-foreground">Avg Rating</p>
              </div>
              <div className="text-center p-4 bg-amber-50 dark:bg-amber-900/30 rounded-lg">
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {reviews.length}
                </p>
                <p className="text-xs text-muted-foreground">Reviews</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Level Progress Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            Reputation Level Progress
          </CardTitle>
          <CardDescription>
            {nextLevel
              ? `Progress towards Level ${nextLevel.level} (${nextLevel.name})`
              : `${profile.full_name?.split(' ')[0] || 'User'} has reached the highest level!`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Current level info */}
          <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <LevelBadge level={profile.reputation_level} size="lg" />
              </div>
              <p className="text-sm text-muted-foreground">
                {currentLevelData.description}
              </p>
              <p className="text-sm mt-1">
                Can charge up to <strong>{currentLevelData.maxRate}x</strong> credits per hour
              </p>
            </div>
          </div>

          {/* Progress to next level */}
          {nextLevel && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    Hours Worked
                  </span>
                  <span className="font-medium">
                    {profile.total_hours_worked} / {nextLevel.minHours}h
                  </span>
                </div>
                <Progress value={levelProgress.hoursProgress} className="h-3" />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="flex items-center gap-1">
                    <Star className="h-4 w-4" />
                    Average Rating
                  </span>
                  <span className="font-medium">
                    {profile.average_rating.toFixed(1)} / {nextLevel.minRating}
                  </span>
                </div>
                <Progress value={levelProgress.ratingProgress} className="h-3" />
              </div>
              <p className="text-sm text-muted-foreground">
                Reach Level {nextLevel.level} to unlock {nextLevel.maxRate}x credit rate!
              </p>
            </div>
          )}

          {/* Level benefits table */}
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-2 text-left">Level</th>
                  <th className="px-4 py-2 text-left">Max Rate</th>
                  <th className="px-4 py-2 text-left hidden sm:table-cell">Requirements</th>
                </tr>
              </thead>
              <tbody>
                {REPUTATION_LEVELS.map((level) => (
                  <tr
                    key={level.level}
                    className={
                      level.level === profile.reputation_level
                        ? 'bg-indigo-50 dark:bg-indigo-900/30'
                        : ''
                    }
                  >
                    <td className="px-4 py-2 border-t">
                      <LevelBadge level={level.level} size="sm" />
                    </td>
                    <td className="px-4 py-2 border-t font-medium">
                      {level.maxRate}x
                    </td>
                    <td className="px-4 py-2 border-t text-muted-foreground hidden sm:table-cell">
                      {level.minHours}h & {level.minRating}+ rating
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Tabs for Reviews and Requests */}
      <Tabs defaultValue="reviews" className="space-y-4">
        <TabsList>
          <TabsTrigger value="reviews" className="gap-2">
            <Star className="h-4 w-4" />
            Reviews ({reviews.length})
          </TabsTrigger>
          <TabsTrigger value="requests" className="gap-2">
            <TrendingUp className="h-4 w-4" />
            Requests ({requests.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="reviews" className="space-y-4">
          {reviews.length > 0 ? (
            reviews.map((review) => (
              <Card key={review.id}>
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={review.reviewer.avatar_url || undefined} />
                      <AvatarFallback className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                        {review.reviewer.full_name
                          ?.split(' ')
                          .map((n) => n[0])
                          .join('') || '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium">
                          {review.reviewer.full_name || 'Anonymous'}
                        </span>
                        <StarRating rating={review.rating} size="sm" />
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {new Date(review.created_at).toLocaleDateString()}
                      </p>
                      {review.comment && <p className="text-sm">{review.comment}</p>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <Star className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold text-lg mb-2">No reviews yet</h3>
                <p className="text-muted-foreground">
                  {isOwnProfile
                    ? 'Complete sessions to receive reviews from other users.'
                    : 'This user hasn\'t received any reviews yet.'}
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="requests" className="space-y-4">
          {requests.length > 0 ? (
            requests.map((request) => (
              <RequestCard key={request.id} request={request} />
            ))
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <TrendingUp className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold text-lg mb-2">No requests yet</h3>
                <p className="text-muted-foreground">
                  {isOwnProfile
                    ? 'Post a request to get help from the community!'
                    : 'This user hasn\'t posted any requests yet.'}
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

function ProfileSkeleton() {
  return (
    <div className="container px-4 py-6 space-y-6">
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-6">
            <Skeleton className="h-32 w-32 rounded-full" />
            <div className="flex-1 space-y-4">
              <Skeleton className="h-8 w-64" />
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-full max-w-md" />
              <div className="flex gap-2">
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-6 w-20" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      <Skeleton className="h-64" />
      <Skeleton className="h-96" />
    </div>
  )
}
