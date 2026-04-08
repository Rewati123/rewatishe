import { create } from "zustand";
import { persist } from "zustand/middleware";
import { supabase } from "@/lib/supabase";

const useWishlistStore = create(
  persist(
    (set, get) => ({
      // State
      wishlistItems: [],
      wishlistCount: 0,
      loading: false,
      error: null,
      lastSync: null,
      userId: null,
      isRealTimeConnected: true,

      // Init (optional user binding for per-user persistence key)
      initialize: async (userId) => {
        if (userId && get().userId !== userId) {
          set({ userId, isRealTimeConnected: true });
          // Reload from storage for this user key if present
          try {
            const raw = localStorage.getItem(`wishlist_${userId}`);
            if (raw) {
              const items = JSON.parse(raw);
              if (Array.isArray(items)) {
                set({ wishlistItems: items, wishlistCount: items.length });
              }
            }
          } catch {}
        }
      },

      // Compatibility alias for provider
      initializeWishlist: async (userId) => get().initialize(userId),

      // Persistence helpers
      saveToStorage: () => {
        try {
          const { userId, wishlistItems } = get();
          if (userId)
            localStorage.setItem(
              `wishlist_${userId}`,
              JSON.stringify(wishlistItems)
            );
        } catch {}
      },

      // CRUD
      addToWishlist: async (product) => {
        const { wishlistItems } = get();
        if (wishlistItems.some((i) => i.id === product.id))
          return { success: false, error: "Already in wishlist" };
        const updated = [
          {
            id: product.id,
            title: product.title,
            price: product.price ?? 0,
            quantity: product.quantity ?? 0,
            category: product.category ?? null,
            listing_type: product.listing_type ?? null,
            shop_id: product.shops?.id ?? null,
            shop_name: product.shops?.shop_name ?? null,
            vendor_id: product.shops?.user_id ?? null,
            created_at: new Date().toISOString(),
          },
          ...wishlistItems,
        ];
        set({
          wishlistItems: updated,
          wishlistCount: updated.length,
          lastSync: new Date(),
        });
        get().saveToStorage();
        return { success: true };
      },

      removeFromWishlist: (productId) => {
        const updated = get().wishlistItems.filter((i) => i.id !== productId);
        set({
          wishlistItems: updated,
          wishlistCount: updated.length,
          lastSync: new Date(),
        });
        get().saveToStorage();
        return { success: true };
      },

      isInWishlist: (productId) =>
        get().wishlistItems.some((i) => i.id === productId),

      // Move to cart (best-effort)
      moveToCart: async (productId, quantity = 1) => {
        try {
          const cartStore = await import("./realtime-cart-store");
          const res = await cartStore.default
            .getState()
            .addToCart(productId, quantity);
          if (res?.success) {
            get().removeFromWishlist(productId);
            return { success: true };
          }
          return { success: false, error: "Failed to add to cart" };
        } catch (e) {
          return { success: false, error: e?.message || "Failed to move" };
        }
      },

      // Filters/Stats (minimal)
      getFilteredItems: () => get().wishlistItems,
      getWishlistStats: () => {
        const items = get().wishlistItems;
        const totalValue = items.reduce(
          (sum, i) => sum + Number(i.price || 0),
          0
        );
        const availableItems = items.filter(
          (i) => (i.quantity || 0) > 0
        ).length;
        const outOfStockItems = items.length - availableItems;
        return {
          totalItems: items.length,
          totalValue,
          availableItems,
          outOfStockItems,
          categoriesCount: new Set(items.map((i) => i.category).filter(Boolean))
            .size,
          vendorsCount: new Set(items.map((i) => i.vendor_id).filter(Boolean))
            .size,
          lastUpdated: get().lastSync,
        };
      },

      // Optional refresh against live listings
      validateWishlistItems: async () => {
        const state = get();
        if (!state.wishlistItems.length) return;
        try {
          const ids = state.wishlistItems.map((i) => i.id);
          const { data, error } = await supabase
            .from("listings")
            .select(
              "id,title,price,quantity,is_active,listing_status,category,listing_type,shops(id,shop_name,user_id)"
            )
            .in("id", ids);
          if (error) return;
          const updated = state.wishlistItems.filter((item) => {
            const cur = data?.find((d) => d.id === item.id);
            if (!cur || !cur.is_active || cur.listing_status !== "active")
              return false;
            Object.assign(item, {
              title: cur.title,
              price: cur.price,
              quantity: cur.quantity,
              category: cur.category,
              listing_type: cur.listing_type,
              shop_id: cur.shops?.id,
              shop_name: cur.shops?.shop_name,
              vendor_id: cur.shops?.user_id,
            });
            return true;
          });
          set({
            wishlistItems: updated,
            wishlistCount: updated.length,
            lastSync: new Date(),
          });
          get().saveToStorage();
        } catch {}
      },

      // Refresh compatibility
      refreshWishlist: async () => {
        await get().validateWishlistItems();
      },

      // Reset
      resetWishlist: () => {
        const { userId } = get();
        if (userId) localStorage.removeItem(`wishlist_${userId}`);
        set({
          wishlistItems: [],
          wishlistCount: 0,
          loading: false,
          error: null,
          lastSync: null,
          isRealTimeConnected: false,
          userId: null,
        });
      },
    }),
    {
      name: "realtime-wishlist-store",
    }
  )
);

export default useWishlistStore;
