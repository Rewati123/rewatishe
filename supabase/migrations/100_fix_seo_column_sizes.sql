-- ============================================================
-- Migration: 100_fix_seo_column_sizes.sql
-- Description: Widen og_title (95→300) and twitter_title (70→300)
--              on cms_content so long article titles don't exceed DB limits.
-- Run this against your Supabase project via the SQL editor or CLI:
--   supabase db push  (or paste directly in Supabase Dashboard → SQL Editor)
-- ============================================================

-- Fix cms_content columns
ALTER TABLE public.cms_content
  ALTER COLUMN og_title       TYPE VARCHAR(300),
  ALTER COLUMN twitter_title  TYPE VARCHAR(300);

-- Fix cms_seo table columns if it exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='cms_seo') THEN
    ALTER TABLE public.cms_seo
      ALTER COLUMN og_title       TYPE VARCHAR(300),
      ALTER COLUMN twitter_title  TYPE VARCHAR(300),
      ALTER COLUMN og_description TYPE VARCHAR(500),
      ALTER COLUMN meta_title     TYPE VARCHAR(300);
  END IF;
END $$;

COMMENT ON COLUMN public.cms_content.og_title      IS 'Open Graph title (up to 300 chars; ~95 is FB recommended max but long titles should not be truncated at DB level)';
COMMENT ON COLUMN public.cms_content.twitter_title IS 'Twitter/X card title (up to 300 chars)';
