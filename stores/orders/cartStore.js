"use client";

import React from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import CartService from "@/lib/services/shared/orders/cart-service";
import useAuthStore from "@/stores/authStore";

/**
 * Cart Store - Manages cart state, items, discounts, and synchronization with backend
 */
export const useCartStore = create(
  persist(
    (set, get) => ({
      // ===================================
      // STATE
      // ===================================
      cart: null,
      cartItems: [],
      appliedDiscount: null,
      isLoading: false,
      error: null,
      guestSessionId: null,

      // ===================================
      // ACTIONS
      // ===================================

      /**
       * Initialize cart for user or guest
       * @param {string|null} userId - Authenticated user ID
       * @param {string|null} sessionId - Guest session ID
       */
      initializeCart: async (userId = null, sessionId = null) => {
        console.log("🛒 Cart Store: initializeCart called", {
          userId,
          sessionId,
        });

        // ✅ FIX: Prevent concurrent initialization
        const currentState = get();
        if (currentState.isLoading) {
          console.log("🛒 Cart Store: Already initializing, skipping");
          return;
        }

        set({ isLoading: true, error: null });

        try {
          // ✅ FIX: Get current user from auth store if not provided
          let currentUserId = userId;
          if (!currentUserId) {
            const authState = useAuthStore.getState();
            currentUserId = authState.user?.id || null;
            console.log("🛒 Cart Store: Got user from auth store:", {
              isAuthenticated: authState.isAuthenticated,
              userId: currentUserId,
            });
          }

          let guestSessionId = sessionId || get().guestSessionId;

          // ✅ FIX: Clear guest session if we have a user ID
          if (currentUserId) {
            console.log(
              "🛒 Cart Store: User authenticated, clearing guest session",
            );
            guestSessionId = null;
          } else if (!guestSessionId) {
            // Only generate guest session if no user and no existing session
            guestSessionId = `guest_${Date.now()}_${Math.random()
              .toString(36)
              .substr(2, 9)}`;
          }

          console.log("🛒 Cart Store: Final parameters for cart creation", {
            userId: currentUserId,
            guestSessionId,
            hasUser: !!currentUserId,
            hasGuestSession: !!guestSessionId,
          });

          // ✅ FIX: Use the fixed CartService that only passes one identifier
          console.log(
            "🛒 Cart Store: Calling CartService.getOrCreateCart with:",
            {
              userId: currentUserId,
              guestSessionId,
            },
          );

          const { data, error } = await CartService.getOrCreateCart(
            currentUserId,
            guestSessionId,
          );

          if (error) {
            console.error("🛒 Cart Store: initializeCart error", error);
            set({
              isLoading: false,
              error: `Failed to initialize cart: ${error}`,
            });
            return;
          }

          if (data) {
            console.log("🛒 Cart Store: Cart created/found", {
              cartId: data.id,
              userId: data.user_id,
              sessionId: data.session_id,
              hasCartItems: !!data.cart_items,
            });

            // The RPC only returns the cart, not items. Fetch full cart with items.
            let fullCartData = data;
            if (!data.cart_items) {
              console.log(
                "🛒 Cart Store: No cart_items in response, fetching full cart...",
              );
              let fullCartResult;
              if (currentUserId) {
                fullCartResult = await CartService.getActiveCart(currentUserId);
              } else if (guestSessionId) {
                fullCartResult = await CartService.getGuestCart(guestSessionId);
              }

              if (fullCartResult?.data) {
                fullCartData = fullCartResult.data;
                console.log("🛒 Cart Store: Full cart fetched", {
                  cartId: fullCartData.id,
                  itemsCount: fullCartData.cart_items?.length || 0,
                });
              }
            }

            set({
              cart: fullCartData,
              cartItems: fullCartData.cart_items || [],
              appliedDiscount: fullCartData.cart_discounts?.[0] || null,
              guestSessionId: currentUserId ? null : guestSessionId, // ✅ Clear guest session for authenticated users
              isLoading: false,
              error: null,
            });
          }
        } catch (err) {
          console.error("🛒 Cart Store: initializeCart exception", err);
          set({
            isLoading: false,
            error: "Failed to initialize cart: " + err.message,
          });
        }
      },

      /**
       * Add item to cart
       * @param {string} listingId - Product listing ID
       * @param {string|null} variantId - Product variant ID
       * @param {number} quantity - Quantity to add
       */
      addToCart: async (listingId, variantId = null, quantity = 1) => {
        console.log("🛒 Cart Store: addToCart called", {
          listingId,
          variantId,
          quantity,
        });

        const { cart, isLoading } = get();

        // ✅ FIX: Prevent concurrent operations
        if (isLoading) {
          console.log("🛒 Cart Store: Already loading, skipping");
          return;
        }

        // Auto-initialize cart if not exists
        if (!cart) {
          console.log(
            "🛒 Cart Store: Cart not initialized, initializing now...",
          );
          // ✅ FIX: Get current user from auth store for initialization
          const authState = useAuthStore.getState();
          const currentUserId = authState.user?.id || null;
          console.log(
            "🛒 Cart Store: Initializing with user ID:",
            currentUserId,
          );

          await get().initializeCart(currentUserId);
          const currentCart = get().cart;
          if (!currentCart) {
            console.error("🛒 Cart Store: Failed to initialize cart");
            set({ error: "Failed to initialize cart" });
            return;
          }
        }

        set({ isLoading: true, error: null });

        try {
          const { error } = await CartService.addToCart(
            get().cart.id,
            listingId,
            variantId,
            quantity,
          );

          if (error) {
            console.error("🛒 Cart Store: Backend sync failed", error);
            set({
              isLoading: false,
              error: `Failed to add item: ${error}`,
            });
            return;
          }

          console.log(
            "🛒 Cart Store: Backend sync successful, refreshing cart...",
          );
          // Refresh cart data from backend
          await get().refreshCart();
        } catch (err) {
          console.error("🛒 Cart Store: addToCart exception", err);
          set({
            isLoading: false,
            error: "Failed to add item to cart",
          });
        }
      },

      /**
       * Update cart item quantity
       * @param {string} cartItemId - Cart item ID
       * @param {number} newQuantity - New quantity
       */
      updateItemQuantity: async (cartItemId, newQuantity) => {
        console.log("🛒 Cart Store: updateItemQuantity called", {
          cartItemId,
          newQuantity,
        });

        const { cart, isLoading } = get();

        // ✅ FIX: Prevent concurrent operations
        if (isLoading) {
          console.log("🛒 Cart Store: Already loading, skipping");
          return;
        }

        if (!cart) {
          console.error("🛒 Cart Store: Cart not initialized");
          set({ error: "Cart not initialized" });
          return;
        }

        set({ isLoading: true, error: null });

        try {
          const { error } = await CartService.updateCartItemQuantity(
            cartItemId,
            newQuantity,
          );

          if (error) {
            console.error("🛒 Cart Store: updateItemQuantity error", error);
            set({
              isLoading: false,
              error: `Failed to update quantity: ${error}`,
            });
            return;
          }

          // Refresh cart to get updated totals
          await get().refreshCart();
        } catch (err) {
          console.error("🛒 Cart Store: updateItemQuantity exception", err);
          set({
            isLoading: false,
            error: "Failed to update item quantity",
          });
        }
      },

      /**
       * Remove item from cart
       * @param {string} cartItemId - Cart item ID to remove
       */
      removeItem: async (cartItemId) => {
        console.log("🛒 Cart Store: removeItem called", { cartItemId });

        const { cart, isLoading } = get();

        // ✅ FIX: Prevent concurrent operations
        if (isLoading) {
          console.log("🛒 Cart Store: Already loading, skipping");
          return;
        }

        if (!cart) {
          console.error("🛒 Cart Store: Cart not initialized");
          set({ error: "Cart not initialized" });
          return;
        }

        set({ isLoading: true, error: null });

        try {
          const { error } = await CartService.removeCartItem(cartItemId);

          if (error) {
            console.error("🛒 Cart Store: removeItem error", error);
            set({
              isLoading: false,
              error: `Failed to remove item: ${error}`,
            });
            return;
          }

          // Refresh cart to get updated totals
          await get().refreshCart();
        } catch (err) {
          console.error("🛒 Cart Store: removeItem exception", err);
          set({
            isLoading: false,
            error: "Failed to remove item from cart",
          });
        }
      },

      /**
       * Apply discount to cart
       * @param {string} discountProfileId - Discount profile ID
       * @param {number} discountAmount - Calculated discount amount
       * @param {Object} discountDetails - Full discount object with name, code, etc.
       */
      applyDiscount: async (
        discountProfileId,
        discountAmount,
        discountDetails = null,
      ) => {
        console.log("🛒 Cart Store: applyDiscount called", {
          discountProfileId,
          discountAmount,
          discountDetails,
        });

        const { cart, isLoading } = get();

        if (isLoading) {
          console.log("🛒 Cart Store: Already loading, skipping");
          return;
        }

        if (!cart) {
          // ✅ FIX: Get current user from auth store for initialization
          const authState = useAuthStore.getState();
          const currentUserId = authState.user?.id || null;

          await get().initializeCart(currentUserId);
          if (!get().cart) {
            console.error("🛒 Cart Store: Failed to initialize cart");
            set({ error: "Failed to initialize cart" });
            return;
          }
        }

        set({ isLoading: true, error: null });

        try {
          const { data, error } = await CartService.applyDiscount(
            get().cart.id,
            discountProfileId,
            discountAmount,
          );

          if (error) {
            console.error("🛒 Cart Store: applyDiscount error", error);
            set({
              isLoading: false,
              error: `Failed to apply discount: ${error}`,
            });
            return;
          }

          if (data) {
            console.log("🛒 Cart Store: applyDiscount RPC success", data);

            // The RPC returns only the updated cart, not cart_items or cart_discounts
            // Refresh the full cart to get complete data
            const authState = useAuthStore.getState();
            const userId = authState.user?.id || null;

            let fullCartResult;
            if (userId) {
              fullCartResult = await CartService.getActiveCart(userId);
            } else if (get().guestSessionId) {
              fullCartResult = await CartService.getGuestCart(
                get().guestSessionId,
              );
            }

            if (fullCartResult?.data) {
              console.log(
                "🛒 Cart Store: Full cart after discount",
                fullCartResult.data,
              );

              // Merge discount details from frontend if provided
              let appliedDiscount =
                fullCartResult.data.cart_discounts?.[0] || null;
              if (discountDetails && appliedDiscount) {
                appliedDiscount = {
                  ...appliedDiscount,
                  ...discountDetails,
                  calculated_amount:
                    discountDetails.calculated_amount ||
                    appliedDiscount.calculated_discount_amount,
                  item_breakdown: discountDetails.item_breakdown,
                };
              } else if (discountDetails) {
                // If cart_discounts is not populated, use frontend discountDetails
                appliedDiscount = {
                  ...discountDetails,
                  calculated_amount:
                    discountDetails.calculated_amount || discountAmount,
                };
              }

              set({
                cart: fullCartResult.data,
                cartItems: fullCartResult.data.cart_items || [],
                appliedDiscount: appliedDiscount,
                isLoading: false,
              });
            } else {
              // Fallback: use the cart data returned by RPC
              set({
                cart: data,
                cartItems: data.cart_items || get().cartItems,
                appliedDiscount:
                  discountDetails || data.cart_discounts?.[0] || null,
                isLoading: false,
              });
            }
          }
        } catch (err) {
          console.error("🛒 Cart Store: applyDiscount exception", err);
          set({
            isLoading: false,
            error: "Failed to apply discount",
          });
        }
      },

      /**
       * Remove discount from cart
       */
      removeDiscount: async () => {
        console.log("🛒 Cart Store: removeDiscount called");

        const { cart, isLoading } = get();

        if (isLoading) {
          console.log("🛒 Cart Store: Already loading, skipping");
          return;
        }

        if (!cart) {
          console.error("🛒 Cart Store: Cart not initialized");
          return;
        }

        set({ isLoading: true, error: null });

        try {
          const { data, error } = await CartService.removeDiscount(cart.id);

          if (error) {
            console.error("🛒 Cart Store: removeDiscount error", error);
            set({
              isLoading: false,
              error: `Failed to remove discount: ${error}`,
            });
            return;
          }

          if (data) {
            console.log("🛒 Cart Store: removeDiscount success", data);
            set({
              cart: data,
              cartItems: data.cart_items || [],
              appliedDiscount: null,
              isLoading: false,
            });
          }
        } catch (err) {
          console.error("🛒 Cart Store: removeDiscount exception", err);
          set({
            isLoading: false,
            error: "Failed to remove discount",
          });
        }
      },

      /**
       * Merge guest cart with user cart after authentication
       * @param {string} userId - User ID
       */
      mergeGuestCart: async (userId) => {
        console.log("🛒 Cart Store: mergeGuestCart called", { userId });

        const { guestSessionId, isLoading } = get();

        if (isLoading) {
          console.log("🛒 Cart Store: Already loading, skipping");
          return;
        }

        if (!guestSessionId) {
          console.log(
            "🛒 Cart Store: No guest cart to merge, initializing user cart",
          );
          await get().initializeCart(userId);
          return;
        }

        console.log(
          "🛒 Cart Store: Merging guest cart with session ID:",
          guestSessionId,
        );
        set({ isLoading: true, error: null });

        try {
          const { data, error } = await CartService.mergeGuestCart(
            guestSessionId,
            userId,
          );

          if (error) {
            console.error("🛒 Cart Store: mergeGuestCart error", error);
            set({
              isLoading: false,
              error: `Failed to merge cart: ${error}`,
            });
            return;
          }

          if (data) {
            console.log("🛒 Cart Store: mergeGuestCart success", {
              cartId: data.id,
              userId: data.user_id,
              itemsCount: data.cart_items?.length || 0,
              totalAmount: data.total_amount,
            });

            set({
              cart: data,
              cartItems: data.cart_items || [],
              appliedDiscount: data.cart_discounts?.[0] || null,
              guestSessionId: null, // Clear guest session after merge
              isLoading: false,
              error: null,
            });

            // Force refresh to ensure we have the latest data
            console.log("🛒 Cart Store: Forcing refresh after merge...");
            await get().refreshCart();
          }
        } catch (err) {
          console.error("🛒 Cart Store: mergeGuestCart exception", err);
          set({
            isLoading: false,
            error: "Failed to merge cart",
          });
        }
      },

      /**
       * Refresh cart data from backend
       */
      refreshCart: async () => {
        console.log("🛒 Cart Store: refreshCart called");

        const { cart, guestSessionId } = get();

        // Check auth store for current user
        const authState = useAuthStore.getState();
        const currentUserId = authState.user?.id || null;

        // Use current user ID from auth if available, otherwise fall back to cart user_id
        const userId = currentUserId || cart?.user_id;

        console.log("🛒 Cart Store: refreshCart identifiers", {
          currentUserId,
          cartUserId: cart?.user_id,
          guestSessionId,
          willUseUserId: !!userId,
        });

        if (!userId && !guestSessionId) {
          console.log(
            "🛒 Cart Store: No user ID or guest session ID, resetting cart",
          );
          set({
            cart: null,
            cartItems: [],
            appliedDiscount: null,
            isLoading: false,
            error: null,
          });
          return;
        }

        try {
          let result;
          if (userId) {
            console.log("🛒 Cart Store: Fetching user cart for:", userId);
            result = await CartService.getActiveCart(userId);
          } else {
            console.log(
              "🛒 Cart Store: Fetching guest cart for:",
              guestSessionId,
            );
            result = await CartService.getGuestCart(guestSessionId);
          }

          if (result.error) {
            console.error("🛒 Cart Store: refreshCart error", result.error);
            set({
              isLoading: false,
              error: `Failed to refresh cart: ${result.error}`,
            });
            return;
          }

          if (result.data) {
            console.log("🛒 Cart Store: refreshCart success", {
              cartId: result.data.id,
              userId: result.data.user_id,
              sessionId: result.data.session_id,
              itemsCount: result.data.cart_items?.length || 0,
              totalAmount: result.data.total_amount,
            });

            set({
              cart: result.data,
              cartItems: result.data.cart_items || [],
              appliedDiscount: result.data.cart_discounts?.[0] || null,
              isLoading: false,
              error: null,
            });
          } else {
            console.log(
              "🛒 Cart Store: No cart data returned, creating new cart",
            );
            // If no cart found, initialize a new one
            await get().initializeCart(userId);
          }
        } catch (err) {
          console.error("🛒 Cart Store: refreshCart exception", err);
          set({
            isLoading: false,
            error: "Failed to refresh cart",
          });
        }
      },

      /**
       * Clear entire cart
       */
      clearCart: async () => {
        console.log("🛒 Cart Store: clearCart called");

        const { cart, isLoading } = get();

        if (isLoading) {
          console.log("🛒 Cart Store: Already loading, skipping");
          return;
        }

        if (!cart) {
          return;
        }

        set({ isLoading: true, error: null });

        try {
          const { error } = await CartService.clearCart(cart.id);

          if (error) {
            console.error("🛒 Cart Store: clearCart error", error);
            set({
              isLoading: false,
              error: `Failed to clear cart: ${error}`,
            });
            return;
          }

          console.log("🛒 Cart Store: clearCart success");
          set({
            cartItems: [],
            appliedDiscount: null,
            isLoading: false,
          });

          // Refresh to get updated empty cart
          await get().refreshCart();
        } catch (err) {
          console.error("🛒 Cart Store: clearCart exception", err);
          set({
            isLoading: false,
            error: "Failed to clear cart",
          });
        }
      },

      /**
       * Validate cart before checkout
       * @returns {Promise<{isValid: boolean, issues: Array}>}
       */
      validateCart: async () => {
        console.log("🛒 Cart Store: validateCart called");

        const { cart } = get();

        if (!cart) {
          return { isValid: false, issues: [{ type: "cart_not_initialized" }] };
        }

        set({ isLoading: true, error: null });

        try {
          const { data, error } = await CartService.validateCartForCheckout(
            cart.id,
          );

          if (error) {
            console.error("🛒 Cart Store: validateCart error", error);
            set({
              isLoading: false,
              error: `Validation failed: ${error}`,
            });
            return {
              isValid: false,
              issues: [{ type: "validation_error", message: error }],
            };
          }

          set({ isLoading: false });
          console.log("🛒 Cart Store: validateCart result", data);
          return data || { isValid: false, issues: [] };
        } catch (err) {
          console.error("🛒 Cart Store: validateCart exception", err);
          set({
            isLoading: false,
            error: "Failed to validate cart",
          });
          return {
            isValid: false,
            issues: [{ type: "validation_error", message: err.message }],
          };
        }
      },

      /**
       * Clear error state
       */
      clearError: () => {
        console.log("🛒 Cart Store: clearError called");
        set({ error: null });
      },

      /**
       * Reset entire store (for logout)
       */
      resetCart: () => {
        console.log("🛒 Cart Store: resetCart called");
        set({
          cart: null,
          cartItems: [],
          appliedDiscount: null,
          error: null,
          isLoading: false,
          // Keep guestSessionId for persistent guest carts
        });
      },

      /**
       * Handle user authentication (migrate guest cart if needed)
       * Should be called when user signs in
       */
      handleUserAuthenticated: async (userId) => {
        console.log("🛒 Cart Store: handleUserAuthenticated called", {
          userId,
        });

        const { guestSessionId, cart, cartItems } = get();

        console.log("🛒 Cart Store: Current state before auth handling", {
          guestSessionId,
          cartId: cart?.id,
          cartUserId: cart?.user_id,
          cartSessionId: cart?.session_id,
          hasItems: cartItems?.length > 0,
          itemsCount: cartItems?.length || 0,
        });

        // If we have a guest cart with items, merge it with user cart
        if (guestSessionId && cart?.session_id && cartItems?.length > 0) {
          console.log(
            "🛒 Cart Store: Merging guest cart with items to user cart",
          );
          await get().mergeGuestCart(userId);
        } else if (guestSessionId && cart?.session_id) {
          console.log("🛒 Cart Store: Merging empty guest cart to user cart");
          await get().mergeGuestCart(userId);
        } else {
          // Otherwise, just initialize the user cart
          console.log(
            "🛒 Cart Store: No guest cart to merge, initializing user cart",
          );
          await get().initializeCart(userId);
        }

        // Final verification
        const finalState = get();
        console.log("🛒 Cart Store: Final state after auth handling", {
          cartId: finalState.cart?.id,
          userId: finalState.cart?.user_id,
          itemsCount: finalState.cartItems?.length || 0,
          hasGuestSession: !!finalState.guestSessionId,
        });
      },
    }),
    {
      name: "cart-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        guestSessionId: state.guestSessionId,
      }),
    },
  ),
);

// ===================================
// SELECTORS (Computed values)
// ===================================

/**
 * Get total number of items in cart
 */
export const useCartItemCount = () =>
  useCartStore((state) =>
    (state.cartItems || []).reduce(
      (total, item) => total + (item.quantity || 0),
      0,
    ),
  );

/**
 * Get cart subtotal (before discounts)
 */
export const useCartSubtotal = () =>
  useCartStore((state) =>
    (state.cartItems || []).reduce(
      (total, item) => total + (item.unit_price || 0) * (item.quantity || 0),
      0,
    ),
  );

/**
 * Get cart total (after discounts)
 */
export const useCartTotal = () =>
  useCartStore((state) => state.cart?.total_amount || 0);

/**
 * Get discount amount
 */
export const useDiscountAmount = () =>
  useCartStore((state) => state.cart?.discount_amount || 0);

/**
 * Check if cart is empty
 */
export const useIsCartEmpty = () =>
  useCartStore((state) => (state.cartItems || []).length === 0);

/**
 * Get item by listing ID and variant ID
 */
export const useCartItem = (listingId, variantId = null) =>
  useCartStore(
    (state) =>
      (state.cartItems || []).find(
        (item) =>
          item.listing_id === listingId && item.variant_id === variantId,
      ),
    (a, b) => a?.id === b?.id && a?.quantity === b?.quantity,
  );

/**
 * Get items grouped by shop
 */
export const useCartItemsByShop = () =>
  useCartStore(
    useShallow((state) => {
      const grouped = {};
      (state.cartItems || []).forEach((item) => {
        if (!grouped[item.shop_id]) {
          grouped[item.shop_id] = {
            shopId: item.shop_id,
            shopName: item.shop_name,
            items: [],
          };
        }
        grouped[item.shop_id].items.push(item);
      });
      return Object.values(grouped);
    }),
  );

/**
 * Get cart state for sidebar (optimized)
 */
export const useCartStateForSidebar = () =>
  useCartStore(
    useShallow((state) => ({
      cartItems: state.cartItems || [],
      isLoading: state.isLoading,
      error: state.error,
    })),
  );

/**
 * Get cart state for cart page (optimized)
 */
export const useCartPageState = () =>
  useCartStore(
    useShallow((state) => ({
      cart: state.cart,
      cartItems: state.cartItems || [],
      isLoading: state.isLoading,
      error: state.error,
    })),
  );

/**
 * OPTIMIZED: Get only cart actions (no state) to prevent re-renders
 */
export const useCartActions = () =>
  useCartStore(
    useShallow((state) => ({
      addToCart: state.addToCart,
      updateItemQuantity: state.updateItemQuantity,
      removeItem: state.removeItem,
      initializeCart: state.initializeCart,
      clearCart: state.clearCart,
      applyDiscount: state.applyDiscount,
      removeDiscount: state.removeDiscount,
      mergeGuestCart: state.mergeGuestCart,
      refreshCart: state.refreshCart,
      validateCart: state.validateCart,
      clearError: state.clearError,
      resetCart: state.resetCart,
      handleUserAuthenticated: state.handleUserAuthenticated,
    })),
  );

/**
 * OPTIMIZED: Get cart items for a specific product
 */
export const useProductCartItem = (listingId, variantId = null) => {
  return useCartStore(
    (state) => {
      const item = (state.cartItems || []).find(
        (item) =>
          item.listing_id === listingId &&
          (variantId ? item.variant_id === variantId : !item.variant_id),
      );
      return item || null;
    },
    (prev, next) => {
      if (prev === null && next === null) return true;
      if (prev === null || next === null) return false;
      return prev.id === next.id && prev.quantity === next.quantity;
    },
  );
};

/**
 * DEBUG: Get full cart state for debugging
 */
export const useCartDebugState = () =>
  useCartStore(
    useShallow((state) => ({
      cart: state.cart,
      cartItems: state.cartItems,
      appliedDiscount: state.appliedDiscount,
      isLoading: state.isLoading,
      error: state.error,
      guestSessionId: state.guestSessionId,
    })),
  );

/**
 * Hook to initialize cart on component mount
 * Use this in components that need cart data to be available
 */
export const useInitializeCart = () => {
  const { initializeCart, refreshCart } = useCartActions();
  const cart = useCartStore((state) => state.cart);
  const isLoading = useCartStore((state) => state.isLoading);

  // Initialize cart on mount if not already loaded
  React.useEffect(() => {
    const initCart = async () => {
      console.log("🛒 useInitializeCart: Checking cart state", {
        hasCart: !!cart,
        isLoading,
      });

      if (!cart && !isLoading) {
        console.log("🛒 useInitializeCart: Cart not loaded, initializing...");
        const authState = useAuthStore.getState();
        const userId = authState.user?.id || null;
        await initializeCart(userId);
      } else if (cart && !isLoading) {
        // Cart exists but might be stale, refresh it
        console.log("🛒 useInitializeCart: Refreshing existing cart...");
        await refreshCart();
      }
    };

    initCart();
  }, []); // Only run on mount

  return { cart, isLoading };
};
