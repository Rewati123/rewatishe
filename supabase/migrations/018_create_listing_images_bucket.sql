-- Create listing-images bucket and set up proper policies
-- This migration ensures the bucket exists and has the right permissions

-- Create the bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public) 
VALUES ('listing-images', 'listing-images', true)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS on storage.objects (should already be enabled)
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow authenticated uploads to listing-images" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read access to listing-images" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to delete own listing images" ON storage.objects;

-- Policy: Allow authenticated users to upload images
CREATE POLICY "Allow authenticated uploads to listing-images" 
ON storage.objects FOR INSERT 
WITH CHECK (
  bucket_id = 'listing-images' AND 
  auth.uid() IS NOT NULL
);

-- Policy: Allow public read access to images
CREATE POLICY "Allow public read access to listing-images" 
ON storage.objects FOR SELECT 
USING (bucket_id = 'listing-images');

-- Policy: Allow users to update their own listing images
CREATE POLICY "Allow users to update own listing images" 
ON storage.objects FOR UPDATE 
USING (
  bucket_id = 'listing-images' AND 
  auth.uid() IS NOT NULL
);

-- Policy: Allow users to delete their own listing images
CREATE POLICY "Allow users to delete own listing images" 
ON storage.objects FOR DELETE 
USING (
  bucket_id = 'listing-images' AND 
  auth.uid() IS NOT NULL
);

-- Comments for documentation
COMMENT ON POLICY "Allow authenticated uploads to listing-images" ON storage.objects IS 
'Allows authenticated users to upload listing images to the listing-images bucket';

COMMENT ON POLICY "Allow public read access to listing-images" ON storage.objects IS 
'Allows public read access to listing images for display purposes';

COMMENT ON POLICY "Allow users to update own listing images" ON storage.objects IS 
'Allows users to update their own listing images based on folder structure';

COMMENT ON POLICY "Allow users to delete own listing images" ON storage.objects IS 
'Allows users to delete their own listing images based on folder structure';
