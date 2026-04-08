/**
 * CMS Store (Zustand)
 * Global state for all CMS entities.
 * Delegates all data operations to the service classes in cms-service.js.
 *
 * Slices:
 *   content  · categories · tags · media
 *   comments · versions   · seo  · redirects
 */

import { create } from "zustand";
import {
  CmsCategoryService,
  CmsTagService,
  CmsMediaService,
  CmsContentService,
  CmsVersionService,
  CmsCommentService,
  CmsLikeService,
  CmsSeoService,
  CmsRedirectService,
} from "@/lib/services/cms-service";
import {
  createContentSchema,
  updateContentSchema,
  createCategorySchema,
  updateCategorySchema,
  createTagSchema,
  updateTagSchema,
  createCommentSchema,
  updateCommentSchema,
  moderateCommentSchema,
  createSeoSchema,
  updateSeoSchema,
  createRedirectSchema,
  updateRedirectSchema,
  createVersionSchema,
  listContentParamsSchema,
  listCommentsParamsSchema,
} from "@/lib/schemas/cms-schema";

// ─── Initial slice shapes ────────────────────────────────────────────────────

const initialLoadingState = {
  isFetching: false,
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
};

const initialContentSlice = {
  ...initialLoadingState,
  items: [],
  currentContent: null,
  contentMeta: {
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  },
  contentError: null,
  contentFilters: {
    type: undefined,
    status: undefined,
    category_id: undefined,
    search: "",
    page: 1,
    limit: 20,
    order_by: "created_at",
    ascending: false,
  },
};

const initialCategorySlice = {
  ...initialLoadingState,
  categories: [],
  currentCategory: null,
  categoryError: null,
};

const initialTagSlice = {
  ...initialLoadingState,
  tags: [],
  tagError: null,
};

const initialMediaSlice = {
  ...initialLoadingState,
  mediaItems: [],
  currentMedia: null,
  mediaMeta: {
    total: 0,
    page: 1,
    limit: 30,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  },
  mediaError: null,
  isUploading: false,
  uploadProgress: 0,
};

const initialCommentSlice = {
  ...initialLoadingState,
  comments: [],
  commentMeta: {
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  },
  commentError: null,
};

const initialVersionSlice = {
  ...initialLoadingState,
  versions: [],
  versionError: null,
};

const initialLikeSlice = {
  likedContentIds: {}, // Record<contentId, boolean>
  likeCounts: {}, // Record<contentId, number>
};

const initialSeoSlice = {
  ...initialLoadingState,
  seoRecords: {}, // Record<contentId|categoryId|path, SeoRow>
  seoError: null,
  sitemapFeed: [],
};

const initialRedirectSlice = {
  ...initialLoadingState,
  redirects: [],
  redirectMeta: {
    total: 0,
    page: 1,
    limit: 50,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  },
  redirectError: null,
};

// ─── Shared helpers ──────────────────────────────────────────────────────────

/** Parse a Zod result, throw on error */
function parseOrThrow(schema, payload) {
  const result = schema.safeParse(payload);
  if (!result.success) {
    const messages = result.error.issues.map((i) => i.message).join("; ");
    throw new Error(messages);
  }
  return result.data;
}

// ============================================================================
// STORE
// ============================================================================

const useCmsStore = create((set, get) => ({
  // ── Initial state ──────────────────────────────────────────────────────────
  ...initialContentSlice,
  ...initialCategorySlice,
  ...initialTagSlice,
  ...initialMediaSlice,
  ...initialCommentSlice,
  ...initialVersionSlice,
  ...initialLikeSlice,
  ...initialSeoSlice,
  ...initialRedirectSlice,

  // ============================================================================
  // CONTENT ACTIONS
  // ============================================================================

  /**
   * Fetch a paginated list of content items with optional filters.
   * Merges provided params with stored contentFilters.
   * @param {Partial<listContentParamsSchema>} [overrides]
   */
  fetchContents: async (overrides = {}) => {
    try {
      // Build fresh params object with only allowed keys to avoid readonly issues
      const currentFilters = get().contentFilters || {};
      const params = {
        type:
          overrides.type !== undefined ? overrides.type : currentFilters.type,
        status:
          overrides.status !== undefined
            ? overrides.status
            : currentFilters.status,
        category_id:
          overrides.category_id !== undefined
            ? overrides.category_id
            : currentFilters.category_id,
        author_id:
          overrides.author_id !== undefined
            ? overrides.author_id
            : currentFilters.author_id,
        vendor_id:
          overrides.vendor_id !== undefined
            ? overrides.vendor_id
            : currentFilters.vendor_id,
        is_featured:
          overrides.is_featured !== undefined
            ? overrides.is_featured
            : currentFilters.is_featured,
        search:
          overrides.search !== undefined
            ? overrides.search
            : currentFilters.search,
        tag_ids:
          overrides.tag_ids !== undefined
            ? overrides.tag_ids
            : currentFilters.tag_ids,
        page:
          overrides.page !== undefined
            ? overrides.page
            : currentFilters.page || 1,
        limit:
          overrides.limit !== undefined
            ? overrides.limit
            : currentFilters.limit || 20,
        order_by:
          overrides.order_by !== undefined
            ? overrides.order_by
            : currentFilters.order_by || "created_at",
        ascending:
          overrides.ascending !== undefined
            ? overrides.ascending
            : (currentFilters.ascending ?? false),
      };

      // Update store with new filters
      set((state) => ({
        isFetching: true,
        contentError: null,
        contentFilters: {
          type: params.type,
          status: params.status,
          category_id: params.category_id,
          search: params.search,
          page: params.page,
          limit: params.limit,
          order_by: params.order_by,
          ascending: params.ascending,
        },
      }));

      // Validate params
      const validatedParams = parseOrThrow(listContentParamsSchema, params);
      const result = await CmsContentService.list(validatedParams);
      if (!result.success) throw new Error(result.error);
      set({ items: result.data, contentMeta: result.meta });
    } catch (err) {
      set({ contentError: err.message, items: [] });
    } finally {
      set({ isFetching: false });
    }
  },

  /**
   * Load a single content item by id into currentContent.
   * @param {string} id
   */
  fetchContentById: async (id) => {
    set({ isFetching: true, contentError: null });
    try {
      const result = await CmsContentService.getById(id);
      if (!result.success) throw new Error(result.error);
      set({ currentContent: result.data });
    } catch (err) {
      set({ contentError: err.message, currentContent: null });
    } finally {
      set({ isFetching: false });
    }
  },

  /**
   * Load a single content item by slug into currentContent.
   * @param {string} slug
   */
  fetchContentBySlug: async (slug) => {
    set({ isFetching: true, contentError: null });
    try {
      const result = await CmsContentService.getBySlug(slug);
      if (!result.success) throw new Error(result.error);
      set({ currentContent: result.data });
    } catch (err) {
      set({ contentError: err.message, currentContent: null });
    } finally {
      set({ isFetching: false });
    }
  },

  /**
   * Create a new content item.
   * @param {object} payload  Raw form data (validated inside)
   * @returns {{ success: boolean, data?: object, error?: string }}
   */
  createContent: async (payload) => {
    set({ isCreating: true, contentError: null });
    try {
      const validated = parseOrThrow(createContentSchema, payload);
      const result = await CmsContentService.create(validated);
      if (!result.success) throw new Error(result.error);
      set((state) => ({ items: [result.data, ...state.items] }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ contentError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isCreating: false });
    }
  },

  /**
   * Update an existing content item.
   * @param {string} id
   * @param {object} payload
   * @returns {{ success: boolean, data?: object, error?: string }}
   */
  updateContent: async (id, payload) => {
    set({ isUpdating: true, contentError: null });
    try {
      const validated = parseOrThrow(updateContentSchema, payload);
      const result = await CmsContentService.update(id, validated);
      if (!result.success) throw new Error(result.error);

      set((state) => ({
        items: state.items.map((c) => (c.id === id ? result.data : c)),
        currentContent:
          state.currentContent?.id === id ? result.data : state.currentContent,
      }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ contentError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isUpdating: false });
    }
  },

  /**
   * Publish content.
   * @param {string} id
   * @param {string|null} [publishedAt]
   */
  publishContent: async (id, publishedAt = null) => {
    set({ isUpdating: true, contentError: null });
    try {
      const result = await CmsContentService.publish(id, publishedAt);
      if (!result.success) throw new Error(result.error);

      set((state) => ({
        items: state.items.map((c) => (c.id === id ? result.data : c)),
        currentContent:
          state.currentContent?.id === id ? result.data : state.currentContent,
      }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ contentError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isUpdating: false });
    }
  },

  /**
   * Schedule content for publishing.
   * @param {string} id
   * @param {string} scheduledAt  ISO string
   */
  scheduleContent: async (id, scheduledAt) => {
    set({ isUpdating: true, contentError: null });
    try {
      const result = await CmsContentService.schedule(id, scheduledAt);
      if (!result.success) throw new Error(result.error);
      set((state) => ({
        items: state.items.map((c) => (c.id === id ? result.data : c)),
        currentContent:
          state.currentContent?.id === id ? result.data : state.currentContent,
      }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ contentError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isUpdating: false });
    }
  },

  /**
   * Archive content.
   * @param {string} id
   */
  archiveContent: async (id) => {
    set({ isUpdating: true, contentError: null });
    try {
      const result = await CmsContentService.archive(id);
      if (!result.success) throw new Error(result.error);
      set((state) => ({
        items: state.items.map((c) => (c.id === id ? result.data : c)),
        currentContent:
          state.currentContent?.id === id ? result.data : state.currentContent,
      }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ contentError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isUpdating: false });
    }
  },

  /**
   * Soft-delete content (sets deleted_at).
   * @param {string} id
   */
  softDeleteContent: async (id) => {
    set({ isDeleting: true, contentError: null });
    try {
      const result = await CmsContentService.softDelete(id);
      if (!result.success) throw new Error(result.error);
      set((state) => ({
        items: state.items.filter((c) => c.id !== id),
        currentContent:
          state.currentContent?.id === id ? null : state.currentContent,
      }));
      return { success: true };
    } catch (err) {
      set({ contentError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isDeleting: false });
    }
  },

  /**
   * Hard-delete content (admin only).
   * @param {string} id
   */
  deleteContent: async (id) => {
    set({ isDeleting: true, contentError: null });
    try {
      const result = await CmsContentService.delete(id);
      if (!result.success) throw new Error(result.error);
      set((state) => ({
        items: state.items.filter((c) => c.id !== id),
        currentContent:
          state.currentContent?.id === id ? null : state.currentContent,
      }));
      return { success: true };
    } catch (err) {
      set({ contentError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isDeleting: false });
    }
  },

  /** Clear currentContent. */
  clearCurrentContent: () => set({ currentContent: null, contentError: null }),

  /** Reset content filters to defaults. */
  resetContentFilters: () =>
    set({ contentFilters: initialContentSlice.contentFilters }),

  // ── Gallery actions ────────────────────────────────────────────────────────

  addGalleryItem: async (contentId, mediaId, sortOrder = 0) => {
    const result = await CmsContentService.addGalleryItem(
      contentId,
      mediaId,
      sortOrder,
    );
    if (result.success && get().currentContent?.id === contentId) {
      // Re-fetch to update gallery in currentContent
      await get().fetchContentById(contentId);
    }
    return result;
  },

  removeGalleryItem: async (contentMediaId, contentId) => {
    const result = await CmsContentService.removeGalleryItem(contentMediaId);
    if (result.success && get().currentContent?.id === contentId) {
      await get().fetchContentById(contentId);
    }
    return result;
  },

  // ============================================================================
  // CATEGORY ACTIONS
  // ============================================================================

  /** Load all active categories. */
  fetchCategories: async () => {
    set({ isFetching: true, categoryError: null });
    try {
      const result = await CmsCategoryService.list();
      if (!result.success) throw new Error(result.error);
      set({ categories: result.data });
    } catch (err) {
      set({ categoryError: err.message, categories: [] });
    } finally {
      set({ isFetching: false });
    }
  },

  /** Load one category by id into currentCategory. */
  fetchCategoryById: async (id) => {
    set({ isFetching: true, categoryError: null });
    try {
      const result = await CmsCategoryService.getById(id);
      if (!result.success) throw new Error(result.error);
      set({ currentCategory: result.data });
    } catch (err) {
      set({ categoryError: err.message });
    } finally {
      set({ isFetching: false });
    }
  },

  /**
   * Create category.
   * @param {object} payload
   */
  createCategory: async (payload) => {
    set({ isCreating: true, categoryError: null });
    try {
      const validated = parseOrThrow(createCategorySchema, payload);
      const result = await CmsCategoryService.create(validated);
      if (!result.success) throw new Error(result.error);
      set((state) => ({ categories: [...state.categories, result.data] }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ categoryError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isCreating: false });
    }
  },

  /**
   * Update category.
   * @param {string} id
   * @param {object} payload
   */
  updateCategory: async (id, payload) => {
    set({ isUpdating: true, categoryError: null });
    try {
      const validated = parseOrThrow(updateCategorySchema, payload);
      const result = await CmsCategoryService.update(id, validated);
      if (!result.success) throw new Error(result.error);
      set((state) => ({
        categories: state.categories.map((c) =>
          c.id === id ? result.data : c,
        ),
        currentCategory:
          state.currentCategory?.id === id
            ? result.data
            : state.currentCategory,
      }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ categoryError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isUpdating: false });
    }
  },

  /**
   * Delete category (soft or hard).
   * @param {string} id
   * @param {'soft'|'hard'} [mode]
   */
  deleteCategory: async (id, mode = "soft") => {
    set({ isDeleting: true, categoryError: null });
    try {
      const result =
        mode === "hard"
          ? await CmsCategoryService.delete(id)
          : await CmsCategoryService.softDelete(id);

      if (!result.success) throw new Error(result.error);
      set((state) => ({
        categories:
          mode === "hard"
            ? state.categories.filter((c) => c.id !== id)
            : state.categories.map((c) =>
                c.id === id ? { ...c, is_active: false } : c,
              ),
      }));
      return { success: true };
    } catch (err) {
      set({ categoryError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isDeleting: false });
    }
  },

  // ============================================================================
  // TAG ACTIONS
  // ============================================================================

  /** Load all tags. */
  fetchTags: async () => {
    set({ isFetching: true, tagError: null });
    try {
      const result = await CmsTagService.list();
      if (!result.success) throw new Error(result.error);
      set({ tags: result.data });
    } catch (err) {
      set({ tagError: err.message, tags: [] });
    } finally {
      set({ isFetching: false });
    }
  },

  /** Create tag. */
  createTag: async (payload) => {
    set({ isCreating: true, tagError: null });
    try {
      const validated = parseOrThrow(createTagSchema, payload);
      const result = await CmsTagService.create(validated);
      if (!result.success) throw new Error(result.error);
      set((state) => ({ tags: [...state.tags, result.data] }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ tagError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isCreating: false });
    }
  },

  /** Update tag. */
  updateTag: async (id, payload) => {
    set({ isUpdating: true, tagError: null });
    try {
      const validated = parseOrThrow(updateTagSchema, payload);
      const result = await CmsTagService.update(id, validated);
      if (!result.success) throw new Error(result.error);
      set((state) => ({
        tags: state.tags.map((t) => (t.id === id ? result.data : t)),
      }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ tagError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isUpdating: false });
    }
  },

  /** Delete tag. */
  deleteTag: async (id) => {
    set({ isDeleting: true, tagError: null });
    try {
      const result = await CmsTagService.delete(id);
      if (!result.success) throw new Error(result.error);
      set((state) => ({ tags: state.tags.filter((t) => t.id !== id) }));
      return { success: true };
    } catch (err) {
      set({ tagError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isDeleting: false });
    }
  },

  // ============================================================================
  // MEDIA ACTIONS
  // ============================================================================

  /**
   * Fetch media library.
   * @param {{ folder?: string, media_type?: string, page?: number, limit?: number }} params
   */
  fetchMedia: async (params = {}) => {
    set({ isFetching: true, mediaError: null });
    try {
      const result = await CmsMediaService.list(params);
      if (!result.success) throw new Error(result.error);
      set({ mediaItems: result.data, mediaMeta: result.meta });
    } catch (err) {
      set({ mediaError: err.message, mediaItems: [] });
    } finally {
      set({ isFetching: false });
    }
  },

  /**
   * Upload a file.
   * @param {File} file
   * @param {object} [options]
   */
  uploadMedia: async (file, options = {}) => {
    set({ isUploading: true, uploadProgress: 0, mediaError: null });
    try {
      const result = await CmsMediaService.upload(file, options);
      if (!result.success) throw new Error(result.error);
      set((state) => ({
        mediaItems: [result.data, ...state.mediaItems],
        uploadProgress: 100,
      }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ mediaError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isUploading: false });
    }
  },

  /** Update media metadata. */
  updateMedia: async (id, payload) => {
    set({ isUpdating: true, mediaError: null });
    try {
      const result = await CmsMediaService.update(id, payload);
      if (!result.success) throw new Error(result.error);
      set((state) => ({
        mediaItems: state.mediaItems.map((m) =>
          m.id === id ? result.data : m,
        ),
        currentMedia:
          state.currentMedia?.id === id ? result.data : state.currentMedia,
      }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ mediaError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isUpdating: false });
    }
  },

  /** Delete media item (removes Storage object + DB row). */
  deleteMedia: async (id) => {
    set({ isDeleting: true, mediaError: null });
    try {
      const result = await CmsMediaService.delete(id);
      if (!result.success) throw new Error(result.error);
      set((state) => ({
        mediaItems: state.mediaItems.filter((m) => m.id !== id),
        currentMedia: state.currentMedia?.id === id ? null : state.currentMedia,
      }));
      return { success: true };
    } catch (err) {
      set({ mediaError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isDeleting: false });
    }
  },

  // ============================================================================
  // COMMENT ACTIONS
  // ============================================================================

  /**
   * Fetch comments for a content item.
   * @param {object} params  listCommentsParamsSchema shape
   */
  fetchComments: async (params) => {
    set({ isFetching: true, commentError: null });
    try {
      const validated = parseOrThrow(listCommentsParamsSchema, params);
      const result = await CmsCommentService.list(validated);
      if (!result.success) throw new Error(result.error);
      set({ comments: result.data, commentMeta: result.meta });
    } catch (err) {
      set({ commentError: err.message, comments: [] });
    } finally {
      set({ isFetching: false });
    }
  },

  /**
   * Post a comment.
   * @param {object} payload  createCommentSchema shape
   */
  createComment: async (payload) => {
    set({ isCreating: true, commentError: null });
    try {
      const validated = parseOrThrow(createCommentSchema, payload);
      const result = await CmsCommentService.create(validated);
      if (!result.success) throw new Error(result.error);
      set((state) => ({ comments: [...state.comments, result.data] }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ commentError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isCreating: false });
    }
  },

  /**
   * Update comment body.
   * @param {string} id
   * @param {string} body
   */
  updateComment: async (id, body) => {
    set({ isUpdating: true, commentError: null });
    try {
      const { body: validBody } = parseOrThrow(updateCommentSchema, { body });
      const result = await CmsCommentService.update(id, validBody);
      if (!result.success) throw new Error(result.error);
      set((state) => ({
        comments: state.comments.map((c) => (c.id === id ? result.data : c)),
      }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ commentError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isUpdating: false });
    }
  },

  /**
   * Moderate a comment (approve / flag / soft-delete).
   * @param {string} id
   * @param {object} payload
   */
  moderateComment: async (id, payload) => {
    set({ isUpdating: true, commentError: null });
    try {
      const validated = parseOrThrow(moderateCommentSchema, payload);
      const result = await CmsCommentService.moderate(id, validated);
      if (!result.success) throw new Error(result.error);
      set((state) => ({
        comments: state.comments.map((c) => (c.id === id ? result.data : c)),
      }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ commentError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isUpdating: false });
    }
  },

  /** Soft-delete a comment. */
  softDeleteComment: async (id) => {
    return get().moderateComment(id, {
      deleted_at: new Date().toISOString(),
    });
  },

  /** Hard-delete a comment (admin only). */
  deleteComment: async (id) => {
    set({ isDeleting: true, commentError: null });
    try {
      const result = await CmsCommentService.delete(id);
      if (!result.success) throw new Error(result.error);
      set((state) => ({
        comments: state.comments.filter((c) => c.id !== id),
      }));
      return { success: true };
    } catch (err) {
      set({ commentError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isDeleting: false });
    }
  },

  // ============================================================================
  // LIKE ACTIONS
  // ============================================================================

  /**
   * Toggle like for the current user on a content item.
   * Optimistically updates likedContentIds and likeCounts.
   * @param {string} contentId
   */
  toggleLike: async (contentId) => {
    const { likedContentIds, likeCounts } = get();
    const wasLiked = !!likedContentIds[contentId];
    const currentCount = likeCounts[contentId] ?? 0;

    // Optimistic update
    set({
      likedContentIds: {
        ...likedContentIds,
        [contentId]: !wasLiked,
      },
      likeCounts: {
        ...likeCounts,
        [contentId]: wasLiked
          ? Math.max(currentCount - 1, 0)
          : currentCount + 1,
      },
    });

    const result = await CmsLikeService.toggle(contentId);
    if (result.success) {
      // Reconcile with server values
      set((state) => ({
        likedContentIds: {
          ...state.likedContentIds,
          [contentId]: result.data.liked,
        },
        likeCounts: {
          ...state.likeCounts,
          [contentId]: result.data.like_count,
        },
      }));
    } else {
      // Rollback optimistic update
      set({
        likedContentIds: {
          ...likedContentIds,
          [contentId]: wasLiked,
        },
        likeCounts: {
          ...likeCounts,
          [contentId]: currentCount,
        },
      });
    }
    return result;
  },

  /**
   * Check like status for a content item (non-blocking load).
   * @param {string} contentId
   */
  checkLike: async (contentId) => {
    const result = await CmsLikeService.check(contentId);
    if (result.success) {
      set((state) => ({
        likedContentIds: {
          ...state.likedContentIds,
          [contentId]: result.data.liked,
        },
      }));
    }
    return result;
  },

  // ============================================================================
  // VERSION ACTIONS
  // ============================================================================

  /**
   * Load version history for a content item.
   * @param {string} contentId
   */
  fetchVersions: async (contentId) => {
    set({ isFetching: true, versionError: null });
    try {
      const result = await CmsVersionService.list(contentId);
      if (!result.success) throw new Error(result.error);
      set({ versions: result.data });
    } catch (err) {
      set({ versionError: err.message, versions: [] });
    } finally {
      set({ isFetching: false });
    }
  },

  /**
   * Restore content from a specific version.
   * @param {string} versionId
   */
  restoreVersion: async (versionId) => {
    set({ isUpdating: true, versionError: null });
    try {
      const result = await CmsVersionService.restore(versionId);
      if (!result.success) throw new Error(result.error);

      set((state) => ({
        currentContent:
          state.currentContent?.id === result.data?.id
            ? result.data
            : state.currentContent,
        items: state.items.map((c) =>
          c.id === result.data?.id ? result.data : c,
        ),
      }));

      // Refresh versions list
      if (result.data?.id) await get().fetchVersions(result.data.id);

      return { success: true, data: result.data };
    } catch (err) {
      set({ versionError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isUpdating: false });
    }
  },

  // ============================================================================
  // SEO ACTIONS
  // ============================================================================

  /**
   * Load SEO record for a content item.
   * @param {string} contentId
   */
  fetchSeoByContentId: async (contentId) => {
    set({ isFetching: true, seoError: null });
    try {
      const result = await CmsSeoService.getByContentId(contentId);
      if (!result.success) throw new Error(result.error);
      if (result.data) {
        set((state) => ({
          seoRecords: { ...state.seoRecords, [contentId]: result.data },
        }));
      }
    } catch (err) {
      set({ seoError: err.message });
    } finally {
      set({ isFetching: false });
    }
  },

  /**
   * Load SEO record for a category.
   * @param {string} categoryId
   */
  fetchSeoByCategoryId: async (categoryId) => {
    set({ isFetching: true, seoError: null });
    try {
      const result = await CmsSeoService.getByCategoryId(categoryId);
      if (!result.success) throw new Error(result.error);
      if (result.data) {
        set((state) => ({
          seoRecords: {
            ...state.seoRecords,
            [`cat:${categoryId}`]: result.data,
          },
        }));
      }
    } catch (err) {
      set({ seoError: err.message });
    } finally {
      set({ isFetching: false });
    }
  },

  /**
   * Load SEO record by custom path.
   * @param {string} path  e.g. "/" or "/shop"
   */
  fetchSeoByPath: async (path) => {
    set({ isFetching: true, seoError: null });
    try {
      const result = await CmsSeoService.getByPath(path);
      if (!result.success) throw new Error(result.error);
      if (result.data) {
        set((state) => ({
          seoRecords: {
            ...state.seoRecords,
            [`path:${path}`]: result.data,
          },
        }));
      }
    } catch (err) {
      set({ seoError: err.message });
    } finally {
      set({ isFetching: false });
    }
  },

  /**
   * Upsert (create or update) an SEO record.
   * @param {object} payload  createSeoSchema shape
   */
  upsertSeo: async (payload) => {
    set({ isUpdating: true, seoError: null });
    try {
      const validated = parseOrThrow(createSeoSchema, payload);
      const result = await CmsSeoService.upsert(validated);
      if (!result.success) throw new Error(result.error);

      const key = result.data.content_id
        ? result.data.content_id
        : result.data.category_id
          ? `cat:${result.data.category_id}`
          : `path:${result.data.custom_path}`;

      set((state) => ({
        seoRecords: { ...state.seoRecords, [key]: result.data },
      }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ seoError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isUpdating: false });
    }
  },

  /**
   * Update SEO record by id.
   * @param {string} id
   * @param {object} payload  updateSeoSchema shape
   */
  updateSeo: async (id, payload) => {
    set({ isUpdating: true, seoError: null });
    try {
      const validated = parseOrThrow(updateSeoSchema, payload);
      const result = await CmsSeoService.update(id, validated);
      if (!result.success) throw new Error(result.error);

      const key = result.data.content_id
        ? result.data.content_id
        : result.data.category_id
          ? `cat:${result.data.category_id}`
          : `path:${result.data.custom_path}`;

      set((state) => ({
        seoRecords: { ...state.seoRecords, [key]: result.data },
      }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ seoError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isUpdating: false });
    }
  },

  /** Delete SEO record. */
  deleteSeo: async (id) => {
    set({ isDeleting: true, seoError: null });
    try {
      const result = await CmsSeoService.delete(id);
      if (!result.success) throw new Error(result.error);

      set((state) => {
        const updated = { ...state.seoRecords };
        Object.keys(updated).forEach((k) => {
          if (updated[k]?.id === id) delete updated[k];
        });
        return { seoRecords: updated };
      });
      return { success: true };
    } catch (err) {
      set({ seoError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isDeleting: false });
    }
  },

  /** Load sitemap feed. */
  fetchSitemapFeed: async () => {
    set({ isFetching: true, seoError: null });
    try {
      const result = await CmsSeoService.getSitemapFeed();
      if (!result.success) throw new Error(result.error);
      set({ sitemapFeed: result.data });
    } catch (err) {
      set({ seoError: err.message, sitemapFeed: [] });
    } finally {
      set({ isFetching: false });
    }
  },

  // ============================================================================
  // REDIRECT ACTIONS
  // ============================================================================

  /** Load redirect rules. */
  fetchRedirects: async (params = {}) => {
    set({ isFetching: true, redirectError: null });
    try {
      const result = await CmsRedirectService.list(params);
      if (!result.success) throw new Error(result.error);
      set({ redirects: result.data, redirectMeta: result.meta });
    } catch (err) {
      set({ redirectError: err.message, redirects: [] });
    } finally {
      set({ isFetching: false });
    }
  },

  /** Create redirect rule. */
  createRedirect: async (payload) => {
    set({ isCreating: true, redirectError: null });
    try {
      const validated = parseOrThrow(createRedirectSchema, payload);
      const result = await CmsRedirectService.create(validated);
      if (!result.success) throw new Error(result.error);
      set((state) => ({ redirects: [result.data, ...state.redirects] }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ redirectError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isCreating: false });
    }
  },

  /** Update redirect rule. */
  updateRedirect: async (id, payload) => {
    set({ isUpdating: true, redirectError: null });
    try {
      const validated = parseOrThrow(updateRedirectSchema, payload);
      const result = await CmsRedirectService.update(id, validated);
      if (!result.success) throw new Error(result.error);
      set((state) => ({
        redirects: state.redirects.map((r) => (r.id === id ? result.data : r)),
      }));
      return { success: true, data: result.data };
    } catch (err) {
      set({ redirectError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isUpdating: false });
    }
  },

  /** Toggle is_active on a redirect rule. */
  toggleRedirectActive: async (id, isActive) => {
    const result = await CmsRedirectService.setActive(id, isActive);
    if (result.success) {
      set((state) => ({
        redirects: state.redirects.map((r) =>
          r.id === id ? { ...r, is_active: isActive } : r,
        ),
      }));
    }
    return result;
  },

  /** Delete redirect rule. */
  deleteRedirect: async (id) => {
    set({ isDeleting: true, redirectError: null });
    try {
      const result = await CmsRedirectService.delete(id);
      if (!result.success) throw new Error(result.error);
      set((state) => ({
        redirects: state.redirects.filter((r) => r.id !== id),
      }));
      return { success: true };
    } catch (err) {
      set({ redirectError: err.message });
      return { success: false, error: err.message };
    } finally {
      set({ isDeleting: false });
    }
  },

  // ============================================================================
  // GLOBAL RESET
  // ============================================================================

  /** Reset the entire CMS store to its initial state. */
  resetCmsStore: () =>
    set({
      ...initialContentSlice,
      ...initialCategorySlice,
      ...initialTagSlice,
      ...initialMediaSlice,
      ...initialCommentSlice,
      ...initialVersionSlice,
      ...initialLikeSlice,
      ...initialSeoSlice,
      ...initialRedirectSlice,
    }),
}));

export default useCmsStore;
