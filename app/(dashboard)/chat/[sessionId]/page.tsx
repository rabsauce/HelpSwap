'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/store/useAuthStore'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ChatWindow } from '@/components/ChatWindow'
import { SessionTimer } from '@/components/SessionTimer'
import { LevelBadge } from '@/components/LevelBadge'
import { CreditBalance } from '@/components/CreditBalance'
import { toast } from 'sonner'
import {
  ArrowLeft,
  FileText,
  Clock,
  AlertTriangle,
  CheckCircle,
  Loader2,
} from 'lucide-react'
import type { SessionWithUsers } from '@/types/database'

export default function ChatPage() {
  const params = useParams()
  const router = useRouter()
  const sessionId = params.sessionId as string
  const { user } = useAuthStore()

  const [session, setSession] = useState<SessionWithUsers | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [endDialogOpen, setEndDialogOpen] = useState(false)

  const isSeeker = user?.id === session?.seeker_id
  const isAssistant = user?.id === session?.assistant_id
  const otherUser = isSeeker ? session?.assistant : session?.seeker

  useEffect(() => {
    fetchSession()
    subscribeToSession()

    return () => {
      const supabase = createClient()
      supabase.channel(`session:${sessionId}`).unsubscribe()
    }
  }, [sessionId])

  const fetchSession = async () => {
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
    } catch (error) {
      console.error('Error fetching session:', error)
      toast.error('Failed to load session')
    } finally {
      setLoading(false)
    }
  }

  const subscribeToSession = () => {
    const supabase = createClient()
    
    supabase
      .channel(`session:${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'sessions',
          filter: `id=eq.${sessionId}`,
        },
        (payload) => {
          setSession((prev) => prev ? { ...prev, ...payload.new } : null)
        }
      )
      .subscribe()
  }

  const handleStartTimer = async () => {
    if (!session) return
    setActionLoading(true)

    try {
      const supabase = createClient()
      
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase.from('sessions') as any)
        .update({ status: 'active', started_at: new Date().toISOString() })
        .eq('id', sessionId)

      if (error) throw error
      toast.success('Session timer started!')
    } catch (error: any) {
      toast.error(error.message || 'Failed to start timer')
    } finally {
      setActionLoading(false)
    }
  }

  const handlePauseTimer = async () => {
    if (!session) return
    setActionLoading(true)

    try {
      const supabase = createClient()
      
      // Calculate elapsed time
      const startTime = new Date(session.started_at!).getTime()
      const now = Date.now()
      const elapsedMinutes = Math.floor((now - startTime) / 60000)
      const newTotalMinutes = session.actual_minutes + elapsedMinutes

      const { error } = await (supabase.from('sessions') as any)
        .update({
          status: 'pending',
          started_at: null,
          actual_minutes: newTotalMinutes,
        })
        .eq('id', sessionId)

      if (error) throw error
      toast.success('Timer paused')
    } catch (error: any) {
      toast.error(error.message || 'Failed to pause timer')
    } finally {
      setActionLoading(false)
    }
  }

  const handleEndSession = async () => {
    if (!session) return
    setActionLoading(true)

    try {
      const supabase = createClient()
      
      // Calculate final elapsed time if timer is active
      let totalMinutes = session.actual_minutes
      if (session.status === 'active' && session.started_at) {
        const startTime = new Date(session.started_at).getTime()
        const now = Date.now()
        const elapsedMinutes = Math.floor((now - startTime) / 60000)
        totalMinutes += elapsedMinutes
      }

      const { error } = await (supabase.from('sessions') as any)
        .update({
          status: 'completed',
          ended_at: new Date().toISOString(),
          actual_minutes: totalMinutes,
        })
        .eq('id', sessionId)

      if (error) throw error

      // Update request status
      await (supabase.from('requests') as any)
        .update({ status: 'completed' })
        .eq('id', session.request_id)

      // Create notifications for both users
      const notifications = [
        {
          user_id: session.seeker_id,
          type: 'session' as const,
          title: 'Session Completed',
          content: 'Your session has ended. Please rate your assistant!',
          link: `/chat/${sessionId}`,
        },
        {
          user_id: session.assistant_id,
          type: 'session' as const,
          title: 'Session Completed',
          content: 'The session has ended. Please rate the seeker!',
          link: `/chat/${sessionId}`,
        },
      ]
      await (supabase.from('notifications') as any).insert(notifications)

      toast.success('Session ended! Please leave a rating.')
      setEndDialogOpen(false)
    } catch (error: any) {
      toast.error(error.message || 'Failed to end session')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return <ChatPageSkeleton />
  }

  if (!session) {
    return (
      <div className="container px-4 py-12 text-center">
        <h1 className="text-2xl font-bold mb-2">Session not found</h1>
        <p className="text-muted-foreground mb-4">
          This session doesn&apos;t exist or you don&apos;t have access.
        </p>
        <Link href="/">
          <Button>Go to Dashboard</Button>
        </Link>
      </div>
    )
  }

  const estimatedCredits = (session.actual_minutes / 60) * session.hourly_rate
  const otherUserInitials = otherUser?.full_name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase() || '?'

  const statusColors = {
    pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
    active: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
    completed: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
    disputed: 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300',
    cancelled: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  }

  return (
    <div className="container px-4 py-6">
      <div className="grid lg:grid-cols-3 gap-6 h-[calc(100vh-200px)] min-h-[600px]">
        {/* Sidebar */}
        <div className="space-y-4 lg:order-last">
          {/* Session Info */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Session</CardTitle>
                <Badge className={statusColors[session.status]}>
                  {session.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Other User */}
              <div className="flex items-center gap-3">
                <Link href={`/profile/${otherUser?.id}`}>
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={otherUser?.avatar_url || undefined} />
                    <AvatarFallback className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                      {otherUserInitials}
                    </AvatarFallback>
                  </Avatar>
                </Link>
                <div>
                  <Link
                    href={`/profile/${otherUser?.id}`}
                    className="font-medium hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    {otherUser?.full_name || 'User'}
                  </Link>
                  <div className="flex items-center gap-2">
                    <LevelBadge level={otherUser?.reputation_level || 1} size="sm" />
                    <span className="text-xs text-muted-foreground">
                      {isSeeker ? 'Assistant' : 'Seeker'}
                    </span>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Request Link */}
              <Link href={`/requests/${session.request_id}`}>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                  <FileText className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium line-clamp-2">
                      {session.request?.title || 'View Request'}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Click to view details
                    </p>
                  </div>
                </div>
              </Link>

              <Separator />

              {/* Session Stats */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Rate</span>
                  <span className="font-medium">{session.hourly_rate}x credits/hour</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Time Logged</span>
                  <span className="font-medium">{session.actual_minutes} minutes</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Estimated Cost</span>
                  <CreditBalance amount={estimatedCredits} size="sm" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Timer Card (only for active/pending sessions) */}
          {session.status !== 'completed' && session.status !== 'cancelled' && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Session Timer
                </CardTitle>
                <CardDescription>
                  Track time spent on this session
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SessionTimer
                  isActive={session.status === 'active'}
                  startTime={session.started_at ? new Date(session.started_at) : null}
                  totalMinutes={session.actual_minutes}
                  onStart={handleStartTimer}
                  onPause={handlePauseTimer}
                  onEnd={() => setEndDialogOpen(true)}
                  disabled={actionLoading}
                />
              </CardContent>
            </Card>
          )}

          {/* Completed Session Card */}
          {session.status === 'completed' && (
            <Card className="border-emerald-200 dark:border-emerald-800">
              <CardContent className="pt-6 text-center">
                <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto mb-3" />
                <h3 className="font-semibold text-lg mb-2">Session Completed</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Total time: {session.actual_minutes} minutes
                  <br />
                  Credits: {estimatedCredits.toFixed(1)}
                </p>
                {(!session.seeker_rated || !session.assistant_rated) && (
                  <Link href={`/chat/${sessionId}/rate`}>
                    <Button className="w-full bg-indigo-600 hover:bg-indigo-700">
                      Leave a Rating
                    </Button>
                  </Link>
                )}
                {session.seeker_rated && session.assistant_rated && (
                  <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Both parties rated
                  </Badge>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Chat Area */}
        <Card className="lg:col-span-2 flex flex-col">
          <CardHeader className="pb-3 border-b">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.back()}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <CardTitle>Chat with {otherUser?.full_name?.split(' ')[0]}</CardTitle>
                <CardDescription>
                  {session.status === 'active' ? (
                    <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                      Session in progress
                    </span>
                  ) : session.status === 'completed' ? (
                    'Session completed'
                  ) : (
                    'Session not started'
                  )}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <ChatWindow
            sessionId={sessionId}
            currentUserId={user!.id}
            participants={{
              seeker: session.seeker,
              assistant: session.assistant,
            }}
            className="flex-1"
          />
        </Card>
      </div>

      {/* End Session Confirmation Dialog */}
      <Dialog open={endDialogOpen} onOpenChange={setEndDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              End Session?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to end this session? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="bg-muted/50 p-4 rounded-lg space-y-2">
              <div className="flex justify-between text-sm">
                <span>Total time logged</span>
                <span className="font-medium">{session?.actual_minutes} minutes</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Credits to transfer</span>
                <span className="font-medium">{estimatedCredits.toFixed(1)} credits</span>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-4">
              Both you and your partner will need to leave ratings before credits are transferred.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEndDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleEndSession}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Ending...
                </>
              ) : (
                'End Session'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ChatPageSkeleton() {
  return (
    <div className="container px-4 py-6">
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="space-y-4 lg:order-last">
          <Skeleton className="h-64" />
          <Skeleton className="h-48" />
        </div>
        <div className="lg:col-span-2">
          <Skeleton className="h-[600px]" />
        </div>
      </div>
    </div>
  )
}
