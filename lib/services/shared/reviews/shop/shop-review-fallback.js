/**
 * Fallback Shop Review Service
 * Uses fetch API instead of Supabase client to avoid client-side connection issues
 */

/**
 * Get shop review statistics using fetch API
 * @param {string} shopId - Shop ID
 * @returns {Promise<{success: boolean, data: Object|null, error: string|null}>}
 */
export async function getShopReviewStatsFallback(shopId) {
  console.log("[ShopReviewFallback] getShopReviewStats called with:", shopId);
  
  if (!shopId) {
    return { success: false, data: null, error: "Shop ID is required" };
  }

  try {
    // Use Next.js API route as a proxy to avoid client-side Supabase issues
    const response = await fetch(`/api/shop-reviews/stats?shopId=${encodeURIComponent(shopId)}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[ShopReviewFallback] API response not ok:", response.status, errorText);
      return { 
        success: false, 
        data: null, 
        error: `API error: ${response.status} ${errorText}` 
      };
    }

    const result = await response.json();
    console.log("[ShopReviewFallback] API response:", result);

    return result;
  } catch (error) {
    console.error("[ShopReviewFallback] Fetch error:", error);
    return { 
      success: false, 
      data: null, 
      error: `Network error: ${error.message}` 
    };
  }
}

/**
 * Get shop reviews using fetch API
 * @param {string} shopId - Shop ID
 * @param {Object} options - Query options
 * @returns {Promise<{success: boolean, data: Object|null, error: string|null}>}
 */
export async function getShopReviewsFallback(shopId, options = {}) {
  console.log("[ShopReviewFallback] getShopReviews called with:", shopId, options);
  
  if (!shopId) {
    return { success: false, data: null, error: "Shop ID is required" };
  }

  try {
    const queryParams = new URLSearchParams({
      shopId,
      ...options
    });

    const response = await fetch(`/api/shop-reviews?${queryParams}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[ShopReviewFallback] API response not ok:", response.status, errorText);
      return { 
        success: false, 
        data: null, 
        error: `API error: ${response.status} ${errorText}` 
      };
    }

    const result = await response.json();
    console.log("[ShopReviewFallback] API response:", result);

    return result;
  } catch (error) {
    console.error("[ShopReviewFallback] Fetch error:", error);
    return { 
      success: false, 
      data: null, 
      error: `Network error: ${error.message}` 
    };
  }
}

export default {
  getShopReviewStats: getShopReviewStatsFallback,
  getShopReviews: getShopReviewsFallback
};
