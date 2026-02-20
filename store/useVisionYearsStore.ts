'use client'

import { create } from 'zustand'
import { createClient } from '@/lib/supabase/client'
import type { VisionTeam, VisionTeamMember, VisionHireRequest } from '@/types/database'

interface VisionYearsState {
  teams: VisionTeam[]
  myMemberships: VisionTeamMember[]
  hireRequests: VisionHireRequest[]
  loading: boolean
  fetchTeams: () => Promise<void>
  fetchMyMemberships: (userId: string) => Promise<void>
  fetchHireRequests: (userId: string) => Promise<void>
}

export const useVisionYearsStore = create<VisionYearsState>((set) => ({
  teams: [],
  myMemberships: [],
  hireRequests: [],
  loading: false,

  fetchTeams: async () => {
    const supabase = createClient()
    set({ loading: true })
    try {
      const { data, error } = await supabase
        .from('vision_teams')
        .select('*')
        .order('name')
      if (!error && data) set({ teams: data })
    } catch (e) {
      console.error('Error fetching vision teams:', e)
    } finally {
      set({ loading: false })
    }
  },

  fetchMyMemberships: async (userId: string) => {
    const supabase = createClient()
    try {
      const { data, error } = await supabase
        .from('vision_team_members')
        .select('*')
        .eq('user_id', userId)
      if (!error && data) set({ myMemberships: data })
    } catch (e) {
      console.error('Error fetching memberships:', e)
    }
  },

  fetchHireRequests: async (userId: string) => {
    const supabase = createClient()
    try {
      const { data, error } = await supabase
        .from('vision_hire_requests')
        .select('*')
        .eq('seeker_id', userId)
        .order('created_at', { ascending: false })
      if (!error && data) set({ hireRequests: data })
    } catch (e) {
      console.error('Error fetching hire requests:', e)
    }
  },
}))
