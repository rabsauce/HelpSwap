import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { TAX_WITHHOLDING_RATE } from '@/lib/constants'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    
    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { action, amount } = body

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json(
        { error: 'User profile not found' },
        { status: 404 }
      )
    }

    const profileData = profile as { stripe_account_id: string | null; stripe_account_enabled?: boolean; credit_balance: number }
    if (action === 'setup') {
      // Create or retrieve Stripe Connect account
      let accountId = profileData.stripe_account_id

      if (!accountId) {
        // Create new Express account
        const account = await stripe.accounts.create({
          type: 'express',
          country: 'US',
          email: user.email!,
          capabilities: {
            transfers: { requested: true },
          },
          metadata: {
            user_id: user.id,
          },
        })

        accountId = account.id

        // Save account ID to user profile
        const serviceSupabase = await createServiceClient()
        await (serviceSupabase.from('users') as any).update({ stripe_account_id: accountId }).eq('id', user.id)
      }

      // Create account link for onboarding
      const accountLink = await stripe.accountLinks.create({
        account: accountId,
        refresh_url: `${process.env.NEXT_PUBLIC_APP_URL}/wallet?connect_refresh=true`,
        return_url: `${process.env.NEXT_PUBLIC_APP_URL}/wallet?connect_success=true`,
        type: 'account_onboarding',
      })

      return NextResponse.json({ url: accountLink.url })
    }

    if (action === 'cashout') {
      if (!profileData.stripe_account_id) {
        return NextResponse.json(
          { error: 'Please set up your payout account first' },
          { status: 400 }
        )
      }

      if (profileData.credit_balance < 10) {
        return NextResponse.json(
          { error: 'Minimum 10 credits required for cashout' },
          { status: 400 }
        )
      }

      const cashoutAmount = amount || profileData.credit_balance

      if (cashoutAmount > profileData.credit_balance) {
        return NextResponse.json(
          { error: 'Insufficient balance' },
          { status: 400 }
        )
      }

      // Check if Stripe account is enabled
      const account = await stripe.accounts.retrieve(profileData.stripe_account_id)
      
      if (!account.payouts_enabled) {
        // Return onboarding link
        const accountLink = await stripe.accountLinks.create({
          account: profileData.stripe_account_id,
          refresh_url: `${process.env.NEXT_PUBLIC_APP_URL}/wallet?connect_refresh=true`,
          return_url: `${process.env.NEXT_PUBLIC_APP_URL}/wallet?connect_success=true`,
          type: 'account_onboarding',
        })

        return NextResponse.json({ 
          url: accountLink.url,
          message: 'Please complete account setup first'
        })
      }

      // Calculate payout amount (with tax withholding simulation)
      const taxWithholding = cashoutAmount * TAX_WITHHOLDING_RATE
      const netAmount = cashoutAmount - taxWithholding
      const payoutAmountCents = Math.round(netAmount * 100)

      // Create transfer to connected account
      const transfer = await stripe.transfers.create({
        amount: payoutAmountCents,
        currency: 'usd',
        destination: profileData.stripe_account_id,
        metadata: {
          user_id: user.id,
          credits_cashed_out: cashoutAmount.toString(),
          tax_withholding: taxWithholding.toString(),
        },
      })

      // Update user balance and create transaction
      const serviceSupabase = await createServiceClient()
      
      await (serviceSupabase.from('users') as any)
        .update({ credit_balance: profileData.credit_balance - cashoutAmount })
        .eq('id', user.id)

      await (serviceSupabase.from('transactions') as any).insert({
        user_id: user.id,
        type: 'cashout',
        amount: -cashoutAmount,
        stripe_payment_id: transfer.id,
        description: `Cashed out ${cashoutAmount} credits (${taxWithholding.toFixed(2)} withheld for taxes)`,
      })

      // Create notification
      await (serviceSupabase.from('notifications') as any).insert({
        user_id: user.id,
        type: 'credits',
        title: 'Cashout Successful',
        content: `You've cashed out ${cashoutAmount} credits. $${netAmount.toFixed(2)} will be sent to your account.`,
        link: '/wallet',
      })

      return NextResponse.json({ 
        success: true,
        amount: netAmount,
        transfer_id: transfer.id,
      })
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )
  } catch (error: any) {
    console.error('Stripe Connect error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to process request' },
      { status: 500 }
    )
  }
}
