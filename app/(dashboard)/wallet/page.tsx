'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useAuthStore } from '@/store/useAuthStore'
import { useWalletStore } from '@/store/useWalletStore'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { CreditBalance, CreditAmount } from '@/components/CreditBalance'
import { CREDIT_PACKAGES, TAX_WITHHOLDING_RATE } from '@/lib/constants'
import { toast } from 'sonner'
import {
  Wallet,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Gift,
  ShoppingCart,
  Banknote,
  Clock,
  CheckCircle,
  Sparkles,
} from 'lucide-react'
import type { Transaction } from '@/types/database'

function WalletContent() {
  const searchParams = useSearchParams()
  const initialTab = searchParams.get('tab') || 'overview'
  
  const { user } = useAuthStore()
  const { transactions, loading, fetchTransactions } = useWalletStore()
  const [buyLoading, setBuyLoading] = useState<number | null>(null)
  const [cashoutLoading, setCashoutLoading] = useState(false)

  useEffect(() => {
    if (user) {
      fetchTransactions(user.id)
    }
  }, [user, fetchTransactions])

  const handleBuyCredits = async (credits: number) => {
    setBuyLoading(credits)
    
    try {
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credits }),
      })

      const data = await response.json()

      if (data.url) {
        window.location.href = data.url
      } else {
        throw new Error(data.error || 'Failed to create checkout session')
      }
    } catch (error) {
      toast.error('Failed to start checkout. Please try again.')
    } finally {
      setBuyLoading(null)
    }
  }

  const handleCashout = async () => {
    if (!user || user.credit_balance < 10) {
      toast.error('Minimum 10 credits required for cashout')
      return
    }

    setCashoutLoading(true)
    
    try {
      const response = await fetch('/api/stripe/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cashout', amount: user.credit_balance }),
      })

      const data = await response.json()

      if (data.url) {
        window.location.href = data.url
      } else if (data.success) {
        toast.success('Cashout initiated successfully!')
        // Refresh user data
      } else {
        throw new Error(data.error || 'Failed to process cashout')
      }
    } catch (error) {
      toast.error('Failed to process cashout. Please try again.')
    } finally {
      setCashoutLoading(false)
    }
  }

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'purchase':
        return <ShoppingCart className="h-4 w-4" />
      case 'earned':
        return <ArrowDownLeft className="h-4 w-4" />
      case 'spent':
        return <ArrowUpRight className="h-4 w-4" />
      case 'cashout':
        return <Banknote className="h-4 w-4" />
      case 'bonus':
        return <Gift className="h-4 w-4" />
      default:
        return <Clock className="h-4 w-4" />
    }
  }

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'purchase':
      case 'earned':
      case 'bonus':
        return 'text-emerald-600 dark:text-emerald-400'
      case 'spent':
      case 'cashout':
        return 'text-red-600 dark:text-red-400'
      default:
        return 'text-muted-foreground'
    }
  }

  const totalEarned = transactions
    .filter((t) => t.type === 'earned')
    .reduce((sum, t) => sum + t.amount, 0)

  const totalSpent = transactions
    .filter((t) => t.type === 'spent')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0)

  if (!user) {
    return (
      <div className="container px-4 py-6 max-w-md mx-auto text-center space-y-6">
        <Wallet className="h-16 w-16 text-muted-foreground mx-auto" />
        <h1 className="text-2xl font-bold">Sign in to view your wallet</h1>
        <p className="text-muted-foreground">
          Create an account or sign in to manage credits, view transactions, and cash out earnings.
        </p>
        <div className="flex gap-3 justify-center">
          <Link href="/login">
            <Button className="bg-indigo-600 hover:bg-indigo-700">Sign in</Button>
          </Link>
          <Link href="/signup">
            <Button variant="outline">Create account</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container px-4 py-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <Wallet className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
          Your Wallet
        </h1>
        <p className="text-muted-foreground mt-1">
          Manage your credits, view transactions, and cash out earnings
        </p>
      </div>

      {/* Balance Card */}
      <Card className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-indigo-100 text-sm mb-1">Current Balance</p>
              <p className="text-4xl font-bold">
                {user?.credit_balance.toFixed(1) || '0'} credits
              </p>
              <p className="text-indigo-200 text-sm mt-1">
                ≈ ${((user?.credit_balance || 0)).toFixed(2)} USD
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                className="bg-white/20 hover:bg-white/30 text-white border-0"
                onClick={() => {
                  const el = document.getElementById('buy-section')
                  el?.scrollIntoView({ behavior: 'smooth' })
                }}
              >
                <Plus className="h-4 w-4 mr-1" />
                Buy Credits
              </Button>
              <Button
                variant="secondary"
                className="bg-white/20 hover:bg-white/30 text-white border-0"
                onClick={handleCashout}
                disabled={cashoutLoading || (user?.credit_balance || 0) < 10}
              >
                <Banknote className="h-4 w-4 mr-1" />
                Cash Out
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/50">
                <ArrowDownLeft className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalEarned.toFixed(1)}</p>
                <p className="text-xs text-muted-foreground">Total Earned</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900/50">
                <ArrowUpRight className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalSpent.toFixed(1)}</p>
                <p className="text-xs text-muted-foreground">Total Spent</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/50">
                <ShoppingCart className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {transactions.filter((t) => t.type === 'purchase').length}
                </p>
                <p className="text-xs text-muted-foreground">Purchases</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/50">
                <CheckCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{transactions.length}</p>
                <p className="text-xs text-muted-foreground">Transactions</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue={initialTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Transactions</TabsTrigger>
          <TabsTrigger value="buy">Buy Credits</TabsTrigger>
          <TabsTrigger value="cashout">Cash Out</TabsTrigger>
        </TabsList>

        {/* Transactions Tab */}
        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Transaction History</CardTitle>
              <CardDescription>Your recent credit transactions</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Skeleton key={i} className="h-16" />
                  ))}
                </div>
              ) : transactions.length > 0 ? (
                <div className="space-y-3">
                  {transactions.map((transaction) => (
                    <div
                      key={transaction.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`p-2 rounded-full bg-background ${getTransactionColor(
                            transaction.type
                          )}`}
                        >
                          {getTransactionIcon(transaction.type)}
                        </div>
                        <div>
                          <p className="font-medium capitalize">
                            {transaction.type === 'earned' && 'Credits Earned'}
                            {transaction.type === 'spent' && 'Credits Spent'}
                            {transaction.type === 'purchase' && 'Credits Purchased'}
                            {transaction.type === 'cashout' && 'Cash Out'}
                            {transaction.type === 'bonus' && 'Bonus Credits'}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {transaction.description || 'No description'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className={`font-semibold ${
                            transaction.amount > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {transaction.amount > 0 ? '+' : ''}
                          {transaction.amount.toFixed(1)} credits
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(transaction.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold text-lg mb-2">No transactions yet</h3>
                  <p className="text-muted-foreground">
                    Your transaction history will appear here
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Buy Credits Tab */}
        <TabsContent value="buy" className="space-y-4" id="buy-section">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Buy Credits
              </CardTitle>
              <CardDescription>
                Choose a credit package to add to your balance
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {CREDIT_PACKAGES.map((pkg) => (
                  <Card
                    key={pkg.credits}
                    className={`relative ${
                      pkg.popular
                        ? 'border-indigo-500 dark:border-indigo-400'
                        : ''
                    }`}
                  >
                    {pkg.popular && (
                      <Badge className="absolute -top-2 right-4 bg-indigo-600 dark:bg-indigo-500">
                        <Sparkles className="h-3 w-3 mr-1" />
                        Popular
                      </Badge>
                    )}
                    <CardContent className="pt-6 text-center">
                      <p className="text-4xl font-bold mb-1">{pkg.credits}</p>
                      <p className="text-sm text-muted-foreground mb-4">credits</p>
                      <p className="text-2xl font-semibold mb-1">${pkg.price}</p>
                      {pkg.savings && (
                        <Badge variant="secondary" className="mb-4">
                          Save {pkg.savings}
                        </Badge>
                      )}
                      <Button
                        className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
                        onClick={() => handleBuyCredits(pkg.credits)}
                        disabled={buyLoading === pkg.credits}
                      >
                        {buyLoading === pkg.credits ? 'Processing...' : 'Buy Now'}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <p className="text-xs text-muted-foreground text-center mt-6">
                Secure payments powered by Stripe. All purchases are final.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Cash Out Tab */}
        <TabsContent value="cashout" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Banknote className="h-5 w-5" />
                Cash Out
              </CardTitle>
              <CardDescription>
                Convert your earned credits to real money
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-muted/50 p-6 rounded-lg">
                <div className="flex justify-between items-center mb-4">
                  <span>Available for cashout</span>
                  <CreditBalance amount={user?.credit_balance || 0} size="lg" />
                </div>
                <div className="flex justify-between items-center mb-4">
                  <span>Tax withholding (simulated {TAX_WITHHOLDING_RATE * 100}%)</span>
                  <span className="text-red-600 dark:text-red-400">
                    -{((user?.credit_balance || 0) * TAX_WITHHOLDING_RATE).toFixed(2)} credits
                  </span>
                </div>
                <div className="border-t pt-4 flex justify-between items-center">
                  <span className="font-semibold">You'll receive</span>
                  <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                    ${((user?.credit_balance || 0) * (1 - TAX_WITHHOLDING_RATE)).toFixed(2)} USD
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-sm text-muted-foreground">
                <p>• Minimum cashout: 10 credits</p>
                <p>• Processing time: 3-5 business days</p>
                <p>• Payouts are sent via Stripe Connect</p>
                <p>• Tax withholding is simulated for demonstration</p>
              </div>

              <Button
                className="w-full bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600"
                onClick={handleCashout}
                disabled={cashoutLoading || (user?.credit_balance || 0) < 10}
              >
                {cashoutLoading
                  ? 'Processing...'
                  : (user?.credit_balance || 0) < 10
                  ? 'Minimum 10 credits required'
                  : 'Cash Out Now'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default function WalletPage() {
  return (
    <Suspense fallback={
      <div className="container px-4 py-6">
        <Skeleton className="h-10 w-64 mb-4" />
        <Skeleton className="h-64 w-full" />
      </div>
    }>
      <WalletContent />
    </Suspense>
  )
}
