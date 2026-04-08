-- Migration to ensure reposts table has correct structure
-- This fixes the "column reposts.original_post_id does not exist" error

-- First, check if the table exists and has the wrong column name
DO $$
BEGIN
    -- If reposts table exists with post_id instead of original_post_id, rename it
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'reposts' 
        AND column_name = 'post_id'
    ) AND NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'reposts' 
        AND column_name = 'original_post_id'
    ) THEN
        -- Rename post_id to original_post_id
        ALTER TABLE public.reposts RENAME COLUMN post_id TO original_post_id;
        RAISE NOTICE 'Renamed post_id to original_post_id in reposts table';
    END IF;
END $$;

-- Ensure the table exists with correct structure
CREATE TABLE IF NOT EXISTS public.reposts (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    original_post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    comment text,
    created_at timestamptz DEFAULT now() NOT NULL,
    UNIQUE(original_post_id, user_id)
);

-- Recreate indexes with correct names
DROP INDEX IF EXISTS public.reposts_post_id_idx;
CREATE INDEX IF NOT EXISTS reposts_original_post_id_idx ON public.reposts(original_post_id);
CREATE INDEX IF NOT EXISTS reposts_user_id_idx ON public.reposts(user_id);
CREATE INDEX IF NOT EXISTS reposts_created_at_idx ON public.reposts(created_at DESC);

-- Enable RLS
ALTER TABLE public.reposts ENABLE ROW LEVEL SECURITY;

-- Drop old policies if they exist
DROP POLICY IF EXISTS "Users can manage their own reposts" ON public.reposts;
DROP POLICY IF EXISTS "Users can view all reposts" ON public.reposts;

-- Create policies
CREATE POLICY "Users can manage their own reposts" ON public.reposts
    FOR ALL
    USING (auth.uid() = user_id);

CREATE POLICY "Users can view all reposts" ON public.reposts
    FOR SELECT
    USING (true);

-- Add helpful comment
COMMENT ON TABLE public.reposts IS 'Stores user reposts of posts with optional comments';
COMMENT ON COLUMN public.reposts.original_post_id IS 'Reference to the original post being reposted';
