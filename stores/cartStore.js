/**
 * ⚠️ DEPRECATED - DO NOT USE THIS CART STORE
 *
 * This cart store is deprecated and should not be used in new code.
 * Please use the new cart store: @/stores/orders/cartStore
 *
 * The new cart store provides:
 * - Backend synchronization with CartService
 * - Proper cart management with user/guest sessions
 * - Cart items with proper database structure
 * - Discount management
 * - Cart validation before checkout
 *
 * Migration guide:
 * - Replace: import useCartStore from '@/stores/cartStore'
 * - With: import { useCartStore } from '@/stores/orders/cartStore'
 *
 * API changes:
 * - items → cartItems
 * - addItem(product) → addToCart(listingId, variantId, quantity, productData)
 * - updateQuantity(productId, quantity) → updateItemQuantity(cartItemId, quantity) or removeItem(cartItemId)
 * - getTotalPrice() → use useCartSubtotal() or useCartTotal() selectors
 * - clearCart() → clearCart() (same method name)
 * - isInCart(productId) → removed (use cartItems array to check)
 *
 * @deprecated Use @/stores/orders/cartStore instead
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import comprehensiveRealtimeService from "@/lib/services/comprehensive-realtime-service";

const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      realtimeSubscribed: false,

      addItem: (product) => {
        const items = get().items;
        const existingItem = items.find((item) => item.id === product.id);

        if (existingItem) {
          // For digital/service products, don't increase quantity
          if (
            product.listing_type === "digital" ||
            product.listing_type === "service"
          ) {
            return;
          }
          set({
            items: items.map((item) =>
              item.id === product.id
                ? { ...item, quantity: item.quantity + 1 }
                : item
            ),
          });
        } else {
          set({
            items: [...items, { ...product, quantity: 1 }],
          });
        }
      },

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          set({
            items: get().items.filter((item) => item.id !== productId),
          });
        } else {
          set({
            items: get().items.map((item) =>
              item.id === productId ? { ...item, quantity } : item
            ),
          });
        }
      },

      getItemQuantity: (productId) => {
        const item = get().items.find((item) => item.id === productId);
        return item ? item.quantity : 0;
      },

      isInCart: (productId) => {
        return get().items.some((item) => item.id === productId);
      },

      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
      },

      getTotalPrice: () => {
        // Use effectivePrice (set by product cards) first, then sale_price, then price.
        // Be resilient to string prices (e.g. coming from APIs) by coercing to numbers
        const parsePrice = (val) => {
          if (val === undefined || val === null) return 0;
          if (typeof val === "number") return val;
          // Remove common non-numeric characters (commas, currency symbols) then parse
          const cleaned = String(val).replace(/[^0-9.-]+/g, "");
          const parsed = parseFloat(cleaned);
          return Number.isFinite(parsed) ? parsed : 0;
        };

        return get().items.reduce((total, item) => {
          const price = parsePrice(
            item.effectivePrice ?? item.sale_price ?? item.price
          );
          const qty = Number.isFinite(Number(item.quantity))
            ? Number(item.quantity)
            : 0;
          return total + price * qty;
        }, 0);
      },

      clearCart: () => {
        set({ items: [] });
      },

      // Initialize realtime subscription
      initRealtime: () => {
        if (get().realtimeSubscribed) return;

        const unsubscribe = comprehensiveRealtimeService.addEventListener(
          "cart_items",
          (payload) => {
            const { eventType, new: newItem, old: oldItem } = payload;
            const { items } = get();

            if (eventType === "INSERT") {
              set({
                items: [
                  ...items,
                  { ...newItem, quantity: newItem.quantity || 1 },
                ],
              });
            } else if (eventType === "UPDATE") {
              set({
                items: items.map((item) =>
                  item.id === newItem.id ? { ...item, ...newItem } : item
                ),
              });
            } else if (eventType === "DELETE") {
              set({ items: items.filter((item) => item.id !== oldItem.id) });
            }
          }
        );

        set({ realtimeSubscribed: true, unsubscribe });
      },
    }),
    {
      name: "cart-storage",
    }
  )
);

export default useCartStore;
