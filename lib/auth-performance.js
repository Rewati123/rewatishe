/**
 * 🚀 SHEconomy Authentication Performance Optimizations
 *
 * This file contains the optimizations applied to fix the authentication delay issues
 * that were causing slow session detection on browser refresh.
 */

export const AUTH_PERFORMANCE_CONFIG = {
  // Cache durations (in milliseconds)
  SESSION_CACHE_DURATION: 120000, // 2 minutes (was 30 seconds)
  COOKIE_RESTORATION_TIMEOUT: 2000, // 2 seconds for cookie restoration
  SESSION_CHECK_TIMEOUT: 3000, // 3 seconds for fallback session check (was 8 seconds)

  // Authentication flow optimizations
  ENABLE_FAST_COOKIE_RESTORE: true,
  ENABLE_IMMEDIATE_UI_UPDATES: true,
  ENABLE_BACKGROUND_PROFILE_LOADING: true,
  ENABLE_DEFERRED_AUTH_LISTENER: true,

  // UI performance settings
  ENABLE_AUTH_STATE_MEMOIZATION: true,
  ENABLE_MICROTASK_INIT: true,
  SKIP_CONSISTENCY_CHECKS_ON_INIT: true,

  // Middleware optimizations
  ENABLE_QUICK_COOKIE_CHECK: true,
  SKIP_AUTH_FOR_NO_COOKIES: true,

  // Debug settings
  LOG_PERFORMANCE_METRICS: process.env.NODE_ENV === "development",
  LOG_AUTH_TIMING: process.env.NODE_ENV === "development",
};

/**
 * Performance metrics tracking for authentication flow
 */
export const createAuthMetrics = () => {
  const startTime = performance.now();

  return {
    markSessionRestored: () => {
      const sessionTime = performance.now() - startTime;
      if (AUTH_PERFORMANCE_CONFIG.LOG_AUTH_TIMING) {
        console.log(`🚀 Auth: Session restored in ${sessionTime.toFixed(2)}ms`);
      }
      return sessionTime;
    },

    markUIUpdated: () => {
      const uiTime = performance.now() - startTime;
      if (AUTH_PERFORMANCE_CONFIG.LOG_AUTH_TIMING) {
        console.log(`🎯 Auth: UI updated in ${uiTime.toFixed(2)}ms`);
      }
      return uiTime;
    },

    markProfileLoaded: () => {
      const profileTime = performance.now() - startTime;
      if (AUTH_PERFORMANCE_CONFIG.LOG_AUTH_TIMING) {
        console.log(`👤 Auth: Profile loaded in ${profileTime.toFixed(2)}ms`);
      }
      return profileTime;
    },

    getTotalTime: () => performance.now() - startTime,
  };
};
