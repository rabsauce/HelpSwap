import Stripe from 'stripe'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-01-28.clover',
})

export const CREDIT_PRICE_CENTS = 100 // $1 per credit base price

export const CREDIT_PACKAGES = [
  { 
    id: 'credits_10', 
    credits: 10, 
    price: 1000, // $10
    name: '10 Credits' 
  },
  { 
    id: 'credits_25', 
    credits: 25, 
    price: 2300, // $23 (8% savings)
    name: '25 Credits',
    popular: true 
  },
  { 
    id: 'credits_50', 
    credits: 50, 
    price: 4300, // $43 (14% savings)
    name: '50 Credits' 
  },
  { 
    id: 'credits_100', 
    credits: 100, 
    price: 8000, // $80 (20% savings)
    name: '100 Credits' 
  },
]

export function getPackageByCredits(credits: number) {
  return CREDIT_PACKAGES.find(p => p.credits === credits)
}
