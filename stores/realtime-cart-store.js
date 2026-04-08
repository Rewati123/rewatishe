import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { supabase } from "@/lib/supabase";

/**
 * Realtime Cart Store
 * Manages cart state with Zustand and local storage (no database cart needed)
 * Validates products against the listings table in real-time
 */
export const useCartStore = create(
  subscribeWithSelector((set, get) => ({
    // State
    cartItems: [],
    cartTotal: 0,
    cartCount: 0,
    loading: false,
    error: null,
    isRealTimeConnected: false,
    lastSync: null,
    userId: null,

    // Real-time subscription for product updates
    subscription: null,

    // Actions
    setLoading: (loading) => set({ loading }),
    setError: (error) => set({ error }),
    clearError: () => set({ error: null }),

    /**
     * Initialize cart for user with realtime
     */
    initializeCart: async (userId) => {
      if (!userId) {
        return;
      }

      const state = get();
      if (state.loading) return;

      set({ loading: true, error: null, userId });

      try {
        // Load cart from localStorage
        get().loadCartFromStorage();

        // Validate cart items against current listings
        await get().validateCartItems();

        // Subscribe to real-time updates for listings
        get().subscribeToRealTime(userId);

        set({ lastSync: new Date() });
      } catch (error) {
        set({ error: error.message });
      } finally {
        set({ loading: false });
      }
    },

    /**
     * Load cart from localStorage
     */
    loadCartFromStorage: () => {
      try {
        const savedCart = localStorage.getItem("cart_items");
        if (savedCart && savedCart.trim() !== "") {
          try {
            const cartItems = JSON.parse(savedCart);
            if (Array.isArray(cartItems)) {
              const cartTotal = cartItems.reduce(
                (sum, item) => sum + item.quantity * item.price,
                0
              );
              const cartCount = cartItems.reduce(
                (sum, item) => sum + item.quantity,
                0
              );

              set({ cartItems, cartTotal, cartCount });
            } else {
              console.warn("Cart data is not an array, resetting cart");
              set({ cartItems: [], cartTotal: 0, cartCount: 0 });
              localStorage.removeItem("cart_items");
            }
          } catch (parseError) {
            console.warn(
              "Failed to parse cart JSON, resetting cart:",
              parseError
            );
            set({ cartItems: [], cartTotal: 0, cartCount: 0 });
            localStorage.removeItem("cart_items");
          }
        }
      } catch (error) {
        console.warn("Failed to load cart from localStorage:", error);
        localStorage.removeItem("cart_items");
        set({ cartItems: [], cartTotal: 0, cartCount: 0 });
      }
    },

    /**
     * Save cart to localStorage
     */
    saveCartToStorage: () => {
      try {
        const state = get();
        localStorage.setItem("cart_items", JSON.stringify(state.cartItems));
      } catch (error) {}
    },

    /**
     * Validate cart items against current listings
     */
    validateCartItems: async () => {
      try {
        const state = get();
        if (state.cartItems.length === 0) return;

        const productIds = state.cartItems.map((item) => item.id);

        const { data: currentListings, error } = await supabase
          .from("listings")
          .select(
            `
            id,
            title,
            price,
            quantity,
            is_active,
            listing_status,
            shops (
              id,
              shop_name,
              user_id
            )
          `
          )
          .in("id", productIds);

        if (error) throw error;

        // Update cart items with current data and remove unavailable items
        const validCartItems = state.cartItems.filter((cartItem) => {
          const currentListing = currentListings.find(
            (listing) => listing.id === cartItem.id
          );

          if (
            !currentListing ||
            !currentListing.is_active ||
            currentListing.listing_status !== "active"
          ) {
            return false;
          }

          // Update price if changed
          if (currentListing.price !== cartItem.price) {
            cartItem.price = currentListing.price;
          }

          // Update quantity if out of stock
          if (currentListing.quantity < cartItem.quantity) {
            cartItem.quantity = Math.max(0, currentListing.quantity);
          }

          return cartItem.quantity > 0;
        });

        if (validCartItems.length !== state.cartItems.length) {
          const newTotal = validCartItems.reduce(
            (sum, item) => sum + item.quantity * item.price,
            0
          );
          const newCount = validCartItems.reduce(
            (sum, item) => sum + item.quantity,
            0
          );

          set({
            cartItems: validCartItems,
            cartTotal: newTotal,
            cartCount: newCount,
          });
          get().saveCartToStorage();
        }
      } catch (error) {}
    },

    /**
     * Add item to cart
     */
    addToCart: async (productId, quantity = 1, variantData = null) => {
      const state = get();
      set({ loading: true, error: null });

      try {
        // Get listing details
        const { data: product, error: productError } = await supabase
          .from("listings")
          .select(
            `
            id,
            title,
            price,
            quantity,
            is_active,
            listing_status,
            category,
            listing_type,
            shops (
              id,
              shop_name,
              user_id
            )
          `
          )
          .eq("id", productId)
          .single();

        if (productError || !product) {
          throw new Error("Listing not found");
        }

        if (!product.is_active || product.listing_status !== "active") {
          throw new Error("Listing is not available");
        }

        if (product.quantity < quantity) {
          throw new Error("Insufficient stock available");
        }

        // Check if item already exists in cart
        const existingItemIndex = state.cartItems.findIndex(
          (item) =>
            item.id === productId &&
            JSON.stringify(item.variant_data) === JSON.stringify(variantData)
        );

        let updatedItems;
        if (existingItemIndex >= 0) {
          // Update existing item
          updatedItems = [...state.cartItems];
          const newQuantity =
            updatedItems[existingItemIndex].quantity + quantity;

          if (newQuantity > product.quantity) {
            throw new Error("Cannot add more items than available in stock");
          }

          updatedItems[existingItemIndex] = {
            ...updatedItems[existingItemIndex],
            quantity: newQuantity,
            price: product.price, // Update to current price
          };
        } else {
          // Add new item
          const newItem = {
            id: product.id,
            title: product.title,
            price: product.price,
            quantity: quantity,
            variant_data: variantData,
            listing_type: product.listing_type,
            category: product.category,
            shop_id: product.shops?.id,
            shop_name: product.shops?.shop_name,
            vendor_id: product.shops?.user_id,
            added_at: new Date().toISOString(),
          };
          updatedItems = [...state.cartItems, newItem];
        }

        const newTotal = updatedItems.reduce(
          (sum, item) => sum + item.quantity * item.price,
          0
        );
        const newCount = updatedItems.reduce(
          (sum, item) => sum + item.quantity,
          0
        );

        set({
          cartItems: updatedItems,
          cartTotal: newTotal,
          cartCount: newCount,
        });
        get().saveCartToStorage();

        return { success: true, data: product };
      } catch (error) {
        set({ error: error.message });
        return { success: false, error: error.message };
      } finally {
        set({ loading: false });
      }
    },

    /**
     * Update cart item quantity
     */
    updateCartItem: async (productId, quantity, variantData = null) => {
      const state = get();

      if (quantity <= 0) {
        return get().removeFromCart(productId, variantData);
      }

      set({ loading: true, error: null });

      try {
        // Validate against current listing
        const { data: product, error: productError } = await supabase
          .from("listings")
          .select("id, quantity, is_active, listing_status")
          .eq("id", productId)
          .single();

        if (productError || !product) {
          throw new Error("Product not found");
        }

        if (!product.is_active || product.listing_status !== "active") {
          throw new Error("Product is no longer available");
        }

        if (product.quantity < quantity) {
          throw new Error("Insufficient stock available");
        }

        const updatedItems = state.cartItems.map((item) => {
          if (
            item.id === productId &&
            JSON.stringify(item.variant_data) === JSON.stringify(variantData)
          ) {
            return { ...item, quantity };
          }
          return item;
        });

        const newTotal = updatedItems.reduce(
          (sum, item) => sum + item.quantity * item.price,
          0
        );
        const newCount = updatedItems.reduce(
          (sum, item) => sum + item.quantity,
          0
        );

        set({
          cartItems: updatedItems,
          cartTotal: newTotal,
          cartCount: newCount,
        });
        get().saveCartToStorage();

        return { success: true };
      } catch (error) {
        set({ error: error.message });
        return { success: false, error: error.message };
      } finally {
        set({ loading: false });
      }
    },

    /**
     * Remove item from cart
     */
    removeFromCart: (productId, variantData = null) => {
      const state = get();

      const updatedItems = state.cartItems.filter(
        (item) =>
          !(
            item.id === productId &&
            JSON.stringify(item.variant_data) === JSON.stringify(variantData)
          )
      );

      const newTotal = updatedItems.reduce(
        (sum, item) => sum + item.quantity * item.price,
        0
      );
      const newCount = updatedItems.reduce(
        (sum, item) => sum + item.quantity,
        0
      );

      set({
        cartItems: updatedItems,
        cartTotal: newTotal,
        cartCount: newCount,
      });
      get().saveCartToStorage();

      return { success: true };
    },

    /**
     * Clear entire cart
     */
    clearCart: () => {
      set({ cartItems: [], cartTotal: 0, cartCount: 0 });
      localStorage.removeItem("cart_items");
      return { success: true };
    },

    /**
     * Subscribe to real-time listing updates
     */
    subscribeToRealTime: (userId) => {
      if (!userId) return;

      try {
        // Unsubscribe from existing subscription
        get().unsubscribeFromRealTime();

        // Subscribe to listings changes that might affect cart items
        const subscription = supabase
          .channel(`cart_listings_realtime_${userId}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "listings",
            },
            (payload) => {
              get().handleRealtimeUpdate(payload);
            }
          )
          .subscribe();

        set({ subscription, isRealTimeConnected: true });
      } catch (error) {
        set({ error: error.message });
      }
    },

    /**
     * Handle realtime updates for listings
     */
    handleRealtimeUpdate: (payload) => {
      const { eventType, new: newRecord, old: oldRecord } = payload;
      const state = get();

      // Check if any cart items are affected
      const affectedItem = state.cartItems.find(
        (item) => item.id === (newRecord?.id || oldRecord?.id)
      );

      if (!affectedItem) return;

      switch (eventType) {
        case "UPDATE":
          if (newRecord) {
            // Update item in cart if price or availability changed
            const updatedItems = state.cartItems.map((item) => {
              if (item.id === newRecord.id) {
                return {
                  ...item,
                  price: newRecord.price,
                  title: newRecord.title,
                };
              }
              return item;
            });

            // Remove items that are no longer active
            const validItems = updatedItems.filter((item) => {
              if (item.id === newRecord.id) {
                return (
                  newRecord.is_active && newRecord.listing_status === "active"
                );
              }
              return true;
            });

            if (
              validItems.length !== state.cartItems.length ||
              JSON.stringify(validItems) !== JSON.stringify(state.cartItems)
            ) {
              const newTotal = validItems.reduce(
                (sum, item) => sum + item.quantity * item.price,
                0
              );
              const newCount = validItems.reduce(
                (sum, item) => sum + item.quantity,
                0
              );

              set({
                cartItems: validItems,
                cartTotal: newTotal,
                cartCount: newCount,
                lastSync: new Date(),
              });
              get().saveCartToStorage();
            }
          }
          break;

        case "DELETE":
          if (oldRecord) {
            // Remove deleted items from cart
            const updatedItems = state.cartItems.filter(
              (item) => item.id !== oldRecord.id
            );
            const newTotal = updatedItems.reduce(
              (sum, item) => sum + item.quantity * item.price,
              0
            );
            const newCount = updatedItems.reduce(
              (sum, item) => sum + item.quantity,
              0
            );

            set({
              cartItems: updatedItems,
              cartTotal: newTotal,
              cartCount: newCount,
              lastSync: new Date(),
            });
            get().saveCartToStorage();
          }
          break;
      }
    },

    /**
     * Unsubscribe from real-time updates
     */
    unsubscribeFromRealTime: () => {
      const state = get();
      if (state.subscription) {
        supabase.removeChannel(state.subscription);
        set({ subscription: null, isRealTimeConnected: false });
      }
    },

    /**
     * Get cart item by product ID and variant
     */
    getCartItem: (productId, variantData = null) => {
      const state = get();
      return state.cartItems.find(
        (item) =>
          item.id === productId &&
          JSON.stringify(item.variant_data) === JSON.stringify(variantData)
      );
    },

    /**
     * Check if product is in cart
     */
    isInCart: (productId, variantData = null) => {
      return !!get().getCartItem(productId, variantData);
    },

    /**
     * Get cart items by vendor/shop
     */
    getItemsByVendor: () => {
      const state = get();
      const vendors = {};

      state.cartItems.forEach((item) => {
        const vendorId = item.vendor_id || item.shop_id;
        if (vendorId) {
          if (!vendors[vendorId]) {
            vendors[vendorId] = {
              vendor_id: vendorId,
              shop_name: item.shop_name,
              items: [],
            };
          }
          vendors[vendorId].items.push(item);
        }
      });

      return vendors;
    },

    /**
     * Get cart summary
     */
    getCartSummary: () => {
      const state = get();
      const vendors = get().getItemsByVendor();

      return {
        totalItems: state.cartCount,
        totalAmount: state.cartTotal,
        vendorCount: Object.keys(vendors).length,
        vendors: vendors,
        lastUpdated: state.lastSync,
      };
    },

    /**
     * Calculate shipping estimate
     */
    calculateShipping: () => {
      const state = get();
      const vendors = get().getItemsByVendor();

      // Basic shipping calculation - could be more sophisticated
      let shippingCost = 0;
      Object.keys(vendors).forEach((vendorId) => {
        shippingCost += 50; // ₹50 per vendor
      });

      return {
        cost: shippingCost,
        vendorCount: Object.keys(vendors).length,
        freeShippingThreshold: 999,
        isFreeShipping: state.cartTotal >= 999,
      };
    },

    /**
     * Refresh cart data
     */
    refreshCart: async () => {
      await get().validateCartItems();
    },

    /**
     * Reset cart store
     */
    resetCart: () => {
      get().unsubscribeFromRealTime();
      localStorage.removeItem("cart_items");
      set({
        cartItems: [],
        cartTotal: 0,
        cartCount: 0,
        loading: false,
        error: null,
        isRealTimeConnected: false,
        lastSync: null,
        userId: null,
        subscription: null,
      });
    },
  }))
);

export default useCartStore;
