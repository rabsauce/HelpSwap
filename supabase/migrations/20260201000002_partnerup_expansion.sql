-- HelpSwap expansion: skills, NDA, recording, strikes, vision years, calendar, pitches, reviews, support

-- Users: add hard/soft skills (JSONB for proficiency), strikes, session cap, visibility prefs
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS hard_skills JSONB DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS soft_skills JSONB DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS strikes INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS weekly_session_cap_hours DECIMAL(4,2), -- null = no cap; 7 or 1 when restricted
  ADD COLUMN IF NOT EXISTS past_sessions_visible BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS worked_with_visible BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS review_count INTEGER DEFAULT 0;

-- Requests: skills_needed, NDA, volunteer_eligible (for earning first credit)
ALTER TABLE public.requests
  ADD COLUMN IF NOT EXISTS skills_needed TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS requires_nda BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS nda_template_link TEXT,
  ADD COLUMN IF NOT EXISTS volunteer_eligible BOOLEAN DEFAULT false;

-- Applications: pitch (paragraph for non-matching bids), learning_on_job offer
ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS pitch TEXT,
  ADD COLUMN IF NOT EXISTS learning_on_job BOOLEAN DEFAULT false;

-- Sessions: recording prefs, rescuer (for reassigned sessions), rescue_bonus
ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS recording_audio BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS recording_video BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_rescue BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS rescue_bonus_credits DECIMAL(10,2) DEFAULT 0;

-- Reviews: commentary (longer post-session feedback), flagged for unfair review
ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS commentary TEXT,
  ADD COLUMN IF NOT EXISTS flagged BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS flag_reason TEXT;

-- Review flags table (for "Karen tax" / pattern detection)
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

-- Session upload logs (log that "video uploaded at time X" without storing media)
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

-- Reports (bad experience -> refund, assign rescuer)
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

-- Support tickets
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

-- Vision Years: teams (elite helpers)
CREATE TABLE IF NOT EXISTS public.vision_teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  max_members INTEGER NOT NULL DEFAULT 5,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Vision Years: team members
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

-- Vision Years: team hire requests (businesses hire teams at premium rate)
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

-- Calendar integrations (tokens for Google/Apple)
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

-- Availability slots (helpers set available; seekers set needed)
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

-- NDA templates (app-provided)
CREATE TABLE IF NOT EXISTS public.nda_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  download_url TEXT,
  content_md TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notifications: extend type check (drop existing check and add new one)
ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check CHECK (type IN (
  'application', 'message', 'session', 'review', 'credits', 'system',
  'dispute', 'report', 'support', 'vision_years', 'strike'
));

-- RLS for new tables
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

-- Update handle_new_user for HelpSwap branding and signup bonus message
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

-- Function: update review_count on users when review is added or removed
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

-- Realtime for new tables (optional)
-- ALTER PUBLICATION supabase_realtime ADD TABLE public.support_tickets;