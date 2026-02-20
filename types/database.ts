export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          bio: string | null
          skills: string[]
          hard_skills?: Json
          soft_skills?: Json
          total_hours_worked: number
          average_rating: number
          reputation_level: number
          current_rate: number
          credit_balance: number
          stripe_account_id: string | null
          stripe_account_enabled: boolean
          strikes?: number
          weekly_session_cap_hours?: number | null
          past_sessions_visible?: boolean
          worked_with_visible?: boolean
          review_count?: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          skills?: string[]
          hard_skills?: Json
          soft_skills?: Json
          total_hours_worked?: number
          average_rating?: number
          reputation_level?: number
          current_rate?: number
          credit_balance?: number
          stripe_account_id?: string | null
          stripe_account_enabled?: boolean
          strikes?: number
          weekly_session_cap_hours?: number | null
          past_sessions_visible?: boolean
          worked_with_visible?: boolean
          review_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          skills?: string[]
          hard_skills?: Json
          soft_skills?: Json
          total_hours_worked?: number
          average_rating?: number
          reputation_level?: number
          current_rate?: number
          credit_balance?: number
          stripe_account_id?: string | null
          stripe_account_enabled?: boolean
          strikes?: number
          weekly_session_cap_hours?: number | null
          past_sessions_visible?: boolean
          worked_with_visible?: boolean
          review_count?: number
          created_at?: string
          updated_at?: string
        }
      }
      requests: {
        Row: {
          id: string
          seeker_id: string
          title: string
          description: string
          category: string
          estimated_hours: number
          status: 'open' | 'in_progress' | 'completed' | 'cancelled'
          skills_needed?: string[]
          requires_nda?: boolean
          nda_template_link?: string | null
          volunteer_eligible?: boolean
          image_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          seeker_id: string
          title: string
          description: string
          category: string
          estimated_hours: number
          status?: 'open' | 'in_progress' | 'completed' | 'cancelled'
          skills_needed?: string[]
          requires_nda?: boolean
          nda_template_link?: string | null
          volunteer_eligible?: boolean
          image_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          seeker_id?: string
          title?: string
          description?: string
          category?: string
          estimated_hours?: number
          status?: 'open' | 'in_progress' | 'completed' | 'cancelled'
          skills_needed?: string[]
          requires_nda?: boolean
          nda_template_link?: string | null
          volunteer_eligible?: boolean
          image_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      applications: {
        Row: {
          id: string
          request_id: string
          assistant_id: string
          proposed_rate: number
          message: string | null
          pitch: string | null
          learning_on_job: boolean
          status: 'pending' | 'accepted' | 'rejected'
          created_at: string
        }
        Insert: {
          id?: string
          request_id: string
          assistant_id: string
          proposed_rate: number
          message?: string | null
          pitch?: string | null
          learning_on_job?: boolean
          status?: 'pending' | 'accepted' | 'rejected'
          created_at?: string
        }
        Update: {
          id?: string
          request_id?: string
          assistant_id?: string
          proposed_rate?: number
          message?: string | null
          pitch?: string | null
          learning_on_job?: boolean
          status?: 'pending' | 'accepted' | 'rejected'
          created_at?: string
        }
      }
      sessions: {
        Row: {
          id: string
          request_id: string
          seeker_id: string
          assistant_id: string
          hourly_rate: number
          started_at: string | null
          ended_at: string | null
          actual_minutes: number
          credits_transferred: number
          status: 'pending' | 'active' | 'completed' | 'disputed' | 'cancelled'
          seeker_rated: boolean
          assistant_rated: boolean
          recording_audio: boolean
          recording_video: boolean
          is_rescue: boolean
          rescue_bonus_credits: number
          created_at: string
        }
        Insert: {
          id?: string
          request_id: string
          seeker_id: string
          assistant_id: string
          hourly_rate: number
          started_at?: string | null
          ended_at?: string | null
          actual_minutes?: number
          credits_transferred?: number
          status?: 'pending' | 'active' | 'completed' | 'disputed' | 'cancelled'
          seeker_rated?: boolean
          assistant_rated?: boolean
          recording_audio?: boolean
          recording_video?: boolean
          is_rescue?: boolean
          rescue_bonus_credits?: number
          created_at?: string
        }
        Update: {
          id?: string
          request_id?: string
          seeker_id?: string
          assistant_id?: string
          hourly_rate?: number
          started_at?: string | null
          ended_at?: string | null
          actual_minutes?: number
          credits_transferred?: number
          status?: 'pending' | 'active' | 'completed' | 'disputed' | 'cancelled'
          seeker_rated?: boolean
          assistant_rated?: boolean
          recording_audio?: boolean
          recording_video?: boolean
          is_rescue?: boolean
          rescue_bonus_credits?: number
          created_at?: string
        }
      }
      reviews: {
        Row: {
          id: string
          session_id: string
          reviewer_id: string
          reviewee_id: string
          rating: number
          comment: string | null
          commentary: string | null
          flagged: boolean
          flag_reason: string | null
          created_at: string
        }
        Insert: {
          id?: string
          session_id: string
          reviewer_id: string
          reviewee_id: string
          rating: number
          comment?: string | null
          commentary?: string | null
          flagged?: boolean
          flag_reason?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          session_id?: string
          reviewer_id?: string
          reviewee_id?: string
          rating?: number
          comment?: string | null
          commentary?: string | null
          flagged?: boolean
          flag_reason?: string | null
          created_at?: string
        }
      }
      transactions: {
        Row: {
          id: string
          user_id: string
          type: 'purchase' | 'earned' | 'spent' | 'cashout' | 'bonus'
          amount: number
          stripe_payment_id: string | null
          description: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: 'purchase' | 'earned' | 'spent' | 'cashout' | 'bonus'
          amount: number
          stripe_payment_id?: string | null
          description?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          type?: 'purchase' | 'earned' | 'spent' | 'cashout' | 'bonus'
          amount?: number
          stripe_payment_id?: string | null
          description?: string | null
          created_at?: string
        }
      }
      messages: {
        Row: {
          id: string
          session_id: string
          sender_id: string
          content: string
          created_at: string
        }
        Insert: {
          id?: string
          session_id: string
          sender_id: string
          content: string
          created_at?: string
        }
        Update: {
          id?: string
          session_id?: string
          sender_id?: string
          content?: string
          created_at?: string
        }
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type: 'application' | 'message' | 'session' | 'review' | 'credits' | 'system' | 'dispute' | 'report' | 'support' | 'vision_years' | 'strike'
          title: string
          content: string
          link: string | null
          read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: 'application' | 'message' | 'session' | 'review' | 'credits' | 'system' | 'dispute' | 'report' | 'support' | 'vision_years' | 'strike'
          title: string
          content: string
          link?: string | null
          read?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          type?: 'application' | 'message' | 'session' | 'review' | 'credits' | 'system' | 'dispute' | 'report' | 'support' | 'vision_years' | 'strike'
          title?: string
          content?: string
          link?: string | null
          read?: boolean
          created_at?: string
        }
      }
      review_flags: {
        Row: {
          id: string
          review_id: string
          reporter_id: string
          reason: string
          status: 'pending' | 'upheld' | 'dismissed'
          created_at: string
        }
        Insert: {
          id?: string
          review_id: string
          reporter_id: string
          reason: string
          status?: 'pending' | 'upheld' | 'dismissed'
          created_at?: string
        }
        Update: {
          id?: string
          review_id?: string
          reporter_id?: string
          reason?: string
          status?: 'pending' | 'upheld' | 'dismissed'
          created_at?: string
        }
      }
      session_upload_logs: {
        Row: {
          id: string
          session_id: string
          uploaded_by: string
          log_type: 'video' | 'file' | 'link'
          description: string | null
          external_link: string | null
          created_at: string
        }
        Insert: {
          id?: string
          session_id: string
          uploaded_by: string
          log_type: 'video' | 'file' | 'link'
          description?: string | null
          external_link?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          session_id?: string
          uploaded_by?: string
          log_type?: 'video' | 'file' | 'link'
          description?: string | null
          external_link?: string | null
          created_at?: string
        }
      }
      reports: {
        Row: {
          id: string
          session_id: string
          reporter_id: string
          reported_id: string
          reason: string
          details: string | null
          status: 'pending' | 'approved' | 'rejected'
          credits_refunded: boolean
          rescuer_session_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          session_id: string
          reporter_id: string
          reported_id: string
          reason: string
          details?: string | null
          status?: 'pending' | 'approved' | 'rejected'
          credits_refunded?: boolean
          rescuer_session_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          session_id?: string
          reporter_id?: string
          reported_id?: string
          reason?: string
          details?: string | null
          status?: 'pending' | 'approved' | 'rejected'
          credits_refunded?: boolean
          rescuer_session_id?: string | null
          created_at?: string
        }
      }
      support_tickets: {
        Row: {
          id: string
          user_id: string
          subject: string
          message: string
          status: 'open' | 'in_progress' | 'resolved'
          admin_notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          subject: string
          message: string
          status?: 'open' | 'in_progress' | 'resolved'
          admin_notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          subject?: string
          message?: string
          status?: 'open' | 'in_progress' | 'resolved'
          admin_notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      vision_teams: {
        Row: {
          id: string
          name: string
          description: string | null
          max_members: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          max_members?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          max_members?: number
          created_at?: string
          updated_at?: string
        }
      }
      vision_team_members: {
        Row: {
          id: string
          team_id: string
          user_id: string
          role: string | null
          joined_at: string
        }
        Insert: {
          id?: string
          team_id: string
          user_id: string
          role?: string | null
          joined_at?: string
        }
        Update: {
          id?: string
          team_id?: string
          user_id?: string
          role?: string | null
          joined_at?: string
        }
      }
      vision_hire_requests: {
        Row: {
          id: string
          seeker_id: string
          team_id: string
          title: string
          description: string
          estimated_hours: number
          premium_rate_multiplier: number
          is_family_business: boolean
          status: 'open' | 'accepted' | 'in_progress' | 'completed' | 'cancelled'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          seeker_id: string
          team_id: string
          title: string
          description: string
          estimated_hours: number
          premium_rate_multiplier?: number
          is_family_business?: boolean
          status?: 'open' | 'accepted' | 'in_progress' | 'completed' | 'cancelled'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          seeker_id?: string
          team_id?: string
          title?: string
          description?: string
          estimated_hours?: number
          premium_rate_multiplier?: number
          is_family_business?: boolean
          status?: 'open' | 'accepted' | 'in_progress' | 'completed' | 'cancelled'
          created_at?: string
          updated_at?: string
        }
      }
      calendar_integrations: {
        Row: {
          id: string
          user_id: string
          provider: 'google' | 'apple'
          access_token_encrypted: string | null
          refresh_token_encrypted: string | null
          calendar_id: string | null
          enabled: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          provider: 'google' | 'apple'
          access_token_encrypted?: string | null
          refresh_token_encrypted?: string | null
          calendar_id?: string | null
          enabled?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          provider?: 'google' | 'apple'
          access_token_encrypted?: string | null
          refresh_token_encrypted?: string | null
          calendar_id?: string | null
          enabled?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      availability_slots: {
        Row: {
          id: string
          user_id: string
          slot_type: 'available' | 'needed'
          start_at: string
          end_at: string
          recurrence_rule: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          slot_type: 'available' | 'needed'
          start_at: string
          end_at: string
          recurrence_rule?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          slot_type?: 'available' | 'needed'
          start_at?: string
          end_at?: string
          recurrence_rule?: string | null
          created_at?: string
        }
      }
      nda_templates: {
        Row: {
          id: string
          name: string
          description: string | null
          download_url: string | null
          content_md: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          download_url?: string | null
          content_md?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          download_url?: string | null
          content_md?: string | null
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      transfer_credits: {
        Args: {
          from_user: string
          to_user: string
          amount: number
          p_session_id: string
        }
        Returns: boolean
      }
      update_user_stats: {
        Args: {
          user_id: string
        }
        Returns: void
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}

// Skill badge shape (stored in hard_skills / soft_skills JSONB)
export interface SkillBadge {
  name: string
  category?: string
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert'
}

// Convenience types
export type User = Database['public']['Tables']['users']['Row']
export type Request = Database['public']['Tables']['requests']['Row']
export type Application = Database['public']['Tables']['applications']['Row']
export type Session = Database['public']['Tables']['sessions']['Row']
export type Review = Database['public']['Tables']['reviews']['Row']
export type Transaction = Database['public']['Tables']['transactions']['Row']
export type Message = Database['public']['Tables']['messages']['Row']
export type Notification = Database['public']['Tables']['notifications']['Row']
export type ReviewFlag = Database['public']['Tables']['review_flags']['Row']
export type SessionUploadLog = Database['public']['Tables']['session_upload_logs']['Row']
export type Report = Database['public']['Tables']['reports']['Row']
export type SupportTicket = Database['public']['Tables']['support_tickets']['Row']
export type VisionTeam = Database['public']['Tables']['vision_teams']['Row']
export type VisionTeamMember = Database['public']['Tables']['vision_team_members']['Row']
export type VisionHireRequest = Database['public']['Tables']['vision_hire_requests']['Row']
export type CalendarIntegration = Database['public']['Tables']['calendar_integrations']['Row']
export type AvailabilitySlot = Database['public']['Tables']['availability_slots']['Row']
export type NdaTemplate = Database['public']['Tables']['nda_templates']['Row']

// Extended types with relations
export type RequestWithSeeker = Request & {
  seeker: User
}

export type ApplicationWithAssistant = Application & {
  assistant: User
}

export type SessionWithUsers = Session & {
  seeker: User
  assistant: User
  request: Request
}

export type ReviewWithUsers = Review & {
  reviewer: User
  reviewee: User
}
