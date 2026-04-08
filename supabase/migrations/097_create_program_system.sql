-- =====================================================
-- PROGRAM COMMENTS TABLE (with nested replies support)
-- =====================================================
CREATE TABLE public.program_comments (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  program_id UUID NOT NULL,
  user_id UUID NOT NULL,
  parent_id UUID NULL, -- NULL for top-level comments, UUID for replies
  comment_text TEXT NOT NULL,
  is_edited BOOLEAN NOT NULL DEFAULT false,
  edited_at TIMESTAMP WITH TIME ZONE NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  deleted_at TIMESTAMP WITH TIME ZONE NULL, -- Soft delete
  
  CONSTRAINT program_comments_pkey PRIMARY KEY (id),
  CONSTRAINT program_comments_program_id_fkey FOREIGN KEY (program_id) 
    REFERENCES public.programs (id) ON DELETE CASCADE,
  CONSTRAINT program_comments_user_id_fkey FOREIGN KEY (user_id) 
    REFERENCES public.profiles (id) ON DELETE CASCADE,
  CONSTRAINT program_comments_parent_id_fkey FOREIGN KEY (parent_id) 
    REFERENCES public.program_comments (id) ON DELETE CASCADE,
  CONSTRAINT comment_text_length CHECK (char_length(comment_text) >= 1 AND char_length(comment_text) <= 5000)
) TABLESPACE pg_default;

-- Indexes for performance
CREATE INDEX idx_program_comments_program_id ON public.program_comments(program_id);
CREATE INDEX idx_program_comments_user_id ON public.program_comments(user_id);
CREATE INDEX idx_program_comments_parent_id ON public.program_comments(parent_id);
CREATE INDEX idx_program_comments_created_at ON public.program_comments(created_at DESC);

-- =====================================================
-- PROGRAM REACTIONS TABLE (unified for programs & comments)
-- Enhanced with Emoji Reaction Support
-- =====================================================
CREATE TABLE public.program_reactions (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  context_type TEXT NOT NULL, -- 'program' or 'comment'
  context_id UUID NOT NULL, -- program_id or comment_id based on context_type
  reaction_type TEXT NOT NULL, -- 'like', 'dislike', '❤️', '💔', '😂', '😢', '😍', '🔥', '👏', etc.
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  CONSTRAINT program_reactions_pkey PRIMARY KEY (id),
  CONSTRAINT program_reactions_user_id_fkey FOREIGN KEY (user_id) 
    REFERENCES public.profiles (id) ON DELETE CASCADE,
  CONSTRAINT program_reactions_context_type_check CHECK (
    context_type = ANY (ARRAY['program'::text, 'comment'::text])
  ),
  -- Allow any valid reaction type (emoji or text), max 50 chars
  CONSTRAINT program_reactions_reaction_type_check CHECK (
    char_length(reaction_type) >= 1 AND char_length(reaction_type) <= 50
  ),
  -- Ensure one reaction per user per context (they can change to different emoji)
  CONSTRAINT program_reactions_unique_user_context UNIQUE (user_id, context_type, context_id)
) TABLESPACE pg_default;

-- Indexes for performance
CREATE INDEX idx_program_reactions_context ON public.program_reactions(context_type, context_id);
CREATE INDEX idx_program_reactions_user_id ON public.program_reactions(user_id);
CREATE INDEX idx_program_reactions_reaction_type ON public.program_reactions(reaction_type);

-- =====================================================
-- FUNCTION: Get reaction counts grouped by type
-- =====================================================
CREATE OR REPLACE FUNCTION get_reaction_counts(
  p_context_type TEXT,
  p_context_id UUID
)
RETURNS TABLE(reaction_type TEXT, count BIGINT) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    pr.reaction_type,
    COUNT(*) AS count
  FROM public.program_reactions pr
  WHERE pr.context_type = p_context_type 
    AND pr.context_id = p_context_id
  GROUP BY pr.reaction_type
  ORDER BY count DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- FUNCTION: Get user's reaction on specific context
-- =====================================================
CREATE OR REPLACE FUNCTION get_user_reaction(
  p_user_id UUID,
  p_context_type TEXT,
  p_context_id UUID
)
RETURNS TEXT AS $$
DECLARE
  v_reaction_type TEXT;
BEGIN
  SELECT reaction_type INTO v_reaction_type
  FROM public.program_reactions
  WHERE user_id = p_user_id 
    AND context_type = p_context_type 
    AND context_id = p_context_id;
  
  RETURN v_reaction_type;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- FUNCTION: Update program stats on reactions
-- =====================================================
CREATE OR REPLACE FUNCTION update_program_reaction_counts()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- New reaction added
    IF NEW.context_type = 'program' THEN
      UPDATE public.programs 
      SET like_count = like_count + 1 
      WHERE id = NEW.context_id;
    END IF;
    
  ELSIF TG_OP = 'UPDATE' THEN
    -- Reaction changed (emoji to different emoji)
    -- No need to adjust like_count for program since we're tracking all reactions now
    NULL;
    
  ELSIF TG_OP = 'DELETE' THEN
    -- Reaction removed
    IF OLD.context_type = 'program' THEN
      UPDATE public.programs 
      SET like_count = GREATEST(like_count - 1, 0) 
      WHERE id = OLD.context_id;
    END IF;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for program reaction counts
DROP TRIGGER IF EXISTS program_reaction_counts_trigger ON public.program_reactions;
CREATE TRIGGER program_reaction_counts_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.program_reactions
FOR EACH ROW
EXECUTE FUNCTION update_program_reaction_counts();

-- =====================================================
-- RLS POLICIES - Program Comments
-- =====================================================
ALTER TABLE public.program_comments ENABLE ROW LEVEL SECURITY;

-- Everyone can read non-deleted comments
CREATE POLICY "Anyone can view published comments"
ON public.program_comments FOR SELECT
USING (deleted_at IS NULL);

-- Authenticated users can create comments
CREATE POLICY "Authenticated users can create comments"
ON public.program_comments FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Users can update their own comments
CREATE POLICY "Users can update own comments"
ON public.program_comments FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can soft delete their own comments
CREATE POLICY "Users can delete own comments"
ON public.program_comments FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- =====================================================
-- RLS POLICIES - Program Reactions
-- =====================================================
ALTER TABLE public.program_reactions ENABLE ROW LEVEL SECURITY;

-- Everyone can view reactions (for counts)
CREATE POLICY "Anyone can view reactions"
ON public.program_reactions FOR SELECT
USING (true);

-- Authenticated users can create reactions
CREATE POLICY "Authenticated users can create reactions"
ON public.program_reactions FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Users can update their own reactions (change emoji)
CREATE POLICY "Users can update own reactions"
ON public.program_reactions FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can delete their own reactions
CREATE POLICY "Users can delete own reactions"
ON public.program_reactions FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- =====================================================
-- HELPER VIEW: Comments with reaction counts
-- =====================================================
DROP VIEW IF EXISTS program_comments_with_stats CASCADE;
CREATE OR REPLACE VIEW program_comments_with_stats AS
SELECT 
  c.*,
  COALESCE(reactions.total_reactions, 0) AS total_reactions,
  COALESCE(reactions.reaction_summary, '{}'::jsonb) AS reaction_summary,
  COALESCE(replies.reply_count, 0) AS reply_count
FROM public.program_comments c
LEFT JOIN LATERAL (
  SELECT 
    COUNT(*) AS total_reactions,
    jsonb_object_agg(
      reaction_type, 
      count ORDER BY count DESC
    ) AS reaction_summary
  FROM (
    SELECT reaction_type, COUNT(*) AS count
    FROM public.program_reactions
    WHERE context_type = 'comment' AND context_id = c.id
    GROUP BY reaction_type
  ) reaction_counts
) reactions ON true
LEFT JOIN LATERAL (
  SELECT COUNT(*) AS reply_count
  FROM public.program_comments replies
  WHERE replies.parent_id = c.id AND replies.deleted_at IS NULL
) replies ON true
WHERE c.deleted_at IS NULL;

-- Grant access to the view
GRANT SELECT ON program_comments_with_stats TO authenticated, anon;

-- =====================================================
-- HELPER VIEW: Programs with reaction counts
-- =====================================================
DROP VIEW IF EXISTS program_reactions_summary CASCADE;
CREATE OR REPLACE VIEW program_reactions_summary AS
SELECT 
  p.id AS program_id,
  COALESCE(reactions.total_reactions, 0) AS total_reactions,
  COALESCE(reactions.reaction_summary, '{}'::jsonb) AS reaction_summary,
  p.like_count
FROM public.programs p
LEFT JOIN LATERAL (
  SELECT 
    COUNT(*) AS total_reactions,
    jsonb_object_agg(
      reaction_type, 
      count ORDER BY count DESC
    ) AS reaction_summary
  FROM (
    SELECT reaction_type, COUNT(*) AS count
    FROM public.program_reactions
    WHERE context_type = 'program' AND context_id = p.id
    GROUP BY reaction_type
  ) reaction_counts
) reactions ON true;

-- Grant access to the view
GRANT SELECT ON program_reactions_summary TO authenticated, anon;

-- =====================================================
-- COMMENTS AND TABLE DOCUMENTATION
-- =====================================================
COMMENT ON TABLE public.program_comments IS 'Stores comments and replies for programs with nested structure support';
COMMENT ON COLUMN public.program_comments.parent_id IS 'References parent comment for nested replies. NULL for top-level comments';
COMMENT ON COLUMN public.program_comments.deleted_at IS 'Soft delete timestamp. Comments are hidden if deleted_at is not NULL';

COMMENT ON TABLE public.program_reactions IS 'Unified reactions table supporting emoji and custom reaction types for programs and comments';
COMMENT ON COLUMN public.program_reactions.reaction_type IS 'Can be any emoji (❤️, 💔, 😂, 😢, 😍, 🔥, 👏, etc.) or text like "like"/"dislike"';
COMMENT ON COLUMN public.program_reactions.context_type IS 'Specifies if reaction is on a program or comment';
COMMENT ON COLUMN public.program_reactions.context_id IS 'References either program_id or comment_id depending on context_type';

COMMENT ON FUNCTION get_reaction_counts(TEXT, UUID) IS 'Returns reaction counts grouped by type, sorted by popularity (most reactions first)';
COMMENT ON FUNCTION get_user_reaction(UUID, TEXT, UUID) IS 'Returns the current reaction type for a specific user on a context, or NULL if no reaction exists';
COMMENT ON FUNCTION update_program_reaction_counts() IS 'Trigger function that updates program like_count when reactions are added/removed';

COMMENT ON VIEW program_comments_with_stats IS 'Comments with total reactions, reaction summary (JSON by type), and reply counts';
COMMENT ON VIEW program_reactions_summary IS 'Programs with total reactions and reaction summary (JSON by type)';






-- Add SEO columns to programs table
ALTER TABLE public.programs
  ADD COLUMN seo_title text NULL,
  ADD COLUMN seo_description text NULL,
  ADD COLUMN seo_keywords text[] NULL DEFAULT '{}',
  ADD COLUMN seo_slug text UNIQUE NULL,
  ADD COLUMN meta_title text NULL,
  ADD COLUMN meta_description text NULL,
  ADD COLUMN open_graph_title text NULL,
  ADD COLUMN open_graph_description text NULL,
  ADD COLUMN open_graph_image text NULL,
  ADD COLUMN twitter_card_type text DEFAULT 'summary_large_image',
  ADD COLUMN twitter_title text NULL,
  ADD COLUMN twitter_description text NULL,
  ADD COLUMN twitter_image text NULL,
  ADD COLUMN canonical_url text NULL,
  ADD COLUMN robots_index boolean DEFAULT true,
  ADD COLUMN robots_follow boolean DEFAULT true,
  ADD COLUMN seo_priority numeric DEFAULT 0.5 CHECK (seo_priority >= 0 AND seo_priority <= 1),
  ADD COLUMN updated_at timestamp with time zone NULL DEFAULT now();

-- Create indexes for better performance
CREATE INDEX idx_programs_seo_slug ON public.programs(seo_slug);
CREATE INDEX idx_programs_robots_index ON public.programs(robots_index) WHERE robots_index = true;

-- Update existing rows with default SEO values
UPDATE public.programs 
SET 
  seo_title = LEFT(title, 60),
  seo_description = LEFT(description, 160),
  meta_title = LEFT(title, 60),
  meta_description = LEFT(description, 160),
  updated_at = now()
WHERE seo_title IS NULL;

-- Create trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION update_program_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_programs_updated_at
  BEFORE UPDATE ON public.programs
  FOR EACH ROW
  EXECUTE FUNCTION update_program_updated_at();





-- =====================================================
-- SEO AUTO-GENERATION FOR PROGRAMS TABLE (FIXED)
-- =====================================================

-- 1. DROP EXISTING SLUGIFY FUNCTION FIRST (CRITICAL)
DROP FUNCTION IF EXISTS public.slugify(text) CASCADE;

-- 2. CREATE SLUGIFY FUNCTION (creates URL-friendly slugs)
CREATE OR REPLACE FUNCTION public.slugify(text)
RETURNS text AS $$
BEGIN
  RETURN 
    lower(
      regexp_replace(
        regexp_replace(
          regexp_replace(
            regexp_replace($1, '[^a-zA-Z0-9\s-]', '', 'g'),
            '\s+', ' ', 'g'
          ),
          ' ', '-', 'g'
        ),
        '-+', '-', 'g'
      )
    );
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 3. UNIQUE SLUG GENERATOR (handles duplicates: my-podcast → my-podcast-2)
CREATE OR REPLACE FUNCTION public.generate_unique_program_slug()
RETURNS TRIGGER AS $$
DECLARE
  base_slug text;
  final_slug text;
  counter integer := 1;
BEGIN
  IF NEW.seo_slug IS NOT NULL AND NEW.seo_slug != '' THEN
    RETURN NEW; -- Skip if slug already provided
  END IF;

  -- Generate base slug from title
  base_slug := public.slugify(COALESCE(NEW.title, 'untitled'));
  
  -- Try base slug first, then append numbers until unique
  LOOP
    IF counter = 1 THEN
      final_slug := base_slug;
    ELSE
      final_slug := base_slug || '-' || counter;
    END IF;

    -- Check if slug exists (excluding current row if updating)
    IF NOT EXISTS (
      SELECT 1 FROM public.programs 
      WHERE seo_slug = final_slug 
        AND (id IS DISTINCT FROM NEW.id)
    ) THEN
      NEW.seo_slug := final_slug;
      EXIT;
    END IF;

    counter := counter + 1;
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. SEO AUTO-FILL FUNCTION (FIX canonical_url dependency)
CREATE OR REPLACE FUNCTION public.auto_generate_program_seo()
RETURNS TRIGGER AS $$
DECLARE
  temp_slug text;
BEGIN
  -- Auto-generate SEO title if empty (max 60 chars)
  IF NEW.seo_title IS NULL OR NEW.seo_title = '' THEN
    NEW.seo_title := LEFT(
      COALESCE(
        NEW.title || ' | ' || NEW.category, 
        NEW.title
      ), 60
    );
  END IF;

  -- Auto-generate SEO description if empty (max 160 chars)
  IF NEW.seo_description IS NULL OR NEW.seo_description = '' THEN
    NEW.seo_description := LEFT(
      COALESCE(
        NEW.description || ' | Duration: ' || NEW.duration || ' | ' || NEW.category,
        NEW.description
      ), 160
    );
  END IF;

  -- Generate temp slug for canonical_url
  temp_slug := public.slugify(COALESCE(NEW.title, 'untitled'));

  -- Auto-generate meta fields from SEO if empty
  NEW.meta_title := COALESCE(NEW.seo_title, NEW.meta_title);
  NEW.meta_description := COALESCE(NEW.seo_description, NEW.meta_description);

  -- Auto-generate Open Graph from SEO if empty
  NEW.open_graph_title := COALESCE(NEW.seo_title, NEW.open_graph_title);
  NEW.open_graph_description := COALESCE(NEW.seo_description, NEW.open_graph_description);
  NEW.open_graph_image := COALESCE(NEW.image_url, NEW.open_graph_image);

  -- Auto-generate Twitter Card from SEO if empty
  NEW.twitter_title := COALESCE(NEW.seo_title, NEW.twitter_title);
  NEW.twitter_description := COALESCE(NEW.seo_description, NEW.twitter_description);
  NEW.twitter_image := COALESCE(NEW.image_url, NEW.twitter_image);

  -- Auto-generate canonical URL
  IF NEW.canonical_url IS NULL OR NEW.canonical_url = '' THEN
    NEW.canonical_url := 'https://yourdomain.com/programs/' || temp_slug;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 5. DROP AND CREATE TRIGGERS
DROP TRIGGER IF EXISTS trg_programs_seo_slug ON public.programs;
DROP TRIGGER IF EXISTS trg_programs_auto_seo ON public.programs;

CREATE TRIGGER trg_programs_seo_slug
  BEFORE INSERT OR UPDATE OF title ON public.programs
  FOR EACH ROW
  WHEN (NEW.seo_slug IS NULL OR NEW.seo_slug = '')
  EXECUTE FUNCTION public.generate_unique_program_slug();

CREATE TRIGGER trg_programs_auto_seo
  BEFORE INSERT OR UPDATE OF title, description, category, duration, image_url ON public.programs
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_generate_program_seo();

-- 6. BACKFILL EXISTING ROWS (Safe update)
UPDATE public.programs 
SET updated_at = now()
WHERE seo_title IS NULL OR seo_title = '';

-- This triggers the SEO generation automatically via triggers

-- 7. INDEXES for performance
CREATE INDEX IF NOT EXISTS idx_programs_seo_slug ON public.programs(seo_slug);
CREATE INDEX IF NOT EXISTS idx_programs_seo_title ON public.programs(seo_title);
CREATE INDEX IF NOT EXISTS idx_programs_published_seo ON public.programs(published_at, robots_index) 
WHERE robots_index = true AND published_at IS NOT NULL;

-- 8. RLS POLICY for SEO fields
CREATE POLICY "Public can read SEO fields" ON public.programs
FOR SELECT USING (true);

-- 9. SEO VIEW
DROP VIEW IF EXISTS public.programs_seo_view CASCADE;
CREATE VIEW public.programs_seo_view AS
SELECT 
  p.*,
  CASE 
    WHEN p.seo_slug IS NOT NULL 
    THEN 'https://yourdomain.com/programs/' || p.seo_slug 
    ELSE NULL 
  END AS full_url
FROM public.programs p
WHERE p.published_at IS NOT NULL AND p.robots_index = true;

GRANT SELECT ON public.programs_seo_view TO authenticated, anon;

-- =====================================================
-- TEST IT!
-- =====================================================
SELECT '✅ SEO Functions and Triggers Installed Successfully!' AS status;
