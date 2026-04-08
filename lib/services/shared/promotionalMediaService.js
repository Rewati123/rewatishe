/**
 * Promotional Media Service
 * Handles all CRUD operations for promotional videos using Supabase
 */

import { supabase } from "@/lib/supabase";

/**
 * Get all promotional media for a shop
 * @param {string} shopId - Shop ID
 * @param {Object} filters - Optional filters (type, active, featured)
 * @returns {Promise<Object>} Response with promotional media array
 */
export async function getShopPromotionalMedia(shopId, filters = {}) {
  try {
    let query = supabase
      .from("promotional_media")
      .select("*")
      .eq("shop_id", shopId)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    // Apply optional filters
    if (filters.type) {
      query = query.eq("media_type", filters.type);
    }
    if (filters.active !== undefined) {
      query = query.eq("is_active", filters.active);
    }
    if (filters.featured !== undefined) {
      query = query.eq("is_featured", filters.featured);
    }

    const { data, error } = await query;

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error("Error fetching promotional media:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get all promotional media for a specific product
 * @param {string} listingId - Product/Listing ID
 * @returns {Promise<Object>} Response with promotional media array
 */
export async function getProductPromotionalMedia(listingId) {
  try {
    const { data, error } = await supabase
      .from("promotional_media")
      .select("*")
      .eq("listing_id", listingId)
      .eq("media_type", "product_video")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error("Error fetching product promotional media:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get a single promotional media by ID
 * @param {string} id - Promotional media ID
 * @returns {Promise<Object>} Response with promotional media details
 */
export async function getPromotionalMediaById(id) {
  try {
    const { data, error } = await supabase
      .from("promotional_media")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error("Error fetching promotional media:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Upload a shop promotional video
 * @param {Object} data - Video upload data
 * @param {File} data.file - Video file (if uploading file)
 * @param {string} data.url - Video URL (if providing URL)
 * @param {string} data.shopId - Shop ID
 * @param {string} data.title - Video title
 * @param {string} data.description - Video description
 * @param {File} data.thumbnail - Thumbnail image file
 * @param {string} data.userId - User ID who is uploading
 * @returns {Promise<Object>} Response with created promotional media
 */
export async function uploadShopVideo(data) {
  try {
    let videoUrl = data.url;
    let thumbnailUrl = null;

    // Upload video file to Supabase Storage if file is provided
    if (data.file) {
      const videoFileName = `${data.shopId}/${Date.now()}_${data.file.name}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("promotional-videos")
        .upload(videoFileName, data.file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("promotional-videos")
        .getPublicUrl(videoFileName);

      videoUrl = urlData.publicUrl;
    }

    // Upload thumbnail if provided
    if (data.thumbnail) {
      const thumbnailFileName = `${data.shopId}/thumbnails/${Date.now()}_${
        data.thumbnail.name
      }`;
      const { data: thumbUploadData, error: thumbUploadError } =
        await supabase.storage
          .from("promotional-videos")
          .upload(thumbnailFileName, data.thumbnail, {
            cacheControl: "3600",
            upsert: false,
          });

      if (thumbUploadError) throw thumbUploadError;

      const { data: thumbUrlData } = supabase.storage
        .from("promotional-videos")
        .getPublicUrl(thumbnailFileName);

      thumbnailUrl = thumbUrlData.publicUrl;
    }

    if (!videoUrl) {
      throw new Error("Either video file or URL is required");
    }

    // Insert promotional media record
    const { data: mediaData, error: insertError } = await supabase
      .from("promotional_media")
      .insert({
        shop_id: data.shopId,
        media_type: "shop_video",
        video_url: videoUrl,
        video_source: data.file ? "file" : "url",
        thumbnail_url: thumbnailUrl,
        video_title: data.title || null,
        video_description: data.description || null,
        duration_seconds: data.duration_seconds || null,
        file_size_mb: data.file_size_mb || null,
        video_format: data.video_format || null,
        resolution: data.resolution || null,
        uploaded_by: data.userId || null,
        is_active: true,
        display_order: 0,
      })
      .select()
      .single();

    if (insertError) throw insertError;
    return { success: true, data: mediaData };
  } catch (error) {
    console.error("Error uploading shop video:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Upload a product promotional video
 * @param {Object} data - Video upload data
 * @param {File} data.file - Video file (if uploading file)
 * @param {string} data.url - Video URL (if providing URL)
 * @param {string} data.shopId - Shop ID
 * @param {string} data.listingId - Product/Listing ID
 * @param {string} data.title - Video title
 * @param {string} data.description - Video description
 * @param {File} data.thumbnail - Thumbnail image file
 * @param {string} data.userId - User ID who is uploading
 * @returns {Promise<Object>} Response with created promotional media
 */
export async function uploadProductVideo(data) {
  try {
    let videoUrl = data.url;
    let thumbnailUrl = null;

    // Upload video file to Supabase Storage if file is provided
    if (data.file) {
      const videoFileName = `${data.shopId}/products/${
        data.listingId
      }/${Date.now()}_${data.file.name}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("promotional-videos")
        .upload(videoFileName, data.file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("promotional-videos")
        .getPublicUrl(videoFileName);

      videoUrl = urlData.publicUrl;
    }

    // Upload thumbnail if provided
    if (data.thumbnail) {
      const thumbnailFileName = `${data.shopId}/products/${
        data.listingId
      }/thumbnails/${Date.now()}_${data.thumbnail.name}`;
      const { data: thumbUploadData, error: thumbUploadError } =
        await supabase.storage
          .from("promotional-videos")
          .upload(thumbnailFileName, data.thumbnail, {
            cacheControl: "3600",
            upsert: false,
          });

      if (thumbUploadError) throw thumbUploadError;

      const { data: thumbUrlData } = supabase.storage
        .from("promotional-videos")
        .getPublicUrl(thumbnailFileName);

      thumbnailUrl = thumbUrlData.publicUrl;
    }

    if (!videoUrl) {
      throw new Error("Either video file or URL is required");
    }

    // Insert promotional media record
    const { data: mediaData, error: insertError } = await supabase
      .from("promotional_media")
      .insert({
        shop_id: data.shopId,
        listing_id: data.listingId,
        media_type: "product_video",
        video_url: videoUrl,
        video_source: data.file ? "file" : "url",
        thumbnail_url: thumbnailUrl,
        video_title: data.title || null,
        video_description: data.description || null,
        duration_seconds: data.duration_seconds || null,
        file_size_mb: data.file_size_mb || null,
        video_format: data.video_format || null,
        resolution: data.resolution || null,
        uploaded_by: data.userId || null,
        is_active: true,
        display_order: 0,
      })
      .select()
      .single();

    if (insertError) throw insertError;
    return { success: true, data: mediaData };
  } catch (error) {
    console.error("Error uploading product video:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Update promotional media details
 * @param {string} id - Promotional media ID
 * @param {Object} updates - Fields to update
 * @returns {Promise<Object>} Response with updated promotional media
 */
export async function updatePromotionalMedia(id, updates) {
  try {
    const { data, error } = await supabase
      .from("promotional_media")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error("Error updating promotional media:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Delete promotional media
 * @param {string} id - Promotional media ID
 * @returns {Promise<Object>} Response
 */
export async function deletePromotionalMedia(id) {
  try {
    // Get the media record first to delete associated files
    const { data: mediaData, error: fetchError } = await supabase
      .from("promotional_media")
      .select("video_url, thumbnail_url")
      .eq("id", id)
      .single();

    if (fetchError) throw fetchError;

    // Extract file paths from URLs and delete from storage
    if (
      mediaData.video_url &&
      mediaData.video_url.includes("promotional-videos")
    ) {
      const videoPath = mediaData.video_url.split("promotional-videos/").pop();
      await supabase.storage.from("promotional-videos").remove([videoPath]);
    }

    if (
      mediaData.thumbnail_url &&
      mediaData.thumbnail_url.includes("promotional-videos")
    ) {
      const thumbnailPath = mediaData.thumbnail_url
        .split("promotional-videos/")
        .pop();
      await supabase.storage.from("promotional-videos").remove([thumbnailPath]);
    }

    // Delete the database record
    const { error: deleteError } = await supabase
      .from("promotional_media")
      .delete()
      .eq("id", id);

    if (deleteError) throw deleteError;
    return { success: true };
  } catch (error) {
    console.error("Error deleting promotional media:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Toggle promotional media active status
 * @param {string} id - Promotional media ID
 * @param {boolean} isActive - New active status
 * @returns {Promise<Object>} Response
 */
export async function togglePromotionalMediaStatus(id, isActive) {
  try {
    return await updatePromotionalMedia(id, { is_active: isActive });
  } catch (error) {
    console.error("Error toggling promotional media status:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Toggle promotional media featured status
 * @param {string} id - Promotional media ID
 * @param {boolean} isFeatured - New featured status
 * @returns {Promise<Object>} Response
 */
export async function togglePromotionalMediaFeatured(id, isFeatured) {
  try {
    return await updatePromotionalMedia(id, { is_featured: isFeatured });
  } catch (error) {
    console.error("Error toggling promotional media featured status:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Update display order for promotional media
 * @param {string} id - Promotional media ID
 * @param {number} displayOrder - New display order
 * @returns {Promise<Object>} Response
 */
export async function updateDisplayOrder(id, displayOrder) {
  try {
    return await updatePromotionalMedia(id, { display_order: displayOrder });
  } catch (error) {
    console.error("Error updating display order:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Track video view
 * @param {string} id - Promotional media ID
 * @returns {Promise<Object>} Response
 */
export async function trackVideoView(id) {
  try {
    const { data, error } = await supabase.rpc("increment_video_view", {
      media_id: id,
    });

    if (error) {
      // Fallback to manual increment if RPC doesn't exist
      const { data: currentData, error: fetchError } = await supabase
        .from("promotional_media")
        .select("view_count")
        .eq("id", id)
        .single();

      if (fetchError) throw fetchError;

      return await updatePromotionalMedia(id, {
        view_count: (currentData.view_count || 0) + 1,
      });
    }

    return { success: true, data };
  } catch (error) {
    console.error("Error tracking video view:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Track video click
 * @param {string} id - Promotional media ID
 * @returns {Promise<Object>} Response
 */
export async function trackVideoClick(id) {
  try {
    const { data, error } = await supabase.rpc("increment_video_click", {
      media_id: id,
    });

    if (error) {
      // Fallback to manual increment if RPC doesn't exist
      const { data: currentData, error: fetchError } = await supabase
        .from("promotional_media")
        .select("click_count")
        .eq("id", id)
        .single();

      if (fetchError) throw fetchError;

      return await updatePromotionalMedia(id, {
        click_count: (currentData.click_count || 0) + 1,
      });
    }

    return { success: true, data };
  } catch (error) {
    console.error("Error tracking video click:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Track conversion from video
 * @param {string} id - Promotional media ID
 * @returns {Promise<Object>} Response
 */
export async function trackVideoConversion(id) {
  try {
    const { data, error } = await supabase.rpc("increment_video_conversion", {
      media_id: id,
    });

    if (error) {
      // Fallback to manual increment if RPC doesn't exist
      const { data: currentData, error: fetchError } = await supabase
        .from("promotional_media")
        .select("conversion_count")
        .eq("id", id)
        .single();

      if (fetchError) throw fetchError;

      return await updatePromotionalMedia(id, {
        conversion_count: (currentData.conversion_count || 0) + 1,
      });
    }

    return { success: true, data };
  } catch (error) {
    console.error("Error tracking video conversion:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get analytics for promotional media
 * @param {string} id - Promotional media ID
 * @returns {Promise<Object>} Response with analytics data
 */
export async function getPromotionalMediaAnalytics(id) {
  try {
    const { data, error } = await supabase
      .from("promotional_media")
      .select(
        "view_count, click_count, conversion_count, created_at, video_title"
      )
      .eq("id", id)
      .single();

    if (error) throw error;

    // Calculate engagement metrics
    const analytics = {
      ...data,
      click_through_rate:
        data.view_count > 0
          ? ((data.click_count / data.view_count) * 100).toFixed(2)
          : 0,
      conversion_rate:
        data.click_count > 0
          ? ((data.conversion_count / data.click_count) * 100).toFixed(2)
          : 0,
    };

    return { success: true, data: analytics };
  } catch (error) {
    console.error("Error fetching promotional media analytics:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Batch update display orders
 * @param {Array} updates - Array of {id, display_order} objects
 * @returns {Promise<Object>} Response
 */
export async function batchUpdateDisplayOrders(updates) {
  try {
    const promises = updates.map(({ id, display_order }) =>
      supabase.from("promotional_media").update({ display_order }).eq("id", id)
    );

    await Promise.all(promises);
    return { success: true };
  } catch (error) {
    console.error("Error batch updating display orders:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get featured promotional media for homepage
 * @param {number} limit - Maximum number of featured items
 * @returns {Promise<Object>} Response with featured promotional media
 */
export async function getFeaturedPromotionalMedia(limit = 10) {
  try {
    const { data, error } = await supabase
      .from("promotional_media")
      .select("*, shops(shop_name, logo_url)")
      .eq("is_active", true)
      .eq("is_featured", true)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error("Error fetching featured promotional media:", error);
    return { success: false, error: error.message };
  }
}
