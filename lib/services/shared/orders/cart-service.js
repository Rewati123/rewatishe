import { supabase } from "@/lib/supabase";

/**
 * Cart Service - Handles all cart operations including items, discounts, and user sessions
 */
class CartService {
  // ===================================
  // CART MANAGEMENT
  // ===================================

  /**
   * Get or create cart for user/session
   * @param {string|null} userId - Authenticated user ID
   * @param {string|null} sessionId - Guest session ID
   * @returns {Promise<{data: Object|null, error: string|null}>}
   */
  static async getOrCreateCart(userId = null, sessionId = null) {
    try {
      console.log("🛒 Cart Service: getOrCreateCart called", {
        userId,
        sessionId,
      });

      // ✅ FIX: Only pass one identifier to the database function
      const params = {};

      if (userId) {
        // Authenticated user - only pass user_id
        params.p_user_id = userId;
        console.log("🛒 Cart Service: Using user_id only");
      } else if (sessionId) {
        // Guest user - only pass session_id
        params.p_session_id = sessionId;
        console.log("🛒 Cart Service: Using session_id only");
      } else {
        return {
          data: null,
          error: "Either user_id or session_id must be provided",
        };
      }

      console.log("🛒 Cart Service: Final params to DB function:", params);

      const { data, error } = await supabase.rpc("get_or_create_cart", params);

      if (error) {
        console.error("🛒 Cart Service: Database error:", error);
        return { data: null, error: error.message };
      }

      console.log("🛒 Cart Service: Cart created/fetched successfully", {
        cartId: data?.id,
        userId: data?.user_id,
        sessionId: data?.session_id,
      });

      return { data, error: null };
    } catch (err) {
      console.error("🛒 Cart Service: Exception:", err);
      return { data: null, error: "Failed to get or create cart" };
    }
  }
  /**
   * Get user's active cart with all items and discounts
   * @param {string} userId - User ID
   * @returns {Promise<{data: Object|null, error: string|null}>}
   */
  static async getActiveCart(userId) {
    try {
      const { data, error } = await supabase
        .from("carts")
        .select(
          `
          *,
          cart_items(
            *,
            shops:shop_id(id, shop_name, shop_currency, logo_url)
          ),
          cart_discounts(*)
        `
        )
        .eq("user_id", userId)
        .eq("status", "active")
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          // No cart found, create one
          return await this.getOrCreateCart(userId, null);
        }
        return { data: null, error: error.message };
      }

      // Enrich cart items with currency from shop
      if (data?.cart_items) {
        data.cart_items = data.cart_items.map((item) => ({
          ...item,
          currency: item.shops?.shop_currency || "INR",
        }));
      }

      return { data, error: null };
    } catch (err) {
      console.error("Get active cart error:", err);
      return { data: null, error: "Failed to fetch active cart" };
    }
  }

  /**
   * Get guest cart by session ID
   * @param {string} sessionId - Guest session ID
   * @returns {Promise<{data: Object|null, error: string|null}>}
   */
  static async getGuestCart(sessionId) {
    try {
      const { data, error } = await supabase
        .from("carts")
        .select(
          `
          *,
          cart_items(
            *,
            shops:shop_id(id, shop_name, shop_currency, logo_url)
          ),
          cart_discounts(*)
        `
        )
        .eq("session_id", sessionId)
        .eq("status", "active")
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          // No cart found, create one
          return await this.getOrCreateCart(null, sessionId);
        }
        return { data: null, error: error.message };
      }

      // Enrich cart items with currency from shop
      if (data?.cart_items) {
        data.cart_items = data.cart_items.map((item) => ({
          ...item,
          currency: item.shops?.shop_currency || "INR",
        }));
      }

      return { data, error: null };
    } catch (err) {
      console.error("Get guest cart error:", err);
      return { data: null, error: "Failed to fetch guest cart" };
    }
  }

  /**
   * Merge guest cart into user cart after login/signup
   * @param {string} sessionId - Guest session ID
   * @param {string} userId - User ID to merge into
   * @returns {Promise<{data: Object|null, error: string|null}>}
   */
  static async mergeGuestCart(sessionId, userId) {
    try {
      console.log("🛒 Cart Service: mergeGuestCart called", {
        sessionId,
        userId,
      });

      const { data, error } = await supabase.rpc("merge_carts", {
        p_session_id: sessionId,
        p_user_id: userId,
      });

      if (error) {
        console.error("🛒 Cart Service: Cart merge error:", error);
        return { data: null, error: error.message };
      }

      console.log("🛒 Cart Service: merge_carts RPC result:", data);

      // After merge, fetch the complete user cart with all items
      if (data?.id || userId) {
        console.log("🛒 Cart Service: Fetching complete merged cart...");
        const mergedCartResult = await this.getActiveCart(userId);

        if (mergedCartResult.data) {
          console.log("🛒 Cart Service: mergeGuestCart complete success", {
            cartId: mergedCartResult.data.id,
            itemsCount: mergedCartResult.data.cart_items?.length || 0,
            totalAmount: mergedCartResult.data.total_amount,
          });
          return { data: mergedCartResult.data, error: null };
        }
      }

      return { data, error: null };
    } catch (err) {
      console.error("🛒 Cart Service: Cart merge service error:", err);
      return { data: null, error: "Failed to merge carts" };
    }
  }

  // ===================================
  // CART ITEMS MANAGEMENT
  // ===================================

  /**
   * Add item to cart with optional variant selection
   * @param {string} cartId - Cart ID
   * @param {string} listingId - Product listing ID
   * @param {string|null} variantId - Product variant ID (optional)
   * @param {number} quantity - Quantity to add
   * @returns {Promise<{data: Object|null, error: string|null}>}
   */
  static async addToCart(cartId, listingId, variantId = null, quantity = 1) {
    try {
      // Validate quantity
      if (quantity <= 0) {
        return { data: null, error: "Quantity must be greater than 0" };
      }

      const { data, error } = await supabase.rpc("add_to_cart", {
        p_cart_id: cartId,
        p_listing_id: listingId,
        p_variant_id: variantId,
        p_quantity: quantity,
      });

      if (error) {
        console.error("Add to cart error:", error);
        return { data: null, error: error.message };
      }

      return { data, error: null };
    } catch (err) {
      console.error("Add to cart service error:", err);
      return { data: null, error: "Failed to add item to cart" };
    }
  }

  /**
   * Update cart item quantity
   * @param {string} cartItemId - Cart item ID
   * @param {number} quantity - New quantity
   * @returns {Promise<{data: Object|null, error: string|null}>}
   */
  static async updateCartItemQuantity(cartItemId, quantity) {
    try {
      if (quantity <= 0) {
        // If quantity is 0 or less, remove the item
        return await this.removeCartItem(cartItemId);
      }

      const { data, error } = await supabase
        .from("cart_items")
        .update({
          quantity,
          updated_at: new Date().toISOString(),
        })
        .eq("id", cartItemId)
        .select()
        .single();

      if (error) {
        console.error("Update cart item error:", error);
        return { data: null, error: error.message };
      }

      // Update cart totals
      if (data?.cart_id) {
        await this.updateCartTotals(data.cart_id);
      }

      return { data, error: null };
    } catch (err) {
      console.error("Update cart item service error:", err);
      return { data: null, error: "Failed to update cart item quantity" };
    }
  }

  /**
   * Remove item from cart
   * @param {string} cartItemId - Cart item ID to remove
   * @returns {Promise<{data: Object|null, error: string|null}>}
   */
  static async removeCartItem(cartItemId) {
    try {
      // Get cart ID before deletion for updating totals
      const { data: itemData } = await supabase
        .from("cart_items")
        .select("cart_id")
        .eq("id", cartItemId)
        .single();

      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("id", cartItemId);

      if (error) {
        console.error("Remove cart item error:", error);
        return { data: null, error: error.message };
      }

      // Update cart totals if cart exists
      if (itemData?.cart_id) {
        await this.updateCartTotals(itemData.cart_id);
      }

      return { data: { success: true }, error: null };
    } catch (err) {
      console.error("Remove cart item service error:", err);
      return { data: null, error: "Failed to remove item from cart" };
    }
  }

  /**
   * Clear all items from cart
   * @param {string} cartId - Cart ID to clear
   * @returns {Promise<{data: Object|null, error: string|null}>}
   */
  static async clearCart(cartId) {
    try {
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("cart_id", cartId);

      if (error) {
        console.error("Clear cart error:", error);
        return { data: null, error: error.message };
      }

      // Update cart totals
      await this.updateCartTotals(cartId);

      return { data: { success: true }, error: null };
    } catch (err) {
      console.error("Clear cart service error:", err);
      return { data: null, error: "Failed to clear cart" };
    }
  }

  // ===================================
  // DISCOUNT MANAGEMENT
  // ===================================

  /**
   * Apply discount to cart (frontend calculates eligibility and amount)
   * @param {string} cartId - Cart ID
   * @param {string} discountProfileId - Discount profile ID
   * @param {number|null} discountAmount - Pre-calculated discount amount
   * @returns {Promise<{data: Object|null, error: string|null}>}
   */
  static async applyDiscount(cartId, discountProfileId, discountAmount = null) {
    try {
      const { data, error } = await supabase.rpc("apply_discount_to_cart", {
        p_cart_id: cartId,
        p_discount_profile_id: discountProfileId,
        p_discount_amount: discountAmount,
      });

      if (error) {
        console.error("Apply discount error:", error);
        return { data: null, error: error.message };
      }

      return { data, error: null };
    } catch (err) {
      console.error("Apply discount service error:", err);
      return { data: null, error: "Failed to apply discount" };
    }
  }

  /**
   * Remove discount from cart
   * @param {string} cartId - Cart ID
   * @returns {Promise<{data: Object|null, error: string|null}>}
   */
  static async removeDiscount(cartId) {
    try {
      const { data, error } = await supabase.rpc("remove_discount_from_cart", {
        p_cart_id: cartId,
      });

      if (error) {
        console.error("Remove discount error:", error);
        return { data: null, error: error.message };
      }

      return { data, error: null };
    } catch (err) {
      console.error("Remove discount service error:", err);
      return { data: null, error: "Failed to remove discount" };
    }
  }

  /**
   * Get available discounts for cart items
   * @param {Array} listingIds - Array of listing IDs in cart
   * @param {string} shopId - Shop ID to filter discounts
   * @returns {Promise<{data: Array|null, error: string|null}>}
   */
  static async getAvailableDiscounts(listingIds = [], shopId = null) {
    try {
      let query = supabase
        .from("discount_profiles")
        .select("*")
        .eq("is_active", true)
        .lte("valid_from", new Date().toISOString())
        .or(`valid_until.is.null,valid_until.gt.${new Date().toISOString()}`);

      // Filter by shop if provided
      if (shopId) {
        query = query.or(`shop_id.eq.${shopId},shop_id.is.null`);
      }

      // Filter by eligible listings if provided
      if (listingIds.length > 0) {
        query = query.overlaps("eligible_listings", listingIds);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Get discounts error:", error);
        return { data: null, error: error.message };
      }

      return { data: data || [], error: null };
    } catch (err) {
      console.error("Get discounts service error:", err);
      return { data: null, error: "Failed to fetch available discounts" };
    }
  }

  // ===================================
  // CART OPERATIONS & UTILITIES
  // ===================================

  /**
   * Update cart totals (internal use - called after cart modifications)
   * @param {string} cartId - Cart ID
   * @returns {Promise<{data: Object|null, error: string|null}>}
   */
  static async updateCartTotals(cartId) {
    try {
      const { data, error } = await supabase.rpc("update_cart_totals", {
        p_cart_id: cartId,
      });

      if (error) {
        console.error("Update cart totals error:", error);
        return { data: null, error: error.message };
      }

      return { data, error: null };
    } catch (err) {
      console.error("Update cart totals service error:", err);
      return { data: null, error: "Failed to update cart totals" };
    }
  }

  /**
   * Get cart summary for quick display (items count, total amount)
   * @param {string} cartId - Cart ID
   * @returns {Promise<{data: {itemCount: number, totalAmount: number}|null, error: string|null}>}
   */
  static async getCartSummary(cartId) {
    try {
      const { data: cartData, error: cartError } = await supabase
        .from("carts")
        .select("total_amount")
        .eq("id", cartId)
        .single();

      if (cartError) {
        return { data: null, error: cartError.message };
      }

      const { data: itemsData, error: itemsError } = await supabase
        .from("cart_items")
        .select("id, quantity")
        .eq("cart_id", cartId);

      if (itemsError) {
        return { data: null, error: itemsError.message };
      }

      const itemCount = itemsData.reduce((sum, item) => sum + item.quantity, 0);

      return {
        data: {
          itemCount,
          totalAmount: cartData.total_amount,
        },
        error: null,
      };
    } catch (err) {
      console.error("Get cart summary service error:", err);
      return { data: null, error: "Failed to get cart summary" };
    }
  }

  /**
   * Validate cart before checkout (check stock, availability, etc.)
   * @param {string} cartId - Cart ID
   * @returns {Promise<{data: {isValid: boolean, issues: Array}|null, error: string|null}>}
   */
  static async validateCartForCheckout(cartId) {
    try {
      const { data: cartItems, error } = await supabase
        .from("cart_items")
        .select(
          `
          id,
          listing_id,
          variant_id,
          quantity,
          title,
          listings!inner(
            stock,
            is_active,
            listing_status,
            shops!inner(
              verified,
              is_active
            )
          )
        `
        )
        .eq("cart_id", cartId);

      if (error) {
        return { data: null, error: error.message };
      }

      const issues = [];
      let isValid = true;

      for (const item of cartItems) {
        const listing = item.listings;

        // Check stock availability
        if (item.quantity > listing.stock) {
          issues.push({
            type: "out_of_stock",
            itemId: item.id,
            title: item.title,
            requested: item.quantity,
            available: listing.stock,
          });
          isValid = false;
        }

        // Check listing active status
        if (!listing.is_active || listing.listing_status !== "active") {
          issues.push({
            type: "listing_unavailable",
            itemId: item.id,
            title: item.title,
          });
          isValid = false;
        }

        // Check shop status
        if (!listing.shops.verified || !listing.shops.is_active) {
          issues.push({
            type: "shop_unavailable",
            itemId: item.id,
            title: item.title,
            shopStatus: {
              verified: listing.shops.verified,
              active: listing.shops.is_active,
            },
          });
          isValid = false;
        }
      }

      return {
        data: {
          isValid,
          issues,
          totalItems: cartItems.length,
        },
        error: null,
      };
    } catch (err) {
      console.error("Cart validation service error:", err);
      return { data: null, error: "Failed to validate cart" };
    }
  }

  // ===================================
  // BULK OPERATIONS
  // ===================================

  /**
   * Add multiple items to cart in single operation
   * @param {string} cartId - Cart ID
   * @param {Array} items - Array of items {listingId, variantId, quantity}
   * @returns {Promise<{data: Array|null, error: string|null}>}
   */
  static async bulkAddToCart(cartId, items) {
    try {
      const results = [];

      for (const item of items) {
        const result = await this.addToCart(
          cartId,
          item.listingId,
          item.variantId,
          item.quantity
        );

        if (result.error) {
          // Continue with other items but track errors
          results.push({
            listingId: item.listingId,
            success: false,
            error: result.error,
          });
        } else {
          results.push({
            listingId: item.listingId,
            success: true,
            data: result.data,
          });
        }
      }

      // Update cart totals once after all operations
      await this.updateCartTotals(cartId);

      return { data: results, error: null };
    } catch (err) {
      console.error("Bulk add to cart service error:", err);
      return { data: null, error: "Failed to bulk add items to cart" };
    }
  }

  /**
   * Get carts by shop ID (for merchant dashboard)
   * @param {string} shopId - Shop ID
   * @param {number} limit - Results limit
   * @param {number} offset - Results offset
   * @returns {Promise<{data: Array|null, error: string|null}>}
   */
  static async getCartsByShop(shopId, limit = 50, offset = 0) {
    try {
      const { data, error } = await supabase
        .from("cart_items")
        .select(
          `
          id,
          quantity,
          unit_price,
          total_price,
          title,
          variant_name,
          variant_value,
          carts!inner(
            id,
            user_id,
            status,
            items_subtotal,
            total_amount,
            created_at
          )
        `
        )
        .eq("shop_id", shopId)
        .eq("carts.status", "active")
        .range(offset, offset + limit - 1);

      if (error) {
        console.error("Get carts by shop error:", error);
        return { data: null, error: error.message };
      }

      return { data: data || [], error: null };
    } catch (err) {
      console.error("Get carts by shop service error:", err);
      return { data: null, error: "Failed to fetch carts by shop" };
    }
  }
}

export default CartService;
