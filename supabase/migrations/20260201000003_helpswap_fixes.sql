-- HelpSwap fixes: self-application guard

-- Prevent users from applying to their own requests.
-- Drop the existing insert policy and replace it with one that adds the self-check.
DROP POLICY IF EXISTS "Users can create applications" ON public.applications;

CREATE POLICY "Users can create applications" ON public.applications
  FOR INSERT WITH CHECK (
    auth.uid() = assistant_id
    AND auth.uid() != (SELECT seeker_id FROM public.requests WHERE id = request_id)
  );
