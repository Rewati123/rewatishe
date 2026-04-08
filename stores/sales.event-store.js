/**
 * Sale Events Store
 * Zustand store for the Sale Events feature.
 * Covers admin management and vendor enrollment flows.
 *
 * Data flow:
 *   UI → store action → validate (zod) → service (supabase) → update state
 */

import { create } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { subscribeWithSelector } from "zustand/middleware";
import { saleEventService } from "@/lib/services/shared/sales.event-service.js";
import { discountService } from "@/lib/services/shared/orders/discount-service.js";
import {
  validate,
  createEventSchema,
  updateEventSchema,
  createEventOfferSchema,
  attachOfferCategoriesSchema,
  attachOfferListingsSchema,
  vendorEnrollSchema,
  updateEnrollmentStatusSchema,
  categoryQuerySchema,
  listingPickerQuerySchema,
} from "@/lib/schemas/sales.event-validation.js";
import {
  normalizeOfferPayload,
  formatEnrollments,
} from "@/lib/utils/sales.event-utils.js";

// ============================================================================
// STORE
// ============================================================================

export const useSaleEventStore = create(
  subscribeWithSelector((set, get) => ({
    // ──────────────────────────────────────────────────────────────────────────
    // STATE
    // ──────────────────────────────────────────────────────────────────────────

    /** All events — used by admin event list */
    events: [],

    /** Active events — used by vendor discovery page */
    activeEvents: [],

    /** Offers for the currently open event */
    offers: [],

    /**
     * Enrollments context depends on caller:
     *  - Admin: enrollments for a specific event (getEventEnrollments)
     *  - Vendor: enrollment history for a shop (getVendorEnrollments)
     */
    enrollments: [],

    /**
     * Event-sourced discount profiles for the vendor's shop.
     * Populated by fetchEnrolledEventDiscounts().
     * Each entry has event_offers.sale_events nested for display context.
     */
    enrolledEventDiscounts: [],

    /** Currently viewed / edited event */
    currentEvent: null,

    /**
     * Flat list of active categories for the offer category picker.
     * Populated by fetchCategories() / fetchAllActiveCategories().
     */
    categories: [],

    /**
     * Active listings for the offer product picker.
     * Populated by fetchListingsForPicker().
     */
    pickerListings: [],

    /**
     * Already-attached categories for the currently open offer (edit mode).
     */
    offerCategories: [],

    /**
     * Already-attached listings for the currently open offer (edit mode).
     */
    offerListings: [],

    // Loading states per operation
    loading: {
      fetchEvents: false,
      fetchActiveEvents: false,
      fetchOffers: false,
      fetchEnrollments: false,
      createEvent: false,
      updateEvent: false,
      deleteEvent: false,
      createOffer: false,
      attachCategories: false,
      attachListings: false,
      joinEvent: false,
      withdrawEnrollment: false,
      updateEnrollmentStatus: false,
      fetchCategories: false,
      fetchListings: false,
      fetchOfferCategories: false,
      fetchOfferListings: false,
      uploadBanner: false,
      fetchEnrolledEventDiscounts: false,
    },

    /** Last error message — null when no error */
    error: null,

    /** Last success message — null when no message */
    successMessage: null,

    // ──────────────────────────────────────────────────────────────────────────
    // INTERNAL SETTERS
    // ──────────────────────────────────────────────────────────────────────────

    _setLoading: (key, value) =>
      set((state) => ({ loading: { ...state.loading, [key]: value } })),

    _setError: (error) => set({ error, successMessage: null }),

    _setSuccess: (successMessage) => set({ successMessage, error: null }),

    clearMessages: () => set({ error: null, successMessage: null }),

    setCurrentEvent: (event) => set({ currentEvent: event }),

    clearCurrentEvent: () => set({ currentEvent: null }),

    // ──────────────────────────────────────────────────────────────────────────
    // ADMIN ACTIONS — BANNER UPLOAD
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * Upload a banner image to Supabase Storage.
     * The form keeps the returned URL in `banner_image` — no DB write here.
     * @param {File}   file      - Browser File object (pre-validated)
     * @param {string} [eventId] - Optional event UUID for path scoping
     * @returns {Promise<{ success: boolean, url?: string, error?: string }>}
     */
    uploadBanner: async (file, eventId) => {
      const { _setLoading, _setError } = get();
      _setLoading("uploadBanner", true);

      try {
        const result = await saleEventService.uploadBannerImage(file, eventId);

        if (!result.success) {
          _setError(result.error);
          return { success: false, error: result.error };
        }

        return { success: true, url: result.data.url };
      } catch (err) {
        _setError("Failed to upload banner");
        return { success: false, error: err.message };
      } finally {
        _setLoading("uploadBanner", false);
      }
    },

    // ──────────────────────────────────────────────────────────────────────────
    // ADMIN ACTIONS — EVENTS
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * Fetch all events (admin).
     */
    fetchEvents: async () => {
      const { _setLoading, _setError } = get();
      _setLoading("fetchEvents", true);

      try {
        const result = await saleEventService.getAllEvents();

        if (result.success) {
          set({ events: result.data });
        } else {
          _setError(result.error);
        }

        return result;
      } catch (err) {
        _setError("Failed to fetch events");
        return { success: false, error: err.message };
      } finally {
        _setLoading("fetchEvents", false);
      }
    },

    /**
     * Create a new sale event (admin).
     * @param {Object} formData - Raw form values
     */
    createEvent: async (formData) => {
      const { _setLoading, _setError, _setSuccess } = get();

      const validation = validate(createEventSchema, formData);
      if (!validation.success) {
        _setError(validation.errors.join(" | "));
        return { success: false, errors: validation.errors };
      }

      _setLoading("createEvent", true);

      try {
        const result = await saleEventService.createSaleEvent(validation.data);

        if (result.success) {
          set((state) => ({ events: [result.data, ...state.events] }));
          _setSuccess("Event created successfully");
        } else {
          _setError(result.error);
        }

        return result;
      } catch (err) {
        _setError("Failed to create event");
        return { success: false, error: err.message };
      } finally {
        _setLoading("createEvent", false);
      }
    },

    /**
     * Update an existing sale event (admin).
     * @param {string} eventId - UUID
     * @param {Object} formData - Partial form values
     */
    updateEvent: async (eventId, formData) => {
      const { _setLoading, _setError, _setSuccess } = get();

      const validation = validate(updateEventSchema, formData);
      if (!validation.success) {
        _setError(validation.errors.join(" | "));
        return { success: false, errors: validation.errors };
      }

      _setLoading("updateEvent", true);

      try {
        const result = await saleEventService.updateSaleEvent(
          eventId,
          validation.data,
        );

        if (result.success) {
          set((state) => ({
            events: state.events.map((e) =>
              e.id === eventId ? { ...e, ...result.data } : e,
            ),
            currentEvent:
              state.currentEvent?.id === eventId
                ? { ...state.currentEvent, ...result.data }
                : state.currentEvent,
          }));
          _setSuccess("Event updated successfully");
        } else {
          _setError(result.error);
        }

        return result;
      } catch (err) {
        _setError("Failed to update event");
        return { success: false, error: err.message };
      } finally {
        _setLoading("updateEvent", false);
      }
    },

    /**
     * Delete a sale event (admin).
     * @param {string} eventId - UUID
     */
    deleteEvent: async (eventId) => {
      const { _setLoading, _setError, _setSuccess } = get();
      _setLoading("deleteEvent", true);

      try {
        const result = await saleEventService.deleteSaleEvent(eventId);

        if (result.success) {
          set((state) => ({
            events: state.events.filter((e) => e.id !== eventId),
            currentEvent:
              state.currentEvent?.id === eventId ? null : state.currentEvent,
          }));
          _setSuccess("Event deleted successfully");
        } else {
          _setError(result.error);
        }

        return result;
      } catch (err) {
        _setError("Failed to delete event");
        return { success: false, error: err.message };
      } finally {
        _setLoading("deleteEvent", false);
      }
    },

    // ──────────────────────────────────────────────────────────────────────────
    // ADMIN ACTIONS — OFFERS
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * Create an event offer (admin).
     * @param {Object} formData - Raw form values
     */
    createOffer: async (formData) => {
      const { _setLoading, _setError, _setSuccess } = get();

      const normalized = normalizeOfferPayload(formData);
      const validation = validate(createEventOfferSchema, normalized);
      if (!validation.success) {
        _setError(validation.errors.join(" | "));
        return { success: false, errors: validation.errors };
      }

      _setLoading("createOffer", true);

      try {
        const result = await saleEventService.createEventOffer(validation.data);

        if (result.success) {
          set((state) => ({ offers: [result.data, ...state.offers] }));
          _setSuccess("Offer created successfully");
        } else {
          _setError(result.error);
        }

        return result;
      } catch (err) {
        _setError("Failed to create offer");
        return { success: false, error: err.message };
      } finally {
        _setLoading("createOffer", false);
      }
    },

    /**
     * Attach categories to an offer (admin).
     * @param {string} offerId - UUID
     * @param {string[]} categoryIds - Array of category UUIDs
     */
    attachCategoriesToOffer: async (offerId, categoryIds) => {
      const { _setLoading, _setError, _setSuccess } = get();

      const validation = validate(attachOfferCategoriesSchema, {
        offer_id: offerId,
        category_ids: categoryIds,
      });
      if (!validation.success) {
        _setError(validation.errors.join(" | "));
        return { success: false, errors: validation.errors };
      }

      _setLoading("attachCategories", true);

      try {
        const result = await saleEventService.attachOfferCategories(
          offerId,
          categoryIds,
        );

        if (!result.success) _setError(result.error);
        else _setSuccess("Categories attached");

        return result;
      } catch (err) {
        _setError("Failed to attach categories");
        return { success: false, error: err.message };
      } finally {
        _setLoading("attachCategories", false);
      }
    },

    /**
     * Attach listings to an offer (admin).
     * @param {string} offerId - UUID
     * @param {string[]} listingIds - Array of listing UUIDs
     */
    attachListingsToOffer: async (offerId, listingIds) => {
      const { _setLoading, _setError, _setSuccess } = get();

      const validation = validate(attachOfferListingsSchema, {
        offer_id: offerId,
        listing_ids: listingIds,
      });
      if (!validation.success) {
        _setError(validation.errors.join(" | "));
        return { success: false, errors: validation.errors };
      }

      _setLoading("attachListings", true);

      try {
        const result = await saleEventService.attachOfferListings(
          offerId,
          listingIds,
        );

        if (!result.success) _setError(result.error);
        else _setSuccess("Listings attached");

        return result;
      } catch (err) {
        _setError("Failed to attach listings");
        return { success: false, error: err.message };
      } finally {
        _setLoading("attachListings", false);
      }
    },

    /**
     * Replace all categories attached to an offer (admin).
     * Deletes existing rows then inserts the new selection.
     * @param {string}   offerId     - UUID
     * @param {string[]} categoryIds - New selection
     */
    replaceOfferCategories: async (offerId, categoryIds) => {
      const { _setLoading, _setError, _setSuccess } = get();
      _setLoading("attachCategories", true);
      try {
        const result = await saleEventService.replaceOfferCategories(
          offerId,
          categoryIds,
        );
        if (!result.success) _setError(result.error);
        else _setSuccess("Categories saved");
        return result;
      } catch (err) {
        _setError("Failed to save categories");
        return { success: false, error: err.message };
      } finally {
        _setLoading("attachCategories", false);
      }
    },

    /**
     * Replace all listings attached to an offer (admin).
     * Deletes existing rows then inserts the new selection.
     * @param {string}   offerId    - UUID
     * @param {string[]} listingIds - New selection
     */
    replaceOfferListings: async (offerId, listingIds) => {
      const { _setLoading, _setError, _setSuccess } = get();
      _setLoading("attachListings", true);
      try {
        const result = await saleEventService.replaceOfferListings(
          offerId,
          listingIds,
        );
        if (!result.success) _setError(result.error);
        else _setSuccess("Products saved");
        return result;
      } catch (err) {
        _setError("Failed to save products");
        return { success: false, error: err.message };
      } finally {
        _setLoading("attachListings", false);
      }
    },

    // ──────────────────────────────────────────────────────────────────────────
    // ADMIN ACTIONS — ENROLLMENTS
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * Fetch enrollments for a specific event (admin).
     * @param {string} eventId - UUID
     */
    fetchEventEnrollments: async (eventId) => {
      const { _setLoading, _setError } = get();
      _setLoading("fetchEnrollments", true);

      try {
        const result = await saleEventService.getEventEnrollments(eventId);

        if (result.success) {
          set({ enrollments: result.data });
        } else {
          _setError(result.error);
        }

        return result;
      } catch (err) {
        _setError("Failed to fetch enrollments");
        return { success: false, error: err.message };
      } finally {
        _setLoading("fetchEnrollments", false);
      }
    },

    /**
     * Accept or reject a vendor's enrollment (admin).
     * @param {string} enrollmentId - UUID
     * @param {"accepted"|"rejected"} status
     */
    updateEnrollmentStatus: async (enrollmentId, status) => {
      const { _setLoading, _setError, _setSuccess } = get();

      const validation = validate(updateEnrollmentStatusSchema, { status });
      if (!validation.success) {
        _setError(validation.errors.join(" | "));
        return { success: false, errors: validation.errors };
      }

      _setLoading("updateEnrollmentStatus", true);

      try {
        const result = await saleEventService.updateEnrollmentStatus(
          enrollmentId,
          status,
        );

        if (result.success) {
          set((state) => ({
            enrollments: state.enrollments.map((e) =>
              e.id === enrollmentId ? { ...e, enrollment_status: status } : e,
            ),
          }));
          _setSuccess(`Enrollment ${status}`);
        } else {
          _setError(result.error);
        }

        return result;
      } catch (err) {
        _setError("Failed to update enrollment status");
        return { success: false, error: err.message };
      } finally {
        _setLoading("updateEnrollmentStatus", false);
      }
    },

    // ──────────────────────────────────────────────────────────────────────────
    // VENDOR ACTIONS
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * Fetch active events (vendor discovery).
     */
    fetchActiveEvents: async () => {
      const { _setLoading, _setError } = get();
      _setLoading("fetchActiveEvents", true);

      try {
        const result = await saleEventService.getActiveEvents();

        if (result.success) {
          set({ activeEvents: result.data });
        } else {
          _setError(result.error);
        }

        return result;
      } catch (err) {
        _setError("Failed to fetch active events");
        return { success: false, error: err.message };
      } finally {
        _setLoading("fetchActiveEvents", false);
      }
    },

    /**
     * Join a sale event (vendor — optimistic update).
     * @param {string} eventId - UUID
     * @param {string} shopId - UUID
     */
    joinEvent: async (eventId, shopId) => {
      const { _setLoading, _setError, _setSuccess } = get();

      const validation = validate(vendorEnrollSchema, {
        event_id: eventId,
        shop_id: shopId,
      });
      if (!validation.success) {
        _setError(validation.errors.join(" | "));
        return { success: false, errors: validation.errors };
      }

      // ── Optimistic update ──────────────────────────────────────────────────
      const optimisticId = `optimistic-${Date.now()}`;
      const optimisticRow = {
        id: optimisticId,
        event_id: eventId,
        shop_id: shopId,
        enrollment_status: "pending",
        enrolled_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        _optimistic: true,
      };

      set((state) => ({ enrollments: [optimisticRow, ...state.enrollments] }));

      _setLoading("joinEvent", true);

      try {
        const result = await saleEventService.joinEvent(eventId, shopId);

        if (result.success) {
          // Replace optimistic row with real data from DB
          set((state) => ({
            enrollments: state.enrollments.map((e) =>
              e.id === optimisticId ? result.data : e,
            ),
          }));
          _setSuccess("Successfully enrolled in the event");
        } else {
          // Rollback optimistic row
          set((state) => ({
            enrollments: state.enrollments.filter((e) => e.id !== optimisticId),
          }));
          _setError(result.error);
        }

        return result;
      } catch (err) {
        // Rollback on unexpected error
        set((state) => ({
          enrollments: state.enrollments.filter((e) => e.id !== optimisticId),
        }));
        _setError("Failed to join event");
        return { success: false, error: err.message };
      } finally {
        _setLoading("joinEvent", false);
      }
    },

    /**
     * Withdraw a pending enrollment (vendor — optimistic update).
     * @param {string} enrollmentId - UUID
     */
    withdrawEnrollment: async (enrollmentId) => {
      const { _setLoading, _setError, _setSuccess, enrollments } = get();

      // ── Optimistic update: snapshot + remove ──────────────────────────────
      const snapshot = enrollments;
      set((state) => ({
        enrollments: state.enrollments.filter((e) => e.id !== enrollmentId),
      }));

      _setLoading("withdrawEnrollment", true);

      try {
        const result = await saleEventService.withdrawEnrollment(enrollmentId);

        if (result.success) {
          _setSuccess("Enrollment withdrawn");
        } else {
          // Rollback to snapshot
          set({ enrollments: snapshot });
          _setError(result.error);
        }

        return result;
      } catch (err) {
        set({ enrollments: snapshot });
        _setError("Failed to withdraw enrollment");
        return { success: false, error: err.message };
      } finally {
        _setLoading("withdrawEnrollment", false);
      }
    },

    /**
     * Fetch enrollment history for a vendor's shop (vendor dashboard).
     * Results are formatted via the utility helper.
     * @param {string} shopId - UUID
     */
    fetchVendorEnrollments: async (shopId) => {
      const { _setLoading, _setError } = get();
      _setLoading("fetchEnrollments", true);

      try {
        const result = await saleEventService.getVendorEnrollments(shopId);

        if (result.success) {
          set({ enrollments: formatEnrollments(result.data) });
        } else {
          _setError(result.error);
        }

        return result;
      } catch (err) {
        _setError("Failed to fetch your enrollments");
        return { success: false, error: err.message };
      } finally {
        _setLoading("fetchEnrollments", false);
      }
    },

    /**
     * Fetch event-sourced discount profiles for a shop, with full event
     * and offer context attached.
     * Vendors call this to see which event discounts are active for their shop.
     * @param {string} shopId - UUID
     */
    fetchEnrolledEventDiscounts: async (shopId) => {
      const { _setLoading, _setError } = get();
      _setLoading("fetchEnrolledEventDiscounts", true);

      try {
        const result = await discountService.getEventDiscountsForShop(shopId);

        if (result.success) {
          set({ enrolledEventDiscounts: result.data });
        } else {
          _setError(result.error);
        }

        return result;
      } catch (err) {
        _setError("Failed to fetch event discounts");
        return { success: false, error: err.message };
      } finally {
        _setLoading("fetchEnrolledEventDiscounts", false);
      }
    },
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * Fetch categories for the offer category picker.
     * Supports top-level browsing, sub-category drilling, and search.
     *
     * @param {Object} [options]
     * @param {string|null} [options.parentId]   null = top-level
     * @param {string}      [options.search]
     * @param {string}      [options.status]     default 'A'
     * @param {string}      [options.langCode]   default 'en'
     */
    fetchCategories: async (options = {}) => {
      const { _setLoading, _setError } = get();

      const validation = validate(categoryQuerySchema, {
        parent_id: options.parentId ?? null,
        search: options.search ?? null,
        status: options.status ?? "A",
        lang_code: options.langCode ?? "en",
      });

      if (!validation.success) {
        _setError(validation.errors.join(" | "));
        return { success: false, errors: validation.errors };
      }

      _setLoading("fetchCategories", true);

      try {
        const result = await saleEventService.getCategories({
          parentId: validation.data.parent_id,
          search: validation.data.search,
          status: validation.data.status,
          langCode: validation.data.lang_code,
        });

        if (result.success) {
          set({ categories: result.data });
        } else {
          _setError(result.error);
        }

        return result;
      } catch (err) {
        _setError("Failed to fetch categories");
        return { success: false, error: err.message };
      } finally {
        _setLoading("fetchCategories", false);
      }
    },

    /**
     * Fetch ALL active categories (full flat tree) for multi-select pickers.
     */
    fetchAllActiveCategories: async () => {
      const { _setLoading, _setError } = get();
      _setLoading("fetchCategories", true);

      try {
        const result = await saleEventService.getAllActiveCategories();

        if (result.success) {
          set({ categories: result.data });
        } else {
          _setError(result.error);
        }

        return result;
      } catch (err) {
        _setError("Failed to fetch categories");
        return { success: false, error: err.message };
      } finally {
        _setLoading("fetchCategories", false);
      }
    },

    /**
     * Fetch categories already attached to an offer (edit / review mode).
     * @param {string} offerId - UUID
     */
    fetchOfferCategories: async (offerId) => {
      const { _setLoading, _setError } = get();
      _setLoading("fetchOfferCategories", true);

      try {
        const result = await saleEventService.getOfferCategories(offerId);

        if (result.success) {
          set({ offerCategories: result.data });
        } else {
          _setError(result.error);
        }

        return result;
      } catch (err) {
        _setError("Failed to fetch offer categories");
        return { success: false, error: err.message };
      } finally {
        _setLoading("fetchOfferCategories", false);
      }
    },

    // ──────────────────────────────────────────────────────────────────────────
    // LISTING / PRODUCT PICKER ACTIONS (admin)
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * Fetch active listings for the offer product picker.
     *
     * @param {Object}   [options]
     * @param {string[]} [options.shopIds]     Scope to specific shops
     * @param {string}   [options.search]      Title search
     * @param {string}   [options.listingType] 'physical' | 'digital' | 'service'
     * @param {number}   [options.limit]       default 50
     * @param {number}   [options.offset]      default 0
     */
    fetchListingsForPicker: async (options = {}) => {
      const { _setLoading, _setError } = get();

      const validation = validate(listingPickerQuerySchema, {
        shop_ids: options.shopIds ?? undefined,
        search: options.search ?? null,
        listing_type: options.listingType ?? null,
        limit: options.limit ?? 50,
        offset: options.offset ?? 0,
      });

      if (!validation.success) {
        _setError(validation.errors.join(" | "));
        return { success: false, errors: validation.errors };
      }

      _setLoading("fetchListings", true);

      try {
        const result = await saleEventService.getListingsForOfferPicker({
          shopIds: validation.data.shop_ids,
          search: validation.data.search,
          listingType: validation.data.listing_type,
          limit: validation.data.limit,
          offset: validation.data.offset,
        });

        if (result.success) {
          // Append mode for infinite scroll (offset > 0), replace for fresh fetch
          if ((validation.data.offset ?? 0) > 0) {
            set((state) => ({
              pickerListings: [...state.pickerListings, ...result.data],
            }));
          } else {
            set({ pickerListings: result.data });
          }
        } else {
          _setError(result.error);
        }

        return result;
      } catch (err) {
        _setError("Failed to fetch listings");
        return { success: false, error: err.message };
      } finally {
        _setLoading("fetchListings", false);
      }
    },

    /**
     * Fetch listings already attached to an offer (edit / review mode).
     * @param {string} offerId - UUID
     */
    fetchOfferListings: async (offerId) => {
      const { _setLoading, _setError } = get();
      _setLoading("fetchOfferListings", true);

      try {
        const result = await saleEventService.getOfferListings(offerId);

        if (result.success) {
          set({ offerListings: result.data });
        } else {
          _setError(result.error);
        }

        return result;
      } catch (err) {
        _setError("Failed to fetch offer listings");
        return { success: false, error: err.message };
      } finally {
        _setLoading("fetchOfferListings", false);
      }
    },

    /** Clear picker state when closing a modal */
    clearPickerState: () =>
      set({
        categories: [],
        pickerListings: [],
        offerCategories: [],
        offerListings: [],
      }),
  })),
);

// ============================================================================
// LOADING HOOKS (Zustand v5: useShallow is required for object-returning selectors)
// ============================================================================

/** Hook: returns event-level loading flags, stable under shallow equality. */
export const useEventLoading = () =>
  useSaleEventStore(
    useShallow((state) => ({
      fetchEvents: state.loading.fetchEvents,
      createEvent: state.loading.createEvent,
      updateEvent: state.loading.updateEvent,
      deleteEvent: state.loading.deleteEvent,
      uploadBanner: state.loading.uploadBanner,
    })),
  );

/** Hook: returns enrollment loading flags, stable under shallow equality. */
export const useEnrollmentLoading = () =>
  useSaleEventStore(
    useShallow((state) => ({
      fetchEnrollments: state.loading.fetchEnrollments,
      joinEvent: state.loading.joinEvent,
      withdrawEnrollment: state.loading.withdrawEnrollment,
      updateEnrollmentStatus: state.loading.updateEnrollmentStatus,
    })),
  );

/** Hook: returns picker loading flags, stable under shallow equality. */
export const usePickerLoading = () =>
  useSaleEventStore(
    useShallow((state) => ({
      fetchCategories: state.loading.fetchCategories,
      fetchListings: state.loading.fetchListings,
      fetchOfferCategories: state.loading.fetchOfferCategories,
      fetchOfferListings: state.loading.fetchOfferListings,
      attachCategories: state.loading.attachCategories,
      attachListings: state.loading.attachListings,
    })),
  );
