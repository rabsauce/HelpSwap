import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { createServiceClient } from '@/lib/supabase/server'
import Stripe from 'stripe'

export async function POST(request: Request) {
  const body = await request.text()
  const signature = request.headers.get('stripe-signature')

  if (!signature) {
    return NextResponse.json(
      { error: 'Missing stripe-signature header' },
      { status: 400 }
    )
  }

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    )
  } catch (error: any) {
    console.error('Webhook signature verification failed:', error.message)
    return NextResponse.json(
      { error: 'Invalid signature' },
      { status: 400 }
    )
  }

  const supabase = await createServiceClient()

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        
        if (session.payment_status === 'paid' && session.metadata) {
          const userId = session.metadata.user_id
          const credits = parseInt(session.metadata.credits)

          if (userId && credits) {
            // Idempotency check — skip if this payment was already processed
            const { data: existing } = await supabase
              .from('transactions')
              .select('id')
              .eq('stripe_payment_id', session.payment_intent as string)
              .limit(1)

            if ((existing as { id: string }[] | null)?.length) {
              console.log(`Webhook already processed for payment ${session.payment_intent}`)
              break
            }

            // Get current user balance
            const { data: user } = await supabase
              .from('users')
              .select('credit_balance')
              .eq('id', userId)
              .single()

            const userData = user as { credit_balance: number } | null
            if (userData) {
              // Update user balance
              await (supabase.from('users') as any)
                .update({ credit_balance: userData.credit_balance + credits })
                .eq('id', userId)

              // Create transaction record
              await (supabase.from('transactions') as any).insert({
                user_id: userId,
                type: 'purchase',
                amount: credits,
                stripe_payment_id: session.payment_intent as string,
                description: `Purchased ${credits} credits`,
              })

              // Create notification
              await (supabase.from('notifications') as any).insert({
                user_id: userId,
                type: 'credits',
                title: 'Credits Added!',
                content: `${credits} credits have been added to your account.`,
                link: '/wallet',
              })

              console.log(`Added ${credits} credits to user ${userId}`)
            }
          }
        }
        break
      }

      case 'account.updated': {
        const account = event.data.object as Stripe.Account
        
        if (account.metadata?.user_id) {
          const userId = account.metadata.user_id
          const isEnabled = account.payouts_enabled

          await (supabase.from('users') as any)
            .update({ stripe_account_enabled: isEnabled })
            .eq('id', userId)

          if (isEnabled) {
            await (supabase.from('notifications') as any).insert({
              user_id: userId,
              type: 'system',
              title: 'Payouts Enabled!',
              content: 'Your payout account is now set up. You can cash out your earnings!',
              link: '/wallet',
            })
          }

          console.log(`Updated Stripe account status for user ${userId}: ${isEnabled}`)
        }
        break
      }

      case 'transfer.created': {
        const transfer = event.data.object as Stripe.Transfer
        console.log(`Transfer created: ${transfer.id}`)
        break
      }

      case 'payout.paid': {
        const payout = event.data.object as Stripe.Payout
        console.log(`Payout completed: ${payout.id}`)
        break
      }

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error: any) {
    console.error('Webhook processing error:', error)
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    )
  }
}
