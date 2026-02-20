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
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { StarRating } from '@/components/StarRating'
import { LevelBadge } from '@/components/LevelBadge'
import { CATEGORIES, REPUTATION_LEVELS } from '@/lib/constants'
import { toast } from 'sonner'
import {
  Clock,
  Calendar,
  ArrowLeft,
  Send,
  CheckCircle,
  XCircle,
  User,
  Loader2,
  MessageCircle,
  Trash2,
} from 'lucide-react'
import type { RequestWithSeeker, Application, User as UserType } from '@/types/database'

type ApplicationWithAssistant = Application & { assistant: UserType }

export default function RequestDetailPage() {
  const params = useParams()
  const router = useRouter()
  const requestId = params.id as string
  const { user } = useAuthStore()

  const [request, setRequest] = useState<RequestWithSeeker | null>(null)
  const [applications, setApplications] = useState<ApplicationWithAssistant[]>([])
  const [loading, setLoading] = useState(true)
  const [applying, setApplying] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [applyDialogOpen, setApplyDialogOpen] = useState(false)
  const [applicationMessage, setApplicationMessage] = useState('')
  const [pitch, setPitch] = useState('')
  const [learningOnJob, setLearningOnJob] = useState(false)
  const [proposedRate, setProposedRate] = useState('1.0')

  const isOwner = user?.id === request?.seeker_id
  const hasApplied = applications.some((a) => a.assistant_id === user?.id)
  const category = CATEGORIES.find((c) => c.id === request?.category)
  const CategoryIcon = category?.icon

  useEffect(() => {
    fetchRequest()
  }, [requestId])

  const fetchRequest = async () => {
    const supabase = createClient()
    setLoading(true)

    try {
      // Fetch request with seeker
      const { data: requestData, error: requestError } = await supabase
        .from('requests')
        .select('*, seeker:users!requests_seeker_id_fkey(*)')
        .eq('id', requestId)
        .single()

      if (requestError) throw requestError
      setRequest(requestData as RequestWithSeeker)

      // Fetch applications only if current user is the owner
      const reqWithSeeker = requestData as RequestWithSeeker
      if (requestData && user && reqWithSeeker.seeker_id === user.id) {
        const { data: applicationsData } = await supabase
          .from('applications')
          .select('*, assistant:users!applications_assistant_id_fkey(*)')
          .eq('request_id', requestId)
          .order('created_at', { ascending: false })

        if (applicationsData) {
          setApplications(applicationsData as ApplicationWithAssistant[])
        }
      }
    } catch (error) {
      console.error('Error fetching request:', error)
      toast.error('Failed to load request')
    } finally {
      setLoading(false)
    }
  }

  const handleApply = async () => {
    if (!user || !request) return

    const rate = parseFloat(proposedRate)
    const maxRate = REPUTATION_LEVELS[user.reputation_level - 1]?.maxRate || 1.0

    if (rate < 1.0 || rate > maxRate) {
      toast.error(`Your rate must be between 1.0 and ${maxRate} based on your level`)
      return
    }

    setApplying(true)

    try {
      const supabase = createClient()

      const { error } = await (supabase.from('applications') as any).insert({
        request_id: request.id,
        assistant_id: user.id,
        proposed_rate: rate,
        message: applicationMessage || null,
        pitch: pitch.trim() || null,
        learning_on_job: learningOnJob,
        status: 'pending',
      })

      if (error) throw error

      toast.success('Application submitted successfully!')
      setApplyDialogOpen(false)
      fetchRequest() // Refresh to show updated state

      // Create notification for seeker
      await (supabase.from('notifications') as any).insert({
        user_id: request.seeker_id,
        type: 'application',
        title: 'New Application',
        content: `${user.full_name || 'Someone'} applied to help with "${request.title}"`,
        link: `/requests/${request.id}`,
      })
    } catch (error: any) {
      console.error('Error applying:', error)
      toast.error(error.message || 'Failed to submit application')
    } finally {
      setApplying(false)
    }
  }

  const handleApplicationAction = async (
    applicationId: string,
    action: 'accepted' | 'rejected'
  ) => {
    const supabase = createClient()

    try {
      if (action === 'accepted') {
        const application = applications.find((a) => a.id === applicationId)
        if (!application || !request) return

        // Update application status
        await (supabase.from('applications') as any).update({ status: 'accepted' }).eq('id', applicationId)

        // Reject other applications
        await (supabase.from('applications') as any).update({ status: 'rejected' }).eq('request_id', request.id).neq('id', applicationId)

        // Update request status
        await (supabase.from('requests') as any).update({ status: 'in_progress' }).eq('id', request.id)

        // Create session
        const { data: session, error: sessionError } = await (supabase.from('sessions') as any)
          .insert({
            request_id: request.id,
            seeker_id: request.seeker_id,
            assistant_id: application.assistant_id,
            hourly_rate: application.proposed_rate,
            status: 'pending',
          })
          .select()
          .single()

        if (sessionError) throw sessionError

        // Notify assistant
        await (supabase.from('notifications') as any).insert({
          user_id: application.assistant_id,
          type: 'session',
          title: 'Application Accepted!',
          content: `Your application for "${request.title}" was accepted!`,
          link: `/chat/${session.id}`,
        })

        toast.success('Application accepted! Session created.')
        router.push(`/chat/${session.id}`)
      } else {
        await (supabase.from('applications') as any).update({ status: 'rejected' }).eq('id', applicationId)

        toast.success('Application rejected')
        fetchRequest()
      }
    } catch (error: any) {
      console.error('Error updating application:', error)
      toast.error(error.message || 'Failed to update application')
    }
  }

  const handleDelete = async () => {
    if (!request) return
    setDeleting(true)
    try {
      const supabase = createClient()
      const { error } = await (supabase.from('requests') as any)
        .update({ status: 'cancelled' })
        .eq('id', request.id)
      if (error) throw error
      toast.success('Quest deleted')
      router.push('/requests')
    } catch (error: any) {
      console.error('Error deleting request:', error)
      toast.error(error.message || 'Failed to delete quest')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return <RequestDetailSkeleton />
  }

  if (!request) {
    return (
      <div className="container px-4 py-12 text-center">
        <h1 className="text-2xl font-bold mb-2">Request not found</h1>
        <p className="text-muted-foreground mb-4">
          This request doesn&apos;t exist or has been removed.
        </p>
        <Link href="/requests">
          <Button>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Requests
          </Button>
        </Link>
      </div>
    )
  }

  const seekerInitials = request.seeker.full_name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase() || '?'

  const statusColors = {
    open: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
    in_progress: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
    completed: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
    cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300',
  }

  return (
    <div className="container px-4 py-6 space-y-6 max-w-4xl">
      {/* Back Button */}
      <Button variant="ghost" onClick={() => router.back()} className="gap-2">
        <ArrowLeft className="h-4 w-4" />
        Back
      </Button>

      {/* Request Details Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Badge
                  variant="secondary"
                  className={statusColors[request.status]}
                >
                  {request.status.replace('_', ' ')}
                </Badge>
                {CategoryIcon && (
                  <Badge variant="outline" className="gap-1">
                    <CategoryIcon className="h-3 w-3" />
                    {category?.name}
                  </Badge>
                )}
              </div>
              <CardTitle className="text-2xl">{request.title}</CardTitle>
            </div>
            {isOwner && request.status === 'open' && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm" disabled={deleting}>
                    {deleting ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Trash2 className="h-4 w-4 mr-2" />
                    )}
                    Delete Quest
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this quest?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will cancel the quest and it will no longer be visible to applicants. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep Quest</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Delete Quest
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            {user && !isOwner && request.status === 'open' && !hasApplied && (
              <Dialog open={applyDialogOpen} onOpenChange={setApplyDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600">
                    <Send className="h-4 w-4 mr-2" />
                    Apply to Help
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Apply to Help</DialogTitle>
                    <DialogDescription>
                      Submit your application to assist with this request
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Your Rate (credits/hour)</Label>
                      <Input
                        type="number"
                        step="0.1"
                        min="1.0"
                        max={REPUTATION_LEVELS[user?.reputation_level ? user.reputation_level - 1 : 0]?.maxRate || 1.0}
                        value={proposedRate}
                        onChange={(e) => setProposedRate(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        Based on your level, you can charge up to{' '}
                        {REPUTATION_LEVELS[user?.reputation_level ? user.reputation_level - 1 : 0]?.maxRate || 1.0}x
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label>Message (optional)</Label>
                      <Textarea
                        placeholder="Introduce yourself and explain why you're a good fit..."
                        value={applicationMessage}
                        onChange={(e) => setApplicationMessage(e.target.value)}
                        rows={3}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Pitch (optional – if not a perfect match)</Label>
                      <Textarea
                        placeholder="I'm not qualified in X but here's why I'd be good..."
                        value={pitch}
                        onChange={(e) => setPitch(e.target.value)}
                        rows={2}
                        maxLength={1000}
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="learning-on-job"
                        checked={learningOnJob}
                        onChange={(e) => setLearningOnJob(e.target.checked)}
                        className="h-4 w-4 rounded border-input accent-indigo-600"
                      />
                      <Label htmlFor="learning-on-job" className="text-sm font-normal cursor-pointer">
                        I can learn on the job
                      </Label>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setApplyDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleApply}
                      disabled={applying}
                      className="bg-indigo-600 hover:bg-indigo-700"
                    >
                      {applying ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Submitting...
                        </>
                      ) : (
                        'Submit Application'
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
            {hasApplied && (
              <Badge variant="secondary" className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300">
                <CheckCircle className="h-3 w-3 mr-1" />
                Applied
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <p className="whitespace-pre-wrap">{request.description}</p>
          </div>

          {request.image_url && (
            <img
              src={request.image_url}
              alt=""
              className="max-h-96 w-full object-cover rounded-lg"
            />
          )}

          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              <span>{request.estimated_hours} hours estimated</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>Posted {new Date(request.created_at).toLocaleDateString()}</span>
            </div>
          </div>

          {/* Seeker Info */}
          <div className="border-t pt-6">
            <h3 className="font-semibold mb-4">Posted by</h3>
            <div className="flex items-center gap-4">
              <Link href={`/profile/${request.seeker.id}`}>
                <Avatar className="h-12 w-12">
                  <AvatarImage src={request.seeker.avatar_url || undefined} />
                  <AvatarFallback className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                    {seekerInitials}
                  </AvatarFallback>
                </Avatar>
              </Link>
              <div>
                <Link
                  href={`/profile/${request.seeker.id}`}
                  className="font-medium hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  {request.seeker.full_name || 'Anonymous'}
                </Link>
                <div className="flex items-center gap-2 mt-1">
                  <LevelBadge level={request.seeker.reputation_level} size="sm" />
                  <StarRating rating={request.seeker.average_rating} size="sm" showValue />
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Applications Section (Owner Only) */}
      {isOwner && (
        <Card>
          <CardHeader>
            <CardTitle>Applications ({applications.length})</CardTitle>
            <CardDescription>
              Review applications from partners who want to help
            </CardDescription>
          </CardHeader>
          <CardContent>
            {applications.length > 0 ? (
              <div className="space-y-4">
                {applications.map((application) => (
                  <div
                    key={application.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border rounded-lg"
                  >
                    <div className="flex items-start gap-4">
                      <Link href={`/profile/${application.assistant.id}`}>
                        <Avatar className="h-12 w-12">
                          <AvatarImage
                            src={application.assistant.avatar_url || undefined}
                          />
                          <AvatarFallback className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                            {application.assistant.full_name
                              ?.split(' ')
                              .map((n) => n[0])
                              .join('') || '?'}
                          </AvatarFallback>
                        </Avatar>
                      </Link>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Link
                            href={`/profile/${application.assistant.id}`}
                            className="font-medium hover:text-indigo-600 dark:hover:text-indigo-400"
                          >
                            {application.assistant.full_name || 'Anonymous'}
                          </Link>
                          <LevelBadge
                            level={application.assistant.reputation_level}
                            size="sm"
                          />
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <StarRating
                            rating={application.assistant.average_rating}
                            size="sm"
                          />
                          <span>({application.assistant.total_hours_worked}h worked)</span>
                        </div>
                        <p className="text-sm mt-2">
                          <strong>Rate:</strong> {application.proposed_rate}x credits/hour
                        </p>
                        {application.message && (
                          <p className="text-sm text-muted-foreground mt-2">
                            &quot;{application.message}&quot;
                          </p>
                        )}
                        {application.pitch && (
                          <p className="text-sm text-amber-700 dark:text-amber-400 mt-2">
                            Pitch: &quot;{application.pitch}&quot;
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {application.status === 'pending' && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              handleApplicationAction(application.id, 'rejected')
                            }
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700"
                            onClick={() =>
                              handleApplicationAction(application.id, 'accepted')
                            }
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Accept
                          </Button>
                        </>
                      )}
                      {application.status === 'accepted' && (
                        <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Accepted
                        </Badge>
                      )}
                      {application.status === 'rejected' && (
                        <Badge variant="secondary">
                          <XCircle className="h-3 w-3 mr-1" />
                          Rejected
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold text-lg mb-2">No applications yet</h3>
                <p className="text-muted-foreground">
                  Assistants will appear here when they apply to help
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function RequestDetailSkeleton() {
  return (
    <div className="container px-4 py-6 space-y-6 max-w-4xl">
      <Skeleton className="h-10 w-24" />
      <Card>
        <CardHeader>
          <div className="flex justify-between">
            <div className="space-y-2">
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-8 w-96" />
            </div>
            <Skeleton className="h-10 w-32" />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-16 w-full" />
        </CardContent>
      </Card>
    </div>
  )
}
