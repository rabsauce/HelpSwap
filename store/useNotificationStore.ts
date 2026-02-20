'use client'

import { create } from 'zustand'
import { createClient } from '@/lib/supabase/client'
import type { Notification } from '@/types/database'

interface NotificationState {
  notifications: Notification[]
  unreadCount: number
  loading: boolean
  fetchNotifications: (userId: string) => Promise<void>
  markAsRead: (notificationId: string) => Promise<void>
  markAllAsRead: (userId: string) => Promise<void>
  addNotification: (notification: Notification) => void
  subscribeToNotifications: (userId: string) => () => void
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  loading: false,

  fetchNotifications: async (userId: string) => {
    const supabase = createClient()
    set({ loading: true })
    
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50)
      
      if (!error && data) {
        const notifications = data as Notification[]
        const unreadCount = notifications.filter(n => !n.read).length
        set({ notifications, unreadCount, loading: false })
      } else {
        set({ loading: false })
      }
    } catch (error) {
      console.error('Error fetching notifications:', error)
      set({ loading: false })
    }
  },

  markAsRead: async (notificationId: string) => {
    const supabase = createClient()
    
    const { error } = await (supabase.from('notifications') as any)
      .update({ read: true })
      .eq('id', notificationId)
    
    if (!error) {
      set((state) => ({
        notifications: state.notifications.map(n =>
          n.id === notificationId ? { ...n, read: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }))
    }
  },

  markAllAsRead: async (userId: string) => {
    const supabase = createClient()
    
    const { error } = await (supabase.from('notifications') as any)
      .update({ read: true })
      .eq('user_id', userId)
      .eq('read', false)
    
    if (!error) {
      set((state) => ({
        notifications: state.notifications.map(n => ({ ...n, read: true })),
        unreadCount: 0,
      }))
    }
  },

  addNotification: (notification) => {
    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadCount: notification.read ? state.unreadCount : state.unreadCount + 1,
    }))
  },

  subscribeToNotifications: (userId: string) => {
    const supabase = createClient()
    
    const channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          get().addNotification(payload.new as Notification)
        }
      )
      .subscribe()
    
    return () => {
      supabase.removeChannel(channel)
    }
  },
}))
