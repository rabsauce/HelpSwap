'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/useAuthStore'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CreditBalance } from '@/components/CreditBalance'
import { NDATemplate } from '@/components/NDATemplate'
import { CATEGORIES } from '@/lib/constants'
import { toast } from 'sonner'
import { Loader2, FileText, Clock, Tag, AlertCircle, Shield, Heart, ImagePlus, X } from 'lucide-react'

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_IMAGE_SIZE = 5 * 1024 * 1024 // 5 MB

export default function PostRequestPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuthStore()
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login')
    }
  }, [authLoading, user, router])

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [estimatedHours, setEstimatedHours] = useState('')
  const [skillsNeeded, setSkillsNeeded] = useState<string[]>([])
  const [requiresNda, setRequiresNda] = useState(false)
  const [volunteerEligible, setVolunteerEligible] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [imageUploading, setImageUploading] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)

  const handleImageSelect = (file: File) => {
    setImageError(null)
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setImageError('Invalid file type. Allowed: JPEG, PNG, WebP, GIF')
      return
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setImageError('File too large. Maximum size is 5 MB')
      return
    }
    setImageFile(file)
    const url = URL.createObjectURL(file)
    setImagePreview(url)
  }

  const removeImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview)
    setImageFile(null)
    setImagePreview(null)
    setImageError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!user) {
      toast.error('You must be logged in to post a request')
      return
    }

    if (!title || !description || !category || !estimatedHours) {
      toast.error('Please fill in all required fields')
      return
    }

    const hours = parseInt(estimatedHours)
    if (hours < 1 || hours > 100) {
      toast.error('Estimated hours must be between 1 and 100')
      return
    }

    // Check if user has enough credits
    if (user.credit_balance < hours) {
      toast.error(`You need at least ${hours} credits to post this request. You have ${user.credit_balance.toFixed(1)} credits.`)
      return
    }

    setLoading(true)

    try {
      // Upload image if selected
      let imageUrl: string | null = null
      if (imageFile) {
        setImageUploading(true)
        const formData = new FormData()
        formData.append('file', imageFile)
        const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData })
        const uploadData = await uploadRes.json()
        setImageUploading(false)
        if (!uploadRes.ok) {
          throw new Error(uploadData.error || 'Image upload failed')
        }
        imageUrl = uploadData.url
      }

      const supabase = createClient()

      const { data, error } = await (supabase.from('requests') as any)
        .insert({
          seeker_id: user.id,
          title,
          description,
          category,
          estimated_hours: hours,
          status: 'open',
          skills_needed: skillsNeeded.length ? skillsNeeded : [],
          requires_nda: requiresNda,
          volunteer_eligible: volunteerEligible,
          image_url: imageUrl,
        })
        .select()
        .single()

      if (error) {
        throw error
      }

      toast.success('Request posted successfully!')
      router.push(`/requests/${data.id}`)
    } catch (error: any) {
      console.error('Error posting request:', error)
      toast.error(error.message || 'Failed to post request. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const estimatedCost = estimatedHours ? parseInt(estimatedHours) : 0
  const hasEnoughCredits = user && user.credit_balance >= estimatedCost

  if (!authLoading && !user) {
    return (
      <div className="container px-4 py-12 text-center">
        <p className="text-muted-foreground">Redirecting to sign in...</p>
      </div>
    )
  }

  if (authLoading) {
    return (
      <div className="container px-4 py-12 text-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    )
  }

  return (
    <div className="container px-4 py-6 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <FileText className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
          Post a Project
        </h1>
        <p className="text-muted-foreground mt-1">
          Describe what you need and find partners. You can allow volunteers to earn their first credit.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Request Details</CardTitle>
            <CardDescription>
              Provide clear information to attract the right partners
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                placeholder="e.g., Need help debugging my React app"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={100}
              />
              <p className="text-xs text-muted-foreground">
                {title.length}/100 characters
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                placeholder="Describe what you need help with in detail. Include any relevant background information, what you've tried, and what outcome you're looking for..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={6}
                maxLength={2000}
              />
              <p className="text-xs text-muted-foreground">
                {description.length}/2000 characters
              </p>
            </div>

            {/* Image Upload */}
            <div className="space-y-2">
              <Label>Image (optional)</Label>
              {!imagePreview ? (
                <label
                  className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                  onDragOver={(e) => { e.preventDefault(); e.stopPropagation() }}
                  onDrop={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    const file = e.dataTransfer.files?.[0]
                    if (file) handleImageSelect(file)
                  }}
                >
                  <ImagePlus className="h-8 w-8 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Drag & drop or click to upload
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    JPEG, PNG, WebP, or GIF (max 5 MB)
                  </p>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) handleImageSelect(file)
                    }}
                  />
                </label>
              ) : (
                <div className="relative inline-block">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="h-36 rounded-lg object-cover"
                  />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 shadow-md hover:opacity-80"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
              {imageError && (
                <p className="text-sm text-red-600 dark:text-red-400">{imageError}</p>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Select value={category} onValueChange={setCategory} required>
                  <SelectTrigger>
                    <Tag className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => {
                      const Icon = cat.icon
                      return (
                        <SelectItem key={cat.id} value={cat.id}>
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />
                            {cat.name}
                          </div>
                        </SelectItem>
                      )
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="hours">Estimated Hours *</Label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="hours"
                    type="number"
                    min="1"
                    max="100"
                    placeholder="e.g., 2"
                    value={estimatedHours}
                    onChange={(e) => setEstimatedHours(e.target.value)}
                    required
                    className="pl-10"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Start with 1; extend by agreement with your partner.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Skills needed (optional)</Label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => {
                  const selected = skillsNeeded.includes(cat.id)
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        setSkillsNeeded((prev) =>
                          selected ? prev.filter((x) => x !== cat.id) : [...prev, cat.id]
                        )
                      }
                      className={`rounded-full px-3 py-1.5 text-sm border transition-colors ${
                        selected
                          ? 'bg-indigo-100 dark:bg-indigo-900/50 border-indigo-500 text-indigo-700 dark:text-indigo-300'
                          : 'bg-muted/50 border-border hover:bg-muted'
                      }`}
                    >
                      {cat.name}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <input
                  id="requires-nda"
                  type="checkbox"
                  checked={requiresNda}
                  onChange={(e) => setRequiresNda(e.target.checked)}
                  className="h-4 w-4 rounded border-input accent-indigo-600"
                />
                <Label htmlFor="requires-nda" className="flex items-center gap-2 cursor-pointer">
                  <Shield className="h-4 w-4" />
                  This project requires an NDA
                </Label>
              </div>
              {requiresNda && (
                <NDATemplate
                  name="Standard NDA"
                  description="Download or use our template for confidential work."
                />
              )}
              <div className="flex items-center gap-2">
                <input
                  id="volunteer-eligible"
                  type="checkbox"
                  checked={volunteerEligible}
                  onChange={(e) => setVolunteerEligible(e.target.checked)}
                  className="h-4 w-4 rounded border-input accent-indigo-600"
                />
                <Label htmlFor="volunteer-eligible" className="flex items-center gap-2 cursor-pointer">
                  <Heart className="h-4 w-4" />
                  Allow volunteers (partners can earn their first credit on this project)
                </Label>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Cost Summary Card */}
        <Card className={!hasEnoughCredits && estimatedCost > 0 ? 'border-red-500' : ''}>
          <CardHeader>
            <CardTitle className="text-lg">Cost Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Estimated hours</span>
              <span className="font-medium">{estimatedCost || 0} hours</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Base cost (1 credit/hour)</span>
              <span className="font-medium">{estimatedCost || 0} credits</span>
            </div>
            <div className="border-t pt-4 flex justify-between items-center">
              <span className="font-semibold">Maximum cost</span>
              <CreditBalance amount={estimatedCost * 2} size="lg" />
            </div>
            <p className="text-xs text-muted-foreground">
              * Final cost depends on partner&apos;s rate (1.0x–2.0x based on level)
            </p>

            {/* Balance Check */}
            <div className="bg-muted/50 p-4 rounded-lg space-y-2">
              <div className="flex justify-between items-center">
                <span>Your balance</span>
                <CreditBalance amount={user?.credit_balance || 0} />
              </div>
              {estimatedCost > 0 && !hasEnoughCredits && (
                <div className="flex items-start gap-2 text-red-600 dark:text-red-400 text-sm">
                  <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>
                    You need at least {estimatedCost} credits to post this request.
                    Please buy more credits to continue.
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex gap-4">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
            disabled={loading || imageUploading || !hasEnoughCredits}
          >
            {loading || imageUploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                {imageUploading ? 'Uploading image...' : 'Posting...'}
              </>
            ) : (
              'Post Request'
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
