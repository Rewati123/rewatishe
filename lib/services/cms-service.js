/**
 * CMS Service
 * All CRUD operations for the CMS tables defined in 099_cms_setup.sql.
 *
 * Tables covered:
 *   cms_categories · cms_tags · cms_media · cms_content
 *   cms_content_tag_map · cms_content_media · cms_content_versions
 *   cms_blog_comments · cms_blog_likes · cms_seo · cms_seo_redirects
 *
 * Every public method returns { success, data, error?, meta? }
 * using the ok() / fail() helpers from cms-utils.
 */

import { supabase } from "@/lib/supabase";
import {
  ok,
  fail,
  pageToRange,
  buildPaginationMeta,
  diffTagIds,
  calculateSeoScore,
  generateSlug,
  autoExcerpt,
  buildFtsQuery,
  mimeToMediaType,
} from "@/lib/utils/cms-utils";

// ─── Select fragments ────────────────────────────────────────────────────────

const CONTENT_SELECT = `
  id, author_id, category_id, vendor_id, type, status,
  title, slug, excerpt, body, body_format,
  cover_image_id, 
  seo_title, seo_description, seo_keywords, canonical_url,
  og_title, og_description, og_image_id, og_type,
  twitter_card, twitter_title, twitter_description, twitter_image_id,
  robots_index, robots_follow, robots_extra,
  schema_org, focus_keyword, seo_score,
  sitemap_priority, sitemap_changefreq, sitemap_exclude,
  published_at, scheduled_at, deleted_at,
  view_count, like_count, comment_count,
  is_featured, allow_comments, metadata,
  created_at, updated_at,
  cms_categories ( id, name, slug ),
  cover_media:cms_media!cover_image_id ( id, public_url, alt_text, width, height )
`.trim();

const CATEGORY_SELECT = `
  id, name, slug, description, parent_id,
  cover_url, sort_order, is_active, created_by, created_at, updated_at
`.trim();

const TAG_SELECT = `id, name, slug, created_at`.trim();

const MEDIA_SELECT = `
  id, uploaded_by, file_name, file_size, mime_type, media_type,
  bucket_id, storage_path, public_url,
  width, height, alt_text, caption, folder, is_active, created_at, updated_at
`.trim();

const COMMENT_SELECT = `
  id, content_id, author_id, parent_id,
  body, is_approved, is_flagged, deleted_at, created_at, updated_at,
  author:profiles!author_id ( id, full_name, avatar_url )
`.trim();

const VERSION_SELECT = `
  id, content_id, version_no, title, body, body_format,
  status, saved_by, change_note, created_at
`.trim();

const SEO_SELECT = `
  id, content_id, category_id, custom_path,
  meta_title, meta_description, focus_keyword, canonical_url,
  robots_index, robots_follow, robots_extra,
  og_title, og_description, og_image_id, og_type,
  twitter_card, twitter_title, twitter_description, twitter_image_id,
  schema_org,
  sitemap_priority, sitemap_changefreq, sitemap_exclude,
  seo_score, created_by, updated_by, created_at, updated_at
`.trim();

const REDIRECT_SELECT = `
  id, from_path, to_path, redirect_code,
  is_active, hit_count, note, created_by, created_at, updated_at
`.trim();

// ============================================================================
// CATEGORY SERVICE
// ============================================================================

export class CmsCategoryService {
  /**
   * List all active categories.
   * @returns {{ success, data: Category[] }}
   */
  static async list() {
    try {
      const { data, error } = await supabase
        .from("cms_categories")
        .select(CATEGORY_SELECT)
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (error) throw error;
      return ok(data ?? []);
    } catch (err) {
      console.error("[CmsCategoryService.list]", err?.message);
      return fail(err, []);
    }
  }

  /**
   * Get a single category by id.
   * @param {string} id
   */
  static async getById(id) {
    try {
      const { data, error } = await supabase
        .from("cms_categories")
        .select(CATEGORY_SELECT)
        .eq("id", id)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsCategoryService.getById]", err?.message);
      return fail(err);
    }
  }

  /**
   * Get a single category by slug.
   * @param {string} slug
   */
  static async getBySlug(slug) {
    try {
      const { data, error } = await supabase
        .from("cms_categories")
        .select(CATEGORY_SELECT)
        .eq("slug", slug)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsCategoryService.getBySlug]", err?.message);
      return fail(err);
    }
  }

  /**
   * Create a new category.
   * @param {object} payload  Validated createCategorySchema output
   */
  static async create(payload) {
    try {
      const slug = payload.slug || generateSlug(payload.name);
      const { data, error } = await supabase
        .from("cms_categories")
        .insert({ ...payload, slug })
        .select(CATEGORY_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsCategoryService.create]", err?.message);
      return fail(err);
    }
  }

  /**
   * Update a category.
   * @param {string} id
   * @param {object} payload  Validated updateCategorySchema output
   */
  static async update(id, payload) {
    try {
      const { data, error } = await supabase
        .from("cms_categories")
        .update(payload)
        .eq("id", id)
        .select(CATEGORY_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsCategoryService.update]", err?.message);
      return fail(err);
    }
  }

  /**
   * Soft-delete a category (set is_active = false).
   * @param {string} id
   */
  static async softDelete(id) {
    try {
      const { error } = await supabase
        .from("cms_categories")
        .update({ is_active: false })
        .eq("id", id);

      if (error) throw error;
      return ok({ id });
    } catch (err) {
      console.error("[CmsCategoryService.softDelete]", err?.message);
      return fail(err);
    }
  }

  /**
   * Hard-delete a category (admin only — RLS enforced on DB).
   * @param {string} id
   */
  static async delete(id) {
    try {
      const { error } = await supabase
        .from("cms_categories")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return ok({ id });
    } catch (err) {
      console.error("[CmsCategoryService.delete]", err?.message);
      return fail(err);
    }
  }
}

// ============================================================================
// TAG SERVICE
// ============================================================================

export class CmsTagService {
  /** List all tags. */
  static async list() {
    try {
      const { data, error } = await supabase
        .from("cms_tags")
        .select(TAG_SELECT)
        .order("name");

      if (error) throw error;
      return ok(data ?? []);
    } catch (err) {
      console.error("[CmsTagService.list]", err?.message);
      return fail(err, []);
    }
  }

  /** Get tag by id. */
  static async getById(id) {
    try {
      const { data, error } = await supabase
        .from("cms_tags")
        .select(TAG_SELECT)
        .eq("id", id)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsTagService.getById]", err?.message);
      return fail(err);
    }
  }

  /** Create a tag, returning the existing tag if the name already exists. */
  static async create(payload) {
    try {
      const name = payload.name.trim();
      const slug = payload.slug || generateSlug(name);

      // Check if tag with this name already exists → return it instead of erroring
      const { data: existing } = await supabase
        .from("cms_tags")
        .select(TAG_SELECT)
        .ilike("name", name)
        .maybeSingle();

      if (existing) return ok(existing);

      const { data, error } = await supabase
        .from("cms_tags")
        .insert({ name, slug })
        .select(TAG_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsTagService.create]", err?.message);
      return fail(err);
    }
  }

  /** Update a tag. */
  static async update(id, payload) {
    try {
      const { data, error } = await supabase
        .from("cms_tags")
        .update(payload)
        .eq("id", id)
        .select(TAG_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsTagService.update]", err?.message);
      return fail(err);
    }
  }

  /** Delete a tag (cascade removes cms_content_tag_map rows). */
  static async delete(id) {
    try {
      const { error } = await supabase.from("cms_tags").delete().eq("id", id);

      if (error) throw error;
      return ok({ id });
    } catch (err) {
      console.error("[CmsTagService.delete]", err?.message);
      return fail(err);
    }
  }
}

// ============================================================================
// MEDIA SERVICE
// ============================================================================

export class CmsMediaService {
  /**
   * List media items with optional folder filter.
   * @param {{ folder?: string, media_type?: string, page?: number, limit?: number }} params
   */
  static async list(params = {}) {
    try {
      const { folder, media_type, page = 1, limit = 30 } = params;
      const { from, to } = pageToRange(page, limit);

      let q = supabase
        .from("cms_media")
        .select(MEDIA_SELECT, { count: "exact" })
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .range(from, to);

      if (folder) q = q.eq("folder", folder);
      if (media_type) q = q.eq("media_type", media_type);

      const { data, error, count } = await q;
      if (error) throw error;
      return ok(data ?? [], buildPaginationMeta(count ?? 0, page, limit));
    } catch (err) {
      console.error("[CmsMediaService.list]", err?.message);
      return fail(err, []);
    }
  }

  /** Get one media item. */
  static async getById(id) {
    try {
      const { data, error } = await supabase
        .from("cms_media")
        .select(MEDIA_SELECT)
        .eq("id", id)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsMediaService.getById]", err?.message);
      return fail(err);
    }
  }

  /**
   * Upload a file to Supabase Storage and register it in cms_media.
   * @param {File} file            Browser File object
   * @param {{ folder?: string, bucket?: string, alt_text?: string, caption?: string }} options
   */
  static async upload(file, options = {}) {
    try {
      const { folder = "/", bucket = "cms-media", alt_text, caption } = options;

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Unauthenticated");

      // Derive a unique storage path: <userId>/<folder>/<timestamp>-<name>
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${user.id}${folder !== "/" ? folder : ""}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(storagePath, file, { upsert: false });

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from(bucket).getPublicUrl(storagePath);

      const mediaRow = {
        uploaded_by: user.id,
        file_name: file.name,
        file_size: file.size,
        mime_type: file.type,
        media_type: mimeToMediaType(file.type),
        bucket_id: bucket,
        storage_path: storagePath,
        public_url: bucket === "cms-media" ? publicUrl : null,
        alt_text: alt_text ?? null,
        caption: caption ?? null,
        folder,
        is_active: true,
      };

      const { data, error } = await supabase
        .from("cms_media")
        .insert(mediaRow)
        .select(MEDIA_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsMediaService.upload]", err?.message);
      return fail(err);
    }
  }

  /** Update metadata (alt_text, caption, folder). */
  static async update(id, payload) {
    try {
      const { data, error } = await supabase
        .from("cms_media")
        .update(payload)
        .eq("id", id)
        .select(MEDIA_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsMediaService.update]", err?.message);
      return fail(err);
    }
  }

  /**
   * Hard-delete: removes the DB row and the Storage object.
   * @param {string} id  cms_media id
   */
  static async delete(id) {
    try {
      // Fetch row first so we can remove storage object
      const { data: media, error: fetchError } = await supabase
        .from("cms_media")
        .select("bucket_id, storage_path")
        .eq("id", id)
        .single();

      if (fetchError) throw fetchError;

      // Remove from Storage
      const { error: storageError } = await supabase.storage
        .from(media.bucket_id)
        .remove([media.storage_path]);

      if (storageError) throw storageError;

      // Remove DB row
      const { error: dbError } = await supabase
        .from("cms_media")
        .delete()
        .eq("id", id);

      if (dbError) throw dbError;
      return ok({ id });
    } catch (err) {
      console.error("[CmsMediaService.delete]", err?.message);
      return fail(err);
    }
  }
}

// ============================================================================
// CONTENT SERVICE
// ============================================================================

export class CmsContentService {
  /**
   * List content with rich filtering.
   * @param {import('@/lib/schemas/cms-schema').listContentParamsSchema} params
   */
  static async list(params = {}) {
    try {
      const {
        type,
        status,
        category_id,
        author_id,
        vendor_id,
        is_featured,
        search,
        tag_ids,
        page = 1,
        limit = 20,
        order_by = "created_at",
        ascending = false,
      } = params;

      const { from, to } = pageToRange(page, limit);

      let q = supabase
        .from("cms_content")
        .select(`${CONTENT_SELECT}, cms_content_tag_map ( tag_id )`, {
          count: "exact",
        })
        .is("deleted_at", null)
        .order(order_by, { ascending })
        .range(from, to);

      if (type) q = q.eq("type", type);
      if (status) q = q.eq("status", status);
      if (category_id) q = q.eq("category_id", category_id);
      if (author_id) q = q.eq("author_id", author_id);
      if (vendor_id) q = q.eq("vendor_id", vendor_id);
      if (is_featured !== undefined) q = q.eq("is_featured", is_featured);

      if (search) {
        const fts = buildFtsQuery(search);
        if (fts) {
          q = q.textSearch("fts", fts, {
            type: "websearch",
            config: "english",
          });
        }
      }

      // Filter by tags via inner join on cms_content_tag_map
      if (tag_ids && tag_ids.length > 0) {
        q = q.in("cms_content_tag_map.tag_id", tag_ids);
      }

      const { data, error, count } = await q;
      if (error) throw error;
      return ok(data ?? [], buildPaginationMeta(count ?? 0, page, limit));
    } catch (err) {
      console.error("[CmsContentService.list]", err?.message);
      return fail(err, []);
    }
  }

  /** Get content by id (includes tags and gallery). */
  static async getById(id) {
    try {
      const { data, error } = await supabase
        .from("cms_content")
        .select(
          `
          ${CONTENT_SELECT},
          cms_content_tag_map ( tag_id, cms_tags ( id, name, slug ) ),
          cms_content_media ( id, media_id, sort_order, cms_media ( ${MEDIA_SELECT} ) )
        `,
        )
        .eq("id", id)
        .is("deleted_at", null)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsContentService.getById]", err?.message);
      return fail(err);
    }
  }

  /** Get content by slug. */
  static async getBySlug(slug) {
    try {
      const { data, error } = await supabase
        .from("cms_content")
        .select(
          `
          ${CONTENT_SELECT},
          cms_content_tag_map ( tag_id, cms_tags ( id, name, slug ) ),
          cms_content_media ( id, media_id, sort_order, cms_media ( ${MEDIA_SELECT} ) )
        `,
        )
        .eq("slug", slug)
        .is("deleted_at", null)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsContentService.getBySlug]", err?.message);
      return fail(err);
    }
  }

  /**
   * Create content + write tag map + snapshot first version.
   * @param {object} payload  Validated createContentSchema output
   */
  static async create(payload) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Unauthenticated");

      // Strip front-end-only fields that must never reach the DB
      const { tag_ids = [], new_tags: _nt, ...contentPayload } = payload;

      // Auto-fill excerpt if missing
      if (!contentPayload.excerpt && contentPayload.body) {
        contentPayload.excerpt = autoExcerpt(
          contentPayload.body,
          contentPayload.body_format,
        );
      }

      // Auto-calculate SEO score
      contentPayload.seo_score = calculateSeoScore(contentPayload);
      contentPayload.author_id = user.id;

      // Insert content row
      const { data: content, error: contentError } = await supabase
        .from("cms_content")
        .insert(contentPayload)
        .select(CONTENT_SELECT)
        .single();

      if (contentError) throw contentError;

      // Attach tags
      if (tag_ids.length > 0) {
        await CmsContentService._setTags(content.id, tag_ids);
      }

      // Snapshot initial version
      await CmsVersionService.create({
        content_id: content.id,
        title: content.title,
        body: content.body,
        body_format: content.body_format,
        status: content.status,
        change_note: "Initial draft",
      });

      return ok(content);
    } catch (err) {
      console.error("[CmsContentService.create]", err?.message);
      return fail(err);
    }
  }

  /**
   * Update content + sync tags + snapshot new version.
   * @param {string} id
   * @param {object} payload  Validated updateContentSchema output
   */
  static async update(id, payload) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Unauthenticated");

      // Strip front-end-only fields that must never reach the DB
      const {
        tag_ids,
        change_note,
        new_tags: _nt2,
        ...contentPayload
      } = payload;

      // Re-calculate SEO score if body/title/seo fields changed
      if (
        contentPayload.body !== undefined ||
        contentPayload.title !== undefined ||
        contentPayload.seo_title !== undefined
      ) {
        const current = await CmsContentService.getById(id);
        if (current.success) {
          const merged = { ...current.data, ...contentPayload };
          contentPayload.seo_score = calculateSeoScore(merged);
        }
      }

      const { data: content, error: contentError } = await supabase
        .from("cms_content")
        .update(contentPayload)
        .eq("id", id)
        .select(CONTENT_SELECT)
        .single();

      if (contentError) throw contentError;

      // Sync tags if provided
      if (Array.isArray(tag_ids)) {
        const existing = await CmsContentService._getTagIds(id);
        const { toAdd, toRemove } = diffTagIds(existing, tag_ids);
        await CmsContentService._addTags(id, toAdd);
        await CmsContentService._removeTags(id, toRemove);
      }

      // Snapshot this version
      await CmsVersionService.create({
        content_id: id,
        title: content.title,
        body: content.body,
        body_format: content.body_format,
        status: content.status,
        change_note: change_note ?? null,
      });

      return ok(content);
    } catch (err) {
      console.error("[CmsContentService.update]", err?.message);
      return fail(err);
    }
  }

  /**
   * Publish content (admin only — RLS enforced).
   * @param {string} id
   * @param {Date|string|null} [publishedAt]
   */
  static async publish(id, publishedAt = null) {
    try {
      const { data, error } = await supabase
        .from("cms_content")
        .update({
          status: "published",
          published_at: publishedAt ?? new Date().toISOString(),
        })
        .eq("id", id)
        .select(CONTENT_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsContentService.publish]", err?.message);
      return fail(err);
    }
  }

  /**
   * Schedule content for future publishing.
   * @param {string} id
   * @param {string} scheduledAt  ISO datetime string
   */
  static async schedule(id, scheduledAt) {
    try {
      const { data, error } = await supabase
        .from("cms_content")
        .update({ status: "scheduled", scheduled_at: scheduledAt })
        .eq("id", id)
        .select(CONTENT_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsContentService.schedule]", err?.message);
      return fail(err);
    }
  }

  /**
   * Archive content.
   * @param {string} id
   */
  static async archive(id) {
    try {
      const { data, error } = await supabase
        .from("cms_content")
        .update({ status: "archived" })
        .eq("id", id)
        .select(CONTENT_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsContentService.archive]", err?.message);
      return fail(err);
    }
  }

  /**
   * Soft-delete — sets deleted_at instead of hard DELETE.
   * @param {string} id
   */
  static async softDelete(id) {
    try {
      const { error } = await supabase
        .from("cms_content")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id);

      if (error) throw error;
      return ok({ id });
    } catch (err) {
      console.error("[CmsContentService.softDelete]", err?.message);
      return fail(err);
    }
  }

  /**
   * Hard-delete (admin only — RLS enforced).
   * @param {string} id
   */
  static async delete(id) {
    try {
      const { error } = await supabase
        .from("cms_content")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return ok({ id });
    } catch (err) {
      console.error("[CmsContentService.delete]", err?.message);
      return fail(err);
    }
  }

  /** Increment view_count by 1. */
  static async incrementViewCount(id) {
    try {
      const { error } = await supabase.rpc("cms_increment_view_count", {
        p_content_id: id,
      });
      if (error) throw error;
      return ok({ id });
    } catch {
      // Non-critical — silent fail
      return ok({ id });
    }
  }

  // ── Tag map helpers ────────────────────────────────────────────────────────

  /** Fetch current tag ids for a content item. */
  static async _getTagIds(contentId) {
    const { data } = await supabase
      .from("cms_content_tag_map")
      .select("tag_id")
      .eq("content_id", contentId);
    return (data ?? []).map((r) => r.tag_id);
  }

  /** Set tags — replaces all existing tags with newTagIds. */
  static async _setTags(contentId, newTagIds) {
    // Remove all then re-add
    await supabase
      .from("cms_content_tag_map")
      .delete()
      .eq("content_id", contentId);

    if (newTagIds.length === 0) return;

    const rows = newTagIds.map((tag_id) => ({ content_id: contentId, tag_id }));
    const { error } = await supabase.from("cms_content_tag_map").insert(rows);

    if (error) throw error;
  }

  /** Add specific tag ids to a content item. */
  static async _addTags(contentId, tagIds) {
    if (!tagIds.length) return;
    const rows = tagIds.map((tag_id) => ({ content_id: contentId, tag_id }));
    await supabase.from("cms_content_tag_map").insert(rows);
  }

  /** Remove specific tag ids from a content item. */
  static async _removeTags(contentId, tagIds) {
    if (!tagIds.length) return;
    await supabase
      .from("cms_content_tag_map")
      .delete()
      .eq("content_id", contentId)
      .in("tag_id", tagIds);
  }

  // ── Gallery helpers ────────────────────────────────────────────────────────

  /**
   * List gallery attachments for a content item.
   * @param {string} contentId
   */
  static async listGallery(contentId) {
    try {
      const { data, error } = await supabase
        .from("cms_content_media")
        .select(`id, media_id, sort_order, cms_media ( ${MEDIA_SELECT} )`)
        .eq("content_id", contentId)
        .order("sort_order");

      if (error) throw error;
      return ok(data ?? []);
    } catch (err) {
      console.error("[CmsContentService.listGallery]", err?.message);
      return fail(err, []);
    }
  }

  /**
   * Attach a media item to content.
   * @param {string} contentId
   * @param {string} mediaId
   * @param {number} [sortOrder]
   */
  static async addGalleryItem(contentId, mediaId, sortOrder = 0) {
    try {
      const { data, error } = await supabase
        .from("cms_content_media")
        .insert({
          content_id: contentId,
          media_id: mediaId,
          sort_order: sortOrder,
        })
        .select()
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsContentService.addGalleryItem]", err?.message);
      return fail(err);
    }
  }

  /**
   * Remove a gallery attachment.
   * @param {string} contentMediaId  cms_content_media.id
   */
  static async removeGalleryItem(contentMediaId) {
    try {
      const { error } = await supabase
        .from("cms_content_media")
        .delete()
        .eq("id", contentMediaId);

      if (error) throw error;
      return ok({ id: contentMediaId });
    } catch (err) {
      console.error("[CmsContentService.removeGalleryItem]", err?.message);
      return fail(err);
    }
  }
}

// ============================================================================
// VERSION SERVICE
// ============================================================================

export class CmsVersionService {
  /**
   * List versions for a content item (newest first).
   * @param {string} contentId
   */
  static async list(contentId) {
    try {
      const { data, error } = await supabase
        .from("cms_content_versions")
        .select(VERSION_SELECT)
        .eq("content_id", contentId)
        .order("version_no", { ascending: false });

      if (error) throw error;
      return ok(data ?? []);
    } catch (err) {
      console.error("[CmsVersionService.list]", err?.message);
      return fail(err, []);
    }
  }

  /** Get a specific version. */
  static async getById(id) {
    try {
      const { data, error } = await supabase
        .from("cms_content_versions")
        .select(VERSION_SELECT)
        .eq("id", id)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsVersionService.getById]", err?.message);
      return fail(err);
    }
  }

  /**
   * Create an immutable version snapshot.
   * version_no is set by DB trigger.
   * @param {object} payload  Validated createVersionSchema output
   */
  static async create(payload) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const row = {
        ...payload,
        saved_by: user?.id ?? null,
      };

      const { data, error } = await supabase
        .from("cms_content_versions")
        .insert(row)
        .select(VERSION_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsVersionService.create]", err?.message);
      return fail(err);
    }
  }

  /**
   * Restore a version — copies title/body/format back to cms_content.
   * Creates a new version snapshot automatically via CmsContentService.update.
   * @param {string} versionId
   */
  static async restore(versionId) {
    try {
      const vResult = await CmsVersionService.getById(versionId);
      if (!vResult.success) throw new Error(vResult.error);

      const { content_id, title, body, body_format } = vResult.data;

      const result = await CmsContentService.update(content_id, {
        title,
        body,
        body_format,
        change_note: `Restored from version ${vResult.data.version_no}`,
      });

      return result;
    } catch (err) {
      console.error("[CmsVersionService.restore]", err?.message);
      return fail(err);
    }
  }

  /** Delete all versions for a content item (admin only). */
  static async deleteByContentId(contentId) {
    try {
      const { error } = await supabase
        .from("cms_content_versions")
        .delete()
        .eq("content_id", contentId);

      if (error) throw error;
      return ok({ contentId });
    } catch (err) {
      console.error("[CmsVersionService.deleteByContentId]", err?.message);
      return fail(err);
    }
  }
}

// ============================================================================
// COMMENT SERVICE
// ============================================================================

export class CmsCommentService {
  /**
   * List comments for a content item.
   * @param {object} params  listCommentsParamsSchema output
   */
  static async list(params = {}) {
    try {
      const {
        content_id,
        parent_id,
        is_approved,
        page = 1,
        limit = 20,
      } = params;

      const { from, to } = pageToRange(page, limit);

      let q = supabase
        .from("cms_blog_comments")
        .select(COMMENT_SELECT, { count: "exact" })
        .eq("content_id", content_id)
        .is("deleted_at", null)
        .order("created_at", { ascending: true })
        .range(from, to);

      if (parent_id !== undefined) {
        parent_id === null
          ? (q = q.is("parent_id", null))
          : (q = q.eq("parent_id", parent_id));
      }

      if (is_approved !== undefined) q = q.eq("is_approved", is_approved);

      const { data, error, count } = await q;
      if (error) throw error;
      return ok(data ?? [], buildPaginationMeta(count ?? 0, page, limit));
    } catch (err) {
      console.error("[CmsCommentService.list]", err?.message);
      return fail(err, []);
    }
  }

  /** Get a single comment. */
  static async getById(id) {
    try {
      const { data, error } = await supabase
        .from("cms_blog_comments")
        .select(COMMENT_SELECT)
        .eq("id", id)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsCommentService.getById]", err?.message);
      return fail(err);
    }
  }

  /**
   * Post a new comment.
   * @param {object} payload  Validated createCommentSchema output
   */
  static async create(payload) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Unauthenticated");

      const { data, error } = await supabase
        .from("cms_blog_comments")
        .insert({ ...payload, author_id: user.id, is_approved: false })
        .select(COMMENT_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsCommentService.create]", err?.message);
      return fail(err);
    }
  }

  /**
   * Edit a comment body (author or admin).
   * @param {string} id
   * @param {string} body
   */
  static async update(id, body) {
    try {
      const { data, error } = await supabase
        .from("cms_blog_comments")
        .update({ body })
        .eq("id", id)
        .select(COMMENT_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsCommentService.update]", err?.message);
      return fail(err);
    }
  }

  /**
   * Moderate a comment (approve / flag / soft-delete).
   * @param {string} id
   * @param {object} payload  { is_approved?, is_flagged?, deleted_at? }
   */
  static async moderate(id, payload) {
    try {
      const { data, error } = await supabase
        .from("cms_blog_comments")
        .update(payload)
        .eq("id", id)
        .select(COMMENT_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsCommentService.moderate]", err?.message);
      return fail(err);
    }
  }

  /** Soft-delete a comment (sets deleted_at). */
  static async softDelete(id) {
    return CmsCommentService.moderate(id, {
      deleted_at: new Date().toISOString(),
    });
  }

  /** Hard-delete (admin only). */
  static async delete(id) {
    try {
      const { error } = await supabase
        .from("cms_blog_comments")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return ok({ id });
    } catch (err) {
      console.error("[CmsCommentService.delete]", err?.message);
      return fail(err);
    }
  }
}

// ============================================================================
// LIKE SERVICE
// ============================================================================

export class CmsLikeService {
  /**
   * Toggle a like for the authenticated user on a content item.
   * Returns { liked: boolean, like_count: number }.
   * @param {string} contentId
   */
  static async toggle(contentId) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Unauthenticated");

      // Check existing like
      const { data: existing } = await supabase
        .from("cms_blog_likes")
        .select("id")
        .eq("content_id", contentId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (existing) {
        // Unlike
        const { error } = await supabase
          .from("cms_blog_likes")
          .delete()
          .eq("id", existing.id);

        if (error) throw error;
      } else {
        // Like
        const { error } = await supabase
          .from("cms_blog_likes")
          .insert({ content_id: contentId, user_id: user.id });

        if (error) throw error;
      }

      // Fetch updated count from content row
      const { data: content } = await supabase
        .from("cms_content")
        .select("like_count")
        .eq("id", contentId)
        .single();

      return ok({
        liked: !existing,
        like_count: content?.like_count ?? 0,
      });
    } catch (err) {
      console.error("[CmsLikeService.toggle]", err?.message);
      return fail(err);
    }
  }

  /**
   * Check if the authenticated user has liked a content item.
   * @param {string} contentId
   * @returns {{ success, data: { liked: boolean } }}
   */
  static async check(contentId) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return ok({ liked: false });

      const { data } = await supabase
        .from("cms_blog_likes")
        .select("id")
        .eq("content_id", contentId)
        .eq("user_id", user.id)
        .maybeSingle();

      return ok({ liked: !!data });
    } catch (err) {
      console.error("[CmsLikeService.check]", err?.message);
      return fail(err, { liked: false });
    }
  }
}

// ============================================================================
// SEO SERVICE
// ============================================================================

export class CmsSeoService {
  /**
   * Get SEO record by content id.
   * @param {string} contentId
   */
  static async getByContentId(contentId) {
    try {
      const { data, error } = await supabase
        .from("cms_seo")
        .select(SEO_SELECT)
        .eq("content_id", contentId)
        .maybeSingle();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsSeoService.getByContentId]", err?.message);
      return fail(err);
    }
  }

  /**
   * Get SEO record by category id.
   * @param {string} categoryId
   */
  static async getByCategoryId(categoryId) {
    try {
      const { data, error } = await supabase
        .from("cms_seo")
        .select(SEO_SELECT)
        .eq("category_id", categoryId)
        .maybeSingle();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsSeoService.getByCategoryId]", err?.message);
      return fail(err);
    }
  }

  /**
   * Get SEO record by custom path.
   * @param {string} customPath  e.g. "/" or "/shop"
   */
  static async getByPath(customPath) {
    try {
      const { data, error } = await supabase
        .from("cms_seo")
        .select(SEO_SELECT)
        .eq("custom_path", customPath)
        .maybeSingle();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsSeoService.getByPath]", err?.message);
      return fail(err);
    }
  }

  /**
   * Upsert an SEO record.
   * @param {object} payload  Validated createSeoSchema / updateSeoSchema output
   */
  static async upsert(payload) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      // Determine conflict column
      let conflictColumn = "custom_path";
      if (payload.content_id) conflictColumn = "content_id";
      else if (payload.category_id) conflictColumn = "category_id";

      const row = {
        ...payload,
        updated_by: user?.id ?? null,
        created_by: user?.id ?? null,
      };

      const { data, error } = await supabase
        .from("cms_seo")
        .upsert(row, { onConflict: conflictColumn, ignoreDuplicates: false })
        .select(SEO_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsSeoService.upsert]", err?.message);
      return fail(err);
    }
  }

  /**
   * Update an existing SEO record by its id.
   * @param {string} id  cms_seo.id
   * @param {object} payload
   */
  static async update(id, payload) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from("cms_seo")
        .update({ ...payload, updated_by: user?.id ?? null })
        .eq("id", id)
        .select(SEO_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsSeoService.update]", err?.message);
      return fail(err);
    }
  }

  /**
   * Delete SEO record by id (admin only).
   * @param {string} id
   */
  static async delete(id) {
    try {
      const { error } = await supabase.from("cms_seo").delete().eq("id", id);

      if (error) throw error;
      return ok({ id });
    } catch (err) {
      console.error("[CmsSeoService.delete]", err?.message);
      return fail(err);
    }
  }

  /**
   * Fetch sitemap feed from the DB view.
   * @returns {{ path, last_modified, priority, changefreq }[]}
   */
  static async getSitemapFeed() {
    try {
      const { data, error } = await supabase
        .from("cms_sitemap_feed")
        .select("path, last_modified, priority, changefreq");

      if (error) throw error;
      return ok(data ?? []);
    } catch (err) {
      console.error("[CmsSeoService.getSitemapFeed]", err?.message);
      return fail(err, []);
    }
  }
}

// ============================================================================
// REDIRECT SERVICE
// ============================================================================

export class CmsRedirectService {
  /**
   * List all active redirects.
   * @param {{ page?: number, limit?: number }} params
   */
  static async list(params = {}) {
    try {
      const { page = 1, limit = 50 } = params;
      const { from, to } = pageToRange(page, limit);

      const { data, error, count } = await supabase
        .from("cms_seo_redirects")
        .select(REDIRECT_SELECT, { count: "exact" })
        .order("created_at", { ascending: false })
        .range(from, to);

      if (error) throw error;
      return ok(data ?? [], buildPaginationMeta(count ?? 0, page, limit));
    } catch (err) {
      console.error("[CmsRedirectService.list]", err?.message);
      return fail(err, []);
    }
  }

  /**
   * Look up a redirect by from_path (used at request time).
   * @param {string} fromPath
   */
  static async lookup(fromPath) {
    try {
      const { data, error } = await supabase
        .from("cms_seo_redirects")
        .select(REDIRECT_SELECT)
        .eq("from_path", fromPath)
        .eq("is_active", true)
        .maybeSingle();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsRedirectService.lookup]", err?.message);
      return fail(err);
    }
  }

  /**
   * Create a redirect rule.
   * @param {object} payload  Validated createRedirectSchema output
   */
  static async create(payload) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from("cms_seo_redirects")
        .insert({ ...payload, created_by: user?.id ?? null })
        .select(REDIRECT_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsRedirectService.create]", err?.message);
      return fail(err);
    }
  }

  /**
   * Update a redirect rule.
   * @param {string} id
   * @param {object} payload  Validated updateRedirectSchema output
   */
  static async update(id, payload) {
    try {
      const { data, error } = await supabase
        .from("cms_seo_redirects")
        .update(payload)
        .eq("id", id)
        .select(REDIRECT_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsRedirectService.update]", err?.message);
      return fail(err);
    }
  }

  /**
   * Increment hit_count for a redirect (non-critical, silent fail).
   * @param {string} id
   */
  static async incrementHitCount(id) {
    try {
      await supabase.rpc("cms_increment_redirect_hit", { p_redirect_id: id });
      return ok({ id });
    } catch {
      return ok({ id });
    }
  }

  /**
   * Toggle is_active flag.
   * @param {string} id
   * @param {boolean} isActive
   */
  static async setActive(id, isActive) {
    try {
      const { data, error } = await supabase
        .from("cms_seo_redirects")
        .update({ is_active: isActive })
        .eq("id", id)
        .select(REDIRECT_SELECT)
        .single();

      if (error) throw error;
      return ok(data);
    } catch (err) {
      console.error("[CmsRedirectService.setActive]", err?.message);
      return fail(err);
    }
  }

  /** Delete a redirect rule (admin only). */
  static async delete(id) {
    try {
      const { error } = await supabase
        .from("cms_seo_redirects")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return ok({ id });
    } catch (err) {
      console.error("[CmsRedirectService.delete]", err?.message);
      return fail(err);
    }
  }
}
