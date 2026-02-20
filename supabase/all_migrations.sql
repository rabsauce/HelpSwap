-- ============================================================
-- MIGRATION 1: Initial Schema
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (extends Supabase auth.users)
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  skills TEXT[] DEFAULT '{}',
  total_hours_worked INTEGER DEFAULT 0,
  average_rating DECIMAL(3,2) DEFAULT 0,
  reputation_level INTEGER DEFAULT 1,
  current_rate DECIMAL(3,2) DEFAULT 1.0,
  credit_balance DECIMAL(10,2) DEFAULT 0,
  stripe_account_id TEXT,
  stripe_account_enabled BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Requests table
CREATE TABLE public.requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  seeker_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  estimated_hours INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Applications table
CREATE TABLE public.applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES public.requests(id) ON DELETE CASCADE,
  assistant_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  proposed_rate DECIMAL(3,2) NOT NULL,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(request_id, assistant_id)
);

-- Sessions table
CREATE TABLE public.sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES public.requests(id) ON DELETE CASCADE,
  seeker_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  assistant_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  hourly_rate DECIMAL(3,2) NOT NULL,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  actual_minutes INTEGER DEFAULT 0,
  credits_transferred DECIMAL(10,2) DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'completed', 'disputed', 'cancelled')),
  seeker_rated BOOLEAN DEFAULT FALSE,
  assistant_rated BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reviews table
CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reviewee_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, reviewer_id)
);

-- Transactions table
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('purchase', 'earned', 'spent', 'cashout', 'bonus')),
  amount DECIMAL(10,2) NOT NULL,
  stripe_payment_id TEXT,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Messages table (for chat)
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notifications table
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('application', 'message', 'session', 'review', 'credits', 'system')),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  link TEXT,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_requests_seeker ON public.requests(seeker_id);
CREATE INDEX idx_requests_status ON public.requests(status);
CREATE INDEX idx_requests_category ON public.requests(category);
CREATE INDEX idx_applications_request ON public.applications(request_id);
CREATE INDEX idx_applications_assistant ON public.applications(assistant_id);
CREATE INDEX idx_sessions_seeker ON public.sessions(seeker_id);
CREATE INDEX idx_sessions_assistant ON public.sessions(assistant_id);
CREATE INDEX idx_sessions_status ON public.sessions(status);
CREATE INDEX idx_reviews_reviewee ON public.reviews(reviewee_id);
CREATE INDEX idx_transactions_user ON public.transactions(user_id);
CREATE INDEX idx_messages_session ON public.messages(session_id);
CREATE INDEX idx_notifications_user ON public.notifications(user_id);
CREATE INDEX idx_notifications_unread ON public.notifications(user_id) WHERE read = FALSE;

-- Row Level Security (RLS) Policies
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view all profiles" ON public.users
  FOR SELECT USING (true);
CREATE POLICY "Users can update their own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert their own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Requests policies
CREATE POLICY "Anyone can view open requests" ON public.requests
  FOR SELECT USING (true);
CREATE POLICY "Users can create their own requests" ON public.requests
  FOR INSERT WITH CHECK (auth.uid() = seeker_id);
CREATE POLICY "Seekers can update their own requests" ON public.requests
  FOR UPDATE USING (auth.uid() = seeker_id);
CREATE POLICY "Seekers can delete their own requests" ON public.requests
  FOR DELETE USING (auth.uid() = seeker_id);

-- Applications policies
CREATE POLICY "Seekers and assistants can view relevant applications" ON public.applications
  FOR SELECT USING (
    auth.uid() = assistant_id OR
    auth.uid() IN (SELECT seeker_id FROM public.requests WHERE id = request_id)
  );
CREATE POLICY "Users can create applications" ON public.applications
  FOR INSERT WITH CHECK (auth.uid() = assistant_id);
CREATE POLICY "Seekers can update application status" ON public.applications
  FOR UPDATE USING (
    auth.uid() IN (SELECT seeker_id FROM public.requests WHERE id = request_id)
  );

-- Sessions policies
CREATE POLICY "Participants can view their sessions" ON public.sessions
  FOR SELECT USING (auth.uid() = seeker_id OR auth.uid() = assistant_id);
CREATE POLICY "System can create sessions" ON public.sessions
  FOR INSERT WITH CHECK (auth.uid() = seeker_id);
CREATE POLICY "Participants can update their sessions" ON public.sessions
  FOR UPDATE USING (auth.uid() = seeker_id OR auth.uid() = assistant_id);

-- Reviews policies
CREATE POLICY "Anyone can view reviews" ON public.reviews
  FOR SELECT USING (true);
CREATE POLICY "Session participants can create reviews" ON public.reviews
  FOR INSERT WITH CHECK (
    auth.uid() = reviewer_id AND
    auth.uid() IN (
      SELECT seeker_id FROM public.sessions WHERE id = session_id
      UNION
      SELECT assistant_id FROM public.sessions WHERE id = session_id
    )
  );

-- Transactions policies
CREATE POLICY "Users can view their own transactions" ON public.transactions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can create transactions" ON public.transactions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Messages policies
CREATE POLICY "Session participants can view messages" ON public.messages
  FOR SELECT USING (
    auth.uid() IN (
      SELECT seeker_id FROM public.sessions WHERE id = session_id
      UNION
      SELECT assistant_id FROM public.sessions WHERE id = session_id
    )
  );
CREATE POLICY "Session participants can send messages" ON public.messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND
    auth.uid() IN (
      SELECT seeker_id FROM public.sessions WHERE id = session_id
      UNION
      SELECT assistant_id FROM public.sessions WHERE id = session_id
    )
  );

-- Notifications policies
CREATE POLICY "Users can view their own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own notifications" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);

-- Function to create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, avatar_url, credit_balance)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'avatar_url',
    5.0
  );
  INSERT INTO public.transactions (user_id, type, amount, description)
  VALUES (NEW.id, 'bonus', 5.0, 'Welcome bonus for joining HelpSwap!');
  INSERT INTO public.notifications (user_id, type, title, content)
  VALUES (
    NEW.id,
    'system',
    'Welcome to HelpSwap!',
    'You''ve received 5 free credits to start your adventure. Browse quests or offer your skills!'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to transfer credits securely
CREATE OR REPLACE FUNCTION public.transfer_credits(
  from_user UUID,
  to_user UUID,
  amount DECIMAL,
  p_session_id UUID
)
RETURNS BOOLEAN AS $$
DECLARE
  from_balance DECIMAL;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.sessions
    WHERE id = p_session_id
    AND status = 'completed'
    AND seeker_rated = TRUE
    AND assistant_rated = TRUE
    AND credits_transferred = 0
  ) THEN
    RETURN FALSE;
  END IF;
  SELECT credit_balance INTO from_balance FROM public.users WHERE id = from_user FOR UPDATE;
  IF from_balance < amount THEN
    RETURN FALSE;
  END IF;
  UPDATE public.users SET credit_balance = credit_balance - amount WHERE id = from_user;
  UPDATE public.users SET credit_balance = credit_balance + amount WHERE id = to_user;
  INSERT INTO public.transactions (user_id, type, amount, description)
  VALUES (from_user, 'spent', -amount, 'Payment for assistance session');
  INSERT INTO public.transactions (user_id, type, amount, description)
  VALUES (to_user, 'earned', amount, 'Earned from assistance session');
  UPDATE public.sessions SET credits_transferred = amount WHERE id = p_session_id;
  INSERT INTO public.notifications (user_id, type, title, content, link)
  VALUES (
    to_user,
    'credits',
    'Credits Received!',
    'You earned ' || amount || ' credits for your assistance.',
    '/wallet'
  );
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update user stats after review
CREATE OR REPLACE FUNCTION public.update_user_stats()
RETURNS TRIGGER AS $$
DECLARE
  avg_rating DECIMAL;
  total_hours INTEGER;
  new_level INTEGER;
BEGIN
  SELECT COALESCE(AVG(rating), 0) INTO avg_rating
  FROM public.reviews
  WHERE reviewee_id = NEW.reviewee_id;
  SELECT COALESCE(SUM(actual_minutes) / 60, 0) INTO total_hours
  FROM public.sessions
  WHERE assistant_id = NEW.reviewee_id AND status = 'completed';
  new_level := CASE
    WHEN total_hours >= 500 AND avg_rating >= 4.7 THEN 5
    WHEN total_hours >= 300 AND avg_rating >= 4.5 THEN 4
    WHEN total_hours >= 150 AND avg_rating >= 4.3 THEN 3
    WHEN total_hours >= 50 AND avg_rating >= 4.0 THEN 2
    ELSE 1
  END;
  UPDATE public.users
  SET
    average_rating = avg_rating,
    total_hours_worked = total_hours,
    reputation_level = new_level
  WHERE id = NEW.reviewee_id;
  IF new_level > (SELECT reputation_level FROM public.users WHERE id = NEW.reviewee_id) THEN
    INSERT INTO public.notifications (user_id, type, title, content, link)
    VALUES (
      NEW.reviewee_id,
      'system',
      'Level Up!',
      'Congratulations! You''ve reached reputation level ' || new_level || '!',
      '/profile/' || NEW.reviewee_id
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_review_created
  AFTER INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_user_stats();

ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.sessions;

-- ============================================================
-- MIGRATION 2: HelpSwap Expansion
-- ============================================================

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS hard_skills JSONB DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS soft_skills JSONB DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS strikes INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS weekly_session_cap_hours DECIMAL(4,2),
  ADD COLUMN IF NOT EXISTS past_sessions_visible BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS worked_with_visible BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS review_count INTEGER DEFAULT 0;

ALTER TABLE public.requests
  ADD COLUMN IF NOT EXISTS skills_needed TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS requires_nda BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS nda_template_link TEXT,
  ADD COLUMN IF NOT EXISTS volunteer_eligible BOOLEAN DEFAULT false;

ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS pitch TEXT,
  ADD COLUMN IF NOT EXISTS learning_on_job BOOLEAN DEFAULT false;

ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS recording_audio BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS recording_video BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_rescue BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS rescue_bonus_credits DECIMAL(10,2) DEFAULT 0;

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS commentary TEXT,
  ADD COLUMN IF NOT EXISTS flagged BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS flag_reason TEXT;

CREATE TABLE IF NOT EXISTS public.review_flags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  review_id UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'upheld', 'dismissed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_review_flags_review ON public.review_flags(review_id);
CREATE INDEX IF NOT EXISTS idx_review_flags_reporter ON public.review_flags(reporter_id);

CREATE TABLE IF NOT EXISTS public.session_upload_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  uploaded_by UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  log_type TEXT NOT NULL CHECK (log_type IN ('video', 'file', 'link')),
  description TEXT,
  external_link TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_session_upload_logs_session ON public.session_upload_logs(session_id);

CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reported_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  details TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  credits_refunded BOOLEAN DEFAULT false,
  rescuer_session_id UUID REFERENCES public.sessions(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_reports_session ON public.reports(session_id);
CREATE INDEX IF NOT EXISTS idx_reports_reporter ON public.reports(reporter_id);

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_support_tickets_user ON public.support_tickets(user_id);

CREATE TABLE IF NOT EXISTS public.vision_teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  max_members INTEGER NOT NULL DEFAULT 5,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.vision_team_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES public.vision_teams(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role TEXT,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(team_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_vision_team_members_team ON public.vision_team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_vision_team_members_user ON public.vision_team_members(user_id);

CREATE TABLE IF NOT EXISTS public.vision_hire_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  seeker_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES public.vision_teams(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  estimated_hours INTEGER NOT NULL,
  premium_rate_multiplier DECIMAL(3,2) DEFAULT 1.5,
  is_family_business BOOLEAN DEFAULT false,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'accepted', 'in_progress', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_vision_hire_requests_seeker ON public.vision_hire_requests(seeker_id);
CREATE INDEX IF NOT EXISTS idx_vision_hire_requests_team ON public.vision_hire_requests(team_id);

CREATE TABLE IF NOT EXISTS public.calendar_integrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('google', 'apple')),
  access_token_encrypted TEXT,
  refresh_token_encrypted TEXT,
  calendar_id TEXT,
  enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, provider)
);
CREATE INDEX IF NOT EXISTS idx_calendar_integrations_user ON public.calendar_integrations(user_id);

CREATE TABLE IF NOT EXISTS public.availability_slots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  slot_type TEXT NOT NULL CHECK (slot_type IN ('available', 'needed')),
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  recurrence_rule TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_availability_slots_user ON public.availability_slots(user_id);
CREATE INDEX IF NOT EXISTS idx_availability_slots_start ON public.availability_slots(start_at);

CREATE TABLE IF NOT EXISTS public.nda_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  download_url TEXT,
  content_md TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check CHECK (type IN (
  'application', 'message', 'session', 'review', 'credits', 'system',
  'dispute', 'report', 'support', 'vision_years', 'strike'
));

ALTER TABLE public.review_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_upload_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vision_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vision_team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vision_hire_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nda_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own review flags" ON public.review_flags FOR SELECT USING (auth.uid() = reporter_id);
CREATE POLICY "Users can create review flags" ON public.review_flags FOR INSERT WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Session participants can view upload logs" ON public.session_upload_logs FOR SELECT USING (
  auth.uid() IN (SELECT seeker_id FROM public.sessions WHERE id = session_id UNION SELECT assistant_id FROM public.sessions WHERE id = session_id)
);
CREATE POLICY "Session participants can create upload logs" ON public.session_upload_logs FOR INSERT WITH CHECK (
  auth.uid() = uploaded_by
);

CREATE POLICY "Users can view own reports" ON public.reports FOR SELECT USING (auth.uid() = reporter_id);
CREATE POLICY "Users can create reports" ON public.reports FOR INSERT WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Users can view own support tickets" ON public.support_tickets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create support tickets" ON public.support_tickets FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own support tickets" ON public.support_tickets FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Anyone can view vision teams" ON public.vision_teams FOR SELECT USING (true);
CREATE POLICY "Anyone can view vision team members" ON public.vision_team_members FOR SELECT USING (true);
CREATE POLICY "Anyone can view vision hire requests" ON public.vision_hire_requests FOR SELECT USING (true);
CREATE POLICY "Users can create vision hire requests" ON public.vision_hire_requests FOR INSERT WITH CHECK (auth.uid() = seeker_id);

CREATE POLICY "Users can manage own calendar integrations" ON public.calendar_integrations FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own availability slots" ON public.availability_slots FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Anyone can view NDA templates" ON public.nda_templates FOR SELECT USING (true);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, avatar_url, credit_balance)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'avatar_url',
    5.0
  );
  INSERT INTO public.transactions (user_id, type, amount, description)
  VALUES (NEW.id, 'bonus', 5.0, 'Welcome bonus for joining HelpSwap!');
  INSERT INTO public.notifications (user_id, type, title, content)
  VALUES (
    NEW.id,
    'system',
    'Welcome to HelpSwap!',
    'You''ve received 5 free credits to start your adventure. Help others to earn more, or post your first quest!'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.update_user_review_count()
RETURNS TRIGGER AS $$
DECLARE
  target_id UUID;
BEGIN
  IF TG_OP = 'INSERT' THEN
    target_id := NEW.reviewee_id;
  ELSE
    target_id := OLD.reviewee_id;
  END IF;
  UPDATE public.users
  SET review_count = (SELECT COUNT(*) FROM public.reviews WHERE reviewee_id = target_id)
  WHERE id = target_id;
  IF TG_OP = 'INSERT' THEN RETURN NEW; ELSE RETURN OLD; END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_review_created_count ON public.reviews;
CREATE TRIGGER on_review_created_count
  AFTER INSERT OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_user_review_count();

-- ============================================================
-- MIGRATION 3: Self-application guard
-- ============================================================

DROP POLICY IF EXISTS "Users can create applications" ON public.applications;

CREATE POLICY "Users can create applications" ON public.applications
  FOR INSERT WITH CHECK (
    auth.uid() = assistant_id
    AND auth.uid() != (SELECT seeker_id FROM public.requests WHERE id = request_id)
  );

-- ============================================================
-- SEED: Create profile for existing test user
-- ============================================================

INSERT INTO public.users (id, email, full_name, credit_balance)
VALUES (
  '72b050b8-5ffe-447d-b4e2-dcf4d4920edc',
  'testuser@gmail.com',
  'Test User',
  5.0
);

INSERT INTO public.transactions (user_id, type, amount, description)
VALUES ('72b050b8-5ffe-447d-b4e2-dcf4d4920edc', 'bonus', 5.0, 'Welcome bonus for joining HelpSwap!');
