'use client'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Send, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Message, User } from '@/types/database'

interface ChatWindowProps {
  sessionId: string
  currentUserId: string
  participants: { seeker: User; assistant: User }
  className?: string
}

type MessageWithSender = Message & { sender?: User }

export function ChatWindow({
  sessionId,
  currentUserId,
  participants,
  className,
}: ChatWindowProps) {
  const [messages, setMessages] = useState<MessageWithSender[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [newMessage, setNewMessage] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()

  useEffect(() => {
    fetchMessages()
    subscribeToMessages()

    return () => {
      supabase.channel(`messages:${sessionId}`).unsubscribe()
    }
  }, [sessionId])

  useEffect(() => {
    // Scroll to bottom on new messages
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const fetchMessages = async () => {
    setLoading(true)
    
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true })

      if (!error && data) {
        // Add sender info to messages
        const messagesWithSenders = (data as Message[]).map((msg) => ({
          ...msg,
          sender:
            msg.sender_id === participants.seeker.id
              ? participants.seeker
              : participants.assistant,
        }))
        setMessages(messagesWithSenders)
      }
    } catch (error) {
      console.error('Error fetching messages:', error)
    } finally {
      setLoading(false)
    }
  }

  const subscribeToMessages = () => {
    supabase
      .channel(`messages:${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const newMsg = payload.new as Message
          const sender =
            newMsg.sender_id === participants.seeker.id
              ? participants.seeker
              : participants.assistant
          
          setMessages((prev) => {
            // Avoid duplicates
            if (prev.some((m) => m.id === newMsg.id)) return prev
            return [...prev, { ...newMsg, sender }]
          })
        }
      )
      .subscribe()
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!newMessage.trim() || sending) return

    setSending(true)
    const content = newMessage.trim()
    setNewMessage('')

    try {
      const { error } = await (supabase.from('messages') as any).insert({
        session_id: sessionId,
        sender_id: currentUserId,
        content,
      })

      if (error) throw error
    } catch (error) {
      console.error('Error sending message:', error)
      setNewMessage(content) // Restore message on error
    } finally {
      setSending(false)
    }
  }

  const formatTime = (date: string) => {
    return new Date(date).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getInitials = (name: string | null) => {
    return name
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase() || '?'
  }

  return (
    <div className={cn('flex flex-col h-full', className)}>
      {/* Messages Area */}
      <ScrollArea className="flex-1 p-4">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-16 w-64" />
                </div>
              </div>
            ))}
          </div>
        ) : messages.length > 0 ? (
          <div className="space-y-4">
            {messages.map((message, index) => {
              const isOwn = message.sender_id === currentUserId
              const showAvatar =
                index === 0 ||
                messages[index - 1]?.sender_id !== message.sender_id

              return (
                <div
                  key={message.id}
                  className={cn(
                    'flex gap-3',
                    isOwn && 'flex-row-reverse'
                  )}
                >
                  {showAvatar ? (
                    <Avatar className="h-10 w-10 flex-shrink-0">
                      <AvatarImage src={message.sender?.avatar_url || undefined} />
                      <AvatarFallback className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300 text-sm">
                        {getInitials(message.sender?.full_name || null)}
                      </AvatarFallback>
                    </Avatar>
                  ) : (
                    <div className="w-10 flex-shrink-0" />
                  )}
                  <div
                    className={cn(
                      'flex flex-col max-w-[70%]',
                      isOwn && 'items-end'
                    )}
                  >
                    {showAvatar && (
                      <span className="text-xs text-muted-foreground mb-1">
                        {message.sender?.full_name || 'Unknown'} •{' '}
                        {formatTime(message.created_at)}
                      </span>
                    )}
                    <div
                      className={cn(
                        'rounded-2xl px-4 py-2',
                        isOwn
                          ? 'bg-indigo-600 text-white rounded-tr-sm'
                          : 'bg-muted rounded-tl-sm'
                      )}
                    >
                      <p className="text-sm whitespace-pre-wrap break-words">
                        {message.content}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
            <div ref={messagesEndRef} />
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-center">
            <div>
              <p className="text-muted-foreground mb-2">No messages yet</p>
              <p className="text-sm text-muted-foreground">
                Start the conversation!
              </p>
            </div>
          </div>
        )}
      </ScrollArea>

      {/* Message Input */}
      <form
        onSubmit={handleSendMessage}
        className="border-t p-4 flex gap-2"
      >
        <Input
          placeholder="Type a message..."
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          disabled={sending}
          className="flex-1"
        />
        <Button
          type="submit"
          disabled={!newMessage.trim() || sending}
          className="bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
        >
          {sending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </form>
    </div>
  )
}
