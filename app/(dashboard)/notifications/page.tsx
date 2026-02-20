'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useAuthStore } from '@/store/useAuthStore'
import { useNotificationStore } from '@/store/useNotificationStore'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Bell,
  MessageCircle,
  FileText,
  Star,
  Coins,
  Settings,
  CheckCheck,
  Trash2,
  AlertTriangle,
  Headphones,
  Sparkles,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const notificationIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  application: FileText,
  message: MessageCircle,
  session: FileText,
  review: Star,
  credits: Coins,
  system: Settings,
  dispute: AlertTriangle,
  report: AlertTriangle,
  support: Headphones,
  vision_years: Sparkles,
  strike: AlertTriangle,
}

const notificationColors: Record<string, string> = {
  application: 'bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400',
  message: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400',
  session: 'bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-400',
  review: 'bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400',
  credits: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400',
  system: 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400',
  dispute: 'bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400',
  report: 'bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400',
  support: 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400',
  vision_years: 'bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400',
  strike: 'bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400',
}

export default function NotificationsPage() {
  const { user } = useAuthStore()
  const {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotificationStore()

  useEffect(() => {
    if (user) {
      fetchNotifications(user.id)
    }
  }, [user, fetchNotifications])

  const handleMarkAllRead = () => {
    if (user) {
      markAllAsRead(user.id)
    }
  }

  const formatDate = (date: string) => {
    const now = new Date()
    const notifDate = new Date(date)
    const diffMs = now.getTime() - notifDate.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins} minutes ago`
    if (diffHours < 24) return `${diffHours} hours ago`
    if (diffDays < 7) return `${diffDays} days ago`
    return notifDate.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: notifDate.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    })
  }

  return (
    <div className="container px-4 py-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Bell className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
            Notifications
          </h1>
          <p className="text-muted-foreground mt-1">
            Stay updated on your requests and sessions
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" onClick={handleMarkAllRead} className="gap-2">
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-3xl font-bold">{unreadCount}</p>
              <p className="text-sm text-muted-foreground">Unread</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-3xl font-bold">{notifications.length}</p>
              <p className="text-sm text-muted-foreground">Total</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Notifications List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">All Notifications</CardTitle>
          <CardDescription>
            Click on a notification to view details
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
          ) : notifications.length > 0 ? (
            <div className="space-y-2">
              {notifications.map((notification) => {
                const Icon = notificationIcons[notification.type] || Bell
                const colorClass = notificationColors[notification.type] || notificationColors.system

                return (
                  <Link
                    key={notification.id}
                    href={notification.link || '#'}
                    onClick={() => {
                      if (!notification.read) {
                        markAsRead(notification.id)
                      }
                    }}
                  >
                    <div
                      className={cn(
                        'flex items-start gap-4 p-4 rounded-lg transition-colors hover:bg-muted/50',
                        !notification.read && 'bg-indigo-50/50 dark:bg-indigo-900/10'
                      )}
                    >
                      <div className={cn('p-2.5 rounded-full', colorClass)}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={cn(
                              'text-sm',
                              !notification.read && 'font-semibold'
                            )}
                          >
                            {notification.title}
                          </p>
                          {!notification.read && (
                            <Badge className="bg-indigo-600 dark:bg-indigo-500 text-xs">
                              New
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          {notification.content}
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {formatDate(notification.created_at)}
                        </p>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <Bell className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-2">No notifications yet</h3>
              <p className="text-muted-foreground max-w-sm mx-auto">
                When you receive applications, messages, or session updates, they&apos;ll appear here.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
