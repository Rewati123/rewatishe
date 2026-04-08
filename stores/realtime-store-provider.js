/**
 * @deprecated This module is deprecated. Use individual realtime store modules instead.
 * Unified Realtime Store Provider
 *  Manages multiple realtime stores with fallbacks
 */

import { useEffect, useRef, useState, useCallback } from "react";
import useAuthStore from "./authStore";

// Create fallback store that provides safe defaults
const createFallbackStore = () => () => ({
  initializeCart: () => Promise.resolve(),
  initializeWishlist: () => Promise.resolve(),
  initializeChat: () => Promise.resolve(),
  initializeNotifications: () => Promise.resolve(),
  initializeFollow: () => Promise.resolve(),
  resetCart: () => {},
  resetWishlist: () => {},
  resetChat: () => {},
  resetNotifications: () => {},
  resetFollow: () => {},
  refreshCart: () => Promise.resolve(),
  refreshWishlist: () => Promise.resolve(),
  refreshChat: () => Promise.resolve(),
  refreshNotifications: () => Promise.resolve(),
  refreshFollowData: () => Promise.resolve(),
  isRealTimeConnected: false,
  unreadCount: 0,
  cartCount: 0,
  cartTotal: 0,
  wishlistCount: 0,
  cartItems: [],
  wishlistItems: [],
  getCartSummary: () => ({ totalItems: 0, totalAmount: 0, vendorCount: 0 }),
  getWishlistStats: () => ({ totalItems: 0, totalValue: 0, availableItems: 0 }),
  getNotificationStats: () => ({ total: 0, unread: 0 }),
  getFollowStats: () => ({
    followingCount: 0,
    followersCount: 0,
    pendingRequestsCount: 0,
  }),
  getStatus: () => "not_following",
  items: [],
});

// Import stores with fallbacks using ES imports
let useCartStore,
  useWishlistStore,
  useChatStore,
  useNotificationStore,
  useFollowStore;
let useLegacyCartStore, useLegacyWishlistStore;

// Note: avoid dynamic imports with non-literal module paths here because
// bundlers (webpack) will emit "Critical dependency: the request of a
// dependency is an expression" when the import path cannot be statically
// analyzed. We use static requires below with try/catch fallbacks instead.

// Initialize stores synchronously with fallbacks
try {
  useFollowStore =
    require("./realtime-follow-store").default || createFallbackStore();
} catch {
  console.warn("Failed to load realtime-follow-store, using fallback");
  useFollowStore = createFallbackStore();
}

try {
  useCartStore =
    require("./realtime-cart-store").default || createFallbackStore();
} catch {
  console.warn("Failed to load realtime-cart-store, using fallback");
  useCartStore = createFallbackStore();
}

try {
  useWishlistStore =
    require("./realtime-wishlist-store").default || createFallbackStore();
} catch {
  console.warn("Failed to load realtime-wishlist-store, using fallback");
  useWishlistStore = createFallbackStore();
}

try {
  useChatStore =
    require("./realtime-chat-store").default || createFallbackStore();
} catch {
  console.warn("Failed to load realtime-chat-store, using fallback");
  useChatStore = createFallbackStore();
}

try {
  useNotificationStore =
    require("./realtime-notification-store").default || createFallbackStore();
} catch {
  console.warn("Failed to load realtime-notification-store, using fallback");
  useNotificationStore = createFallbackStore();
}

try {
  useLegacyCartStore = require("./cartStore").default || createFallbackStore();
} catch {
  console.warn("Failed to load cartStore, using fallback");
  useLegacyCartStore = createFallbackStore();
}

try {
  useLegacyWishlistStore =
    require("./wishlistStore").default || createFallbackStore();
} catch {
  console.warn("Failed to load wishlistStore, using fallback");
  useLegacyWishlistStore = createFallbackStore();
}

/**
 * Unified Realtime Store Manager
 * Manages initialization and cleanup of all realtime stores
 */
export const useRealtimeStoreManager = () => {
  const { user, isAuthenticated } = useAuthStore();
  const isInitializedRef = useRef(false);
  const cleanupFunctionsRef = useRef([]);

  // Store actions with safety checks
  const initializeCart = useCartStore
    ? useCartStore((state) => state.initializeCart)
    : () => Promise.resolve();
  const initializeWishlist = useWishlistStore
    ? useWishlistStore((state) => state.initializeWishlist)
    : () => Promise.resolve();
  const initializeChat = useChatStore
    ? useChatStore((state) => state.initializeChat)
    : () => Promise.resolve();
  const initializeNotifications = useNotificationStore
    ? useNotificationStore((state) => state.initializeNotifications)
    : () => Promise.resolve();
  const initializeFollow = useFollowStore
    ? useFollowStore((state) => state.initializeFollow)
    : () => Promise.resolve();

  const resetCart = useCartStore
    ? useCartStore((state) => state.resetCart)
    : () => {};
  const resetWishlist = useWishlistStore
    ? useWishlistStore((state) => state.resetWishlist)
    : () => {};
  const resetChat = useChatStore
    ? useChatStore((state) => state.resetChat)
    : () => {};
  const resetNotifications = useNotificationStore
    ? useNotificationStore((state) => state.resetNotifications)
    : () => {};
  const resetFollow = useFollowStore
    ? useFollowStore((state) => state.resetFollow)
    : () => {};

  /**
   * Initialize all realtime stores for authenticated user
   */
  const initializeAllStores = async (userId) => {
    if (!userId || isInitializedRef.current) return;

    try {
      // Initialize all stores in parallel for better performance
      await Promise.allSettled([
        initializeCart(userId),
        initializeWishlist(userId),
        initializeChat(userId),
        initializeNotifications(userId),
        initializeFollow(userId),
      ]);

      isInitializedRef.current = true;
    } catch (error) {
      console.error("❌ Error initializing realtime stores:", error);
    }
  };

  /**
   * Reset all realtime stores
   */
  const resetAllStores = () => {
    resetCart();
    resetWishlist();
    resetChat();
    resetNotifications();
    resetFollow();

    isInitializedRef.current = false;
  };

  /**
   * Refresh all stores data
   */
  const refreshAllStores = async () => {
    if (!user?.id) return;

    const refreshCart = useCartStore.getState().refreshCart;
    const refreshWishlist = useWishlistStore.getState().refreshWishlist;
    const refreshChat = useChatStore.getState().refreshChat;
    const refreshNotifications =
      useNotificationStore.getState().refreshNotifications;
    const refreshFollow = useFollowStore.getState().refreshFollowData;

    try {
      await Promise.allSettled([
        refreshCart(),
        refreshWishlist(),
        refreshChat(),
        refreshNotifications(),
        refreshFollow(),
      ]);
    } catch (error) {
      console.error("❌ Error refreshing stores:", error);
    }
  };

  /**
   * Get realtime connection status for all stores
   */
  const getConnectionStatus = () => {
    const cartConnected = useCartStore.getState().isRealTimeConnected;
    const wishlistConnected = useWishlistStore.getState().isRealTimeConnected;
    const chatConnected = useChatStore.getState().isRealTimeConnected;
    const notificationsConnected =
      useNotificationStore.getState().isRealTimeConnected;
    const followConnected = useFollowStore.getState().isRealTimeConnected;

    return {
      cart: cartConnected,
      wishlist: wishlistConnected,
      chat: chatConnected,
      notifications: notificationsConnected,
      follow: followConnected,
      allConnected:
        cartConnected &&
        wishlistConnected &&
        chatConnected &&
        notificationsConnected &&
        followConnected,
      connectedCount: [
        cartConnected,
        wishlistConnected,
        chatConnected,
        notificationsConnected,
        followConnected,
      ].filter(Boolean).length,
    };
  };

  /**
   * Get aggregated stats from all stores
   */
  const getAggregatedStats = () => {
    const cartStats = useCartStore.getState().getCartSummary();
    const wishlistStats = useWishlistStore.getState().getWishlistStats();
    const notificationStats = useNotificationStore
      .getState()
      .getNotificationStats();
    const chatUnreadCount = useChatStore.getState().unreadCount;
    const followStats = useFollowStore.getState().getFollowStats();

    return {
      cart: {
        itemCount: cartStats.totalItems,
        totalValue: cartStats.totalAmount,
        vendorCount: cartStats.vendorCount,
      },
      wishlist: {
        itemCount: wishlistStats.totalItems,
        totalValue: wishlistStats.totalValue,
        availableItems: wishlistStats.availableItems,
      },
      notifications: {
        total: notificationStats.total,
        unread: notificationStats.unread,
      },
      chat: {
        unreadMessages: chatUnreadCount,
      },
      follow: {
        followingCount: followStats.followingCount,
        followersCount: followStats.followersCount,
        pendingRequests: followStats.pendingRequestsCount,
      },
      totalUnreadItems:
        notificationStats.unread +
        chatUnreadCount +
        followStats.pendingRequestsCount,
    };
  };

  // Initialize stores when user authenticates
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      initializeAllStores(user.id);

      // Initialize legacy stores with realtime - with proper error handling
      const initLegacyStores = async () => {
        try {
          const [cartModule, wishlistModule] = await Promise.allSettled([
            import("@/stores/cartStore"),
            import("@/stores/wishlistStore"),
          ]);

          // Handle cart store
          if (cartModule.status === "fulfilled" && cartModule.value?.default) {
            const useCartStore = cartModule.value.default;
            if (typeof useCartStore === "function") {
              const cartState = useCartStore.getState();
              if (cartState && typeof cartState.initRealtime === "function") {
                cartState.initRealtime();
              }
            }
          }

          // Handle wishlist store
          if (
            wishlistModule.status === "fulfilled" &&
            wishlistModule.value?.default
          ) {
            const useWishlistStore = wishlistModule.value.default;
            if (typeof useWishlistStore === "function") {
              const wishlistState = useWishlistStore.getState();
              if (
                wishlistState &&
                typeof wishlistState.initRealtime === "function"
              ) {
                wishlistState.initRealtime();
              }
            }
          }
        } catch (error) {
          console.warn("Failed to initialize legacy stores:", error);
        }
      };

      initLegacyStores();
    } else if (!isAuthenticated) {
      resetAllStores();
    }

    return () => {
      // Cleanup on unmount
      if (!isAuthenticated) {
        resetAllStores();
      }
    };
  }, [isAuthenticated, user?.id]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      resetAllStores();
    };
  }, []);

  return {
    isInitialized: isInitializedRef.current,
    initializeAllStores,
    resetAllStores,
    refreshAllStores,
    getConnectionStatus,
    getAggregatedStats,
  };
};

/**
 * Hook to access individual store states
 */
export const useRealtimeStores = () => {
  // Safe store usage with fallbacks
  const cartStoreState = useCartStore
    ? useCartStore()
    : createFallbackStore()();
  const wishlistStoreState = useWishlistStore
    ? useWishlistStore()
    : createFallbackStore()();
  const chatStoreState = useChatStore
    ? useChatStore()
    : createFallbackStore()();
  const notificationStoreState = useNotificationStore
    ? useNotificationStore()
    : createFallbackStore()();
  const followStoreState = useFollowStore
    ? useFollowStore()
    : createFallbackStore()();

  // Cart
  const {
    cartItems = [],
    cartTotal = 0,
    cartCount = 0,
    addToCart = () => {},
    updateCartItem = () => {},
    removeFromCart = () => {},
    clearCart = () => {},
    isInCart = () => false,
    getCartSummary = () => ({ totalItems: 0, totalAmount: 0, vendorCount: 0 }),
  } = cartStoreState;

  // Wishlist
  const {
    wishlistItems = [],
    wishlistCount = 0,
    addToWishlist = () => {},
    removeFromWishlist = () => {},
    isInWishlist = () => false,
    moveToCart = () => {},
    getFilteredItems: getFilteredWishlistItems = () => [],
    getWishlistStats = () => ({
      totalItems: 0,
      totalValue: 0,
      availableItems: 0,
    }),
  } = wishlistStoreState;

  // Chat
  const {
    conversations = [],
    currentConversation = null,
    messages = [],
    unreadCount: chatUnreadCount = 0,
    createConversation = () => {},
    openConversation = () => {},
    sendMessage = () => {},
    messageText = "",
    setMessageText = () => {},
  } = chatStoreState;

  // Notifications
  const {
    notifications = [],
    unreadCount: notificationUnreadCount = 0,
    markAsRead = () => {},
    markAllAsRead = () => {},
    deleteNotification = () => {},
    getUnreadNotifications = () => [],
    getRecentNotifications = () => [],
  } = notificationStoreState;

  // Follow
  const {
    following = [],
    followers = [],
    followRequests = { sent: [], received: [] },
    suggestions = [],
    followingCount = 0,
    followersCount = 0,
    pendingRequestsCount = 0,
    sendFollowRequest = () => {},
    acceptFollowRequest = () => {},
    rejectFollowRequest = () => {},
    withdrawFollowRequest = () => {},
    unfollowUser = () => {},
    removeFollower = () => {},
    searchUsers = () => {},
    getFollowStatus = () => "not_following",
    getFilteredResults = () => [],
  } = followStoreState;

  return {
    // Cart
    cart: {
      items: cartItems,
      total: cartTotal,
      count: cartCount,
      addItem: addToCart,
      updateItem: updateCartItem,
      removeItem: removeFromCart,
      clear: clearCart,
      isInCart,
      getSummary: getCartSummary,
    },

    // Wishlist
    wishlist: {
      items: wishlistItems,
      count: wishlistCount,
      addItem: addToWishlist,
      removeItem: removeFromWishlist,
      isInWishlist,
      moveToCart,
      getFilteredItems: getFilteredWishlistItems,
      getStats: getWishlistStats,
    },

    // Chat
    chat: {
      conversations,
      currentConversation,
      messages,
      unreadCount: chatUnreadCount,
      createConversation,
      openConversation,
      sendMessage,
      messageText,
      setMessageText,
    },

    // Notifications
    notifications: {
      items: notifications,
      unreadCount: notificationUnreadCount,
      markAsRead,
      markAllAsRead,
      deleteNotification,
      getUnread: getUnreadNotifications,
      getRecent: getRecentNotifications,
    },

    // Follow
    follow: {
      following,
      followers,
      followRequests,
      suggestions,
      followingCount,
      followersCount,
      pendingRequestsCount,
      sendRequest: sendFollowRequest,
      acceptRequest: acceptFollowRequest,
      rejectRequest: rejectFollowRequest,
      withdrawRequest: withdrawFollowRequest,
      unfollow: unfollowUser,
      removeFollower,
      searchUsers,
      getStatus: getFollowStatus,
      getFilteredResults,
    },
  };
};

/**
 * Hook for realtime connection monitoring
 */
export const useRealtimeConnection = () => {
  const cartConnected = useCartStore
    ? useCartStore((state) => state.isRealTimeConnected)
    : false;
  const wishlistConnected = useWishlistStore
    ? useWishlistStore((state) => state.isRealTimeConnected)
    : false;
  const chatConnected = useChatStore
    ? useChatStore((state) => state.isRealTimeConnected)
    : false;
  const notificationsConnected = useNotificationStore
    ? useNotificationStore((state) => state.isRealTimeConnected)
    : false;
  const followConnected = useFollowStore
    ? useFollowStore((state) => state.isRealTimeConnected)
    : false;

  const connectionStatus = {
    cart: cartConnected,
    wishlist: wishlistConnected,
    chat: chatConnected,
    notifications: notificationsConnected,
    follow: followConnected,
    allConnected:
      cartConnected &&
      wishlistConnected &&
      chatConnected &&
      notificationsConnected &&
      followConnected,
    connectedCount: [
      cartConnected,
      wishlistConnected,
      chatConnected,
      notificationsConnected,
      followConnected,
    ].filter(Boolean).length,
    totalCount: 5,
  };

  return connectionStatus;
};

/**
 * Hook for combined unread counts
 */
export const useUnreadCounts = () => {
  const notificationUnreadCount = useNotificationStore
    ? useNotificationStore((state) => state.unreadCount)
    : 0;
  const chatUnreadCount = useChatStore
    ? useChatStore((state) => state.unreadCount)
    : 0;
  const followRequestsCount = useFollowStore
    ? useFollowStore((state) => state.pendingRequestsCount)
    : 0;

  return {
    notifications: notificationUnreadCount,
    chat: chatUnreadCount,
    followRequests: followRequestsCount,
    total: notificationUnreadCount + chatUnreadCount + followRequestsCount,
  };
};

/**
 * Hook for aggregated store stats
 */
export const useStoreStats = () => {
  // Realtime stores
  const cartCountRT = useCartStore((state) => state.cartCount);
  const cartTotalRT = useCartStore((state) => state.cartTotal);
  const wishlistCountRT = useWishlistStore((state) => state.wishlistCount);

  // Legacy stores (fallback)
  const legacyCartItems = useLegacyCartStore((state) => state.items);
  const legacyWishlistItems = useLegacyWishlistStore((state) => state.items);

  const legacyCartCount = Array.isArray(legacyCartItems)
    ? legacyCartItems.reduce((sum, item) => sum + (item.quantity || 1), 0)
    : 0;
  const legacyCartTotal = Array.isArray(legacyCartItems)
    ? legacyCartItems.reduce(
        (sum, item) =>
          sum + (item.sale_price || item.price || 0) * (item.quantity || 1),
        0
      )
    : 0;
  const legacyWishlistCount = Array.isArray(legacyWishlistItems)
    ? legacyWishlistItems.length
    : 0;

  const notificationUnreadCount = useNotificationStore(
    (state) => state.unreadCount
  );
  const chatUnreadCount = useChatStore((state) => state.unreadCount);
  const followingCount = useFollowStore((state) => state.followingCount);
  const followersCount = useFollowStore((state) => state.followersCount);
  const followRequestsCount = useFollowStore(
    (state) => state.pendingRequestsCount
  );

  const finalCartCount = (cartCountRT || 0) > 0 ? cartCountRT : legacyCartCount;
  const finalCartTotal = (cartTotalRT || 0) > 0 ? cartTotalRT : legacyCartTotal;
  const finalWishlistCount =
    (wishlistCountRT || 0) > 0 ? wishlistCountRT : legacyWishlistCount;

  return {
    cart: { count: finalCartCount, total: finalCartTotal },
    wishlist: { count: finalWishlistCount },
    notifications: { unread: notificationUnreadCount },
    chat: { unread: chatUnreadCount },
    follow: {
      following: followingCount,
      followers: followersCount,
      requests: followRequestsCount,
    },
    totalUnread:
      notificationUnreadCount + chatUnreadCount + followRequestsCount,
  };
};

export default {
  useRealtimeStoreManager,
  useRealtimeStores,
  useRealtimeConnection,
  useUnreadCounts,
  useStoreStats,
};
