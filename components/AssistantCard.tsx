'use client'

import Link from 'next/link'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { StarRating } from './StarRating'
import { LevelBadge } from './LevelBadge'
import { Clock, MessageCircle, Coins } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { User } from '@/types/database'

interface AssistantCardProps {
  assistant: User
  className?: string
  onMessage?: () => void
}

export function AssistantCard({
  assistant,
  className,
  onMessage,
}: AssistantCardProps) {
  const initials = assistant.full_name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase() || '?'

  return (
    <Card className={cn('hover:shadow-lg transition-shadow', className)}>
      <CardContent className="pt-6">
        <div className="flex flex-col items-center text-center">
          <Link href={`/profile/${assistant.id}`}>
            <Avatar className="h-20 w-20 mb-3 ring-2 ring-offset-2 ring-indigo-100 dark:ring-indigo-900">
              <AvatarImage src={assistant.avatar_url || undefined} />
              <AvatarFallback className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300 text-xl">
                {initials}
              </AvatarFallback>
            </Avatar>
          </Link>
          
          <Link href={`/profile/${assistant.id}`} className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
            <h3 className="font-semibold text-lg">
              {assistant.full_name || 'Anonymous'}
            </h3>
          </Link>
          
          <div className="mt-2">
            <LevelBadge level={assistant.reputation_level} size="sm" />
          </div>
          
          <div className="flex items-center gap-1 mt-2">
            <StarRating rating={assistant.average_rating} size="sm" />
            <span className="text-sm text-muted-foreground">
              ({assistant.average_rating.toFixed(1)})
            </span>
          </div>
          
          <p className="text-sm text-muted-foreground mt-3 line-clamp-2">
            {assistant.bio || 'No bio yet'}
          </p>
          
          <div className="flex flex-wrap justify-center gap-1 mt-3">
            {assistant.skills.slice(0, 3).map((skill) => (
              <Badge key={skill} variant="secondary" className="text-xs">
                {skill}
              </Badge>
            ))}
            {assistant.skills.length > 3 && (
              <Badge variant="secondary" className="text-xs">
                +{assistant.skills.length - 3}
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-4 mt-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              <span>{assistant.total_hours_worked}h worked</span>
            </div>
            <div className="flex items-center gap-1">
              <Coins className="h-4 w-4 text-amber-500" />
              <span>{assistant.current_rate}x rate</span>
            </div>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex gap-2 pt-4 border-t">
        <Link href={`/profile/${assistant.id}`} className="flex-1">
          <Button variant="outline" className="w-full">
            View Profile
          </Button>
        </Link>
        {onMessage && (
          <Button
            onClick={onMessage}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
          >
            <MessageCircle className="h-4 w-4 mr-1" />
            Message
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
