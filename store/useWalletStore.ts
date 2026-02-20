'use client'

import { create } from 'zustand'
import { createClient } from '@/lib/supabase/client'
import type { Transaction } from '@/types/database'

interface WalletState {
  transactions: Transaction[]
  loading: boolean
  fetchTransactions: (userId: string) => Promise<void>
  addTransaction: (transaction: Transaction) => void
}

export const useWalletStore = create<WalletState>((set, get) => ({
  transactions: [],
  loading: false,

  fetchTransactions: async (userId: string) => {
    const supabase = createClient()
    set({ loading: true })
    
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
      
      if (!error && data) {
        set({ transactions: data, loading: false })
      } else {
        set({ loading: false })
      }
    } catch (error) {
      console.error('Error fetching transactions:', error)
      set({ loading: false })
    }
  },

  addTransaction: (transaction) => {
    set((state) => ({
      transactions: [transaction, ...state.transactions],
    }))
  },
}))
