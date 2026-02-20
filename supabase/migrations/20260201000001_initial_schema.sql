-- PeerAssist Database Schema
-- Run this in your Supabase SQL editor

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

-- Enable RLS on all tables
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

-- Functions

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
    5.0 -- Signup bonus
  );
  
  -- Create signup bonus transaction
  INSERT INTO public.transactions (user_id, type, amount, description)
  VALUES (NEW.id, 'bonus', 5.0, 'Welcome bonus for joining HelpSwap!');

  -- Create welcome notification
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

-- Trigger for new user signup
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
  -- Check if session is completed and both parties rated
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
  
  -- Get sender's balance
  SELECT credit_balance INTO from_balance FROM public.users WHERE id = from_user FOR UPDATE;
  
  IF from_balance < amount THEN
    RETURN FALSE;
  END IF;
  
  -- Deduct from seeker
  UPDATE public.users SET credit_balance = credit_balance - amount WHERE id = from_user;
  
  -- Add to assistant
  UPDATE public.users SET credit_balance = credit_balance + amount WHERE id = to_user;
  
  -- Record transactions
  INSERT INTO public.transactions (user_id, type, amount, description)
  VALUES (from_user, 'spent', -amount, 'Payment for assistance session');
  
  INSERT INTO public.transactions (user_id, type, amount, description)
  VALUES (to_user, 'earned', amount, 'Earned from assistance session');
  
  -- Update session
  UPDATE public.sessions SET credits_transferred = amount WHERE id = p_session_id;
  
  -- Notify users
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
  -- Calculate new average rating
  SELECT COALESCE(AVG(rating), 0) INTO avg_rating
  FROM public.reviews
  WHERE reviewee_id = NEW.reviewee_id;
  
  -- Calculate total hours
  SELECT COALESCE(SUM(actual_minutes) / 60, 0) INTO total_hours
  FROM public.sessions
  WHERE assistant_id = NEW.reviewee_id AND status = 'completed';
  
  -- Determine reputation level
  new_level := CASE
    WHEN total_hours >= 500 AND avg_rating >= 4.7 THEN 5
    WHEN total_hours >= 300 AND avg_rating >= 4.5 THEN 4
    WHEN total_hours >= 150 AND avg_rating >= 4.3 THEN 3
    WHEN total_hours >= 50 AND avg_rating >= 4.0 THEN 2
    ELSE 1
  END;
  
  -- Update user
  UPDATE public.users
  SET 
    average_rating = avg_rating,
    total_hours_worked = total_hours,
    reputation_level = new_level
  WHERE id = NEW.reviewee_id;
  
  -- Check for level up notification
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

-- Trigger for updating stats after review
CREATE TRIGGER on_review_created
  AFTER INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_user_stats();

-- Enable realtime for relevant tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.sessions;
