'use client'

import { create } from 'zustand'
import { createClient } from '@/lib/supabase/client'
import type { SkillBadge } from '@/types/database'

interface SkillsState {
  hardSkills: SkillBadge[]
  softSkills: SkillBadge[]
  loading: boolean
  setHardSkills: (skills: SkillBadge[]) => void
  setSoftSkills: (skills: SkillBadge[]) => void
  fetchSkills: (userId: string) => Promise<void>
  updateSkills: (userId: string, hard: SkillBadge[], soft: SkillBadge[]) => Promise<void>
}

export const useSkillsStore = create<SkillsState>((set, get) => ({
  hardSkills: [],
  softSkills: [],
  loading: false,

  setHardSkills: (hardSkills) => set({ hardSkills }),
  setSoftSkills: (softSkills) => set({ softSkills }),

  fetchSkills: async (userId: string) => {
    const supabase = createClient()
    set({ loading: true })
    try {
      const { data, error } = await supabase
        .from('users')
        .select('hard_skills, soft_skills')
        .eq('id', userId)
        .single()
      if (!error && data) {
        const row = data as { hard_skills?: SkillBadge[]; soft_skills?: SkillBadge[] }
        set({
          hardSkills: (row.hard_skills as SkillBadge[]) || [],
          softSkills: (row.soft_skills as SkillBadge[]) || [],
        })
      }
    } catch (e) {
      console.error('Error fetching skills:', e)
    } finally {
      set({ loading: false })
    }
  },

  updateSkills: async (userId: string, hard: SkillBadge[], soft: SkillBadge[]) => {
    const supabase = createClient()
    set({ loading: true })
    try {
      const { error } = await (supabase.from('users') as any)
        .update({ hard_skills: hard, soft_skills: soft })
        .eq('id', userId)
      if (!error) {
        set({ hardSkills: hard, softSkills: soft })
      }
    } catch (e) {
      console.error('Error updating skills:', e)
    } finally {
      set({ loading: false })
    }
  },
}))
