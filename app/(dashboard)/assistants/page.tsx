'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { AssistantCard } from '@/components/AssistantCard'
import { CATEGORIES, REPUTATION_LEVELS } from '@/lib/constants'
import { Search, Filter, X, Users } from 'lucide-react'
import type { User } from '@/types/database'

const ANY_SKILL_VALUE = 'any'
const ANY_LEVEL_VALUE = 'all'

export default function AssistantsPage() {
  const [assistants, setAssistants] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSkill, setSelectedSkill] = useState(ANY_SKILL_VALUE)
  const [minLevel, setMinLevel] = useState(ANY_LEVEL_VALUE)
  const [sortBy, setSortBy] = useState('rating')

  useEffect(() => {
    fetchAssistants()
  }, [sortBy, minLevel])

  const fetchAssistants = async () => {
    const supabase = createClient()
    setLoading(true)

    try {
      let query = supabase
        .from('users')
        .select('*')
        .gt('total_hours_worked', 0)

      if (minLevel && minLevel !== ANY_LEVEL_VALUE) {
        query = query.gte('reputation_level', parseInt(minLevel))
      }

      if (sortBy === 'rating') {
        query = query.order('average_rating', { ascending: false })
      } else if (sortBy === 'hours') {
        query = query.order('total_hours_worked', { ascending: false })
      } else if (sortBy === 'level') {
        query = query.order('reputation_level', { ascending: false })
      } else if (sortBy === 'rate_low') {
        query = query.order('current_rate', { ascending: true })
      }

      const { data, error } = await query

      if (!error && data) {
        setAssistants(data)
      }
    } catch (error) {
      console.error('Error fetching assistants:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredAssistants = assistants.filter((assistant) => {
    const matchesSearch =
      !searchQuery ||
      assistant.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      assistant.bio?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      assistant.skills.some((skill) =>
        skill.toLowerCase().includes(searchQuery.toLowerCase())
      )

    const matchesSkill =
      !selectedSkill ||
      selectedSkill === ANY_SKILL_VALUE ||
      assistant.skills.some((skill) =>
        skill.toLowerCase().includes(selectedSkill.toLowerCase())
      )

    return matchesSearch && matchesSkill
  })

  const clearFilters = () => {
    setSearchQuery('')
    setSelectedSkill(ANY_SKILL_VALUE)
    setMinLevel(ANY_LEVEL_VALUE)
    setSortBy('rating')
  }

  const hasFilters = searchQuery || selectedSkill !== ANY_SKILL_VALUE || minLevel !== ANY_LEVEL_VALUE || sortBy !== 'rating'

  // Get unique skills from all assistants
  const allSkills = [...new Set(assistants.flatMap((a) => a.skills))].sort()

  return (
    <div className="container px-4 py-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Browse Assistants</h1>
        <p className="text-muted-foreground mt-1">
          Find skilled helpers ready to assist with your projects
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, skills, or bio..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={selectedSkill} onValueChange={setSelectedSkill}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Any Skill" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ANY_SKILL_VALUE}>Any Skill</SelectItem>
                  {allSkills.map((skill) => (
                    <SelectItem key={skill} value={skill}>
                      {skill}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={minLevel} onValueChange={setMinLevel}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Any Level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ANY_LEVEL_VALUE}>Any Level</SelectItem>
                  {REPUTATION_LEVELS.map((level) => (
                    <SelectItem key={level.level} value={level.level.toString()}>
                      Level {level.level}+ ({level.name})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rating">Highest Rated</SelectItem>
                  <SelectItem value="hours">Most Experienced</SelectItem>
                  <SelectItem value="level">Highest Level</SelectItem>
                  <SelectItem value="rate_low">Lowest Rate</SelectItem>
                </SelectContent>
              </Select>
              {hasFilters && (
                <Button variant="ghost" onClick={clearFilters} className="gap-2">
                  <X className="h-4 w-4" />
                  Clear
                </Button>
              )}
            </div>

            {/* Quick skill filters */}
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.slice(0, 6).map((category) => (
                <Badge
                  key={category.id}
                  variant={selectedSkill === category.name ? 'default' : 'outline'}
                  className="cursor-pointer hover:bg-indigo-100 dark:hover:bg-indigo-900/50"
                  onClick={() =>
                    setSelectedSkill(selectedSkill === category.name ? ANY_SKILL_VALUE : category.name)
                  }
                >
                  {category.name}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="space-y-4">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Skeleton key={i} className="h-80" />
            ))}
          </div>
        ) : filteredAssistants.length > 0 ? (
          <>
            <p className="text-sm text-muted-foreground">
              Showing {filteredAssistants.length} assistant
              {filteredAssistants.length !== 1 ? 's' : ''}
              {selectedSkill && selectedSkill !== ANY_SKILL_VALUE && ` with "${selectedSkill}" skills`}
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredAssistants.map((assistant) => (
                <AssistantCard key={assistant.id} assistant={assistant} />
              ))}
            </div>
          </>
        ) : (
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold text-lg mb-2">No assistants found</h3>
                <p className="text-muted-foreground mb-4">
                  {searchQuery || selectedSkill !== ANY_SKILL_VALUE || minLevel !== ANY_LEVEL_VALUE
                    ? 'Try adjusting your filters or search query'
                    : 'There are no assistants registered yet'}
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
