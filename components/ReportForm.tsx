'use client'

import { useState } from 'react'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertTriangle } from 'lucide-react'

const REPORT_REASONS = [
  'Inappropriate behavior',
  'No-show or repeated lateness',
  'Quality of work',
  'Harassment or discomfort',
  'Payment or credit dispute',
  'Other',
]

interface ReportFormProps {
  sessionId: string
  reportedUserName?: string
  onSubmit: (reason: string, details: string) => Promise<void>
  onCancel?: () => void
}

export function ReportForm({
  sessionId,
  reportedUserName,
  onSubmit,
  onCancel,
}: ReportFormProps) {
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reason.trim()) return
    setLoading(true)
    try {
      await onSubmit(reason, details)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="border-destructive/50">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2 text-destructive">
          <AlertTriangle className="h-5 w-5" />
          Report an issue
        </CardTitle>
        <CardDescription>
          {reportedUserName
            ? `Report your experience with ${reportedUserName}. Our team will review and may refund credits or assign a rescuer.`
            : 'Describe what went wrong. Our team will review and may refund credits or assign a rescuer.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Reason</Label>
            <Select value={reason} onValueChange={setReason} required>
              <SelectTrigger>
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>
              <SelectContent>
                {REPORT_REASONS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="report-details">Details (optional)</Label>
            <Textarea
              id="report-details"
              placeholder="What happened? Any relevant details for our review..."
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={4}
              maxLength={2000}
              className="resize-none"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="destructive" disabled={loading}>
              {loading ? 'Submitting...' : 'Submit report'}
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
