'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { RequestCard } from '@/components/RequestCard'
import { CATEGORIES } from '@/lib/constants'
import { Search, Filter, X, FileText } from 'lucide-react'
import type { RequestWithSeeker } from '@/types/database'

const ALL_CATEGORIES_VALUE = 'all'

function RequestsContent() {
  const searchParams = useSearchParams()
  const initialCategory = searchParams.get('category') || ALL_CATEGORIES_VALUE

  const [requests, setRequests] = useState<RequestWithSeeker[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState(initialCategory)
  const [sortBy, setSortBy] = useState('recent')

  useEffect(() => {
    fetchRequests()
  }, [selectedCategory, sortBy])

  const fetchRequests = async () => {
    const supabase = createClient()
    setLoading(true)

    try {
      let query = supabase
        .from('requests')
        .select('*, seeker:users!requests_seeker_id_fkey(*)')
        .eq('status', 'open')

      if (selectedCategory && selectedCategory !== ALL_CATEGORIES_VALUE) {
        query = query.eq('category', selectedCategory)
      }

      if (sortBy === 'recent') {
        query = query.order('created_at', { ascending: false })
      } else if (sortBy === 'hours_low') {
        query = query.order('estimated_hours', { ascending: true })
      } else if (sortBy === 'hours_high') {
        query = query.order('estimated_hours', { ascending: false })
      }

      const { data, error } = await query

      if (!error && data) {
        setRequests(data as RequestWithSeeker[])
      }
    } catch (error) {
      console.error('Error fetching requests:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredRequests = requests.filter(
    (request) =>
      request.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.description.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const clearFilters = () => {
    setSearchQuery('')
    setSelectedCategory(ALL_CATEGORIES_VALUE)
    setSortBy('recent')
  }

  const hasFilters = searchQuery || (selectedCategory && selectedCategory !== ALL_CATEGORIES_VALUE) || sortBy !== 'recent'

  return (
    <div className="container px-4 py-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Browse Requests</h1>
        <p className="text-muted-foreground mt-1">
          Find requests that match your skills and start earning credits
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search requests..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_CATEGORIES_VALUE}>All Categories</SelectItem>
                {CATEGORIES.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">Most Recent</SelectItem>
                <SelectItem value="hours_low">Hours: Low to High</SelectItem>
                <SelectItem value="hours_high">Hours: High to Low</SelectItem>
              </SelectContent>
            </Select>
            {hasFilters && (
              <Button variant="ghost" onClick={clearFilters} className="gap-2">
                <X className="h-4 w-4" />
                Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="space-y-4">
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-48" />
            ))}
          </div>
        ) : filteredRequests.length > 0 ? (
          <>
            <p className="text-sm text-muted-foreground">
              Showing {filteredRequests.length} request{filteredRequests.length !== 1 ? 's' : ''}
              {selectedCategory && selectedCategory !== ALL_CATEGORIES_VALUE && ` in ${CATEGORIES.find(c => c.id === selectedCategory)?.name}`}
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              {filteredRequests.map((request) => (
                <RequestCard
                  key={request.id}
                  request={request}
                  showApplyButton
                />
              ))}
            </div>
          </>
        ) : (
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold text-lg mb-2">No requests found</h3>
                <p className="text-muted-foreground mb-4">
                  {searchQuery || (selectedCategory && selectedCategory !== ALL_CATEGORIES_VALUE)
                    ? 'Try adjusting your filters or search query'
                    : 'There are no open requests at the moment'}
                </p>
                {hasFilters && (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

export default function RequestsPage() {
  return (
    <Suspense fallback={
      <div className="container px-4 py-6">
        <Skeleton className="h-10 w-64 mb-4" />
        <Skeleton className="h-96 w-full" />
      </div>
    }>
      <RequestsContent />
    </Suspense>
  )
}
