-- Fix posts table missing columns
-- Migration: 088_fix_posts_table_columns.sql

DO $$
BEGIN
  -- Add missing columns to posts table if they don't exist
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'link_preview_data') THEN
    ALTER TABLE public.posts ADD COLUMN link_preview_data jsonb;
  END IF;
  
  -- Create post_views table if it doesn't exist
  IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'post_views') THEN
    CREATE TABLE public.post_views (
        id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
        post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
        viewer_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
        viewed_at timestamptz DEFAULT now() NOT NULL,
        created_at timestamptz DEFAULT now() NOT NULL
    );

    -- Create indexes
    CREATE INDEX idx_post_views_post_id ON public.post_views(post_id);
    CREATE INDEX idx_post_views_viewer_id ON public.post_views(viewer_id);
    CREATE INDEX idx_post_views_viewed_at ON public.post_views(viewed_at);

    -- Unique constraint to prevent duplicate views
    CREATE UNIQUE INDEX idx_post_views_unique ON public.post_views(post_id, viewer_id);

    -- Enable RLS
    ALTER TABLE public.post_views ENABLE ROW LEVEL SECURITY;

    -- RLS policies
    CREATE POLICY "post_views_select" ON public.post_views FOR SELECT USING (true);
    CREATE POLICY "post_views_insert" ON public.post_views FOR INSERT WITH CHECK (auth.uid() = viewer_id);

    -- Grant permissions
    GRANT ALL ON public.post_views TO authenticated;
  END IF;
END $$;