'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { FileText, Download } from 'lucide-react'

interface NDATemplateProps {
  name: string
  description?: string | null
  downloadUrl?: string | null
  onDownload?: () => void
  className?: string
}

export function NDATemplate({
  name,
  description,
  downloadUrl,
  onDownload,
  className,
}: NDATemplateProps) {
  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          {name}
        </CardTitle>
        {description && (
          <CardDescription>{description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>
        {downloadUrl ? (
          <a href={downloadUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="sm" className="gap-2">
              <Download className="h-4 w-4" />
              Download template
            </Button>
          </a>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={onDownload}
          >
            <Download className="h-4 w-4" />
            Use standard NDA
          </Button>
        )}
        <p className="text-xs text-muted-foreground mt-2">
          Sign and share with your partner before sharing confidential information.
        </p>
      </CardContent>
    </Card>
  )
}
