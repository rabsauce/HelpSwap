'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/store/useAuthStore'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { StarRating } from '@/components/StarRating'
import { LevelBadge } from '@/components/LevelBadge'
import { CreditBalance } from '@/components/CreditBalance'
import { toast } from 'sonner'
import {
  ArrowLeft,
  Star,
  CheckCircle,
  Loader2,
  Clock,
  Gift,
} from 'lucide-react'
import type { SessionWithUsers } from '@/types/database'

export default function RatePage() {
  const params = useParams()
  const router = useRouter()
  const sessionId = params.sessionId as string
  const { user, fetchUser } = useAuthStore()

  const [session, setSession] = useState<SessionWithUsers | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [hasRated, setHasRated] = useState(false)

  const isSeeker = user?.id === session?.seeker_id
  const userToRate = isSeeker ? session?.assistant : session?.seeker

  useEffect(() => {
    fetchSession()
  }, [sessionId, user])

  const fetchSession = async () => {
    if (!user) {
      setLoading(false)
      return
    }

    const supabase = createClient()
    setLoading(true)

    try {
      const { data, error } = await supabase
        .from('sessions')
        .select(`
          *,
          seeker:users!sessions_seeker_id_fkey(*),
          assistant:users!sessions_assistant_id_fkey(*),
          request:requests(*)
        `)
        .eq('id', sessionId)
        .single()

      if (error) throw error
      setSession(data as SessionWithUsers)

      // Check if user has already rated
      const { data: existingReview } = await supabase
        .from('reviews')
        .select('id')
        .eq('session_id', sessionId)
        .eq('reviewer_id', user.id)
        .single()

      setHasRated(!!existingReview)
    } catch (error) {
      console.error('Error fetching session:', error)
      toast.error('Failed to load session')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmitRating = async () => {
    if (!user || !session || !userToRate || rating === 0) {
      toast.error('Please select a rating')
      return
    }

    setSubmitting(true)

    try {
      const supabase = createClient()

      // Create review
      const { error: reviewError } = await (supabase.from('reviews') as any).insert({
        session_id: sessionId,
        reviewer_id: user.id,
        reviewee_id: userToRate.id,
        rating,
        comment: comment || null,
      })

      if (reviewError) throw reviewError

      // Update session rated flags
      const updateField = isSeeker ? 'seeker_rated' : 'assistant_rated'
      const { error: sessionError } = await (supabase.from('sessions') as any)
        .update({ [updateField]: true })
        .eq('id', sessionId)

      if (sessionError) throw sessionError

      // Check if both parties have rated
      const { data: sessionData } = await supabase
        .from('sessions')
        .select('seeker_rated, assistant_rated, seeker_id, assistant_id, actual_minutes, hourly_rate')
        .eq('id', sessionId)
        .single()
      const updatedSession = sessionData as { seeker_rated: boolean; assistant_rated: boolean; seeker_id: string; assistant_id: string; actual_minutes: number; hourly_rate: number } | null

      if (updatedSession?.seeker_rated && updatedSession?.assistant_rated) {
        // Both rated - trigger credit transfer
        const credits = (updatedSession.actual_minutes / 60) * updatedSession.hourly_rate

        const { data: transferResult, error: transferError } = await (supabase as any).rpc('transfer_credits', {
          from_user: updatedSession.seeker_id,
          to_user: updatedSession.assistant_id,
          amount: credits,
          p_session_id: sessionId,
        })

        if (transferError) {
          console.error('Credit transfer error:', transferError)
          toast.error('Rating saved but credit transfer failed. Please contact support.')
        } else if (transferResult) {
          toast.success('Credits transferred successfully!')
        } else {
          toast.error('Credit transfer failed — the seeker may not have enough credits.')
        }
      }

      // Notify the rated user
      await (supabase.from('notifications') as any).insert({
        user_id: userToRate.id,
        type: 'review',
        title: 'New Review',
        content: `${user.full_name || 'Someone'} left you a ${rating}-star review!`,
        link: `/profile/${userToRate.id}`,
      })

      toast.success('Rating submitted successfully!')
      
      // Refresh user data to get updated balance
      fetchUser()
      
      router.push(`/chat/${sessionId}`)
    } catch (error: any) {
      console.error('Error submitting rating:', error)
      toast.error(error.message || 'Failed to submit rating')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <RatingSkeleton />
  }

  if (!session || session.status !== 'completed') {
    return (
      <div className="container px-4 py-12 text-center max-w-md mx-auto">
        <h1 className="text-2xl font-bold mb-2">Cannot Rate</h1>
        <p className="text-muted-foreground mb-4">
          This session is not available for rating or hasn&apos;t been completed yet.
        </p>
        <Link href="/">
          <Button>Go to Dashboard</Button>
        </Link>
      </div>
    )
  }

  if (hasRated) {
    return (
      <div className="container px-4 py-12 text-center max-w-md mx-auto">
        <Card>
          <CardContent className="pt-6">
            <CheckCircle className="h-16 w-16 text-emerald-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">Already Rated</h1>
            <p className="text-muted-foreground mb-6">
              You&apos;ve already submitted your rating for this session.
            </p>
            {session.seeker_rated && session.assistant_rated ? (
              <div className="bg-emerald-50 dark:bg-emerald-900/30 p-4 rounded-lg mb-4">
                <Gift className="h-6 w-6 text-emerald-500 mx-auto mb-2" />
                <p className="text-sm text-emerald-700 dark:text-emerald-300">
                  Both parties have rated! Credits have been transferred.
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground mb-4">
                Waiting for the other party to rate before credits are transferred.
              </p>
            )}
            <Link href={`/chat/${sessionId}`}>
              <Button className="w-full">Back to Session</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const userInitials = userToRate?.full_name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase() || '?'

  const estimatedCredits = (session.actual_minutes / 60) * session.hourly_rate

  return (
    <div className="container px-4 py-6 max-w-md mx-auto">
      <Button
        variant="ghost"
        onClick={() => router.back()}
        className="mb-6 gap-2"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </Button>

      <Card>
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            <Star className="h-6 w-6 text-amber-500" />
            Rate Your {isSeeker ? 'Assistant' : 'Experience'}
          </CardTitle>
          <CardDescription>
            Your feedback helps the community
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* User to Rate */}
          <div className="flex flex-col items-center">
            <Avatar className="h-20 w-20 mb-3">
              <AvatarImage src={userToRate?.avatar_url || undefined} />
              <AvatarFallback className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300 text-xl">
                {userInitials}
              </AvatarFallback>
            </Avatar>
            <h3 className="font-semibold text-lg">
              {userToRate?.full_name || 'User'}
            </h3>
            <LevelBadge level={userToRate?.reputation_level || 1} size="sm" className="mt-1" />
          </div>

          {/* Session Summary */}
          <div className="bg-muted/50 p-4 rounded-lg space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground flex items-center gap-1">
                <Clock className="h-4 w-4" />
                Session Duration
              </span>
              <span className="font-medium">{session.actual_minutes} minutes</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Rate</span>
              <span className="font-medium">{session.hourly_rate}x credits/hour</span>
            </div>
            <div className="flex justify-between border-t pt-2">
              <span className="font-medium">Credits to Transfer</span>
              <CreditBalance amount={estimatedCredits} />
            </div>
          </div>

          {/* Star Rating */}
          <div className="text-center">
            <Label className="mb-4 block">How would you rate this session?</Label>
            <div className="flex justify-center">
              <StarRating
                rating={rating}
                size="lg"
                interactive
                onRatingChange={setRating}
              />
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              {rating === 0 && 'Tap a star to rate'}
              {rating === 1 && 'Poor'}
              {rating === 2 && 'Fair'}
              {rating === 3 && 'Good'}
              {rating === 4 && 'Great'}
              {rating === 5 && 'Excellent!'}
            </p>
          </div>

          {/* Comment */}
          <div className="space-y-2">
            <Label htmlFor="comment">Comment (optional)</Label>
            <Textarea
              id="comment"
              placeholder="Share your experience..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
            />
          </div>

          {/* Info */}
          <div className="bg-amber-50 dark:bg-amber-900/20 p-3 rounded-lg text-sm text-amber-700 dark:text-amber-300">
            <p>
              <strong>Note:</strong> Credits will be transferred once both you and{' '}
              {userToRate?.full_name?.split(' ')[0]} submit ratings.
            </p>
          </div>

          {/* Submit */}
          <Button
            onClick={handleSubmitRating}
            disabled={rating === 0 || submitting}
            className="w-full bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Submitting...
              </>
            ) : (
              'Submit Rating'
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

function RatingSkeleton() {
  return (
    <div className="container px-4 py-6 max-w-md mx-auto">
      <Skeleton className="h-10 w-24 mb-6" />
      <Card>
        <CardContent className="pt-6 space-y-6">
          <div className="flex flex-col items-center">
            <Skeleton className="h-20 w-20 rounded-full mb-3" />
            <Skeleton className="h-6 w-32" />
          </div>
          <Skeleton className="h-24" />
          <Skeleton className="h-12" />
          <Skeleton className="h-24" />
          <Skeleton className="h-10" />
        </CardContent>
      </Card>
    </div>
  )
}
