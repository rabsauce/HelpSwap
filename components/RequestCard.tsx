'use client'

import Link from 'next/link'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'
import { Clock, User, ArrowRight } from 'lucide-react'
import { CATEGORIES } from '@/lib/constants'
import { cn } from '@/lib/utils'
import type { RequestWithSeeker } from '@/types/database'

interface RequestCardProps {
  request: RequestWithSeeker
  className?: string
  showApplyButton?: boolean
  onApply?: () => void
}

export function RequestCard({
  request,
  className,
  showApplyButton = false,
  onApply,
}: RequestCardProps) {
  const router = useRouter()
  const category = CATEGORIES.find((c) => c.id === request.category)
  const CategoryIcon = category?.icon

  const statusColors = {
    open: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
    in_progress: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
    completed: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
    cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300',
  }

  const initials = request.seeker.full_name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase() || '?'

  const timeAgo = getTimeAgo(new Date(request.created_at))

  return (
    <Card className={cn('hover:shadow-lg transition-shadow', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={request.seeker.avatar_url || undefined} />
              <AvatarFallback className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium text-sm">
                {request.seeker.full_name || 'Anonymous'}
              </p>
              <p className="text-xs text-muted-foreground">{timeAgo}</p>
            </div>
          </div>
          <Badge
            variant="secondary"
            className={cn('capitalize', statusColors[request.status])}
          >
            {request.status.replace('_', ' ')}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pb-3">
        <Link href={`/requests/${request.id}`} className="group">
          <h3 className="font-semibold text-lg mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2">
            {request.title}
          </h3>
        </Link>
        <p className="text-muted-foreground text-sm line-clamp-2 mb-3">
          {request.description}
        </p>
        {request.image_url && (
          <img
            src={request.image_url}
            alt=""
            className="h-40 w-full object-cover rounded-lg mb-3"
          />
        )}
        <div className="flex flex-wrap gap-2">
          {CategoryIcon && (
            <Badge variant="outline" className="gap-1">
              <CategoryIcon className="h-3 w-3" />
              {category?.name}
            </Badge>
          )}
          <Badge variant="outline" className="gap-1">
            <Clock className="h-3 w-3" />
            {request.estimated_hours} {request.estimated_hours === 1 ? 'hour' : 'hours'}
          </Badge>
        </div>
      </CardContent>
      <CardFooter className="pt-3 border-t">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <User className="h-4 w-4" />
            <span>Posted by {request.seeker.full_name?.split(' ')[0] || 'User'}</span>
          </div>
          {showApplyButton && request.status === 'open' && (
            <Button
              size="sm"
              onClick={onApply ?? (() => router.push(`/requests/${request.id}`))}
              className="bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              Apply
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          )}
          {!showApplyButton && (
            <Link href={`/requests/${request.id}`}>
              <Button variant="ghost" size="sm">
                View details
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
          )}
        </div>
      </CardFooter>
    </Card>
  )
}

function getTimeAgo(date: Date): string {
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (diffInSeconds < 60) return 'Just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`
  return date.toLocaleDateString()
}
