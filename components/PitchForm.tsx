'use client'

import { useState } from 'react'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface PitchFormProps {
  onSubmit: (pitch: string, learningOnJob: boolean) => void
  onCancel?: () => void
  loading?: boolean
  defaultPitch?: string
  defaultLearningOnJob?: boolean
}

export function PitchForm({
  onSubmit,
  onCancel,
  loading = false,
  defaultPitch = '',
  defaultLearningOnJob = false,
}: PitchFormProps) {
  const [pitch, setPitch] = useState(defaultPitch)
  const [learningOnJob, setLearningOnJob] = useState(defaultLearningOnJob)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(pitch, learningOnJob)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Your pitch</CardTitle>
        <CardDescription>
          Not a perfect match? Explain why you’d still be a good fit. You can also offer to learn on the job.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="pitch">Pitch (optional)</Label>
            <Textarea
              id="pitch"
              placeholder="I'm not qualified in X but here's why I'd be good: ..."
              value={pitch}
              onChange={(e) => setPitch(e.target.value)}
              rows={4}
              maxLength={1000}
              className="resize-none"
            />
            <p className="text-xs text-muted-foreground">{pitch.length}/1000</p>
          </div>
          <div className="flex items-center space-x-2">
            <input
              id="learning-on-job"
              type="checkbox"
              checked={learningOnJob}
              onChange={(e) => setLearningOnJob(e.target.checked)}
              className="h-4 w-4 rounded border-input accent-indigo-600"
            />
            <Label htmlFor="learning-on-job" className="text-sm font-normal cursor-pointer">
              I can learn on the job
            </Label>
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={loading}>
              {loading ? 'Submitting...' : 'Submit application'}
            </Button>
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
