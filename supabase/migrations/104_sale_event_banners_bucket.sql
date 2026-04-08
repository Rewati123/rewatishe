-- ============================================================
-- Migration 104: Sale-Event Banners — Supabase Storage bucket + RLS
-- ============================================================
--
-- Bucket: sale-event-banners  (public)
-- Max file size : 5 MB
-- Accepted types: JPEG, PNG, WebP
--
-- Paths inside the bucket follow the pattern:
--   events/<eventId>/banner_<timestamp>.<ext>
--   events/unsaved/banner_<timestamp>.<ext>   ← pre-save uploads
--
-- Policies:
--   • Anyone (including anon) can SELECT (read public URLs)
--   • Only Role = 'A' (Admin) can INSERT / UPDATE / DELETE
-- ============================================================

-- ── 1. Create the bucket ─────────────────────────────────────────────────────

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'sale-event-banners',
  'sale-event-banners',
  true,
  5242880,          -- 5 MB
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- ── 2. RLS guard ─────────────────────────────────────────────────────────────

ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Drop stale policies so re-running this migration is idempotent
DROP POLICY IF EXISTS "sale-event-banners: public read"  ON storage.objects;
DROP POLICY IF EXISTS "sale-event-banners: admin upload" ON storage.objects;
DROP POLICY IF EXISTS "sale-event-banners: admin update" ON storage.objects;
DROP POLICY IF EXISTS "sale-event-banners: admin delete" ON storage.objects;

-- Anyone can read banners (bucket is public; belt-and-braces)
CREATE POLICY "sale-event-banners: public read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'sale-event-banners');

-- Only admins can upload new banner files
CREATE POLICY "sale-event-banners: admin upload"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'sale-event-banners'
    AND public.get_profile_role(auth.uid()) = 'A'
  );

-- Only admins can replace/overwrite banner files
CREATE POLICY "sale-event-banners: admin update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'sale-event-banners'
    AND public.get_profile_role(auth.uid()) = 'A'
  );

-- Only admins can delete banner files
CREATE POLICY "sale-event-banners: admin delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'sale-event-banners'
    AND public.get_profile_role(auth.uid()) = 'A'
  );
