/**
 * Sale Events Service
 * All Supabase database operations for the Sale Events feature.
 * Covers: Admin CRUD, Vendor enrollment, and dashboard queries.
 *
 * ⚠️  Never import this in UI components — use the Zustand store instead.
 *
 * DB NOTE: categories.category_id is TEXT (e.g. '1', '10', '103').
 * The event_offer_categories.category_id column was declared UUID in migration
 * 103_sale_events.sql — run this ALTER to align with the real categories table:
 *
 *   ALTER TABLE event_offer_categories
 *     ALTER COLUMN category_id TYPE TEXT;
 */

import { supabase } from "@/lib/supabase.js";

// ============================================================================
// INTERNAL HELPERS
// ============================================================================

/**
 * Build a standardised success response
 * @param {unknown} data
 * @returns {{ success: true, data: unknown, error: null }}
 */
const ok = (data) => ({ success: true, data, error: null });

/**
 * Build a standardised error response and log the issue
 * @param {string} context - Human-readable label for logging
 * @param {unknown} err - The raw Supabase / JS error
 * @returns {{ success: false, data: null, error: string }}
 */
const fail = (context, err) => {
  const message =
    err?.message ?? err?.error_description ?? "An unexpected error occurred";
  console.error(`❌ [SaleEventService] ${context}:`, err);
  return { success: false, data: null, error: message };
};

// ============================================================================
// ADMIN — SALE EVENTS
// ============================================================================

export const saleEventService = {
  // --------------------------------------------------------------------------
  // CREATE EVENT
  // --------------------------------------------------------------------------

  /**
   * Insert a new sale event row.
   * @param {Object} data - Validated createEventSchema output
   * @returns {Promise<{ success: boolean, data: Object|null, error: string|null }>}
   */
  async createSaleEvent(data) {
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        return fail("createSaleEvent", { message: "User not authenticated" });
      }

      const { data: row, error } = await supabase
        .from("sale_events")
        .insert({
          event_name: data.event_name,
          event_slug: data.event_slug,
          description: data.description ?? null,
          start_date: data.start_date,
          end_date: data.end_date,
          banner_image: data.banner_image ?? null,
          status: data.status ?? "draft",
          currency: data.currency ?? "INR",
          registration_start_date: data.registration_start_date ?? null,
          registration_end_date: data.registration_end_date ?? null,
          created_by: user.id,
        })
        .select()
        .single();

      if (error) return fail("createSaleEvent", error);
      return ok(row);
    } catch (err) {
      return fail("createSaleEvent", err);
    }
  },

  // --------------------------------------------------------------------------
  // UPDATE EVENT
  // --------------------------------------------------------------------------

  /**
   * Update an existing sale event by ID.
   * @param {string} eventId - UUID
   * @param {Object} data - Partial updateEventSchema output
   * @returns {Promise<{ success: boolean, data: Object|null, error: string|null }>}
   */
  async updateSaleEvent(eventId, data) {
    try {
      const { data: row, error } = await supabase
        .from("sale_events")
        .update({
          ...data,
          updated_at: new Date().toISOString(),
        })
        .eq("id", eventId)
        .select()
        .single();

      if (error) return fail("updateSaleEvent", error);
      return ok(row);
    } catch (err) {
      return fail("updateSaleEvent", err);
    }
  },

  // --------------------------------------------------------------------------
  // DELETE EVENT
  // --------------------------------------------------------------------------

  /**
   * Delete a sale event and cascade-delete all related rows (DB handles CASCADE).
   * @param {string} eventId - UUID
   * @returns {Promise<{ success: boolean, data: null, error: string|null }>}
   */
  async deleteSaleEvent(eventId) {
    try {
      const { error } = await supabase
        .from("sale_events")
        .delete()
        .eq("id", eventId);

      if (error) return fail("deleteSaleEvent", error);
      return ok(null);
    } catch (err) {
      return fail("deleteSaleEvent", err);
    }
  },

  // --------------------------------------------------------------------------
  // GET ALL EVENTS (admin)
  // --------------------------------------------------------------------------

  /**
   * Fetch all events with offer counts and enrollment counts.
   * @returns {Promise<{ success: boolean, data: Object[]|null, error: string|null }>}
   */
  async getAllEvents() {
    try {
      const { data, error } = await supabase
        .from("sale_events")
        .select(
          `
          *,
          event_offers ( id ),
          vendor_event_enrollments ( id, enrollment_status )
        `,
        )
        .order("created_at", { ascending: false });

      if (error) return fail("getAllEvents", error);

      const enriched = (data ?? []).map((event) => ({
        ...event,
        offer_count: event.event_offers?.length ?? 0,
        enrollment_count: event.vendor_event_enrollments?.length ?? 0,
        accepted_count:
          event.vendor_event_enrollments?.filter(
            (e) => e.enrollment_status === "accepted",
          ).length ?? 0,
        // Remove raw joined arrays to keep payload lean
        event_offers: undefined,
        vendor_event_enrollments: undefined,
      }));

      return ok(enriched);
    } catch (err) {
      return fail("getAllEvents", err);
    }
  },

  // --------------------------------------------------------------------------
  // GET EVENT BY ID
  // --------------------------------------------------------------------------

  /**
   * Fetch a single event by UUID with full offer details (categories + listings).
   * Used by the admin event detail page.
   * @param {string} id - UUID
   * @returns {Promise<{ success: boolean, data: Object|null, error: string|null }>}
   */
  async getEventById(id) {
    try {
      const { data, error } = await supabase
        .from("sale_events")
        .select(
          `
          *,
          event_offers (
            *,
            event_offer_categories ( category_id ),
            event_offer_listings   ( listing_id )
          ),
          vendor_event_enrollments ( id, enrollment_status )
        `,
        )
        .eq("id", id)
        .single();

      if (error) return fail("getEventById", error);

      const enriched = {
        ...data,
        offer_count: data.event_offers?.length ?? 0,
        enrollment_count: data.vendor_event_enrollments?.length ?? 0,
        accepted_count:
          data.vendor_event_enrollments?.filter(
            (e) => e.enrollment_status === "accepted",
          ).length ?? 0,
        vendor_event_enrollments: undefined,
      };

      return ok(enriched);
    } catch (err) {
      return fail("getEventById", err);
    }
  },

  // --------------------------------------------------------------------------
  // GET EVENT BY SLUG
  // --------------------------------------------------------------------------

  /**
   * Fetch a single active event by slug, including its offers, categories, and listings.
   * @param {string} slug
   * @returns {Promise<{ success: boolean, data: Object|null, error: string|null }>}
   */
  async getEventBySlug(slug) {
    try {
      const { data, error } = await supabase
        .from("sale_events")
        .select(
          `
          *,
          event_offers (
            *,
            event_offer_categories ( category_id ),
            event_offer_listings   ( listing_id )
          )
        `,
        )
        .eq("event_slug", slug)
        .single();

      if (error) return fail("getEventBySlug", error);
      return ok(data);
    } catch (err) {
      return fail("getEventBySlug", err);
    }
  },

  // --------------------------------------------------------------------------
  // CREATE EVENT OFFER
  // --------------------------------------------------------------------------

  /**
   * Insert a new event offer.
   * @param {Object} data - Validated createEventOfferSchema output
   * @returns {Promise<{ success: boolean, data: Object|null, error: string|null }>}
   */
  async createEventOffer(data) {
    try {
      const { data: row, error } = await supabase
        .from("event_offers")
        .insert({
          event_id: data.event_id,
          offer_name: data.offer_name,
          discount_type: data.discount_type,
          discount_value: data.discount_value,
          max_discount_amount: data.max_discount_amount ?? null,
          min_order_amount: data.min_order_amount ?? 0,
          max_uses_total: data.max_uses_total ?? null,
          max_uses_per_customer: data.max_uses_per_customer ?? 1,
          applies_to: data.applies_to,
          currency: data.currency ?? "INR",
        })
        .select()
        .single();

      if (error) return fail("createEventOffer", error);
      return ok(row);
    } catch (err) {
      return fail("createEventOffer", err);
    }
  },

  // --------------------------------------------------------------------------
  // ATTACH CATEGORIES TO OFFER
  // --------------------------------------------------------------------------

  /**
   * Attach one or more categories to an event offer.
   * Existing rows are left intact (upsert on conflict = do nothing).
   * @param {string} offerId - UUID
   * @param {string[]} categoryIds - Array of category UUIDs
   * @returns {Promise<{ success: boolean, data: Object[]|null, error: string|null }>}
   */
  async attachOfferCategories(offerId, categoryIds) {
    try {
      const rows = categoryIds.map((categoryId) => ({
        offer_id: offerId,
        category_id: categoryId,
      }));

      const { data, error } = await supabase
        .from("event_offer_categories")
        .upsert(rows, {
          onConflict: "offer_id,category_id",
          ignoreDuplicates: true,
        })
        .select();

      if (error) return fail("attachOfferCategories", error);
      return ok(data);
    } catch (err) {
      return fail("attachOfferCategories", err);
    }
  },

  // --------------------------------------------------------------------------
  // ATTACH LISTINGS TO OFFER
  // --------------------------------------------------------------------------

  /**
   * Attach one or more listings to an event offer.
   * @param {string} offerId - UUID
   * @param {string[]} listingIds - Array of listing UUIDs
   * @returns {Promise<{ success: boolean, data: Object[]|null, error: string|null }>}
   */
  async attachOfferListings(offerId, listingIds) {
    try {
      const rows = listingIds.map((listingId) => ({
        offer_id: offerId,
        listing_id: listingId,
      }));

      const { data, error } = await supabase
        .from("event_offer_listings")
        .upsert(rows, {
          onConflict: "offer_id,listing_id",
          ignoreDuplicates: true,
        })
        .select();

      if (error) return fail("attachOfferListings", error);
      return ok(data);
    } catch (err) {
      return fail("attachOfferListings", err);
    }
  },

  // --------------------------------------------------------------------------
  // GET OFFER BY ID
  // --------------------------------------------------------------------------

  /**
   * Fetch a single event offer by UUID, including its attached categories and listings.
   * Used by the admin attach-items page.
   * @param {string} offerId - UUID
   * @returns {Promise<{ success: boolean, data: Object|null, error: string|null }>}
   */
  async getOfferById(offerId) {
    try {
      const { data, error } = await supabase
        .from("event_offers")
        .select(
          `
          *,
          event_offer_categories ( id, category_id ),
          event_offer_listings   ( id, listing_id )
        `,
        )
        .eq("id", offerId)
        .single();

      if (error) return fail("getOfferById", error);
      return ok(data);
    } catch (err) {
      return fail("getOfferById", err);
    }
  },

  // --------------------------------------------------------------------------
  // REPLACE OFFER CATEGORIES
  // --------------------------------------------------------------------------

  /**
   * Replace all categories attached to an offer.
   * Deletes every existing row for the offer, then inserts the new set.
   * @param {string}   offerId     - UUID
   * @param {string[]} categoryIds - New set of category_id values (TEXT)
   * @returns {Promise<{ success: boolean, data: Object[]|null, error: string|null }>}
   */
  async replaceOfferCategories(offerId, categoryIds) {
    try {
      const { error: delErr } = await supabase
        .from("event_offer_categories")
        .delete()
        .eq("offer_id", offerId);

      if (delErr) return fail("replaceOfferCategories", delErr);
      if (!categoryIds || categoryIds.length === 0) return ok([]);

      const rows = categoryIds.map((category_id) => ({
        offer_id: offerId,
        category_id,
      }));
      const { data, error } = await supabase
        .from("event_offer_categories")
        .insert(rows)
        .select();

      if (error) return fail("replaceOfferCategories", error);
      return ok(data);
    } catch (err) {
      return fail("replaceOfferCategories", err);
    }
  },

  // --------------------------------------------------------------------------
  // REPLACE OFFER LISTINGS
  // --------------------------------------------------------------------------

  /**
   * Replace all listings attached to an offer.
   * Deletes every existing row for the offer, then inserts the new set.
   * @param {string}   offerId    - UUID
   * @param {string[]} listingIds - New set of listing UUIDs
   * @returns {Promise<{ success: boolean, data: Object[]|null, error: string|null }>}
   */
  async replaceOfferListings(offerId, listingIds) {
    try {
      const { error: delErr } = await supabase
        .from("event_offer_listings")
        .delete()
        .eq("offer_id", offerId);

      if (delErr) return fail("replaceOfferListings", delErr);
      if (!listingIds || listingIds.length === 0) return ok([]);

      const rows = listingIds.map((listing_id) => ({
        offer_id: offerId,
        listing_id,
      }));
      const { data, error } = await supabase
        .from("event_offer_listings")
        .insert(rows)
        .select();

      if (error) return fail("replaceOfferListings", error);
      return ok(data);
    } catch (err) {
      return fail("replaceOfferListings", err);
    }
  },

  // --------------------------------------------------------------------------
  // GET VENDOR ENROLLMENTS FOR AN EVENT (admin view)
  // --------------------------------------------------------------------------

  /**
   * Fetch all vendor enrollments for a specific event, including shop details.
   * @param {string} eventId - UUID
   * @returns {Promise<{ success: boolean, data: Object[]|null, error: string|null }>}
   */
  async getEventEnrollments(eventId) {
    try {
      const { data, error } = await supabase
        .from("vendor_event_enrollments")
        .select(
          `
          *,
          shops (
            id,
            shop_name,
            slug,
            logo_url
          )
        `,
        )
        .eq("event_id", eventId)
        .order("enrolled_at", { ascending: false });

      if (error) return fail("getEventEnrollments", error);
      return ok(data ?? []);
    } catch (err) {
      return fail("getEventEnrollments", err);
    }
  },

  // --------------------------------------------------------------------------
  // UPDATE ENROLLMENT STATUS (admin: accept / reject)
  // --------------------------------------------------------------------------

  /**
   * Accept or reject a vendor enrollment.
   * The DB trigger `trg_sync_event_discounts` handles discount_profiles sync automatically.
   * @param {string} enrollmentId - UUID
   * @param {"accepted"|"rejected"} status
   * @returns {Promise<{ success: boolean, data: Object|null, error: string|null }>}
   */
  async updateEnrollmentStatus(enrollmentId, status) {
    try {
      const { data: row, error } = await supabase
        .from("vendor_event_enrollments")
        .update({
          enrollment_status: status,
          updated_at: new Date().toISOString(),
        })
        .eq("id", enrollmentId)
        .select()
        .single();

      if (error) return fail("updateEnrollmentStatus", error);
      return ok(row);
    } catch (err) {
      return fail("updateEnrollmentStatus", err);
    }
  },

  // ==========================================================================
  // VENDOR — EVENTS
  // ==========================================================================

  // --------------------------------------------------------------------------
  // GET ACTIVE EVENTS
  // --------------------------------------------------------------------------

  /**
   * Fetch all currently active sale events.
   * Used by the vendor dashboard to discover events they can join.
   * @returns {Promise<{ success: boolean, data: Object[]|null, error: string|null }>}
   */
  async getActiveEvents() {
    try {
      const { data, error } = await supabase
        .from("sale_events")
        .select(
          `
          *,
          event_offers (
            id,
            offer_name,
            discount_type,
            discount_value,
            applies_to
          )
        `,
        )
        .eq("status", "active")
        .order("start_date", { ascending: true });

      if (error) return fail("getActiveEvents", error);
      return ok(data ?? []);
    } catch (err) {
      return fail("getActiveEvents", err);
    }
  },

  // --------------------------------------------------------------------------
  // JOIN EVENT (vendor enrollment)
  // --------------------------------------------------------------------------

  /**
   * Enroll a vendor's shop into a sale event.
   * RLS on the DB ensures the shop belongs to the calling user and the event is active.
   * @param {string} eventId - UUID
   * @param {string} shopId - UUID
   * @returns {Promise<{ success: boolean, data: Object|null, error: string|null }>}
   */
  async joinEvent(eventId, shopId) {
    try {
      const { data: row, error } = await supabase
        .from("vendor_event_enrollments")
        .insert({
          event_id: eventId,
          shop_id: shopId,
          enrollment_status: "pending",
        })
        .select()
        .single();

      if (error) return fail("joinEvent", error);
      return ok(row);
    } catch (err) {
      return fail("joinEvent", err);
    }
  },

  // --------------------------------------------------------------------------
  // WITHDRAW ENROLLMENT (vendor — pending only)
  // --------------------------------------------------------------------------

  /**
   * Delete a pending enrollment row.
   * RLS prevents withdrawing accepted enrollments.
   * @param {string} enrollmentId - UUID
   * @returns {Promise<{ success: boolean, data: null, error: string|null }>}
   */
  async withdrawEnrollment(enrollmentId) {
    try {
      const { error } = await supabase
        .from("vendor_event_enrollments")
        .delete()
        .eq("id", enrollmentId);

      if (error) return fail("withdrawEnrollment", error);
      return ok(null);
    } catch (err) {
      return fail("withdrawEnrollment", err);
    }
  },

  // --------------------------------------------------------------------------
  // GET VENDOR ENROLLMENTS (vendor dashboard)
  // --------------------------------------------------------------------------

  /**
   * Fetch all enrollments for a specific shop, joined with event details.
   * @param {string} shopId - UUID
   * @returns {Promise<{ success: boolean, data: Object[]|null, error: string|null }>}
   */
  async getVendorEnrollments(shopId) {
    try {
      const { data, error } = await supabase
        .from("vendor_event_enrollments")
        .select(
          `
          *,
          sale_events (
            id,
            event_name,
            event_slug,
            description,
            start_date,
            end_date,
            banner_image,
            status
          )
        `,
        )
        .eq("shop_id", shopId)
        .order("enrolled_at", { ascending: false });

      if (error) return fail("getVendorEnrollments", error);
      return ok(data ?? []);
    } catch (err) {
      return fail("getVendorEnrollments", err);
    }
  },

  // ==========================================================================
  // CATEGORY PICKER (admin offer creation)
  // ==========================================================================

  /**
   * Fetch active parent categories for the category picker.
   * Returns only top-level categories (level=0) by default, or children of a
   * specific parent when parentId is provided.
   *
   * NOTE: categories.category_id is TEXT (e.g. '1', '10', '103').
   * The event_offer_categories.category_id column was declared UUID in migration
   * 103_sale_events.sql — run this ALTER before using category attachment:
   *
   *   ALTER TABLE event_offer_categories
   *     ALTER COLUMN category_id TYPE TEXT;
   *
   * @param {Object}      [options]
   * @param {string|null} [options.parentId]  Filter by parent_id (null = top-level)
   * @param {string}      [options.search]    Case-insensitive name search
   * @param {string}      [options.status]    Status filter — default 'A'
   * @param {string}      [options.langCode]  Language — default 'en'
   * @returns {Promise<{ success: boolean, data: Object[]|null, error: string|null }>}
   */
  async getCategories(options = {}) {
    try {
      const {
        parentId = null,
        search = null,
        status = "A",
        langCode = "en",
      } = options;

      let query = supabase
        .from("categories")
        .select(
          `
          category_id,
          parent_id,
          category,
          description,
          level,
          position,
          product_count,
          status,
          seo_name,
          seo_path,
          category_image_url,
          main_pair
        `,
        )
        .eq("status", status)
        .eq("lang_code", langCode)
        .order("position", { ascending: true });

      if (parentId === null) {
        query = query.is("parent_id", null);
      } else if (parentId !== undefined) {
        query = query.eq("parent_id", parentId);
      }

      if (search && search.trim().length > 0) {
        query = query.ilike("category", `%${search.trim()}%`);
      }

      const { data, error } = await query;
      if (error) return fail("getCategories", error);
      return ok(data ?? []);
    } catch (err) {
      return fail("getCategories", err);
    }
  },

  /**
   * Fetch sub-categories of a given parent.
   * @param {string} parentId - TEXT category_id of the parent
   * @returns {Promise<{ success: boolean, data: Object[]|null, error: string|null }>}
   */
  async getCategoriesByParent(parentId) {
    return this.getCategories({ parentId });
  },

  /**
   * Fetch the full flat active category tree (all levels) for bulk pickers.
   * @returns {Promise<{ success: boolean, data: Object[]|null, error: string|null }>}
   */
  async getAllActiveCategories() {
    try {
      const { data, error } = await supabase
        .from("categories")
        .select(
          `
          category_id,
          parent_id,
          category,
          level,
          position,
          status,
          seo_name,
          category_image_url,
          main_pair
        `,
        )
        .eq("status", "A")
        .order("level", { ascending: true })
        .order("position", { ascending: true });

      if (error) return fail("getAllActiveCategories", error);
      return ok(data ?? []);
    } catch (err) {
      return fail("getAllActiveCategories", err);
    }
  },

  /**
   * Fetch categories already attached to an offer (for review / editing).
   * @param {string} offerId - UUID
   * @returns {Promise<{ success: boolean, data: Object[]|null, error: string|null }>}
   */
  async getOfferCategories(offerId) {
    try {
      const { data, error } = await supabase
        .from("event_offer_categories")
        .select(
          `
          id,
          category_id
        `,
        )
        .eq("offer_id", offerId);

      if (error) return fail("getOfferCategories", error);
      return ok(data ?? []);
    } catch (err) {
      return fail("getOfferCategories", err);
    }
  },

  // ==========================================================================
  // LISTING / PRODUCT PICKER (admin offer creation)
  // ==========================================================================

  /**
   * Fetch active listings for the product picker when creating an offer.
   * Can be scoped to specific shop(s) or pulled platform-wide.
   *
   * @param {Object}   [options]
   * @param {string[]} [options.shopIds]     Limit to specific shop UUIDs
   * @param {string}   [options.search]      Case-insensitive title search
   * @param {string}   [options.listingType] 'physical' | 'digital' | 'service'
   * @param {number}   [options.limit]       Default 50
   * @param {number}   [options.offset]      Default 0
   * @returns {Promise<{ success: boolean, data: Object[]|null, error: string|null }>}
   */
  async getListingsForOfferPicker(options = {}) {
    try {
      const {
        shopIds = null,
        search = null,
        listingType = null,
        limit = 50,
        offset = 0,
      } = options;

      let query = supabase
        .from("listings")
        .select(
          `
          id,
          shop_id,
          title,
          description,
          listing_type,
          price,
          stock,
          listing_status,
          is_active,
          slug,
          category,
          sku,
          listing_images (
            image_url,
            is_primary,
            display_order
          ),
          shops (
            id,
            shop_name
          )
        `,
        )
        .eq("is_active", true)
        .eq("listing_status", "active")
        .order("created_at", { ascending: false })
        .range(offset, offset + limit - 1);

      if (shopIds && shopIds.length > 0) {
        query = query.in("shop_id", shopIds);
      }

      if (listingType) {
        query = query.eq("listing_type", listingType);
      }

      if (search && search.trim().length > 0) {
        query = query.ilike("title", `%${search.trim()}%`);
      }

      const { data, error } = await query;
      if (error) return fail("getListingsForOfferPicker", error);

      // Attach primary image URL directly for easy consumption in UI
      const normalized = (data ?? []).map((listing) => {
        const sorted = [...(listing.listing_images ?? [])].sort(
          (a, b) => a.display_order - b.display_order,
        );
        const primaryImg =
          sorted.find((img) => img.is_primary) ?? sorted[0] ?? null;

        return {
          id: listing.id,
          shop_id: listing.shop_id,
          shop_name: listing.shops?.shop_name ?? null,
          title: listing.title,
          description: listing.description,
          listing_type: listing.listing_type,
          price: listing.price,
          stock: listing.stock,
          listing_status: listing.listing_status,
          slug: listing.slug,
          category: listing.category,
          sku: listing.sku,
          primary_image_url: primaryImg?.image_url ?? null,
        };
      });

      return ok(normalized);
    } catch (err) {
      return fail("getListingsForOfferPicker", err);
    }
  },

  /**
   * Fetch listings already attached to an offer (for review / editing).
   * @param {string} offerId - UUID
   * @returns {Promise<{ success: boolean, data: Object[]|null, error: string|null }>}
   */
  async getOfferListings(offerId) {
    try {
      const { data, error } = await supabase
        .from("event_offer_listings")
        .select(
          `
          id,
          listing_id
        `,
        )
        .eq("offer_id", offerId);

      if (error) return fail("getOfferListings", error);
      return ok(data ?? []);
    } catch (err) {
      return fail("getOfferListings", err);
    }
  },

  // ==========================================================================
  // BANNER IMAGE — STORAGE
  // ==========================================================================

  /**
   * Upload a banner image file to the `sale-event-banners` Supabase Storage bucket.
   *
   * @param {File}   file      - Browser File object (validated before calling)
   * @param {string} [eventId] - Optional event UUID used as a storage path prefix
   * @returns {Promise<{ success: boolean, data: { url: string, path: string }|null, error: string|null }>}
   */
  async uploadBannerImage(file, eventId) {
    try {
      const { uploadEventBanner } =
        await import("@/lib/utils/sales.event-utils.js");
      const result = await uploadEventBanner(file, eventId);
      if (!result.success)
        return fail("uploadBannerImage", { message: result.error });
      return ok({ url: result.url, path: result.path });
    } catch (err) {
      return fail("uploadBannerImage", err);
    }
  },

  /**
   * Delete a banner image from storage given its public URL.
   * Safe to call with external / legacy URLs — those are silently ignored.
   *
   * @param {string} publicUrl - The banner's full public URL
   * @returns {Promise<{ success: boolean, data: null, error: string|null }>}
   */
  async deleteBannerImage(publicUrl) {
    try {
      const { deleteEventBanner } =
        await import("@/lib/utils/sales.event-utils.js");
      const result = await deleteEventBanner(publicUrl);
      if (!result.success)
        return fail("deleteBannerImage", { message: result.error });
      return ok(null);
    } catch (err) {
      return fail("deleteBannerImage", err);
    }
  },
};
