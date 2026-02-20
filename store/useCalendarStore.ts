'use client'

import { create } from 'zustand'
import { createClient } from '@/lib/supabase/client'
import type { AvailabilitySlot, CalendarIntegration } from '@/types/database'

interface CalendarState {
  slots: AvailabilitySlot[]
  integrations: CalendarIntegration[]
  loading: boolean
  fetchSlots: (userId: string) => Promise<void>
  fetchIntegrations: (userId: string) => Promise<void>
  setSlots: (slots: AvailabilitySlot[]) => void
  addSlot: (slot: AvailabilitySlot) => void
  removeSlot: (id: string) => void
}

export const useCalendarStore = create<CalendarState>((set, get) => ({
  slots: [],
  integrations: [],
  loading: false,

  fetchSlots: async (userId: string) => {
    const supabase = createClient()
    set({ loading: true })
    try {
      const { data, error } = await supabase
        .from('availability_slots')
        .select('*')
        .eq('user_id', userId)
        .order('start_at', { ascending: true })
      if (!error && data) set({ slots: data })
    } catch (e) {
      console.error('Error fetching slots:', e)
    } finally {
      set({ loading: false })
    }
  },

  fetchIntegrations: async (userId: string) => {
    const supabase = createClient()
    try {
      const { data, error } = await supabase
        .from('calendar_integrations')
        .select('*')
        .eq('user_id', userId)
      if (!error && data) set({ integrations: data })
    } catch (e) {
      console.error('Error fetching integrations:', e)
    }
  },

  setSlots: (slots) => set({ slots }),
  addSlot: (slot) => set((s) => ({ slots: [...s.slots, slot] })),
  removeSlot: (id) => set((s) => ({ slots: s.slots.filter((x) => x.id !== id) })),
}))
