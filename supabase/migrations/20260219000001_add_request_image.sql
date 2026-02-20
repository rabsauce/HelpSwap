-- Add image_url column to requests table
ALTER TABLE public.requests ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Create the storage bucket for request images
INSERT INTO storage.buckets (id, name, public)
VALUES ('request-images', 'request-images', true)
ON CONFLICT (id) DO NOTHING;

-- RLS: anyone can read (public bucket)
CREATE POLICY "Public read access for request images"
ON storage.objects FOR SELECT
USING (bucket_id = 'request-images');

-- RLS: authenticated users can upload (path must start with their user ID)
CREATE POLICY "Authenticated users can upload request images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'request-images'
  AND (storage.foldername(name))[1] = (auth.uid())::text
);

-- RLS: users can delete their own images
CREATE POLICY "Users can delete their own request images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'request-images'
  AND (storage.foldername(name))[1] = (auth.uid())::text
);
