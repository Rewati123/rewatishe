/**
 * CMS Utilities
 * Helpers used across cms-service, cms-store, and CMS UI components.
 * Pure functions — no Supabase calls here.
 */

// ============================================================================
// SLUG
// ============================================================================

/**
 * Converts any string to a URL-friendly slug.
 * e.g. "Hello World! 2025" → "hello-world-2025"
 * @param {string} text
 * @returns {string}
 */
export function generateSlug(text) {
  if (!text || typeof text !== "string") return "";
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // strip diacritics
    .replace(/[^a-z0-9\s-]/g, "") // remove non-alphanumeric
    .trim()
    .replace(/\s+/g, "-") // spaces → hyphens
    .replace(/-+/g, "-") // collapse multiple hyphens
    .replace(/^-|-$/g, ""); // strip leading/trailing hyphens
}

/**
 * Appends a short timestamp suffix to make a slug unique.
 * @param {string} base  Already-slugified base
 * @returns {string}
 */
export function uniquifySlug(base) {
  const suffix = Date.now().toString(36);
  return `${base}-${suffix}`;
}

// ============================================================================
// SEO SCORE  (0 – 100)
// ============================================================================

/**
 * Calculates a lightweight front-end SEO score for a cms_content row.
 * The result is stored in `seo_score` by the service layer.
 *
 * Scoring rules (total 100 points):
 *   title present & ≤ 160 chars      15 pts
 *   seo_title present                10 pts
 *   seo_description present          10 pts
 *   focus_keyword present            10 pts
 *   keyword in title                 10 pts
 *   keyword in body (first 300 ch.)  10 pts
 *   body ≥ 300 characters            10 pts
 *   cover_image_id present            5 pts
 *   og_image_id present               5 pts
 *   schema_org non-empty              5 pts
 *   canonical_url present             5 pts
 *   sitemap not excluded              5 pts
 *
 * @param {object} content  Partial cms_content object
 * @returns {number}  0 – 100
 */
export function calculateSeoScore(content = {}) {
  let score = 0;

  const {
    title = "",
    seo_title,
    seo_description,
    focus_keyword,
    body = "",
    cover_image_id,
    og_image_id,
    schema_org,
    canonical_url,
    sitemap_exclude,
  } = content;

  // Title
  if (title && title.length >= 10 && title.length <= 160) score += 15;

  // SEO title
  if (seo_title && seo_title.trim()) score += 10;

  // SEO description
  if (seo_description && seo_description.trim()) score += 10;

  // Focus keyword
  if (focus_keyword && focus_keyword.trim()) {
    score += 10;
    const kw = focus_keyword.toLowerCase();
    // Keyword in title
    if (title.toLowerCase().includes(kw)) score += 10;
    // Keyword in opening body
    if (body && body.slice(0, 300).toLowerCase().includes(kw)) score += 10;
  }

  // Body length
  if (body && body.replace(/\s+/g, " ").length >= 300) score += 10;

  // Images
  if (cover_image_id) score += 5;
  if (og_image_id) score += 5;

  // Structured data
  if (Array.isArray(schema_org) && schema_org.length > 0) score += 5;

  // Canonical URL
  if (canonical_url) score += 5;

  // Sitemap inclusion
  if (!sitemap_exclude) score += 5;

  return Math.min(score, 100);
}

// ============================================================================
// META TAG BUILDER
// ============================================================================

/**
 * Builds a flat meta-tag descriptor object suitable for
 * Next.js generateMetadata() or a <Head> component.
 *
 * @param {object} content  cms_content + cms_seo row (merged)
 * @param {string} [baseUrl]  e.g. "https://sheconomy.in"
 * @returns {object}
 */
export function buildMetaTags(content = {}, baseUrl = "") {
  const {
    title,
    slug,
    excerpt,
    published_at,
    seo_title,
    seo_description,
    seo_keywords,
    canonical_url,
    og_title,
    og_description,
    og_type = "article",
    twitter_card = "summary_large_image",
    twitter_title,
    twitter_description,
    robots_index = true,
    robots_follow = true,
    robots_extra,
    schema_org = [],
  } = content;

  const metaTitle = seo_title || title || "";
  const metaDesc = seo_description || excerpt || "";
  const url = canonical_url || (slug ? `${baseUrl}/content/${slug}` : baseUrl);

  const robotsParts = [
    robots_index ? "index" : "noindex",
    robots_follow ? "follow" : "nofollow",
    robots_extra,
  ].filter(Boolean);

  return {
    title: metaTitle,
    description: metaDesc,
    keywords: Array.isArray(seo_keywords) ? seo_keywords.join(", ") : "",
    canonical: url,
    robots: robotsParts.join(", "),
    openGraph: {
      title: og_title || metaTitle,
      description: og_description || metaDesc,
      url,
      type: og_type,
      publishedTime: published_at,
    },
    twitter: {
      card: twitter_card,
      title: twitter_title || metaTitle,
      description: twitter_description || metaDesc,
    },
    schemaOrg: schema_org,
  };
}

// ============================================================================
// PAGINATION
// ============================================================================

/**
 * Converts a 1-based page + limit into Supabase range args.
 * @param {number} page   1-based page number
 * @param {number} limit  items per page
 * @returns {{ from: number, to: number }}
 */
export function pageToRange(page = 1, limit = 20) {
  const from = (page - 1) * limit;
  const to = from + limit - 1;
  return { from, to };
}

/**
 * Builds a pagination metadata object from Supabase count.
 * @param {number} total   Total rows (from count)
 * @param {number} page    Current page
 * @param {number} limit   Items per page
 * @returns {{ total, page, limit, totalPages, hasNextPage, hasPrevPage }}
 */
export function buildPaginationMeta(total = 0, page = 1, limit = 20) {
  const totalPages = Math.ceil(total / limit);
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

// ============================================================================
// CONTENT HELPERS
// ============================================================================

/**
 * Returns true when a content row is publicly visible.
 * @param {object} content  cms_content row
 * @returns {boolean}
 */
export function isPublished(content) {
  return content?.status === "published" && content?.deleted_at == null;
}

/**
 * Strips HTML tags from a string (for excerpt generation from html body).
 * @param {string} html
 * @returns {string}
 */
export function stripHtml(html = "") {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Auto-generates an excerpt from body text if none is provided.
 * Handles markdown, html, and plain formats.
 * @param {string} body
 * @param {string} [format]  "markdown" | "html" | "plain"
 * @param {number} [maxLen]  max characters (default 200)
 * @returns {string}
 */
export function autoExcerpt(body = "", format = "markdown", maxLen = 200) {
  if (!body) return "";
  let text = body;
  if (format === "html") {
    text = stripHtml(body);
  } else if (format === "markdown") {
    // Remove headings, bold, italic, code and links for a clean excerpt
    text = body
      .replace(/#{1,6}\s+/g, "")
      .replace(/\*{1,2}(.*?)\*{1,2}/g, "$1")
      .replace(/`[^`]*`/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/\n+/g, " ")
      .trim();
  }
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen).replace(/\s\S*$/, "") + "…";
}

// ============================================================================
// MEDIA HELPERS
// ============================================================================

/**
 * Returns the MIME type category (image / video / document / audio / other).
 * @param {string} mime
 * @returns {string}  cms_media_type enum value
 */
export function mimeToMediaType(mime = "") {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  if (
    mime === "application/pdf" ||
    mime.includes("word") ||
    mime.includes("excel") ||
    mime.includes("spreadsheet") ||
    mime.includes("presentation") ||
    mime === "application/zip"
  )
    return "document";
  return "other";
}

/**
 * Builds the public URL for a Supabase Storage object.
 * @param {string} supabaseUrl  e.g. process.env.NEXT_PUBLIC_SUPABASE_URL
 * @param {string} bucket       e.g. "cms-media"
 * @param {string} storagePath  e.g. "images/2025/banner.jpg"
 * @returns {string}
 */
export function buildStorageUrl(supabaseUrl, bucket, storagePath) {
  if (!supabaseUrl || !bucket || !storagePath) return "";
  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${storagePath}`;
}

// ============================================================================
// FULL-TEXT SEARCH QUERY
// ============================================================================

/**
 * Converts a user search term to a Postgres tsquery-compatible string
 * for use with Supabase .textSearch().
 * Short terms (< 3 chars) are prefix-searched.
 * @param {string} term
 * @returns {string}
 */
export function buildFtsQuery(term = "") {
  const cleaned = term.trim().replace(/[^\w\s]/g, "");
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  return words.map((w) => (w.length < 3 ? `${w}:*` : w)).join(" & ");
}

// ============================================================================
// TAG MAP HELPERS
// ============================================================================

/**
 * Diffs two tag-id arrays and returns the ids to add and remove.
 * @param {string[]} existingIds  Currently attached tag IDs
 * @param {string[]} newIds       Desired tag IDs
 * @returns {{ toAdd: string[], toRemove: string[] }}
 */
export function diffTagIds(existingIds = [], newIds = []) {
  const existing = new Set(existingIds);
  const desired = new Set(newIds);
  return {
    toAdd: [...desired].filter((id) => !existing.has(id)),
    toRemove: [...existing].filter((id) => !desired.has(id)),
  };
}

// ============================================================================
// STANDARD RESPONSE FACTORY
// ============================================================================

/**
 * Wraps a successful result in a standard shape.
 * @param {*} data
 * @param {object} [meta]   Optional pagination metadata or extra info
 * @returns {{ success: true, data: *, meta?: object }}
 */
export function ok(data, meta) {
  return meta !== undefined
    ? { success: true, data, meta }
    : { success: true, data };
}

/**
 * Wraps an error in a standard shape.
 * @param {Error|string} err
 * @param {*} [data]  Fallback data (e.g. empty array)
 * @returns {{ success: false, error: string, data: * }}
 */
export function fail(err, data = null) {
  const message =
    err instanceof Error ? err.message : String(err ?? "Unknown error");
  return { success: false, error: message, data };
}
