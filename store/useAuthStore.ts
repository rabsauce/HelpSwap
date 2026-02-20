'use client'

import { create } from 'zustand'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@/types/database'

interface AuthState {
  user: User | null
  loading: boolean
  setUser: (user: User | null) => void
  setLoading: (loading: boolean) => void
  fetchUser: () => Promise<void>
  signOut: () => Promise<void>
  updateProfile: (updates: Partial<User>) => Promise<void>
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  loading: true,

  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),

  fetchUser: async () => {
    const supabase = createClient()
    set({ loading: true })

    try {
      const { data: { user: authUser } } = await supabase.auth.getUser()

      if (authUser) {
        let { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('id', authUser.id)
          .single()

        // Auto-create profile if auth user exists but profile row is missing
        // (e.g. handle_new_user trigger didn't fire)
        if (!profile) {
          const meta = authUser.user_metadata || {}
          const { data: newProfile } = await (supabase.from('users') as any)
            .insert({
              id: authUser.id,
              email: authUser.email!,
              full_name: meta.full_name || meta.name || null,
              avatar_url: meta.avatar_url || meta.picture || null,
              credit_balance: 5, // signup bonus
            })
            .select()
            .single()
          profile = newProfile
        }

        set({ user: profile, loading: false })
      } else {
        set({ user: null, loading: false })
      }
    } catch (error) {
      console.error('Error fetching user:', error)
      set({ user: null, loading: false })
    }
  },

  signOut: async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    set({ user: null })
  },

  updateProfile: async (updates) => {
    const supabase = createClient()
    const { user } = get()
    
    if (!user) return
    
    const { data, error } = await (supabase.from('users') as any)
      .update(updates)
      .eq('id', user.id)
      .select()
      .single()
    
    if (!error && data) {
      set({ user: data })
    }
  },
}))
