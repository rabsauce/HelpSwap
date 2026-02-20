import { 
  Code, 
  Palette, 
  PenTool, 
  Dumbbell, 
  MessageCircle, 
  Globe, 
  Music, 
  Briefcase,
  Sparkles,
  Heart,
  LucideIcon 
} from 'lucide-react'

// App branding
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'HelpSwap'
export const APP_TAGLINE = 'Your adventure begins here — swap skills, complete quests, and level up together.'
export const VISION_YEARS_ELITE_HOURS = 100
export const VISION_YEARS_ELITE_MIN_RATING = 4.5
export const VISION_YEARS_PREMIUM_MULTIPLIER = 1.5
export const VISION_YEARS_TEAM_MAX_MEMBERS = 5
export const RESCUE_BONUS_CREDITS = 0.5
export const UNFAIR_REVIEW_FLAG_THRESHOLD = 0.8 // >80% bad reviews auto-flag

// Strike limits: start no cap; 1 strike -> 7 hrs/week; 2+ -> 1 hr/week
export const STRIKE_CAPS: Record<number, number | null> = {
  0: null,
  1: 7,
  2: 1,
  3: 1,
}
export const MAX_STRIKES_BEFORE_ACTION = 3

// Hard/soft skill categories for badges (proficiency: beginner, intermediate, advanced, expert)
export const SKILL_CATEGORIES_HARD = [
  'Programming', 'Design', 'Writing', 'Fitness', 'Music', 'Business', 'Language', 'Data', 'Marketing', 'Yoga', 'Other',
] as const
export const SKILL_CATEGORIES_SOFT = [
  'Communication', 'Leadership', 'Problem Solving', 'Time Management', 'Creativity', 'Adaptability', 'Empathy', 'Other',
] as const
export const SKILL_LEVELS = ['beginner', 'intermediate', 'advanced', 'expert'] as const

export interface Category {
  id: string
  name: string
  icon: LucideIcon
  description: string
}

export const CATEGORIES: Category[] = [
  { 
    id: 'tech', 
    name: 'Tech & Programming', 
    icon: Code,
    description: 'Software development, debugging, code review, and technical guidance'
  },
  { 
    id: 'design', 
    name: 'Design & Creative', 
    icon: Palette,
    description: 'UI/UX design, graphic design, branding, and visual feedback'
  },
  { 
    id: 'writing', 
    name: 'Writing & Content', 
    icon: PenTool,
    description: 'Copywriting, editing, content strategy, and proofreading'
  },
  { 
    id: 'fitness', 
    name: 'Fitness & Health', 
    icon: Dumbbell,
    description: 'Workout planning, nutrition advice, and wellness coaching'
  },
  { 
    id: 'advice', 
    name: 'Advice & Mentoring', 
    icon: MessageCircle,
    description: 'Career guidance, life coaching, and professional mentoring'
  },
  { 
    id: 'language', 
    name: 'Language & Translation', 
    icon: Globe,
    description: 'Language tutoring, translation, and localization help'
  },
  { 
    id: 'music', 
    name: 'Music & Audio', 
    icon: Music,
    description: 'Music lessons, audio production, and sound design'
  },
  { 
    id: 'business', 
    name: 'Business & Finance', 
    icon: Briefcase,
    description: 'Business consulting, financial planning, and strategy'
  },
]

export interface ReputationLevel {
  level: number
  name: string
  maxRate: number
  minHours: number
  minRating: number
  color: string
  description: string
}

export const REPUTATION_LEVELS: ReputationLevel[] = [
  {
    level: 1,
    name: 'Wanderer',
    maxRate: 1.0,
    minHours: 0,
    minRating: 0,
    color: 'bg-stone-500',
    description: 'Setting out on your first quest'
  },
  {
    level: 2,
    name: 'Scout',
    maxRate: 1.3,
    minHours: 50,
    minRating: 4.0,
    color: 'bg-emerald-600',
    description: '50+ hours with 4.0+ rating'
  },
  {
    level: 3,
    name: 'Ranger',
    maxRate: 1.5,
    minHours: 150,
    minRating: 4.3,
    color: 'bg-blue-700',
    description: '150+ hours with 4.3+ rating'
  },
  {
    level: 4,
    name: 'Champion',
    maxRate: 1.7,
    minHours: 300,
    minRating: 4.5,
    color: 'bg-purple-700',
    description: '300+ hours with 4.5+ rating'
  },
  {
    level: 5,
    name: 'Legend',
    maxRate: 2.0,
    minHours: 500,
    minRating: 4.7,
    color: 'bg-amber-500',
    description: '500+ hours with 4.7+ rating'
  },
]

export const CREDIT_PACKAGES = [
  { credits: 10, price: 10, popular: false },
  { credits: 25, price: 23, popular: true, savings: '8%' },
  { credits: 50, price: 43, popular: false, savings: '14%' },
  { credits: 100, price: 80, popular: false, savings: '20%' },
]

export const TAX_WITHHOLDING_RATE = 0.15 // 15% tax simulation

export const SIGNUP_BONUS_CREDITS = 5

export function getReputationLevel(totalHours: number, averageRating: number): ReputationLevel {
  // Find the highest level the user qualifies for
  for (let i = REPUTATION_LEVELS.length - 1; i >= 0; i--) {
    const level = REPUTATION_LEVELS[i]
    if (totalHours >= level.minHours && averageRating >= level.minRating) {
      return level
    }
  }
  return REPUTATION_LEVELS[0]
}

export function getNextLevel(currentLevel: number): ReputationLevel | null {
  if (currentLevel >= REPUTATION_LEVELS.length) return null
  return REPUTATION_LEVELS[currentLevel] // currentLevel is 1-indexed, array is 0-indexed
}

export function getLevelProgress(
  totalHours: number, 
  averageRating: number, 
  currentLevel: number
): { hoursProgress: number; ratingProgress: number } {
  const nextLevel = getNextLevel(currentLevel)
  if (!nextLevel) {
    return { hoursProgress: 100, ratingProgress: 100 }
  }
  
  const currentLevelData = REPUTATION_LEVELS[currentLevel - 1]
  const hoursRange = nextLevel.minHours - currentLevelData.minHours
  const ratingRange = nextLevel.minRating - currentLevelData.minRating
  
  const hoursProgress = Math.min(100, 
    ((totalHours - currentLevelData.minHours) / hoursRange) * 100
  )
  const ratingProgress = Math.min(100, 
    ((averageRating - currentLevelData.minRating) / ratingRange) * 100
  )
  
  return {
    hoursProgress: Math.max(0, hoursProgress),
    ratingProgress: Math.max(0, ratingProgress),
  }
}

export function formatCredits(amount: number): string {
  return amount.toFixed(1).replace(/\.0$/, '')
}

export function calculateEarnings(minutes: number, rate: number): number {
  return (minutes / 60) * rate
}
