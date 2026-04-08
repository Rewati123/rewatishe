/**
 * CMS Validation Schemas (Zod)
 * Plain JavaScript — no TypeScript types or `as const` syntax.
 *
 * CHANGE: All SEO varchar fields raised to max(500) to match DB schema.
 *         Validation messages are explicit so the UI can surface them clearly.
 */

import { z } from "zod";

// ============================================================================
// CONSTANTS — mirror DB enums & constraints
// ============================================================================

export const CMS_CONTENT_TYPES = {
  POST: "post",
  PAGE: "page",
  PRODUCT: "product",
  ANNOUNCEMENT: "announcement",
};

export const CMS_CONTENT_STATUSES = {
  DRAFT: "draft",
  REVIEW: "review",
  SCHEDULED: "scheduled",
  PUBLISHED: "published",
  ARCHIVED: "archived",
};

export const CMS_MEDIA_TYPES = {
  IMAGE: "image",
  VIDEO: "video",
  DOCUMENT: "document",
  AUDIO: "audio",
  OTHER: "other",
};

export const CMS_BODY_FORMATS = ["markdown", "html", "plain"];
export const CMS_OG_TYPES = ["article", "website", "product", "profile"];
export const CMS_TWITTER_CARDS = [
  "summary",
  "summary_large_image",
  "app",
  "player",
];
export const CMS_SITEMAP_CHANGEFREQS = [
  "always",
  "hourly",
  "daily",
  "weekly",
  "monthly",
  "yearly",
  "never",
];
export const CMS_REDIRECT_CODES = [301, 302, 307, 308, 410];

// ============================================================================
// HELPERS
// ============================================================================

/** Trims a string before validation so whitespace-only values fail min() checks. */
const trimmed = (schema) =>
  z.preprocess((v) => (typeof v === "string" ? v.trim() : v), schema);

/** Slug: lowercase alphanumeric with hyphens, no leading/trailing hyphens. */
const slugSchema = trimmed(
  z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message:
      "Slug must be lowercase alphanumeric with hyphens (e.g. my-post-title)",
  }),
);

const uuidSchema = z.string().uuid("Must be a valid UUID");
const optionalUuid = uuidSchema.optional().nullable();
const urlSchema = z
  .string()
  .url("Must be a valid URL (include https://)")
  .optional()
  .nullable();
const timestampSchema = z
  .string()
  .datetime({ offset: true })
  .optional()
  .nullable();

// ============================================================================
// 1. CMS_CATEGORIES
// ============================================================================

export const createCategorySchema = z.object({
  name: trimmed(
    z
      .string()
      .min(1, "Name is required")
      .max(100, "Name must be 100 characters or fewer"),
  ),
  slug: trimmed(
    z.string().max(120, "Slug must be 120 characters or fewer"),
  ).pipe(slugSchema),
  description: trimmed(
    z.string().max(2000, "Description must be 2000 characters or fewer"),
  )
    .optional()
    .nullable(),
  parent_id: optionalUuid,
  cover_url: urlSchema,
  sort_order: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const updateCategorySchema = createCategorySchema.partial().strip();

// ============================================================================
// 2. CMS_TAGS
// ============================================================================

export const createTagSchema = z.object({
  name: trimmed(
    z
      .string()
      .min(1, "Tag name is required")
      .max(60, "Tag name must be 60 characters or fewer"),
  ),
  slug: trimmed(z.string().max(80, "Slug must be 80 characters or fewer")).pipe(
    slugSchema,
  ),
});

export const updateTagSchema = createTagSchema.partial().strip();

// ============================================================================
// 3. CMS_MEDIA
// ============================================================================

export const createMediaSchema = z.object({
  file_name: trimmed(
    z
      .string()
      .min(1, "File name is required")
      .max(255, "File name must be 255 characters or fewer"),
  ),
  file_size: z.number().int().positive("File size must be a positive number"),
  mime_type: z.string().min(1, "MIME type is required").max(100),
  media_type: z.enum(["image", "video", "document", "audio", "other"]),
  bucket_id: z.enum(["cms-media", "cms-private"]),
  storage_path: z.string().min(1, "Storage path is required").max(2000),
  public_url: urlSchema,
  width: z.number().int().positive().optional().nullable(),
  height: z.number().int().positive().optional().nullable(),
  alt_text: trimmed(
    z.string().max(500, "Alt text must be 500 characters or fewer"),
  )
    .optional()
    .nullable(),
  caption: trimmed(
    z.string().max(1000, "Caption must be 1000 characters or fewer"),
  )
    .optional()
    .nullable(),
  folder: z.string().max(255).default("/"),
  is_active: z.boolean().default(true),
});

export const updateMediaSchema = createMediaSchema
  .partial()
  .omit({ bucket_id: true, storage_path: true })
  .strip();

// ============================================================================
// 4. CMS_CONTENT — SEO extension sub-schema
//    All limits: 500 chars (matches DB VARCHAR(500))
// ============================================================================

const seoExtensionSchema = z.object({
  // Basic SEO
  seo_title: trimmed(
    z.string().max(500, "SEO title must be 500 characters or fewer"),
  )
    .optional()
    .nullable(),
  seo_description: trimmed(
    z.string().max(500, "SEO description must be 500 characters or fewer"),
  )
    .optional()
    .nullable(),
  seo_keywords: z
    .array(trimmed(z.string().max(100)))
    .optional()
    .nullable(),
  canonical_url: urlSchema,
  focus_keyword: trimmed(
    z.string().max(500, "Focus keyword must be 500 characters or fewer"),
  )
    .optional()
    .nullable(),

  // Open Graph
  og_title: trimmed(
    z.string().max(500, "OG title must be 500 characters or fewer"),
  )
    .optional()
    .nullable(),
  og_description: trimmed(
    z.string().max(500, "OG description must be 500 characters or fewer"),
  )
    .optional()
    .nullable(),
  og_image_id: optionalUuid,
  og_type: z.enum(CMS_OG_TYPES).default("article"),

  // Twitter / X
  twitter_card: z.enum(CMS_TWITTER_CARDS).default("summary_large_image"),
  twitter_title: trimmed(
    z.string().max(500, "Twitter title must be 500 characters or fewer"),
  )
    .optional()
    .nullable(),
  twitter_description: trimmed(
    z.string().max(500, "Twitter description must be 500 characters or fewer"),
  )
    .optional()
    .nullable(),
  twitter_image_id: optionalUuid,

  // Robots
  robots_index: z.boolean().default(true),
  robots_follow: z.boolean().default(true),
  robots_extra: trimmed(
    z.string().max(500, "Robots extra must be 500 characters or fewer"),
  )
    .optional()
    .nullable(),

  // Structured data
  schema_org: z.array(z.record(z.unknown())).default([]),

  // Sitemap
  sitemap_priority: z
    .number()
    .min(0, "Priority must be at least 0")
    .max(1, "Priority must be 1 or less")
    .default(0.5),
  sitemap_changefreq: z.enum(CMS_SITEMAP_CHANGEFREQS).default("weekly"),
  sitemap_exclude: z.boolean().default(false),
});

// ============================================================================
// 4. CMS_CONTENT — core table
// ============================================================================

export const createContentSchema = seoExtensionSchema.extend({
  type: z
    .enum(Object.values(CMS_CONTENT_TYPES))
    .default(CMS_CONTENT_TYPES.POST),
  status: z
    .enum(Object.values(CMS_CONTENT_STATUSES))
    .default(CMS_CONTENT_STATUSES.DRAFT),
  title: trimmed(
    z
      .string()
      .min(1, "Title is required")
      .max(300, "Title must be 300 characters or fewer"),
  ),
  slug: trimmed(
    z.string().max(320, "Slug must be 320 characters or fewer"),
  ).pipe(slugSchema),
  excerpt: trimmed(
    z.string().max(1000, "Excerpt must be 1000 characters or fewer"),
  )
    .optional()
    .nullable(),
  body: z.string().optional().nullable(),
  body_format: z.enum(CMS_BODY_FORMATS).default("markdown"),
  cover_image_id: optionalUuid,
  category_id: optionalUuid,
  vendor_id: optionalUuid,
  scheduled_at: timestampSchema,
  is_featured: z.boolean().default(false),
  allow_comments: z.boolean().default(true),
  metadata: z.record(z.unknown()).default({}),
  tag_ids: z.array(uuidSchema).optional().default([]),
});

export const updateContentSchema = createContentSchema.partial().strip();
export const publishContentSchema = z.object({ published_at: timestampSchema });

// ============================================================================
// 5. CMS_CONTENT_TAG_MAP
// ============================================================================

export const contentTagMapSchema = z.object({
  content_id: uuidSchema,
  tag_id: uuidSchema,
});

// ============================================================================
// 6. CMS_CONTENT_MEDIA
// ============================================================================

export const contentMediaSchema = z.object({
  content_id: uuidSchema,
  media_id: uuidSchema,
  sort_order: z.number().int().min(0).default(0),
});

// ============================================================================
// 7. CMS_CONTENT_VERSIONS
// ============================================================================

export const createVersionSchema = z.object({
  content_id: uuidSchema,
  title: trimmed(
    z
      .string()
      .min(1, "Title is required")
      .max(300, "Title must be 300 characters or fewer"),
  ),
  body: z.string().optional().nullable(),
  body_format: z.enum(CMS_BODY_FORMATS).default("markdown"),
  status: z.enum(Object.values(CMS_CONTENT_STATUSES)),
  change_note: trimmed(
    z.string().max(500, "Change note must be 500 characters or fewer"),
  )
    .optional()
    .nullable(),
});

// ============================================================================
// 8. CMS_BLOG_COMMENTS
// ============================================================================

export const createCommentSchema = z.object({
  content_id: uuidSchema,
  parent_id: optionalUuid,
  body: trimmed(
    z
      .string()
      .min(1, "Comment cannot be empty")
      .max(2000, "Comment must be 2000 characters or fewer"),
  ),
});

export const updateCommentSchema = z.object({
  body: trimmed(
    z
      .string()
      .min(1, "Comment cannot be empty")
      .max(2000, "Comment must be 2000 characters or fewer"),
  ),
});

export const moderateCommentSchema = z.object({
  is_approved: z.boolean().optional(),
  is_flagged: z.boolean().optional(),
  deleted_at: timestampSchema,
});

// ============================================================================
// 9. CMS_BLOG_LIKES
// ============================================================================

export const toggleLikeSchema = z.object({ content_id: uuidSchema });

// ============================================================================
// 10. CMS_SEO — all text fields capped at 500
// ============================================================================

export const createSeoSchema = z
  .object({
    content_id: optionalUuid,
    category_id: optionalUuid,
    custom_path: trimmed(
      z.string().max(500, "Path must be 500 characters or fewer"),
    )
      .optional()
      .nullable(),

    meta_title: trimmed(
      z
        .string()
        .min(1, "Meta title is required")
        .max(500, "Meta title must be 500 characters or fewer"),
    ),
    meta_description: trimmed(
      z.string().max(500, "Meta description must be 500 characters or fewer"),
    )
      .optional()
      .nullable(),
    focus_keyword: trimmed(
      z.string().max(500, "Focus keyword must be 500 characters or fewer"),
    )
      .optional()
      .nullable(),
    canonical_url: urlSchema,

    robots_index: z.boolean().default(true),
    robots_follow: z.boolean().default(true),
    robots_extra: trimmed(
      z.string().max(500, "Robots extra must be 500 characters or fewer"),
    )
      .optional()
      .nullable(),

    og_title: trimmed(
      z.string().max(500, "OG title must be 500 characters or fewer"),
    )
      .optional()
      .nullable(),
    og_description: trimmed(
      z.string().max(500, "OG description must be 500 characters or fewer"),
    )
      .optional()
      .nullable(),
    og_image_id: optionalUuid,
    og_type: z.enum(CMS_OG_TYPES).default("website"),

    twitter_card: z.enum(CMS_TWITTER_CARDS).default("summary_large_image"),
    twitter_title: trimmed(
      z.string().max(500, "Twitter title must be 500 characters or fewer"),
    )
      .optional()
      .nullable(),
    twitter_description: trimmed(
      z
        .string()
        .max(500, "Twitter description must be 500 characters or fewer"),
    )
      .optional()
      .nullable(),
    twitter_image_id: optionalUuid,

    schema_org: z.array(z.record(z.unknown())).default([]),

    sitemap_priority: z.number().min(0).max(1).default(0.5),
    sitemap_changefreq: z.enum(CMS_SITEMAP_CHANGEFREQS).default("weekly"),
    sitemap_exclude: z.boolean().default(false),
  })
  .refine(
    (d) =>
      [d.content_id, d.category_id, d.custom_path].filter(Boolean).length === 1,
    {
      message:
        "Exactly one of content_id, category_id, or custom_path must be provided",
    },
  );

export const updateSeoSchema = createSeoSchema
  .innerType()
  .partial()
  .omit({ content_id: true, category_id: true, custom_path: true })
  .strip();

// ============================================================================
// 11. CMS_SEO_REDIRECTS
// ============================================================================

export const createRedirectSchema = z.object({
  from_path: trimmed(
    z
      .string()
      .min(1, "Source path is required")
      .max(500, "Source path must be 500 characters or fewer")
      .refine((v) => v.startsWith("/"), {
        message: "from_path must start with /",
      }),
  ),
  to_path: trimmed(
    z
      .string()
      .max(500, "Destination path must be 500 characters or fewer")
      .refine((v) => !v || v.startsWith("/") || v.startsWith("http"), {
        message: "to_path must start with / or be an absolute URL (https://…)",
      }),
  )
    .optional()
    .nullable(),
  redirect_code: z
    .number()
    .refine((v) => CMS_REDIRECT_CODES.includes(v), {
      message: `Redirect code must be one of: ${CMS_REDIRECT_CODES.join(", ")}`,
    })
    .default(301),
  is_active: z.boolean().default(true),
  note: trimmed(z.string().max(500, "Note must be 500 characters or fewer"))
    .optional()
    .nullable(),
});

export const updateRedirectSchema = createRedirectSchema.partial().strip();

// ============================================================================
// FILTER / LIST PARAMS
// ============================================================================

export const listContentParamsSchema = z.object({
  type: z.enum(Object.values(CMS_CONTENT_TYPES)).optional(),
  status: z.enum(Object.values(CMS_CONTENT_STATUSES)).optional(),
  category_id: uuidSchema.optional(),
  author_id: uuidSchema.optional(),
  vendor_id: uuidSchema.optional(),
  is_featured: z.boolean().optional(),
  search: trimmed(z.string().max(200)).optional(),
  tag_ids: z.array(uuidSchema).optional(),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
  order_by: z
    .enum([
      "created_at",
      "published_at",
      "updated_at",
      "like_count",
      "view_count",
    ])
    .default("created_at"),
  ascending: z.boolean().default(false),
});

export const listCommentsParamsSchema = z.object({
  content_id: uuidSchema,
  parent_id: uuidSchema.optional().nullable(),
  is_approved: z.boolean().optional(),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
});
