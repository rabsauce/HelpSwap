'use client'

import { create } from 'zustand'
import { createClient } from '@/lib/supabase/client'
import { STRIKE_CAPS } from '@/lib/constants'

interface StrikeState {
  strikes: number
  weeklyCapHours: number | null
  loading: boolean
  fetchStrikes: (userId: string) => Promise<void>
  getWeeklyCap: (strikes: number) => number | null
}

export const useStrikeStore = create<StrikeState>((set, get) => ({
  strikes: 0,
  weeklyCapHours: null,
  loading: false,

  fetchStrikes: async (userId: string) => {
    const supabase = createClient()
    set({ loading: true })
    try {
      const { data, error } = await supabase
        .from('users')
        .select('strikes, weekly_session_cap_hours')
        .eq('id', userId)
        .single()
      if (!error && data) {
        const row = data as { strikes?: number; weekly_session_cap_hours?: number | null }
        set({
          strikes: row.strikes ?? 0,
          weeklyCapHours: row.weekly_session_cap_hours ?? null,
        })
      }
    } catch (e) {
      console.error('Error fetching strikes:', e)
    } finally {
      set({ loading: false })
    }
  },

  getWeeklyCap: (strikes: number) => {
    return STRIKE_CAPS[strikes as keyof typeof STRIKE_CAPS] ?? STRIKE_CAPS[3]
  },
}))
