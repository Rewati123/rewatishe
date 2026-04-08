"use client"

// Store hooks to prevent chunk loading errors
export const useStoreStats = () => ({
  cart: { count: 0 },
  wishlist: { count: 0 }
});

export const useUnreadCounts = () => ({
  notifications: 0
});