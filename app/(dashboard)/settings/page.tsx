'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/useAuthStore'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ThemeToggle } from '@/components/ThemeToggle'
import { LevelBadge } from '@/components/LevelBadge'
import { CATEGORIES, REPUTATION_LEVELS } from '@/lib/constants'
import { toast } from 'sonner'
import {
  Settings,
  User,
  Palette,
  Shield,
  CreditCard,
  Bell,
  Loader2,
  X,
  Plus,
  LogOut,
  AlertTriangle,
  Headphones,
} from 'lucide-react'

export default function SettingsPage() {
  const router = useRouter()
  const { user, updateProfile, signOut } = useAuthStore()
  
  const [loading, setLoading] = useState(false)
  const [fullName, setFullName] = useState(user?.full_name || '')
  const [bio, setBio] = useState(user?.bio || '')
  const [skills, setSkills] = useState<string[]>(user?.skills || [])
  const [newSkill, setNewSkill] = useState('')
  const [currentRate, setCurrentRate] = useState(user?.current_rate?.toString() || '1.0')
  const [supportSubject, setSupportSubject] = useState('')
  const [supportMessage, setSupportMessage] = useState('')
  const [supportLoading, setSupportLoading] = useState(false)
  const [supportSent, setSupportSent] = useState(false)

  // Re-sync form state when user loads from auth store
  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '')
      setBio(user.bio || '')
      setSkills(user.skills || [])
      setCurrentRate(user.current_rate?.toString() || '1.0')
    }
  }, [user])

  const maxRate = REPUTATION_LEVELS[user?.reputation_level ? user.reputation_level - 1 : 0]?.maxRate || 1.0

  const handleSaveProfile = async () => {
    if (!user) return
    setLoading(true)

    try {
      const rate = parseFloat(currentRate)
      if (rate < 1.0 || rate > maxRate) {
        toast.error(`Rate must be between 1.0 and ${maxRate}`)
        setLoading(false)
        return
      }

      await updateProfile({
        full_name: fullName,
        bio,
        skills,
        current_rate: rate,
      })

      toast.success('Profile updated successfully!')
    } catch (error: any) {
      toast.error(error.message || 'Failed to update profile')
    } finally {
      setLoading(false)
    }
  }

  const addSkill = () => {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()])
      setNewSkill('')
    }
  }

  const removeSkill = (skillToRemove: string) => {
    setSkills(skills.filter((s) => s !== skillToRemove))
  }

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !supportSubject.trim() || !supportMessage.trim()) return
    setSupportLoading(true)
    try {
      const supabase = createClient()
      const { error } = await (supabase.from('support_tickets') as any).insert({
        user_id: user.id,
        subject: supportSubject.trim(),
        message: supportMessage.trim(),
        status: 'open',
      })
      if (error) throw error
      setSupportSent(true)
      setSupportSubject('')
      setSupportMessage('')
      toast.success('Support ticket submitted. We\'ll get back to you soon.')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit ticket')
    } finally {
      setSupportLoading(false)
    }
  }

  const handleSignOut = async () => {
    await signOut()
    router.push('/login')
  }

  const initials = user?.full_name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase() || '?'

  return (
    <div className="container px-4 py-6 max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <Settings className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
          Settings
        </h1>
        <p className="text-muted-foreground mt-1">
          Manage your profile and preferences
        </p>
      </div>

      {/* Profile Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Profile Information
          </CardTitle>
          <CardDescription>
            Update your personal information and public profile
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Avatar */}
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={user?.avatar_url || undefined} />
              <AvatarFallback className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300 text-xl">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{user?.email}</p>
              <div className="flex items-center gap-2 mt-1">
                <LevelBadge level={user?.reputation_level || 1} size="sm" />
              </div>
            </div>
          </div>

          <Separator />

          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="fullName">Full Name</Label>
            <Input
              id="fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
            />
          </div>

          {/* Bio */}
          <div className="space-y-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell others about yourself..."
              rows={4}
            />
            <p className="text-xs text-muted-foreground">
              {bio.length}/500 characters
            </p>
          </div>

          {/* Skills */}
          <div className="space-y-2">
            <Label>Skills</Label>
            <div className="flex gap-2">
              <Input
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                placeholder="Add a skill"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addSkill()
                  }
                }}
              />
              <Button type="button" onClick={addSkill} variant="outline">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {skills.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {skills.map((skill) => (
                  <Badge key={skill} variant="secondary" className="gap-1">
                    {skill}
                    <button
                      type="button"
                      onClick={() => removeSkill(skill)}
                      className="ml-1 hover:text-red-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Hourly Rate */}
          <div className="space-y-2">
            <Label htmlFor="rate">Hourly Rate (credits/hour)</Label>
            <Input
              id="rate"
              type="number"
              step="0.1"
              min="1.0"
              max={maxRate}
              value={currentRate}
              onChange={(e) => setCurrentRate(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Based on your level, you can charge between 1.0 and {maxRate}x credits per hour.
              Reach higher levels to unlock better rates!
            </p>
          </div>

          <Button
            onClick={handleSaveProfile}
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Appearance
          </CardTitle>
          <CardDescription>
            Customize theme (light, dark, or system)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Theme</p>
              <p className="text-sm text-muted-foreground">
                Choose between light, dark, or system theme
              </p>
            </div>
            <ThemeToggle />
          </div>
        </CardContent>
      </Card>

      {/* Support */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Headphones className="h-5 w-5" />
            Customer Support
          </CardTitle>
          <CardDescription>
            Open a ticket for disputes, reports, or general help. Our team will review and respond.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {supportSent ? (
            <p className="text-sm text-muted-foreground">Your ticket was submitted. You can submit another below if needed.</p>
          ) : null}
          <form onSubmit={handleSupportSubmit} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label htmlFor="support-subject">Subject</Label>
              <Input
                id="support-subject"
                value={supportSubject}
                onChange={(e) => setSupportSubject(e.target.value)}
                placeholder="Brief summary of your issue"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="support-message">Message</Label>
              <Textarea
                id="support-message"
                value={supportMessage}
                onChange={(e) => setSupportMessage(e.target.value)}
                placeholder="Describe your issue or question..."
                rows={4}
                required
              />
            </div>
            <Button type="submit" variant="outline" disabled={supportLoading}>
              {supportLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Submit ticket
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Payment Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Payment Settings
          </CardTitle>
          <CardDescription>
            Manage your payment methods and payout settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Stripe Connect</p>
              <p className="text-sm text-muted-foreground">
                {user?.stripe_account_enabled
                  ? 'Your payout account is set up'
                  : 'Set up to receive payouts'}
              </p>
            </div>
            <Button
              variant={user?.stripe_account_enabled ? 'outline' : 'default'}
              onClick={() => {
                // This would trigger Stripe Connect setup
                fetch('/api/stripe/connect', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ action: 'setup' }),
                })
                  .then((res) => res.json())
                  .then((data) => {
                    if (data.url) {
                      window.location.href = data.url
                    }
                  })
              }}
            >
              {user?.stripe_account_enabled ? 'Manage' : 'Set Up'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-red-200 dark:border-red-900">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
            <AlertTriangle className="h-5 w-5" />
            Danger Zone
          </CardTitle>
          <CardDescription>
            Irreversible actions for your account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Sign Out</p>
              <p className="text-sm text-muted-foreground">
                Sign out of your account on this device
              </p>
            </div>
            <Button variant="destructive" onClick={handleSignOut}>
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
