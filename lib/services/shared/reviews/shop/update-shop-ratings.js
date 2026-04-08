import { supabase } from "@/lib/supabase";

/**
 * Service to update shop ratings based on approved reviews
 * This should be called whenever a review is approved, updated, or deleted
 */

/**
 * Update shop average rating and total reviews count
 * @param {string} shopId - Shop ID to update
 * @returns {Promise<{success: boolean, data: Object|null, error: string|null}>}
 */
export async function updateShopRatings(shopId) {
  console.log("[UpdateShopRatings] Updating ratings for shop:", shopId);
  try {
    if (!shopId) {
      return { success: false, data: null, error: "Shop ID is required" };
    }

    // Get all approved reviews for the shop
    const { data: reviews, error: reviewsError } = await supabase
      .from("shop_reviews")
      .select("rating")
      .eq("shop_id", shopId)
      .eq("review_status", "approved");

    if (reviewsError) {
      console.error("[UpdateShopRatings] Error fetching reviews:", reviewsError);
      return { success: false, data: null, error: reviewsError.message };
    }

    const totalReviews = reviews.length;
    const averageRating = totalReviews > 0
      ? parseFloat((reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews).toFixed(1))
      : 0;

    console.log("[UpdateShopRatings] Calculated stats:", {
      shopId,
      totalReviews,
      averageRating
    });

    // Update shop with new ratings
    const { data: updatedShop, error: updateError } = await supabase
      .from("shops")
      .update({
        average_rating: averageRating,
        total_reviews: totalReviews,
        updated_at: new Date().toISOString()
      })
      .eq("id", shopId)
      .select("id, shop_name, average_rating, total_reviews")
      .single();

    if (updateError) {
      console.error("[UpdateShopRatings] Error updating shop:", updateError);
      return { success: false, data: null, error: updateError.message };
    }

    console.log("[UpdateShopRatings] Successfully updated shop ratings:", updatedShop);
    return { 
      success: true, 
      data: {
        shop: updatedShop,
        stats: { totalReviews, averageRating }
      }, 
      error: null 
    };
  } catch (error) {
    console.error("[UpdateShopRatings] Unexpected error:", error);
    return { 
      success: false, 
      data: null, 
      error: "Failed to update shop ratings" 
    };
  }
}

/**
 * Update ratings for multiple shops at once
 * @param {string[]} shopIds - Array of shop IDs to update
 * @returns {Promise<{success: boolean, data: Object|null, error: string|null}>}
 */
export async function updateMultipleShopRatings(shopIds) {
  console.log("[UpdateShopRatings] Updating ratings for multiple shops:", shopIds);
  try {
    if (!shopIds || !Array.isArray(shopIds) || shopIds.length === 0) {
      return { success: false, data: null, error: "Shop IDs array is required" };
    }

    const results = [];
    const errors = [];

    // Update each shop's ratings
    for (const shopId of shopIds) {
      const result = await updateShopRatings(shopId);
      if (result.success) {
        results.push(result.data);
      } else {
        errors.push({ shopId, error: result.error });
      }
    }

    console.log("[UpdateShopRatings] Batch update completed:", {
      successful: results.length,
      failed: errors.length
    });

    return {
      success: true,
      data: {
        successful: results,
        failed: errors,
        total: shopIds.length
      },
      error: errors.length > 0 ? `${errors.length} updates failed` : null
    };
  } catch (error) {
    console.error("[UpdateShopRatings] Unexpected error in batch update:", error);
    return { 
      success: false, 
      data: null, 
      error: "Failed to update shop ratings" 
    };
  }
}

/**
 * Get shops that need rating updates (shops with outdated ratings)
 * @param {number} limit - Limit number of shops to check
 * @returns {Promise<{success: boolean, data: Array|null, error: string|null}>}
 */
export async function getShopsNeedingRatingUpdate(limit = 50) {
  console.log("[UpdateShopRatings] Finding shops that need rating updates");
  try {
    // Get shops where the ratings might be outdated
    // This is a simplified approach - in production you might want more sophisticated logic
    const { data: shops, error: shopsError } = await supabase
      .from("shops")
      .select("id, shop_name, average_rating, total_reviews, updated_at")
      .eq("is_active", true)
      .order("updated_at", { ascending: true })
      .limit(limit);

    if (shopsError) {
      console.error("[UpdateShopRatings] Error fetching shops:", shopsError);
      return { success: false, data: null, error: shopsError.message };
    }

    console.log("[UpdateShopRatings] Found shops for update check:", shops.length);
    return { success: true, data: shops, error: null };
  } catch (error) {
    console.error("[UpdateShopRatings] Unexpected error:", error);
    return { 
      success: false, 
      data: null, 
      error: "Failed to fetch shops for rating update" 
    };
  }
}

/**
 * Recalculate and update all shop ratings
 * WARNING: This is a heavy operation and should be used carefully
 * @param {number} batchSize - Number of shops to process at once
 * @returns {Promise<{success: boolean, data: Object|null, error: string|null}>}
 */
export async function recalculateAllShopRatings(batchSize = 10) {
  console.log("[UpdateShopRatings] Starting recalculation of all shop ratings");
  try {
    // Get all active shops
    const { data: shops, error: shopsError } = await supabase
      .from("shops")
      .select("id")
      .eq("is_active", true);

    if (shopsError) {
      console.error("[UpdateShopRatings] Error fetching all shops:", shopsError);
      return { success: false, data: null, error: shopsError.message };
    }

    const shopIds = shops.map(shop => shop.id);
    const totalShops = shopIds.length;
    let processed = 0;
    let successful = 0;
    let failed = 0;

    console.log("[UpdateShopRatings] Processing", totalShops, "shops in batches of", batchSize);

    // Process shops in batches
    for (let i = 0; i < shopIds.length; i += batchSize) {
      const batch = shopIds.slice(i, i + batchSize);
      console.log(`[UpdateShopRatings] Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(totalShops / batchSize)}`);
      
      const batchResult = await updateMultipleShopRatings(batch);
      
      if (batchResult.success) {
        successful += batchResult.data.successful.length;
        failed += batchResult.data.failed.length;
      } else {
        failed += batch.length;
      }
      
      processed += batch.length;
      
      // Small delay between batches to avoid overwhelming the database
      if (i + batchSize < shopIds.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    console.log("[UpdateShopRatings] Recalculation completed:", {
      total: totalShops,
      processed,
      successful,
      failed
    });

    return {
      success: true,
      data: {
        total: totalShops,
        processed,
        successful,
        failed
      },
      error: failed > 0 ? `${failed} shops failed to update` : null
    };
  } catch (error) {
    console.error("[UpdateShopRatings] Unexpected error in recalculation:", error);
    return { 
      success: false, 
      data: null, 
      error: "Failed to recalculate shop ratings" 
    };
  }
}

export default {
  updateShopRatings,
  updateMultipleShopRatings,
  getShopsNeedingRatingUpdate,
  recalculateAllShopRatings
};
