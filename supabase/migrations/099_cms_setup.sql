-- ============================================================
-- Migration: 003_cms_setup.sql
-- Description: Content Management System — Tables, RLS & Storage
-- Dependencies: 001_initial_auth_setup.sql, 002_create_profiles_table.sql
-- Roles inherited from profiles: A=Admin, V=Vendor, U=User
-- Naming: every table prefixed with cms_ to avoid conflicts
-- ============================================================


-- ============================================================
-- CLEANUP (safe re-run)
-- ============================================================
DROP TABLE IF EXISTS public.cms_content_tag_map  CASCADE;
DROP TABLE IF EXISTS public.cms_content_versions CASCADE;
DROP TABLE IF EXISTS public.cms_content_media    CASCADE;
DROP TABLE IF EXISTS public.cms_blog_comments    CASCADE;
DROP TABLE IF EXISTS public.cms_blog_likes       CASCADE;
DROP TABLE IF EXISTS public.cms_content          CASCADE;
DROP TABLE IF EXISTS public.cms_categories       CASCADE;
DROP TABLE IF EXISTS public.cms_tags             CASCADE;
DROP TABLE IF EXISTS public.cms_media            CASCADE;

DROP TYPE IF EXISTS cms_content_type   CASCADE;
DROP TYPE IF EXISTS cms_content_status CASCADE;
DROP TYPE IF EXISTS cms_media_type     CASCADE;


-- ============================================================
-- ENUMS
-- ============================================================
CREATE TYPE cms_content_type AS ENUM (
  'post',          -- Blog post / article
  'page',          -- Static page (About, Contact…)
  'product',       -- Vendor product listing
  'announcement'   -- Site-wide notice
);

CREATE TYPE cms_content_status AS ENUM (
  'draft',       -- Being written, not visible
  'review',      -- Submitted for admin/editor review
  'scheduled',   -- Will auto-publish at scheduled_at
  'published',   -- Live and visible to public
  'archived'     -- Hidden but kept for records
);

CREATE TYPE cms_media_type AS ENUM (
  'image', 'video', 'document', 'audio', 'other'
);


-- ============================================================
-- 1. CMS_CATEGORIES  (hierarchical, self-referencing)
-- ============================================================
CREATE TABLE public.cms_categories (
  id          UUID         DEFAULT gen_random_uuid() PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  slug        VARCHAR(120) NOT NULL UNIQUE,
  description TEXT,
  parent_id   UUID         REFERENCES public.cms_categories(id) ON DELETE SET NULL,
  cover_url   TEXT,
  sort_order  INTEGER      DEFAULT 0    NOT NULL,
  is_active   BOOLEAN      DEFAULT true NOT NULL,
  created_by  UUID         REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ  DEFAULT now() NOT NULL,
  updated_at  TIMESTAMPTZ  DEFAULT now() NOT NULL
);

CREATE INDEX idx_cms_categories_slug      ON public.cms_categories(slug);
CREATE INDEX idx_cms_categories_parent_id ON public.cms_categories(parent_id) WHERE parent_id IS NOT NULL;
CREATE INDEX idx_cms_categories_active    ON public.cms_categories(is_active);

COMMENT ON TABLE public.cms_categories IS 'Hierarchical content categories (self-referencing via parent_id)';


-- ============================================================
-- 2. CMS_TAGS
-- ============================================================
CREATE TABLE public.cms_tags (
  id         UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  name       VARCHAR(60) NOT NULL UNIQUE,
  slug       VARCHAR(80) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_cms_tags_slug ON public.cms_tags(slug);

COMMENT ON TABLE public.cms_tags IS 'Flat tag list for content labelling';


-- ============================================================
-- 3. CMS_MEDIA  (media library — files stored in Supabase Storage)
-- ============================================================
CREATE TABLE public.cms_media (
  id           UUID           DEFAULT gen_random_uuid() PRIMARY KEY,
  uploaded_by  UUID           REFERENCES auth.users(id) ON DELETE SET NULL,

  file_name    VARCHAR(255)   NOT NULL,
  file_size    BIGINT         NOT NULL,
  mime_type    VARCHAR(100)   NOT NULL,
  media_type   cms_media_type NOT NULL DEFAULT 'other',

  -- Supabase Storage reference
  bucket_id    VARCHAR(100)   NOT NULL,        -- 'cms-media' or 'cms-private'
  storage_path TEXT           NOT NULL UNIQUE, -- path inside bucket
  public_url   TEXT,                           -- populated after Supabase upload

  -- Image-specific
  width        INTEGER,
  height       INTEGER,
  alt_text     TEXT,
  caption      TEXT,

  folder       VARCHAR(255)   DEFAULT '/' NOT NULL,
  is_active    BOOLEAN        DEFAULT true NOT NULL,
  created_at   TIMESTAMPTZ    DEFAULT now() NOT NULL,
  updated_at   TIMESTAMPTZ    DEFAULT now() NOT NULL
);

CREATE INDEX idx_cms_media_uploaded_by ON public.cms_media(uploaded_by);
CREATE INDEX idx_cms_media_type        ON public.cms_media(media_type);
CREATE INDEX idx_cms_media_bucket      ON public.cms_media(bucket_id);
CREATE INDEX idx_cms_media_folder      ON public.cms_media(folder);
CREATE INDEX idx_cms_media_created_at  ON public.cms_media(created_at);

COMMENT ON TABLE  public.cms_media              IS 'Central media library; actual files live in Supabase Storage';
COMMENT ON COLUMN public.cms_media.bucket_id    IS 'Supabase bucket: cms-media (public) or cms-private';
COMMENT ON COLUMN public.cms_media.storage_path IS 'Path inside bucket e.g. images/2025/banner.jpg';


-- ============================================================
-- 4. CMS_CONTENT  (core content table)
-- ============================================================
CREATE TABLE public.cms_content (
  id              UUID               DEFAULT gen_random_uuid() PRIMARY KEY,
  author_id       UUID               NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  category_id     UUID               REFERENCES public.cms_categories(id) ON DELETE SET NULL,

  type            cms_content_type   NOT NULL DEFAULT 'post',
  status          cms_content_status NOT NULL DEFAULT 'draft',

  title           VARCHAR(300)       NOT NULL,
  slug            VARCHAR(320)       NOT NULL UNIQUE,
  excerpt         TEXT,

  body            TEXT,
  body_format     VARCHAR(20)        DEFAULT 'markdown' NOT NULL
                  CHECK (body_format IN ('markdown','html','plain')),

  cover_image_id  UUID               REFERENCES public.cms_media(id) ON DELETE SET NULL,

  -- SEO
  seo_title       VARCHAR(160),
  seo_description VARCHAR(320),
  seo_keywords    TEXT[],
  canonical_url   TEXT,

  -- Publishing
  published_at    TIMESTAMPTZ,
  scheduled_at    TIMESTAMPTZ,

  -- Engagement (denormalised — kept in sync by triggers)
  view_count      INTEGER            DEFAULT 0 NOT NULL,
  like_count      INTEGER            DEFAULT 0 NOT NULL,
  comment_count   INTEGER            DEFAULT 0 NOT NULL,

  is_featured     BOOLEAN            DEFAULT false NOT NULL,
  allow_comments  BOOLEAN            DEFAULT true  NOT NULL,

  -- Vendor ownership (NULL for admin/user content)
  vendor_id       UUID               REFERENCES public.profiles(id) ON DELETE SET NULL,

  -- Flexible extra data (product price, custom fields…)
  metadata        JSONB              DEFAULT '{}'::jsonb NOT NULL,

  deleted_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ        DEFAULT now() NOT NULL,
  updated_at      TIMESTAMPTZ        DEFAULT now() NOT NULL
);

CREATE INDEX idx_cms_content_author_id    ON public.cms_content(author_id);
CREATE INDEX idx_cms_content_category_id  ON public.cms_content(category_id);
CREATE INDEX idx_cms_content_type         ON public.cms_content(type);
CREATE INDEX idx_cms_content_status       ON public.cms_content(status);
CREATE INDEX idx_cms_content_slug         ON public.cms_content(slug);
CREATE INDEX idx_cms_content_published_at ON public.cms_content(published_at) WHERE published_at IS NOT NULL;
CREATE INDEX idx_cms_content_scheduled_at ON public.cms_content(scheduled_at) WHERE scheduled_at IS NOT NULL;
CREATE INDEX idx_cms_content_featured     ON public.cms_content(is_featured)  WHERE is_featured = true;
CREATE INDEX idx_cms_content_vendor_id    ON public.cms_content(vendor_id)    WHERE vendor_id IS NOT NULL;
CREATE INDEX idx_cms_content_not_deleted  ON public.cms_content(created_at)   WHERE deleted_at IS NULL;
CREATE INDEX idx_cms_content_fts ON public.cms_content
  USING gin(to_tsvector('english',
    coalesce(title,'') || ' ' || coalesce(excerpt,'') || ' ' || coalesce(body,'')
  ));

COMMENT ON TABLE  public.cms_content            IS 'Core CMS: posts, pages, products, announcements';
COMMENT ON COLUMN public.cms_content.body_format IS 'markdown | html | plain';
COMMENT ON COLUMN public.cms_content.vendor_id   IS 'Set when content belongs to a Vendor (role=V)';
COMMENT ON COLUMN public.cms_content.deleted_at  IS 'Soft-delete: set this instead of hard DELETE';


-- ============================================================
-- 5. CMS_CONTENT_TAG_MAP  (many-to-many content <-> tags)
-- ============================================================
CREATE TABLE public.cms_content_tag_map (
  content_id UUID NOT NULL REFERENCES public.cms_content(id) ON DELETE CASCADE,
  tag_id     UUID NOT NULL REFERENCES public.cms_tags(id)    ON DELETE CASCADE,
  PRIMARY KEY (content_id, tag_id)
);

CREATE INDEX idx_cms_tag_map_tag_id ON public.cms_content_tag_map(tag_id);

COMMENT ON TABLE public.cms_content_tag_map IS 'Many-to-many: cms_content <-> cms_tags';


-- ============================================================
-- 6. CMS_CONTENT_MEDIA  (gallery / extra attachments)
-- ============================================================
CREATE TABLE public.cms_content_media (
  id         UUID    DEFAULT gen_random_uuid() PRIMARY KEY,
  content_id UUID    NOT NULL REFERENCES public.cms_content(id) ON DELETE CASCADE,
  media_id   UUID    NOT NULL REFERENCES public.cms_media(id)   ON DELETE CASCADE,
  sort_order INTEGER DEFAULT 0 NOT NULL,
  UNIQUE (content_id, media_id)
);

CREATE INDEX idx_cms_content_media_content ON public.cms_content_media(content_id);

COMMENT ON TABLE public.cms_content_media IS 'Gallery / extra attachments linked to a content item';


-- ============================================================
-- 7. CMS_CONTENT_VERSIONS  (immutable history)
-- ============================================================
CREATE TABLE public.cms_content_versions (
  id          UUID               DEFAULT gen_random_uuid() PRIMARY KEY,
  content_id  UUID               NOT NULL REFERENCES public.cms_content(id) ON DELETE CASCADE,
  version_no  INTEGER            NOT NULL,   -- auto-set by trigger
  title       VARCHAR(300)       NOT NULL,
  body        TEXT,
  body_format VARCHAR(20)        NOT NULL DEFAULT 'markdown',
  status      cms_content_status NOT NULL,
  saved_by    UUID               REFERENCES auth.users(id) ON DELETE SET NULL,
  change_note TEXT,
  created_at  TIMESTAMPTZ        DEFAULT now() NOT NULL,
  UNIQUE (content_id, version_no)
);

CREATE INDEX idx_cms_versions_content_id ON public.cms_content_versions(content_id);
CREATE INDEX idx_cms_versions_created_at ON public.cms_content_versions(created_at);

COMMENT ON TABLE public.cms_content_versions IS 'Immutable version history for cms_content (no UPDATE)';


-- ============================================================
-- 8. CMS_BLOG_COMMENTS  (threaded, self-referencing)
-- ============================================================
CREATE TABLE public.cms_blog_comments (
  id          UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  content_id  UUID        NOT NULL REFERENCES public.cms_content(id) ON DELETE CASCADE,
  author_id   UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_id   UUID        REFERENCES public.cms_blog_comments(id) ON DELETE CASCADE,

  body        TEXT        NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  is_approved BOOLEAN     DEFAULT false NOT NULL,
  is_flagged  BOOLEAN     DEFAULT false NOT NULL,
  deleted_at  TIMESTAMPTZ,

  created_at  TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at  TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_cms_comments_content_id  ON public.cms_blog_comments(content_id);
CREATE INDEX idx_cms_comments_author_id   ON public.cms_blog_comments(author_id);
CREATE INDEX idx_cms_comments_parent_id   ON public.cms_blog_comments(parent_id) WHERE parent_id IS NOT NULL;
CREATE INDEX idx_cms_comments_approved    ON public.cms_blog_comments(is_approved);
CREATE INDEX idx_cms_comments_not_deleted ON public.cms_blog_comments(created_at) WHERE deleted_at IS NULL;

COMMENT ON TABLE  public.cms_blog_comments           IS 'Threaded comments on published CMS content';
COMMENT ON COLUMN public.cms_blog_comments.parent_id IS 'NULL = top-level; set = reply';


-- ============================================================
-- 9. CMS_BLOG_LIKES  (one per user per content)
-- ============================================================
CREATE TABLE public.cms_blog_likes (
  id         UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  content_id UUID        NOT NULL REFERENCES public.cms_content(id) ON DELETE CASCADE,
  user_id    UUID        NOT NULL REFERENCES auth.users(id)          ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE (content_id, user_id)
);

CREATE INDEX idx_cms_likes_content_id ON public.cms_blog_likes(content_id);
CREATE INDEX idx_cms_likes_user_id    ON public.cms_blog_likes(user_id);

COMMENT ON TABLE public.cms_blog_likes IS 'One like per authenticated user per content item';


-- ============================================================
-- HELPER — get current user role from profiles
-- ============================================================
CREATE OR REPLACE FUNCTION public.cms_get_role()
RETURNS CHAR AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

COMMENT ON FUNCTION public.cms_get_role() IS 'Returns role (A/V/U) of the currently authenticated user';


-- ============================================================
-- TRIGGERS — auto updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION public.cms_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_cms_categories_updated_at
  BEFORE UPDATE ON public.cms_categories
  FOR EACH ROW EXECUTE FUNCTION public.cms_set_updated_at();

CREATE TRIGGER trg_cms_media_updated_at
  BEFORE UPDATE ON public.cms_media
  FOR EACH ROW EXECUTE FUNCTION public.cms_set_updated_at();

CREATE TRIGGER trg_cms_content_updated_at
  BEFORE UPDATE ON public.cms_content
  FOR EACH ROW EXECUTE FUNCTION public.cms_set_updated_at();

CREATE TRIGGER trg_cms_comments_updated_at
  BEFORE UPDATE ON public.cms_blog_comments
  FOR EACH ROW EXECUTE FUNCTION public.cms_set_updated_at();


-- ============================================================
-- TRIGGER — auto-increment version_no
-- ============================================================
CREATE OR REPLACE FUNCTION public.cms_set_version_no()
RETURNS TRIGGER AS $$
BEGIN
  NEW.version_no := COALESCE(
    (SELECT MAX(version_no) + 1 FROM public.cms_content_versions WHERE content_id = NEW.content_id),
    1
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_cms_version_no
  BEFORE INSERT ON public.cms_content_versions
  FOR EACH ROW EXECUTE FUNCTION public.cms_set_version_no();


-- ============================================================
-- TRIGGER — sync like_count on cms_content
-- ============================================================
CREATE OR REPLACE FUNCTION public.cms_sync_like_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.cms_content SET like_count = like_count + 1            WHERE id = NEW.content_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.cms_content SET like_count = GREATEST(like_count-1, 0) WHERE id = OLD.content_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_cms_like_count
  AFTER INSERT OR DELETE ON public.cms_blog_likes
  FOR EACH ROW EXECUTE FUNCTION public.cms_sync_like_count();


-- ============================================================
-- TRIGGER — sync comment_count on cms_content
-- ============================================================
CREATE OR REPLACE FUNCTION public.cms_sync_comment_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.cms_content SET comment_count = comment_count + 1               WHERE id = NEW.content_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.cms_content SET comment_count = GREATEST(comment_count-1, 0)    WHERE id = OLD.content_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_cms_comment_count
  AFTER INSERT OR DELETE ON public.cms_blog_comments
  FOR EACH ROW EXECUTE FUNCTION public.cms_sync_comment_count();


-- ============================================================
-- TRIGGER — auto-set published_at when status -> 'published'
-- ============================================================
CREATE OR REPLACE FUNCTION public.cms_set_published_at()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'published' AND OLD.status <> 'published' THEN
    NEW.published_at = COALESCE(NEW.published_at, now());
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_cms_published_at
  BEFORE UPDATE ON public.cms_content
  FOR EACH ROW EXECUTE FUNCTION public.cms_set_published_at();


-- ============================================================
-- ENABLE ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.cms_categories        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_tags              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_media             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_content           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_content_tag_map   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_content_media     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_content_versions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_blog_comments     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_blog_likes        ENABLE ROW LEVEL SECURITY;


-- ============================================================
-- RLS — cms_categories
-- ============================================================
CREATE POLICY "cms_categories: public read"
  ON public.cms_categories FOR SELECT USING (is_active = true);

CREATE POLICY "cms_categories: admin all"
  ON public.cms_categories FOR ALL
  USING      (public.cms_get_role() = 'A')
  WITH CHECK (public.cms_get_role() = 'A');


-- ============================================================
-- RLS — cms_tags
-- ============================================================
CREATE POLICY "cms_tags: public read"
  ON public.cms_tags FOR SELECT USING (true);

CREATE POLICY "cms_tags: admin all"
  ON public.cms_tags FOR ALL
  USING      (public.cms_get_role() = 'A')
  WITH CHECK (public.cms_get_role() = 'A');


-- ============================================================
-- RLS — cms_media
-- ============================================================
CREATE POLICY "cms_media: owner read"
  ON public.cms_media FOR SELECT USING (uploaded_by = auth.uid());

CREATE POLICY "cms_media: admin read all"
  ON public.cms_media FOR SELECT USING (public.cms_get_role() = 'A');

CREATE POLICY "cms_media: admin/vendor insert"
  ON public.cms_media FOR INSERT
  WITH CHECK (uploaded_by = auth.uid() AND public.cms_get_role() IN ('A','V'));

CREATE POLICY "cms_media: owner or admin update"
  ON public.cms_media FOR UPDATE
  USING (uploaded_by = auth.uid() OR public.cms_get_role() = 'A');

CREATE POLICY "cms_media: admin delete"
  ON public.cms_media FOR DELETE USING (public.cms_get_role() = 'A');


-- ============================================================
-- RLS — cms_content
-- ============================================================
-- Public reads published, non-deleted content
CREATE POLICY "cms_content: public read published"
  ON public.cms_content FOR SELECT
  USING (status = 'published' AND deleted_at IS NULL);

-- Author reads all their own content
CREATE POLICY "cms_content: author read own"
  ON public.cms_content FOR SELECT
  USING (author_id = auth.uid());

-- Vendor reads their vendor-tagged content
CREATE POLICY "cms_content: vendor read own"
  ON public.cms_content FOR SELECT
  USING (vendor_id = auth.uid() AND public.cms_get_role() = 'V');

-- Admin reads everything
CREATE POLICY "cms_content: admin read all"
  ON public.cms_content FOR SELECT
  USING (public.cms_get_role() = 'A');

-- Admin + Vendor can create content
CREATE POLICY "cms_content: author insert"
  ON public.cms_content FOR INSERT
  WITH CHECK (author_id = auth.uid() AND public.cms_get_role() IN ('A','V'));

-- Author can update own DRAFT/REVIEW content (cannot self-publish)
CREATE POLICY "cms_content: author update own draft"
  ON public.cms_content FOR UPDATE
  USING (author_id = auth.uid() AND status IN ('draft','review'));

-- Admin can update anything (publish, archive, etc.)
CREATE POLICY "cms_content: admin update all"
  ON public.cms_content FOR UPDATE USING (public.cms_get_role() = 'A');

-- Only Admin can hard-delete (use deleted_at for soft delete)
CREATE POLICY "cms_content: admin delete"
  ON public.cms_content FOR DELETE USING (public.cms_get_role() = 'A');


-- ============================================================
-- RLS — cms_content_tag_map
-- ============================================================
CREATE POLICY "cms_tag_map: public read"
  ON public.cms_content_tag_map FOR SELECT USING (true);

CREATE POLICY "cms_tag_map: author or admin manage"
  ON public.cms_content_tag_map FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.cms_content c
      WHERE c.id = content_id
        AND (c.author_id = auth.uid() OR public.cms_get_role() = 'A')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.cms_content c
      WHERE c.id = content_id
        AND (c.author_id = auth.uid() OR public.cms_get_role() = 'A')
    )
  );


-- ============================================================
-- RLS — cms_content_media
-- ============================================================
CREATE POLICY "cms_content_media: public read"
  ON public.cms_content_media FOR SELECT USING (true);

CREATE POLICY "cms_content_media: author or admin manage"
  ON public.cms_content_media FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.cms_content c
      WHERE c.id = content_id
        AND (c.author_id = auth.uid() OR public.cms_get_role() = 'A')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.cms_content c
      WHERE c.id = content_id
        AND (c.author_id = auth.uid() OR public.cms_get_role() = 'A')
    )
  );


-- ============================================================
-- RLS — cms_content_versions
-- ============================================================
CREATE POLICY "cms_versions: author read own"
  ON public.cms_content_versions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.cms_content c
      WHERE c.id = content_id AND c.author_id = auth.uid()
    )
  );

CREATE POLICY "cms_versions: admin read all"
  ON public.cms_content_versions FOR SELECT
  USING (public.cms_get_role() = 'A');

CREATE POLICY "cms_versions: author insert"
  ON public.cms_content_versions FOR INSERT
  WITH CHECK (
    saved_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.cms_content c
      WHERE c.id = content_id
        AND (c.author_id = auth.uid() OR public.cms_get_role() = 'A')
    )
  );

-- NO UPDATE policy — versions are immutable history

CREATE POLICY "cms_versions: admin delete"
  ON public.cms_content_versions FOR DELETE
  USING (public.cms_get_role() = 'A');


-- ============================================================
-- RLS — cms_blog_comments
-- ============================================================
-- Public reads approved, non-deleted comments on published content
CREATE POLICY "cms_comments: public read approved"
  ON public.cms_blog_comments FOR SELECT
  USING (
    is_approved = true AND deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.cms_content c
      WHERE c.id = content_id AND c.status = 'published'
    )
  );

CREATE POLICY "cms_comments: author read own"
  ON public.cms_blog_comments FOR SELECT
  USING (author_id = auth.uid());

CREATE POLICY "cms_comments: admin read all"
  ON public.cms_blog_comments FOR SELECT
  USING (public.cms_get_role() = 'A');

-- Any authenticated user can post on published content (if comments allowed)
CREATE POLICY "cms_comments: user insert"
  ON public.cms_blog_comments FOR INSERT
  WITH CHECK (
    author_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.cms_content c
      WHERE c.id = content_id
        AND c.status = 'published'
        AND c.allow_comments = true
    )
  );

-- Author can edit/soft-delete their own comment
CREATE POLICY "cms_comments: author update own"
  ON public.cms_blog_comments FOR UPDATE
  USING (author_id = auth.uid());

-- Admin can approve / flag / soft-delete any comment
CREATE POLICY "cms_comments: admin update all"
  ON public.cms_blog_comments FOR UPDATE
  USING (public.cms_get_role() = 'A');

CREATE POLICY "cms_comments: admin delete"
  ON public.cms_blog_comments FOR DELETE
  USING (public.cms_get_role() = 'A');


-- ============================================================
-- RLS — cms_blog_likes
-- ============================================================
CREATE POLICY "cms_likes: public read"
  ON public.cms_blog_likes FOR SELECT USING (true);

CREATE POLICY "cms_likes: user insert"
  ON public.cms_blog_likes FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.cms_content c
      WHERE c.id = content_id AND c.status = 'published'
    )
  );

-- User can unlike
CREATE POLICY "cms_likes: user delete own"
  ON public.cms_blog_likes FOR DELETE USING (user_id = auth.uid());

CREATE POLICY "cms_likes: admin delete"
  ON public.cms_blog_likes FOR DELETE USING (public.cms_get_role() = 'A');


-- ============================================================
-- GRANT PERMISSIONS
-- ============================================================
GRANT ALL    ON public.cms_categories        TO authenticated;
GRANT ALL    ON public.cms_tags              TO authenticated;
GRANT ALL    ON public.cms_media             TO authenticated;
GRANT ALL    ON public.cms_content           TO authenticated;
GRANT ALL    ON public.cms_content_tag_map   TO authenticated;
GRANT ALL    ON public.cms_content_media     TO authenticated;
GRANT ALL    ON public.cms_content_versions  TO authenticated;
GRANT ALL    ON public.cms_blog_comments     TO authenticated;
GRANT ALL    ON public.cms_blog_likes        TO authenticated;

GRANT SELECT ON public.cms_categories        TO anon;
GRANT SELECT ON public.cms_tags              TO anon;
GRANT SELECT ON public.cms_content           TO anon;
GRANT SELECT ON public.cms_content_tag_map   TO anon;
GRANT SELECT ON public.cms_blog_comments     TO anon;
GRANT SELECT ON public.cms_blog_likes        TO anon;


-- ============================================================
-- SUPABASE STORAGE BUCKETS
-- ============================================================
--
--  cms-media   → PUBLIC  (images, video, audio for published content)
--  cms-private → PRIVATE (draft assets, documents — signed URLs only)
--

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'cms-media', 'cms-media', true,
  52428800,   -- 50 MB
  ARRAY[
    'image/jpeg','image/png','image/webp','image/gif','image/svg+xml',
    'video/mp4','video/webm',
    'audio/mpeg','audio/ogg'
  ]
) ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'cms-private', 'cms-private', false,
  104857600,  -- 100 MB
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/zip',
    'image/jpeg','image/png','image/webp'
  ]
) ON CONFLICT (id) DO NOTHING;


-- ============================================================
-- STORAGE RLS — cms-media (public bucket)
-- ============================================================
-- Anyone can view (bucket is public; this is belt-and-suspenders)
CREATE POLICY "cms-media: public read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'cms-media');

-- Only Admin and Vendor can upload
CREATE POLICY "cms-media: admin/vendor upload"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'cms-media'
    AND auth.role() = 'authenticated'
    AND public.cms_get_role() IN ('A','V')
  );

-- Uploader or Admin can replace file
CREATE POLICY "cms-media: owner or admin update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'cms-media'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR public.cms_get_role() = 'A')
  );

-- Only Admin can delete
CREATE POLICY "cms-media: admin delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'cms-media' AND public.cms_get_role() = 'A');


-- ============================================================
-- STORAGE RLS — cms-private (private bucket)
-- ============================================================
-- Owner reads their own files (upload to your own UID folder)
CREATE POLICY "cms-private: owner read"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'cms-private'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "cms-private: admin read all"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'cms-private' AND public.cms_get_role() = 'A');

-- Authenticated users upload to their own folder
CREATE POLICY "cms-private: authenticated upload"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'cms-private'
    AND auth.role() = 'authenticated'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "cms-private: owner or admin update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'cms-private'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR public.cms_get_role() = 'A')
  );

CREATE POLICY "cms-private: owner or admin delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'cms-private'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR public.cms_get_role() = 'A')
  );





  -- Migration: 004_cms_seo.sql
-- Description: SEO fields — dedicated cms_seo table + extra columns on cms_content
-- Dependencies: 003_cms_setup.sql

-- ============================================================
-- CLEANUP
-- ============================================================
DROP TABLE IF EXISTS public.cms_seo             CASCADE;
DROP TABLE IF EXISTS public.cms_seo_redirects   CASCADE;


-- ============================================================
-- 1. EXTEND cms_content WITH QUICK-ACCESS SEO COLUMNS
--    (already has seo_title, seo_description, seo_keywords,
--     canonical_url — we add the rest here)
-- ============================================================

-- Open Graph
ALTER TABLE public.cms_content
  ADD COLUMN IF NOT EXISTS og_title        VARCHAR(300),      -- stored at 300; FB recommended display max is ~95 but we never truncate at DB level
  ADD COLUMN IF NOT EXISTS og_description  VARCHAR(200),
  ADD COLUMN IF NOT EXISTS og_image_id     UUID REFERENCES public.cms_media(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS og_type         VARCHAR(30) DEFAULT 'article'
    CHECK (og_type IN ('article','website','product','profile')),

-- Twitter / X Card
  ADD COLUMN IF NOT EXISTS twitter_card    VARCHAR(20) DEFAULT 'summary_large_image'
    CHECK (twitter_card IN ('summary','summary_large_image','app','player')),
  ADD COLUMN IF NOT EXISTS twitter_title   VARCHAR(300),
  ADD COLUMN IF NOT EXISTS twitter_description VARCHAR(200),
  ADD COLUMN IF NOT EXISTS twitter_image_id UUID REFERENCES public.cms_media(id) ON DELETE SET NULL,

-- Robots directives
  ADD COLUMN IF NOT EXISTS robots_index    BOOLEAN DEFAULT true  NOT NULL,   -- true = index, false = noindex
  ADD COLUMN IF NOT EXISTS robots_follow   BOOLEAN DEFAULT true  NOT NULL,   -- true = follow, false = nofollow
  ADD COLUMN IF NOT EXISTS robots_extra    VARCHAR(100),                     -- e.g. 'noarchive, nosnippet'

-- Structured data (JSON-LD blob, e.g. Article, Product, BreadcrumbList)
  ADD COLUMN IF NOT EXISTS schema_org      JSONB DEFAULT '[]'::jsonb NOT NULL,

-- Sitemap hints
  ADD COLUMN IF NOT EXISTS sitemap_priority     NUMERIC(2,1) DEFAULT 0.5
    CHECK (sitemap_priority BETWEEN 0.0 AND 1.0),
  ADD COLUMN IF NOT EXISTS sitemap_changefreq   VARCHAR(10) DEFAULT 'weekly'
    CHECK (sitemap_changefreq IN ('always','hourly','daily','weekly','monthly','yearly','never')),
  ADD COLUMN IF NOT EXISTS sitemap_exclude      BOOLEAN DEFAULT false NOT NULL;  -- true = omit from sitemap

-- Focus keyword (for on-page SEO scoring)
ALTER TABLE public.cms_content
  ADD COLUMN IF NOT EXISTS focus_keyword   VARCHAR(100),
  ADD COLUMN IF NOT EXISTS seo_score       SMALLINT DEFAULT 0
    CHECK (seo_score BETWEEN 0 AND 100);   -- calculated externally and stored

COMMENT ON COLUMN public.cms_content.og_title           IS 'Open Graph title; falls back to seo_title then title';
COMMENT ON COLUMN public.cms_content.og_image_id        IS 'OG share image (1200×630 recommended)';
COMMENT ON COLUMN public.cms_content.robots_index       IS 'false = add noindex to meta robots';
COMMENT ON COLUMN public.cms_content.robots_follow      IS 'false = add nofollow to meta robots';
COMMENT ON COLUMN public.cms_content.schema_org         IS 'Array of JSON-LD objects (Article, Product, BreadcrumbList …)';
COMMENT ON COLUMN public.cms_content.sitemap_priority   IS '0.0–1.0 hint for XML sitemap priority';
COMMENT ON COLUMN public.cms_content.sitemap_changefreq IS 'Expected change frequency hint for XML sitemap';
COMMENT ON COLUMN public.cms_content.sitemap_exclude    IS 'true = omit this URL from the generated sitemap';
COMMENT ON COLUMN public.cms_content.focus_keyword      IS 'Primary target keyword for on-page SEO analysis';
COMMENT ON COLUMN public.cms_content.seo_score          IS '0–100 SEO health score, updated by application logic';

CREATE INDEX IF NOT EXISTS idx_cms_content_robots_index    ON public.cms_content(robots_index);
CREATE INDEX IF NOT EXISTS idx_cms_content_sitemap_exclude ON public.cms_content(sitemap_exclude);
CREATE INDEX IF NOT EXISTS idx_cms_content_focus_keyword   ON public.cms_content(focus_keyword) WHERE focus_keyword IS NOT NULL;


-- ============================================================
-- 2. cms_seo  — per-URL SEO override / standalone SEO record
--    Useful for category pages, tag pages, the homepage, etc.
--    (anything that isn't a cms_content row)
-- ============================================================
CREATE TABLE public.cms_seo (
  id                  UUID         DEFAULT gen_random_uuid() PRIMARY KEY,

  -- Which URL this record describes (exactly one of these must be set)
  content_id          UUID         REFERENCES public.cms_content(id)    ON DELETE CASCADE,
  category_id         UUID         REFERENCES public.cms_categories(id) ON DELETE CASCADE,
  custom_path         VARCHAR(500) UNIQUE,   -- e.g. '/', '/shop', '/about'

  -- Basic meta
  meta_title          VARCHAR(60)  NOT NULL,
  meta_description    VARCHAR(160),
  focus_keyword       VARCHAR(100),
  canonical_url       TEXT,

  -- Robots
  robots_index        BOOLEAN      DEFAULT true  NOT NULL,
  robots_follow       BOOLEAN      DEFAULT true  NOT NULL,
  robots_extra        VARCHAR(100),

  -- Open Graph
  og_title            VARCHAR(300),
  og_description      VARCHAR(500),
  og_image_id         UUID         REFERENCES public.cms_media(id) ON DELETE SET NULL,
  og_type             VARCHAR(30)  DEFAULT 'website'
    CHECK (og_type IN ('article','website','product','profile')),

  -- Twitter / X
  twitter_card        VARCHAR(20)  DEFAULT 'summary_large_image'
    CHECK (twitter_card IN ('summary','summary_large_image','app','player')),
  twitter_title       VARCHAR(300),
  twitter_description VARCHAR(200),
  twitter_image_id    UUID         REFERENCES public.cms_media(id) ON DELETE SET NULL,

  -- JSON-LD structured data
  schema_org          JSONB        DEFAULT '[]'::jsonb NOT NULL,

  -- Sitemap
  sitemap_priority    NUMERIC(2,1) DEFAULT 0.5
    CHECK (sitemap_priority BETWEEN 0.0 AND 1.0),
  sitemap_changefreq  VARCHAR(10)  DEFAULT 'weekly'
    CHECK (sitemap_changefreq IN ('always','hourly','daily','weekly','monthly','yearly','never')),
  sitemap_exclude     BOOLEAN      DEFAULT false NOT NULL,

  -- SEO score (0–100)
  seo_score           SMALLINT     DEFAULT 0 CHECK (seo_score BETWEEN 0 AND 100),

  -- Audit
  created_by          UUID         REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by          UUID         REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at          TIMESTAMPTZ  DEFAULT now() NOT NULL,
  updated_at          TIMESTAMPTZ  DEFAULT now() NOT NULL,

  -- Exactly one target must be set
  CONSTRAINT cms_seo_one_target CHECK (
    (content_id  IS NOT NULL)::int
    + (category_id IS NOT NULL)::int
    + (custom_path IS NOT NULL)::int
    = 1
  ),
  -- One SEO record per content item
  UNIQUE (content_id),
  UNIQUE (category_id)
);

CREATE INDEX idx_cms_seo_content_id   ON public.cms_seo(content_id)   WHERE content_id  IS NOT NULL;
CREATE INDEX idx_cms_seo_category_id  ON public.cms_seo(category_id)  WHERE category_id IS NOT NULL;
CREATE INDEX idx_cms_seo_custom_path  ON public.cms_seo(custom_path)  WHERE custom_path IS NOT NULL;
CREATE INDEX idx_cms_seo_seo_score    ON public.cms_seo(seo_score);

COMMENT ON TABLE  public.cms_seo                 IS 'Standalone SEO records for category pages, homepage, custom paths';
COMMENT ON COLUMN public.cms_seo.custom_path     IS 'Absolute path for non-content URLs, e.g. "/" or "/shop"';
COMMENT ON COLUMN public.cms_seo.schema_org      IS 'Array of JSON-LD objects for structured data';
COMMENT ON CONSTRAINT cms_seo_one_target ON public.cms_seo IS 'Exactly one of content_id, category_id, or custom_path must be set';


-- ============================================================
-- 3. cms_seo_redirects — 301/302/410 redirect manager
-- ============================================================
CREATE TABLE public.cms_seo_redirects (
  id            UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  from_path     VARCHAR(500) NOT NULL UNIQUE,   -- e.g. '/old-post-slug'
  to_path       VARCHAR(500),                   -- NULL = 410 Gone
  redirect_code SMALLINT    DEFAULT 301 NOT NULL
    CHECK (redirect_code IN (301, 302, 307, 308, 410)),
  is_active     BOOLEAN     DEFAULT true NOT NULL,
  hit_count     INTEGER     DEFAULT 0   NOT NULL,  -- incremented by app on each hit
  note          TEXT,
  created_by    UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at    TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_cms_seo_redirects_from_path  ON public.cms_seo_redirects(from_path);
CREATE INDEX idx_cms_seo_redirects_is_active  ON public.cms_seo_redirects(is_active);
CREATE INDEX idx_cms_seo_redirects_created_at ON public.cms_seo_redirects(created_at);

COMMENT ON TABLE  public.cms_seo_redirects              IS '301/302/410 redirect rules; app reads this on 404 to redirect';
COMMENT ON COLUMN public.cms_seo_redirects.to_path      IS 'NULL means return HTTP 410 Gone (content permanently removed)';
COMMENT ON COLUMN public.cms_seo_redirects.redirect_code IS '301 permanent, 302 temporary, 307/308 method-preserving, 410 gone';
COMMENT ON COLUMN public.cms_seo_redirects.hit_count    IS 'Incremented by the application each time this redirect fires';


-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.cms_seo           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_seo_redirects ENABLE ROW LEVEL SECURITY;

-- ── cms_seo ──────────────────────────────────────────────────
-- Public can read all SEO records (needed for server-side meta rendering)
CREATE POLICY "cms_seo: public read"
  ON public.cms_seo FOR SELECT
  USING (true);

-- Only admins can create/update/delete SEO records
CREATE POLICY "cms_seo: admin all"
  ON public.cms_seo FOR ALL
  USING  (public.get_profile_role(auth.uid()) = 'A')
  WITH CHECK (public.get_profile_role(auth.uid()) = 'A');

-- Vendors can read/update SEO for their own content
CREATE POLICY "cms_seo: vendor manage own content seo"
  ON public.cms_seo FOR ALL
  USING (
    public.get_profile_role(auth.uid()) = 'V'
    AND content_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.cms_content c
      WHERE c.id = content_id AND c.vendor_id = auth.uid()
    )
  )
  WITH CHECK (
    public.get_profile_role(auth.uid()) = 'V'
    AND content_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.cms_content c
      WHERE c.id = content_id AND c.vendor_id = auth.uid()
    )
  );

-- ── cms_seo_redirects ─────────────────────────────────────────
-- Public (and anon) can read redirects (needed at request time for server routing)
CREATE POLICY "cms_seo_redirects: public read active"
  ON public.cms_seo_redirects FOR SELECT
  USING (is_active = true);

-- Admins manage all redirects
CREATE POLICY "cms_seo_redirects: admin all"
  ON public.cms_seo_redirects FOR ALL
  USING  (public.get_profile_role(auth.uid()) = 'A')
  WITH CHECK (public.get_profile_role(auth.uid()) = 'A');


-- ============================================================
-- TRIGGERS
-- ============================================================
CREATE TRIGGER trg_cms_seo_updated_at
  BEFORE UPDATE ON public.cms_seo
  FOR EACH ROW EXECUTE FUNCTION public.cms_set_updated_at();

CREATE TRIGGER trg_cms_seo_redirects_updated_at
  BEFORE UPDATE ON public.cms_seo_redirects
  FOR EACH ROW EXECUTE FUNCTION public.cms_set_updated_at();

-- Auto-create a cms_seo row when a cms_content item is published
CREATE OR REPLACE FUNCTION public.cms_auto_create_seo()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  -- Only fire when transitioning TO published for the first time
  IF NEW.status = 'published'
     AND OLD.status <> 'published'
     AND NOT EXISTS (SELECT 1 FROM public.cms_seo WHERE content_id = NEW.id)
  THEN
    INSERT INTO public.cms_seo (
      content_id,
      meta_title,
      meta_description,
      focus_keyword,
      canonical_url,
      created_by
    ) VALUES (
      NEW.id,
      coalesce(NEW.seo_title, left(NEW.title, 60)),
      coalesce(NEW.seo_description, left(NEW.excerpt, 160)),
      NEW.focus_keyword,
      NEW.canonical_url,
      auth.uid()
    );
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER trg_cms_content_auto_seo
  AFTER UPDATE ON public.cms_content
  FOR EACH ROW EXECUTE FUNCTION public.cms_auto_create_seo();


-- ============================================================
-- GRANTS
-- ============================================================
GRANT SELECT         ON public.cms_seo           TO anon;
GRANT ALL            ON public.cms_seo           TO authenticated;

GRANT SELECT         ON public.cms_seo_redirects TO anon;
GRANT ALL            ON public.cms_seo_redirects TO authenticated;


-- ============================================================
-- HELPER VIEW — sitemap feed
-- Returns all URLs that should appear in the XML sitemap
-- ============================================================
CREATE OR REPLACE VIEW public.cms_sitemap_feed AS
  -- Content pages
  SELECT
    '/content/' || c.slug        AS path,
    c.published_at               AS last_modified,
    coalesce(s.sitemap_priority,    c.sitemap_priority,    0.5)  AS priority,
    coalesce(s.sitemap_changefreq,  c.sitemap_changefreq, 'weekly') AS changefreq
  FROM public.cms_content c
  LEFT JOIN public.cms_seo s ON s.content_id = c.id
  WHERE c.status      = 'published'
    AND c.deleted_at  IS NULL
    AND coalesce(s.sitemap_exclude, c.sitemap_exclude, false) = false

  UNION ALL

  -- Category pages
  SELECT
    '/category/' || cat.slug     AS path,
    cat.updated_at               AS last_modified,
    coalesce(s.sitemap_priority,  0.6)   AS priority,
    coalesce(s.sitemap_changefreq,'weekly') AS changefreq
  FROM public.cms_categories cat
  LEFT JOIN public.cms_seo s ON s.category_id = cat.id
  WHERE cat.is_active = true
    AND coalesce(s.sitemap_exclude, false) = false

  UNION ALL

  -- Custom-path SEO records (homepage, /shop, etc.)
  SELECT
    s.custom_path                AS path,
    s.updated_at                 AS last_modified,
    s.sitemap_priority           AS priority,
    s.sitemap_changefreq         AS changefreq
  FROM public.cms_seo s
  WHERE s.custom_path IS NOT NULL
    AND s.sitemap_exclude = false;

COMMENT ON VIEW public.cms_sitemap_feed IS 'Ready-to-consume feed for generating the XML sitemap; query this from your sitemap endpoint';

GRANT SELECT ON public.cms_sitemap_feed TO anon;
GRANT SELECT ON public.cms_sitemap_feed TO authenticated;