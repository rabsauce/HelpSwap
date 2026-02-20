-- PartnerUp Seed Data
-- Run after migrations 001 and 002. Create test users via Auth first, then run this seed.

-- NDA templates (app-provided)
-- Only insert NDA templates if table is empty
INSERT INTO public.nda_templates (name, description, content_md)
SELECT 'Standard NDA', 'Basic mutual non-disclosure for project work.', 'This NDA is a placeholder. Replace with your legal template or link to a document.'
WHERE NOT EXISTS (SELECT 1 FROM public.nda_templates LIMIT 1);
INSERT INTO public.nda_templates (name, description, content_md)
SELECT 'Project NDA', 'For single-project confidential work.', 'Confidentiality terms for one project. Customize with your lawyer.'
WHERE (SELECT COUNT(*) FROM public.nda_templates) < 2;

-- Vision Years teams (elite teams) - run once
INSERT INTO public.vision_teams (name, description, max_members)
SELECT 'Tech Ideation', 'Top-rated tech partners for brainstorming and quick implementation help.', 5
WHERE NOT EXISTS (SELECT 1 FROM public.vision_teams WHERE name = 'Tech Ideation');
INSERT INTO public.vision_teams (name, description, max_members)
SELECT 'Design Sprint', 'Elite design partners for UI/UX and creative projects.', 4
WHERE NOT EXISTS (SELECT 1 FROM public.vision_teams WHERE name = 'Design Sprint');
INSERT INTO public.vision_teams (name, description, max_members)
SELECT 'Growth & Strategy', 'Business and strategy experts for hire as a team.', 5
WHERE NOT EXISTS (SELECT 1 FROM public.vision_teams WHERE name = 'Growth & Strategy');

-- Sample categories reference (not stored in DB, defined in code)
-- 'tech', 'design', 'writing', 'fitness', 'advice', 'language', 'music', 'business'

-- To seed user/request demo data, create test users via Supabase Auth, then update UUIDs below.

-- Example seed data (uncomment and update UUIDs after creating auth users):

/*
-- Update existing users with sample data
UPDATE public.users SET
  full_name = 'Sarah Chen',
  bio = 'Full-stack developer with 10+ years experience. I love helping others learn to code!',
  skills = ARRAY['JavaScript', 'React', 'Node.js', 'Python', 'TypeScript'],
  total_hours_worked = 250,
  average_rating = 4.8,
  reputation_level = 3,
  current_rate = 1.5,
  credit_balance = 125.50
WHERE id = 'USER_ID_1';

UPDATE public.users SET
  full_name = 'Marcus Johnson',
  bio = 'UX/UI Designer passionate about creating beautiful, intuitive interfaces.',
  skills = ARRAY['Figma', 'UI Design', 'UX Research', 'Prototyping', 'Design Systems'],
  total_hours_worked = 180,
  average_rating = 4.6,
  reputation_level = 3,
  current_rate = 1.5,
  credit_balance = 89.00
WHERE id = 'USER_ID_2';

UPDATE public.users SET
  full_name = 'Emily Rodriguez',
  bio = 'Professional copywriter and content strategist. Let me help you tell your story!',
  skills = ARRAY['Copywriting', 'Content Strategy', 'SEO', 'Blog Writing', 'Editing'],
  total_hours_worked = 75,
  average_rating = 4.4,
  reputation_level = 2,
  current_rate = 1.3,
  credit_balance = 42.00
WHERE id = 'USER_ID_3';

UPDATE public.users SET
  full_name = 'David Kim',
  bio = 'Certified personal trainer and nutrition coach. Ready to help you reach your goals!',
  skills = ARRAY['Fitness Training', 'Nutrition', 'Weight Loss', 'Strength Training', 'HIIT'],
  total_hours_worked = 320,
  average_rating = 4.9,
  reputation_level = 4,
  current_rate = 1.7,
  credit_balance = 210.00
WHERE id = 'USER_ID_4';

UPDATE public.users SET
  full_name = 'Alex Thompson',
  bio = 'New to the platform, excited to help with tech questions!',
  skills = ARRAY['Python', 'Data Analysis'],
  total_hours_worked = 5,
  average_rating = 4.0,
  reputation_level = 1,
  current_rate = 1.0,
  credit_balance = 15.00
WHERE id = 'USER_ID_5';

-- Sample requests
INSERT INTO public.requests (seeker_id, title, description, category, estimated_hours, status) VALUES
('USER_ID_5', 'Need help debugging React app', 'I have a React application that''s not rendering properly. Getting a "Cannot read property of undefined" error. Need someone experienced to help me figure out what''s wrong.', 'tech', 2, 'open'),
('USER_ID_3', 'Logo design for startup', 'Looking for a creative designer to help create a modern logo for my new tech startup. Should be clean, minimal, and memorable.', 'design', 4, 'open'),
('USER_ID_5', 'Proofread my thesis', 'I need someone to proofread and edit my 50-page master''s thesis on environmental science. Looking for grammar, clarity, and flow improvements.', 'writing', 6, 'open'),
('USER_ID_2', 'Personal training consultation', 'Want to start a new fitness routine but not sure where to begin. Looking for guidance on workout plans and nutrition basics.', 'fitness', 1, 'open'),
('USER_ID_3', 'Career advice for tech transition', 'Currently working in marketing but want to transition to product management. Looking for mentorship and guidance from someone in the field.', 'advice', 2, 'open');
*/

-- Note: The actual seeding should happen after real users sign up through the app.
-- The schema includes automatic user creation on signup via the handle_new_user trigger.
-- For development, create a few test accounts via the signup flow, then manually
-- update their profiles in Supabase dashboard or run UPDATE statements with real UUIDs.
