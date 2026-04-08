/**
 * Promotional Media Store
 * State management for promotional videos using Zustand
 */

import { create } from "zustand";
import { toast } from "sonner";
import * as promotionalMediaService from "@/lib/services/shared/promotionalMediaService";

const usePromotionalMediaStore = create((set, get) => ({
  // State
  promotionalMedia: [],
  loading: false,
  error: null,
  selectedMedia: null,

  // Actions

  /**
   * Fetch all promotional media for a shop
   */
  fetchShopMedia: async (shopId, filters = {}) => {
    set({ loading: true, error: null });

    try {
      const response = await promotionalMediaService.getShopPromotionalMedia(
        shopId,
        filters
      );
      set({ promotionalMedia: response.data || [], loading: false });
      return response;
    } catch (error) {
      set({ error: error.message, loading: false });
      toast.error(error.message || "Failed to fetch promotional media");
      throw error;
    }
  },

  /**
   * Fetch promotional media for a product
   */
  fetchProductMedia: async (listingId) => {
    set({ loading: true, error: null });

    try {
      const response = await promotionalMediaService.getProductPromotionalMedia(
        listingId
      );
      set({ promotionalMedia: response.data || [], loading: false });
      return response;
    } catch (error) {
      set({ error: error.message, loading: false });
      toast.error(error.message || "Failed to fetch product promotional media");
      throw error;
    }
  },

  /**
   * Fetch a single promotional media by ID
   */
  fetchMediaById: async (id) => {
    set({ loading: true, error: null });

    try {
      const response = await promotionalMediaService.getPromotionalMediaById(
        id
      );
      set({ selectedMedia: response.data, loading: false });
      return response;
    } catch (error) {
      set({ error: error.message, loading: false });
      toast.error(error.message || "Failed to fetch promotional media");
      throw error;
    }
  },

  /**
   * Upload a shop promotional video
   */
  uploadShopVideo: async (data) => {
    set({ loading: true, error: null });

    try {
      const response = await promotionalMediaService.uploadShopVideo(data);

      // Add to existing media list (with null check)
      if (response.data) {
        const currentMedia = get().promotionalMedia;
        set({
          promotionalMedia: [response.data, ...currentMedia],
          loading: false,
        });
      } else {
        set({ loading: false });
      }

      toast.success("Shop video uploaded successfully!");
      return response;
    } catch (error) {
      set({ error: error.message, loading: false });
      toast.error(error.message || "Failed to upload shop video");
      throw error;
    }
  },

  /**
   * Upload a product promotional video
   */
  uploadProductVideo: async (data) => {
    set({ loading: true, error: null });

    try {
      const response = await promotionalMediaService.uploadProductVideo(data);

      // Add to existing media list (with null check)
      if (response.data) {
        const currentMedia = get().promotionalMedia;
        set({
          promotionalMedia: [response.data, ...currentMedia],
          loading: false,
        });
      } else {
        set({ loading: false });
      }

      toast.success("Product video uploaded successfully!");
      return response;
    } catch (error) {
      set({ error: error.message, loading: false });
      toast.error(error.message || "Failed to upload product video");
      throw error;
    }
  },

  /**
   * Update promotional media
   */
  updateMedia: async (id, updates) => {
    set({ loading: true, error: null });

    try {
      const response = await promotionalMediaService.updatePromotionalMedia(
        id,
        updates
      );

      // Update in media list
      const currentMedia = get().promotionalMedia;
      const updatedMedia = currentMedia.map((media) =>
        media.id === id ? { ...media, ...response.data } : media
      );

      set({
        promotionalMedia: updatedMedia,
        selectedMedia: response.data,
        loading: false,
      });

      toast.success("Promotional media updated successfully!");
      return response;
    } catch (error) {
      set({ error: error.message, loading: false });
      toast.error(error.message || "Failed to update promotional media");
      throw error;
    }
  },

  /**
   * Delete promotional media
   */
  deleteMedia: async (id) => {
    set({ loading: true, error: null });

    try {
      await promotionalMediaService.deletePromotionalMedia(id);

      // Remove from media list
      const currentMedia = get().promotionalMedia;
      const filteredMedia = currentMedia.filter((media) => media.id !== id);

      set({
        promotionalMedia: filteredMedia,
        loading: false,
      });

      toast.success("Promotional media deleted successfully!");
    } catch (error) {
      set({ error: error.message, loading: false });
      toast.error(error.message || "Failed to delete promotional media");
      throw error;
    }
  },

  /**
   * Toggle active status
   */
  toggleActive: async (id, isActive) => {
    try {
      const response =
        await promotionalMediaService.togglePromotionalMediaStatus(
          id,
          isActive
        );

      // Update in media list
      const currentMedia = get().promotionalMedia;
      const updatedMedia = currentMedia.map((media) =>
        media.id === id ? { ...media, is_active: isActive } : media
      );

      set({ promotionalMedia: updatedMedia });

      toast.success(isActive ? "Video activated" : "Video deactivated");
      return response;
    } catch (error) {
      toast.error(error.message || "Failed to update status");
      throw error;
    }
  },

  /**
   * Toggle featured status
   */
  toggleFeatured: async (id, isFeatured) => {
    try {
      const response =
        await promotionalMediaService.togglePromotionalMediaFeatured(
          id,
          isFeatured
        );

      // Update in media list
      const currentMedia = get().promotionalMedia;
      const updatedMedia = currentMedia.map((media) =>
        media.id === id ? { ...media, is_featured: isFeatured } : media
      );

      set({ promotionalMedia: updatedMedia });

      toast.success(
        isFeatured ? "Marked as featured" : "Removed from featured"
      );
      return response;
    } catch (error) {
      toast.error(error.message || "Failed to update featured status");
      throw error;
    }
  },

  /**
   * Update display order
   */
  updateDisplayOrder: async (id, displayOrder) => {
    try {
      const response = await promotionalMediaService.updateDisplayOrder(
        id,
        displayOrder
      );

      // Update in media list
      const currentMedia = get().promotionalMedia;
      const updatedMedia = currentMedia.map((media) =>
        media.id === id ? { ...media, display_order: displayOrder } : media
      );

      set({ promotionalMedia: updatedMedia });

      toast.success("Display order updated");
      return response;
    } catch (error) {
      toast.error(error.message || "Failed to update display order");
      throw error;
    }
  },

  /**
   * Track video view
   */
  trackView: async (id) => {
    try {
      await promotionalMediaService.trackVideoView(id);

      // Update view count in local state
      const currentMedia = get().promotionalMedia;
      const updatedMedia = currentMedia.map((media) =>
        media.id === id
          ? { ...media, view_count: (media.view_count || 0) + 1 }
          : media
      );

      set({ promotionalMedia: updatedMedia });
    } catch (error) {
      console.error("Failed to track view:", error);
    }
  },

  /**
   * Track video click
   */
  trackClick: async (id) => {
    try {
      await promotionalMediaService.trackVideoClick(id);

      // Update click count in local state
      const currentMedia = get().promotionalMedia;
      const updatedMedia = currentMedia.map((media) =>
        media.id === id
          ? { ...media, click_count: (media.click_count || 0) + 1 }
          : media
      );

      set({ promotionalMedia: updatedMedia });
    } catch (error) {
      console.error("Failed to track click:", error);
    }
  },

  /**
   * Track conversion
   */
  trackConversion: async (id) => {
    try {
      await promotionalMediaService.trackVideoConversion(id);

      // Update conversion count in local state
      const currentMedia = get().promotionalMedia;
      const updatedMedia = currentMedia.map((media) =>
        media.id === id
          ? { ...media, conversion_count: (media.conversion_count || 0) + 1 }
          : media
      );

      set({ promotionalMedia: updatedMedia });
    } catch (error) {
      console.error("Failed to track conversion:", error);
    }
  },

  /**
   * Set selected media
   */
  setSelectedMedia: (media) => {
    set({ selectedMedia: media });
  },

  /**
   * Clear selected media
   */
  clearSelectedMedia: () => {
    set({ selectedMedia: null });
  },

  /**
   * Reset store
   */
  reset: () => {
    set({
      promotionalMedia: [],
      loading: false,
      error: null,
      selectedMedia: null,
    });
  },
}));

export default usePromotionalMediaStore;
