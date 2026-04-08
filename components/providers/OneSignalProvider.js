/**
 * OneSignal Provider Component
 * Handles OneSignal SDK initialization and user subscription management
 * Optimized for OneSignal v16 API with automatic permission handling
 */

"use client";

import { useEffect, useRef, useCallback } from "react";
import useAuthStore from "@/stores/authStore";
// Note: useAuthStore.getState() is used in module-level helpers below —
// the React hook is intentionally NOT called inside the component since
// user/isAuthenticated are not consumed in any effect or render output.
import authEventBus, { AUTH_EVENTS } from "@/lib/events/auth-event-bus";

// Configuration constants
// Use self-hosted SDK to avoid ad-blocker issues (ERR_BLOCKED_BY_CLIENT)
// Falls back to CDN if self-hosted version fails
const ONESIGNAL_SDK_URLS = [
  "/onesignal-sdk/OneSignalSDK.page.js", // Self-hosted (primary)
  "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js", // CDN fallback
];
const SDK_SCRIPT_ID = "onesignal-sdk";

// Browser detection
const isFirefox =
  typeof navigator !== "undefined" && /firefox/i.test(navigator.userAgent);

// Timing constants (in milliseconds) - Firefox needs longer timeouts
const TIMING = {
  INITIALIZATION_DELAY: 2000,
  TAG_SETTING_DELAY: 3000,
  AUTO_PERMISSION_DELAY: 5000,
  RETRY_DELAY: 1500,
  MAX_RETRIES: 2,
  SDK_LOAD_TIMEOUT: isFirefox ? 20000 : 10000, // Firefox needs more time
  FIREFOX_SDK_RETRY_DELAY: 3000,
};

const PENDING_TAG_STORAGE_KEY = "onesignal_pending_tags_v1";

const isSetPropertyError = (error) =>
  typeof error?.message === "string" && error.message.includes("set-property");

const sanitizeTagValues = (tags = {}) => {
  return Object.entries(tags).reduce((acc, [key, value]) => {
    if (value === undefined || value === null) {
      return acc;
    }
    acc[key] = String(value);
    return acc;
  }, {});
};

const hasObjectEntries = (obj) =>
  !!obj && typeof obj === "object" && Object.keys(obj).length > 0;

// Module-level pending tags storage and helpers
let pendingTags = {};
let hasLoadedPendingTags = false;
let pendingFlushTimeout = null;
let isFlushInProgress = false;
let lastTagOperationTimestamp = {};

// Debounce helper to prevent rapid duplicate operations
const shouldSkipOperation = (scope, tags) => {
  const tagKey = `${scope}:${JSON.stringify(tags)}`;
  const now = Date.now();
  const lastOperation = lastTagOperationTimestamp[tagKey];

  // Skip if same operation within last 5 seconds
  if (lastOperation && now - lastOperation < 5000) {
    console.log(`⏭️ Skipping duplicate ${scope} tag operation (debounced)`);
    return true;
  }

  lastTagOperationTimestamp[tagKey] = now;
  return false;
};

const savePendingTags = (pending) => {
  if (typeof window === "undefined") return;

  try {
    if (hasObjectEntries(pending)) {
      window.localStorage.setItem(
        PENDING_TAG_STORAGE_KEY,
        JSON.stringify(pending),
      );
    } else {
      window.localStorage.removeItem(PENDING_TAG_STORAGE_KEY);
    }
  } catch (error) {
    console.warn("⚠️ Failed to persist OneSignal pending tags:", error);
  }
};

const queuePendingTags = (scope, tags) => {
  if (!tags || !hasObjectEntries(tags)) return;

  const sanitized = sanitizeTagValues(tags);
  if (!hasObjectEntries(sanitized)) return;

  pendingTags[scope] = {
    ...(pendingTags[scope] || {}),
    ...sanitized,
  };
  savePendingTags(pendingTags);
  schedulePendingFlush();
};

const clearPendingTags = (scope, keys = []) => {
  const current = pendingTags[scope];
  if (!current) return;

  if (!Array.isArray(keys) || keys.length === 0) {
    delete pendingTags[scope];
    savePendingTags(pendingTags);
    return;
  }

  for (const key of keys) {
    delete current[key];
  }

  if (Object.keys(current).length === 0) {
    delete pendingTags[scope];
  } else {
    pendingTags[scope] = current;
  }

  savePendingTags(pendingTags);
};

const isPushSubscriptionReady = () => {
  if (typeof window === "undefined") return false;
  const subscription = window.OneSignal?.User?.PushSubscription;
  // Check if user is opted in OR if we can still set tags (OneSignal allows tags without push subscription)
  return Boolean(subscription && (subscription.optedIn || subscription.id));
};

const applyTagsWithFallback = async (tags) => {
  if (typeof window === "undefined" || !window.OneSignal?.User) {
    console.warn("⚠️ OneSignal.User not available for tag application");
    return false;
  }

  const sanitized = sanitizeTagValues(tags);
  if (!hasObjectEntries(sanitized)) {
    return true;
  }

  // First, try bulk addTags method
  if (typeof window.OneSignal.User.addTags === "function") {
    try {
      const result = await retryOperation(
        () => window.OneSignal.User.addTags(sanitized),
        2,
      );
      if (result?.success || result?.conflict) {
        console.log(
          "✅ Bulk tag update successful (including resolved conflicts)",
        );
        return true;
      }
      console.log("✅ Bulk tag update successful");
      return true;
    } catch (error) {
      if (
        error.message?.includes("409") ||
        error.message?.includes("Conflict")
      ) {
        console.warn(
          "⚠️ OneSignal bulk tags conflict - tags may already exist",
        );
        return true; // Consider conflicts as success since tags exist
      }

      if (!isSetPropertyError(error)) {
        throw error;
      }
      console.warn(
        "⚠️ OneSignal bulk tag update failed, attempting granular fallback:",
        error.message,
      );
    }
  }

  // Fallback to individual tag operations
  const operations = [];
  let successCount = 0;

  if (typeof window.OneSignal?.User?.setProperty === "function") {
    for (const [key, value] of Object.entries(sanitized)) {
      operations.push(async () => {
        try {
          const result = await retryOperation(
            () => window.OneSignal.User.setProperty(`tags.${key}`, value),
            2,
          );
          if (result?.success || result?.conflict) {
            successCount++;
            return true;
          }
          successCount++;
          return true;
        } catch (error) {
          if (
            error.message?.includes("409") ||
            error.message?.includes("Conflict")
          ) {
            console.warn(`⚠️ Tag "${key}" conflict - may already exist`);
            successCount++; // Count conflicts as success
            return true;
          }
          console.warn(`⚠️ Failed to set tag "${key}":`, error.message);
          return false;
        }
      });
    }
  } else if (typeof window.OneSignal?.User?.addTag === "function") {
    for (const [key, value] of Object.entries(sanitized)) {
      operations.push(async () => {
        try {
          const result = await retryOperation(
            () => window.OneSignal.User.addTag(key, value),
            2,
          );
          if (result?.success || result?.conflict) {
            successCount++;
            return true;
          }
          successCount++;
          return true;
        } catch (error) {
          if (
            error.message?.includes("409") ||
            error.message?.includes("Conflict")
          ) {
            console.warn(`⚠️ Tag "${key}" conflict - may already exist`);
            successCount++; // Count conflicts as success
            return true;
          }
          console.warn(`⚠️ Failed to add tag "${key}":`, error.message);
          return false;
        }
      });
    }
  } else {
    console.warn("⚠️ No OneSignal tag methods available for fallback");
    return false;
  }

  // Execute operations in parallel with some delay
  const results = await Promise.allSettled(operations.map((op) => op()));

  const totalTags = Object.keys(sanitized).length;
  console.log(
    `📊 Tag application results: ${successCount}/${totalTags} successful`,
  );

  // Consider it successful if at least 80% of tags were applied
  return successCount >= Math.ceil(totalTags * 0.8);
};

const flushPendingTags = async () => {
  // Prevent concurrent flush operations
  if (isFlushInProgress) {
    console.log("⏳ Flush already in progress, skipping duplicate call");
    return false;
  }

  // Allow flushing even without push subscription for OneSignal v16
  if (!isOneSignalReady()) {
    return false;
  }

  if (!hasLoadedPendingTags) {
    return false;
  }

  const scopes = Object.keys(pendingTags);
  if (scopes.length === 0) {
    return true;
  }

  isFlushInProgress = true;
  let flushedAny = false;

  for (const scope of scopes) {
    const tags = pendingTags[scope];
    if (!hasObjectEntries(tags)) {
      delete pendingTags[scope];
      continue;
    }

    try {
      const applied = await applyTagsWithFallback(tags);
      if (applied) {
        console.log(`✅ Successfully flushed pending tags for scope: ${scope}`);
        delete pendingTags[scope];
        flushedAny = true;
      }
    } catch (error) {
      if (
        error.message?.includes("409") ||
        error.message?.includes("Conflict")
      ) {
        console.log(
          `ℹ️ Pending tags for ${scope} already exist - treating as success`,
        );
        delete pendingTags[scope];
        flushedAny = true;
      } else if (isSetPropertyError(error)) {
        console.warn(
          `⚠️ Pending OneSignal tags for ${scope} still failing:`,
          error,
        );
      } else {
        console.error(
          `❌ Failed to apply pending OneSignal tags for ${scope}:`,
          error,
        );
      }
    }
  }

  savePendingTags(pendingTags);
  isFlushInProgress = false;
  return flushedAny;
};

const schedulePendingFlush = () => {
  if (pendingFlushTimeout) return;

  pendingFlushTimeout = setTimeout(async () => {
    pendingFlushTimeout = null;
    await flushPendingTags();
  }, TIMING.TAG_SETTING_DELAY);
};

async function retryOperation(operation, maxRetries = TIMING.MAX_RETRIES) {
  let lastError;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      // Don't retry certain errors - treat conflicts as success
      if (
        error?.message?.includes("409") ||
        error?.message?.includes("Conflict")
      ) {
        console.warn(
          `ℹ️ Conflict detected on attempt ${attempt} - treating as success:`,
          error?.message || error,
        );
        // For conflicts, we'll return a success indicator since the tag likely already exists
        return { success: true, conflict: true };
      }

      if (error?.message?.includes("is not a function")) {
        console.warn(
          `⚠️ Method not available on attempt ${attempt}:`,
          error?.message || error,
        );
        throw error;
      }

      if (attempt < maxRetries) {
        console.warn(
          `⚠️ Retrying operation (${attempt}/${maxRetries}):`,
          error?.message || error,
        );
        await new Promise((resolve) =>
          setTimeout(resolve, TIMING.RETRY_DELAY * attempt),
        );
      }
    }
  }

  throw lastError;
}

// OneSignal configuration
const ONESIGNAL_CONFIG = {
  appId:
    process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID ||
    "d73ae4bf-ef39-4e2c-b30f-00734d13d3b0",
  safari_web_id:
    process.env.NEXT_PUBLIC_ONESIGNAL_SAFARI_WEB_ID ||
    "web.onesignal.auto.0d123f70-12e5-49b1-a758-f1abcc853120",
  notifyButton: { enable: false },
  allowLocalhostAsSecureOrigin: process.env.NODE_ENV === "development",
};

// Analytics configuration
const ANALYTICS_CONFIG = {
  // Disabled by default in development, enabled in production
  enabled:
    process.env.NODE_ENV === "production" ||
    process.env.NEXT_PUBLIC_ENABLE_ANALYTICS === "true",
  endpoints: {
    GUEST_SUBSCRIPTION: "/api/analytics/guest-subscription",
    AUTO_SUBSCRIPTION: "/api/analytics/auto-subscription",
    PERMISSION_DENIAL: "/api/analytics/permission-denial",
  },
};

// API endpoints
const API_ENDPOINTS = {
  USER_PREFERENCES: "/api/user/notification-preferences",
};

export default function OneSignalProvider({ children }) {
  const initializationRef = useRef(false);
  const authEventListenersRef = useRef([]);

  useEffect(() => {
    if (typeof window !== "undefined" && !initializationRef.current) {
      initializationRef.current = true;
      initializeOneSignal();
    }
  }, []);

  // ===================================
  // AUTH EVENT LISTENERS (Decoupled)
  // ===================================
  useEffect(() => {
    if (typeof window === "undefined") return;

    console.log("🔔 OneSignal: Registering auth event listeners");

    // Listen for guest → authenticated transition
    const unsubGuestToAuth = authEventBus.on(
      AUTH_EVENTS.GUEST_TO_AUTHENTICATED,
      async ({ user }) => {
        console.log("🔔 OneSignal Event: Guest to authenticated transition", {
          userId: user.id,
        });

        try {
          if (window.OneSignal?.User) {
            await handleAuthenticatedUser(user);
            console.log(
              "✅ OneSignal Event: User tags updated for authenticated user",
            );
          }
        } catch (error) {
          console.error(
            "❌ OneSignal Event: Failed to handle authenticated user:",
            error,
          );
        }
      },
      { priority: 5 },
    );

    // Listen for sign in (covers all sign-in scenarios)
    const unsubSignIn = authEventBus.on(
      AUTH_EVENTS.SIGNED_IN,
      async ({ user, wasGuest }) => {
        console.log("🔔 OneSignal Event: User signed in", {
          userId: user.id,
          wasGuest,
        });

        try {
          if (window.OneSignal?.User && !wasGuest) {
            // If not transitioning from guest, handle directly
            await handleAuthenticatedUser(user);
          }
        } catch (error) {
          console.error("❌ OneSignal Event: Failed to handle sign in:", error);
        }
      },
      { priority: 5 },
    );

    // Listen for sign out
    const unsubSignOut = authEventBus.on(
      AUTH_EVENTS.SIGNED_OUT,
      async () => {
        console.log("🔔 OneSignal Event: User signed out, setting guest tags");

        try {
          if (window.OneSignal?.User) {
            await handleGuestUser();
            console.log("✅ OneSignal Event: Guest tags set");
          }
        } catch (error) {
          console.error("❌ OneSignal Event: Failed to set guest tags:", error);
        }
      },
      { priority: 5 },
    );

    // Store unsubscribe functions
    authEventListenersRef.current = [
      unsubGuestToAuth,
      unsubSignIn,
      unsubSignOut,
    ];

    console.log("✅ OneSignal: Auth event listeners registered");

    // Cleanup on unmount
    return () => {
      console.log("🔔 OneSignal: Unregistering auth event listeners");
      authEventListenersRef.current.forEach((unsub) => unsub());
      authEventListenersRef.current = [];
    };
  }, []); // Run once on mount

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const stored = window.localStorage.getItem(PENDING_TAG_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (hasObjectEntries(parsed)) {
          pendingTags = parsed;
        }
      }
    } catch (error) {
      console.warn("⚠️ Failed to load pending OneSignal tags:", error);
    } finally {
      hasLoadedPendingTags = true;
      if (hasObjectEntries(pendingTags)) {
        schedulePendingFlush();
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      if (pendingFlushTimeout) {
        clearTimeout(pendingFlushTimeout);
        pendingFlushTimeout = null;
      }
    };
  }, []);

  // REMOVED: Old user/isAuthenticated effect - now handled by auth events
  // The auth event bus provides better decoupling and prevents race conditions

  const initializeOneSignal = useCallback(async () => {
    let retryCount = 0;
    const maxRetries = 3;

    while (retryCount < maxRetries) {
      try {
        console.log(
          `🔄 Initializing OneSignal (attempt ${retryCount + 1}/${maxRetries})`,
        );
        await loadOneSignalSDK();
        await configureOneSignal();
        await flushPendingTags();
        console.log("✅ OneSignal initialization completed successfully");
        return;
      } catch (error) {
        retryCount++;
        const errorMessage = error?.message || String(error);

        // Handle URL mismatch errors specially - don't retry as it won't help
        if (errorMessage.includes("Can only be used on:")) {
          const currentUrl = window.location.origin;
          console.error("❌ OneSignal URL mismatch - not retrying");
          console.warn(`   Current deployment URL: ${currentUrl}`);
          console.warn(`   Error: ${errorMessage}`);
          console.warn("📝 SETUP REQUIRED:");
          console.warn("   1. Go to your OneSignal dashboard");
          console.warn("   2. Go to Settings > Keys & IDs");
          console.warn(
            "   3. Update 'Site URL' or add to 'Additional URLs' field",
          );
          console.warn("   4. Refresh this page");
          return;
        }

        console.error(
          `❌ OneSignal initialization failed (attempt ${retryCount}/${maxRetries}):`,
          error,
        );

        if (retryCount >= maxRetries) {
          console.error(
            "❌ OneSignal initialization failed after all retries. Operating without push notifications.",
          );
          // Log the final error with more context
          console.error("Final error details:", {
            error: error.message,
            stack: error.stack,
            url: ONESIGNAL_SDK_URL,
            currentUrl: window.location.origin,
            userAgent: navigator.userAgent,
            timestamp: new Date().toISOString(),
            cspHeaders:
              document.querySelector(
                'meta[http-equiv="Content-Security-Policy"]',
              )?.content || "Not found",
          });
          return;
        }

        // Wait before retrying
        await new Promise((resolve) =>
          setTimeout(resolve, TIMING.RETRY_DELAY * retryCount),
        );
      }
    }
  }, []);

  return children;
}

const loadOneSignalSDK = async () => {
  // First, run network diagnostics
  await runNetworkDiagnostics();

  return new Promise((resolve, reject) => {
    if (document.getElementById(SDK_SCRIPT_ID)) {
      console.log("✅ OneSignal SDK already loaded");
      resolve();
      return;
    }

    // Check if OneSignal is already available globally
    if (window.OneSignal) {
      console.log("✅ OneSignal already available globally");
      resolve();
      return;
    }

    // Try loading from multiple sources (self-hosted first, then CDN)
    tryLoadFromSources(0, resolve, reject);
  });
};

const tryLoadFromSources = (sourceIndex, resolve, reject) => {
  if (sourceIndex >= ONESIGNAL_SDK_URLS.length) {
    reject(new Error("Failed to load OneSignal SDK from all sources"));
    return;
  }

  const sdkUrl = ONESIGNAL_SDK_URLS[sourceIndex];
  const isLocalSource = !sdkUrl.startsWith("http");

  console.log(
    `🔄 Loading OneSignal SDK from: ${
      isLocalSource ? "self-hosted" : "CDN"
    } (${sdkUrl})`,
  );

  const script = document.createElement("script");
  if (sourceIndex === 0) {
    script.id = SDK_SCRIPT_ID; // Only set ID for first attempt
  }
  script.src = sdkUrl;

  // Firefox-specific optimizations
  if (isFirefox) {
    script.defer = true;
    script.async = false; // Firefox handles async better with defer
    script.crossOrigin = "anonymous";
  } else {
    script.defer = true;
  }

  let timeoutHandle = null;
  let resolved = false;

  const cleanup = () => {
    if (timeoutHandle) {
      clearTimeout(timeoutHandle);
      timeoutHandle = null;
    }
  };

  const handleSuccess = () => {
    if (resolved) return;
    resolved = true;
    cleanup();
    console.log("✅ OneSignal SDK loaded successfully");

    // Firefox needs a small delay after SDK load
    if (isFirefox) {
      setTimeout(() => resolve(), 500);
    } else {
      resolve();
    }
  };

  const handleError = (error) => {
    if (resolved) return;
    resolved = true;
    cleanup();
    script.remove();

    const isBlockedByAdBlocker =
      error?.toString().includes("ERR_BLOCKED_BY_CLIENT") ||
      error?.target?.src?.includes("cdn.onesignal.com");

    console.warn(
      `⚠️ OneSignal SDK loading failed from ${sdkUrl}${
        isBlockedByAdBlocker ? " (likely blocked by ad blocker)" : ""
      }`,
      { sourceIndex, totalSources: ONESIGNAL_SDK_URLS.length },
    );

    // Try next source
    tryLoadFromSources(sourceIndex + 1, resolve, reject);
  };

  script.onload = handleSuccess;
  script.onerror = handleError;

  // Add timeout to detect hanging requests - longer for Firefox
  timeoutHandle = setTimeout(() => {
    if (resolved) return;

    console.warn(`⏱️ OneSignal SDK loading timeout from ${sdkUrl}`, {
      timeout: TIMING.SDK_LOAD_TIMEOUT,
    });

    handleError(new Error(`Timeout after ${TIMING.SDK_LOAD_TIMEOUT / 1000}s`));
  }, TIMING.SDK_LOAD_TIMEOUT);

  document.head.appendChild(script);
};

const runNetworkDiagnostics = async () => {
  try {
    console.log("🔍 Running OneSignal network diagnostics...");

    // Check if we can reach the OneSignal CDN
    const response = await fetch(ONESIGNAL_SDK_URL, {
      method: "HEAD",
      mode: "no-cors", // Avoid CORS issues for this diagnostic
    });

    console.log("✅ OneSignal CDN is reachable");

    // Check Content Security Policy
    const cspMeta = document.querySelector(
      'meta[http-equiv="Content-Security-Policy"]',
    );
    if (cspMeta) {
      console.log("🔍 Found CSP meta tag:", cspMeta.content);
    } else {
      console.log("ℹ️ No CSP meta tag found (using header-based CSP)");
    }

    // Check for common blocking scenarios
    if (navigator.onLine === false) {
      console.warn("⚠️ Browser reports offline status");
    }

    // Check if we're in a secure context
    if (!window.isSecureContext) {
      console.warn(
        "⚠️ Not in secure context - this may affect OneSignal functionality",
      );
    }
  } catch (error) {
    console.warn("⚠️ Network diagnostics failed:", error.message);
    console.log("ℹ️ This may indicate network connectivity issues");
  }
};

const configureOneSignal = async () => {
  window.OneSignalDeferred = window.OneSignalDeferred || [];

  return new Promise((resolve) => {
    window.OneSignalDeferred.push(async (OneSignal) => {
      try {
        await OneSignal.init(ONESIGNAL_CONFIG);
        setupEventListeners(OneSignal);
        await initializeUserState(OneSignal);
        scheduleAutoPermissionCheck();
        // Only flush after user state is initialized to avoid race conditions
        setTimeout(() => {
          flushPendingTags().catch((err) =>
            console.warn("⚠️ Deferred flush failed:", err),
          );
        }, TIMING.TAG_SETTING_DELAY);
        resolve();
      } catch (error) {
        const errorMessage = error?.message || String(error);

        // Handle URL mismatch errors gracefully
        if (errorMessage.includes("Can only be used on:")) {
          const currentUrl = window.location.origin;
          console.warn("⚠️ OneSignal URL mismatch detected");
          console.warn(`   Current URL: ${currentUrl}`);
          console.warn(`   Error: ${errorMessage}`);
          console.warn("📝 To fix this:");
          console.warn("   1. Go to your OneSignal dashboard");
          console.warn("   2. Go to Settings > Keys & IDs");
          console.warn(
            "   3. Add the current URL to the 'Site URL' and/or 'Additional URLs' field",
          );
          console.warn("   4. Refresh the page");
          console.log(
            "ℹ️ App will continue to function without push notifications until this is resolved",
          );
        } else {
          console.error("❌ OneSignal configuration failed:", error);
        }
        resolve();
      }
    });
  });
};

const setupEventListeners = (OneSignal) => {
  try {
    if (!OneSignal?.User?.PushSubscription) {
      console.warn(
        "⚠️ OneSignal.User.PushSubscription not available for event listener setup",
      );
      return;
    }

    if (
      typeof OneSignal.User.PushSubscription.addEventListener === "function"
    ) {
      OneSignal.User.PushSubscription.addEventListener(
        "change",
        async (event) => {
          if (event?.current?.optedIn) {
            await handleSubscriptionChange();
          }
        },
      );
    }

    // Suppress known OneSignal SDK error logs for 409 conflicts
    if (window.OneSignal?.Debug) {
      const originalLog = console.error;
      console.error = function (...args) {
        const message = args.join(" ");
        // Suppress 409 conflict errors - we handle these gracefully
        if (
          message.includes("409") &&
          message.includes("Conflict") &&
          message.includes("set-property")
        ) {
          console.log("ℹ️ OneSignal tag conflict handled (tags already exist)");
          return;
        }
        originalLog.apply(console, args);
      };
    }
  } catch (error) {
    console.warn(
      "⚠️ Failed to setup OneSignal event listeners:",
      error.message,
    );
  }
};

const handleSubscriptionChange = async () => {
  const { user: currentUser, isAuthenticated: isAuth } =
    useAuthStore.getState();

  if (currentUser && isAuth) {
    await updateUserPreferences(currentUser.id, { push_enabled: true });
  } else if (ANALYTICS_CONFIG.enabled) {
    await trackAnalytics(ANALYTICS_CONFIG.endpoints.GUEST_SUBSCRIPTION, {
      event: "guest_notification_subscription",
    });
  }

  await flushPendingTags();
};

const initializeUserState = async (OneSignal) => {
  const { user: currentUser, isAuthenticated: isAuth } =
    useAuthStore.getState();

  await new Promise((resolve) =>
    setTimeout(resolve, TIMING.INITIALIZATION_DELAY),
  );

  if (currentUser && isAuth) {
    await handleUserLogin(OneSignal, currentUser);
  } else {
    await setGuestUserTags();
  }

  await flushPendingTags();
};

const handleUserLogin = async (OneSignal, user) => {
  try {
    await OneSignal.login(user.id);
  } catch (error) {
    console.error("❌ Failed to login user:", error);
  }
};

const scheduleAutoPermissionCheck = () => {
  // IMPORTANT: Firefox requires user interaction for notification permission
  // Auto-prompting is not allowed in Firefox - we skip it entirely
  if (isFirefox) {
    console.log(
      "🦊 Firefox detected - notification permission requires user interaction",
    );
    console.log("ℹ️ Use the notification bell icon to enable notifications");
    return;
  }

  setTimeout(() => {
    checkAndRequestPermission();
  }, TIMING.AUTO_PERMISSION_DELAY);
};

const checkAndRequestPermission = async () => {
  try {
    if (!window.OneSignal?.User?.PushSubscription) {
      return;
    }

    const permission = Notification.permission;
    const isSubscribed = window.OneSignal?.User?.PushSubscription?.optedIn;

    // Skip auto-prompt in Firefox - it will fail
    if (isFirefox) {
      console.log("🦊 Firefox: Skipping auto-prompt (requires user gesture)");
      return;
    }

    if (permission === "default" && !isSubscribed) {
      const granted = await requestNotificationPermission();

      if (granted) {
        await handlePermissionGranted();
      } else if (ANALYTICS_CONFIG.enabled) {
        await trackAnalytics(ANALYTICS_CONFIG.endpoints.PERMISSION_DENIAL, {
          event: "permission_denied",
          method: "auto_prompt",
        });
      }
    }
  } catch (error) {
    console.error("❌ Permission check failed:", error);
  }
};

const requestNotificationPermission = async () => {
  try {
    // Check if we're in a user gesture context (required for Firefox)
    if (isFirefox && !document.hasFocus()) {
      console.warn("🦊 Firefox: Cannot request permission without user focus");
      return false;
    }

    const permission = await Notification.requestPermission();
    return permission === "granted";
  } catch (error) {
    console.error("❌ Permission request failed:", error);

    // Log specific Firefox errors
    if (isFirefox) {
      console.error("🦊 Firefox permission error:", error.message);
      console.log(
        "ℹ️ Firefox requires user interaction to request notifications",
      );
    }

    return false;
  }
};

const handlePermissionGranted = async () => {
  const { user: currentUser, isAuthenticated: isAuth } =
    useAuthStore.getState();

  if (currentUser && isAuth) {
    await updateUserPreferences(currentUser.id, {
      push_enabled: true,
      subscription_method: "auto_prompt",
    });
  } else if (ANALYTICS_CONFIG.enabled) {
    await trackAnalytics(ANALYTICS_CONFIG.endpoints.AUTO_SUBSCRIPTION, {
      event: "auto_subscription_granted",
    });
  }
};

const handleAuthenticatedUser = async (user) => {
  if (!isOneSignalReady() || !user) {
    console.warn("⚠️ OneSignal not ready or user not provided");
    return;
  }

  try {
    // Wait for SDK to be fully initialized (check internal state)
    let sdkReady = false;
    let attempts = 0;
    const maxAttempts = 10;

    while (!sdkReady && attempts < maxAttempts) {
      try {
        // Check if internal SDK state is accessible
        const testInit = window.OneSignal?.User?.PushSubscription;
        const testLogin = typeof window.OneSignal?.login === "function";
        sdkReady = testInit !== undefined && testLogin;

        if (!sdkReady) {
          await new Promise((resolve) => setTimeout(resolve, 200));
          attempts++;
        }
      } catch (e) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        attempts++;
      }
    }

    if (!sdkReady) {
      console.warn("⚠️ OneSignal SDK internal state not ready after waiting");
      // Queue tags for later
      const userTags = createUserTags(user);
      queuePendingTags("authenticated", userTags);
      return;
    }

    // Defensive check: ensure User object is available
    if (!window.OneSignal?.User) {
      console.warn("⚠️ OneSignal.User not initialized yet");
      return;
    }

    // In OneSignal v16, externalId is a property, not a method
    // Check safely to avoid accessing uninitialized internal state
    let currentExternalId = null;
    let externalIdCheckFailed = false;

    try {
      // Wait a bit more for SDK state to stabilize
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Check if externalId property exists and is accessible
      if (window.OneSignal?.User && "externalId" in window.OneSignal.User) {
        // Use Object.getOwnPropertyDescriptor to safely check if property is ready
        const descriptor = Object.getOwnPropertyDescriptor(
          window.OneSignal.User,
          "externalId",
        );
        if (descriptor) {
          currentExternalId = window.OneSignal.User.externalId || null;
        } else {
          externalIdCheckFailed = true;
        }
      } else {
        externalIdCheckFailed = true;
      }
    } catch (externalIdError) {
      console.warn(
        "⚠️ Could not access OneSignal.User.externalId (SDK internal state not ready):",
        externalIdError?.message,
      );
      externalIdCheckFailed = true;
      currentExternalId = null;
    }

    // Only return early if we successfully checked and ID matches
    // If check failed, proceed with login attempt
    if (!externalIdCheckFailed && currentExternalId === user.id) {
      console.log("🔄 User already logged in with correct external ID");
      return;
    }

    // Check if this was a guest user transitioning to authenticated
    const existingTags = await safeOneSignalOperation(() => getExistingTags());
    const wasGuest = existingTags?.user_type === "guest";

    // Handle smooth transition
    const transitionSuccess = await handleUserStateTransition(
      wasGuest ? "guest" : "unknown",
      "authenticated",
      user,
    );

    if (!transitionSuccess) {
      console.warn(
        "⚠️ Transition handling had issues, but continuing with tag updates",
      );
    }

    await setAuthenticatedUserTags(user, wasGuest);
    await flushPendingTags();

    // Track successful transition from guest to authenticated
    if (wasGuest) {
      console.log(
        "✅ Successfully transitioned from guest to authenticated user",
      );
    }
  } catch (error) {
    console.error("❌ Auth user handling failed:", error);

    // If authentication handling fails, queue the tags for retry
    if (user) {
      const userTags = createUserTags(user);
      queuePendingTags("authenticated", userTags);
      schedulePendingFlush();
    }
  }
};

const handleGuestUser = async () => {
  if (!isOneSignalReady()) {
    console.warn("⚠️ OneSignal not ready for guest user handling - will retry");
    // Queue for retry
    setTimeout(() => handleGuestUser(), TIMING.TAG_SETTING_DELAY);
    return;
  }

  try {
    // Add a small delay to ensure OneSignal is fully ready
    await new Promise((resolve) => setTimeout(resolve, 500));

    const existingTags = await getExistingTags();
    if (existingTags?.user_type === "guest") {
      console.log("🏷️ Guest user tags already set");
      return;
    }

    console.log("🏷️ Setting up guest user tags");
    await setGuestUserTags();
    await flushPendingTags();
  } catch (error) {
    console.error("❌ Guest user handling failed:", error);
    if (error.message?.includes("409") || error.message?.includes("Conflict")) {
      console.log("ℹ️ Tags may already exist - treating as success");
    }
  }
};

const setAuthenticatedUserTags = async (user, wasGuest = false) => {
  if (!user) return;

  const newTags = createUserTags(user);

  // Skip if duplicate operation (unless transitioning from guest)
  if (!wasGuest && shouldSkipOperation("authenticated", newTags)) {
    return;
  }

  if (!window.OneSignal?.User) {
    console.warn(
      "⚠️ OneSignal user context unavailable - queuing authenticated tag update",
    );
    queuePendingTags("authenticated", newTags);
    return;
  }

  let tagsToUpdate = {};

  try {
    // Add a delay to ensure OneSignal state is stable after login
    if (wasGuest) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }

    const existingTags = await safeOneSignalOperation(() => getExistingTags());

    // For guest-to-auth transitions, we want to force update critical tags
    if (wasGuest) {
      // Always update user_type, user_id, and user_role during transition
      tagsToUpdate = {
        user_type: newTags.user_type,
        user_id: newTags.user_id,
        user_role: newTags.user_role,
        last_login: newTags.last_login,
      };

      // Only add other tags if they're different
      const otherTags = getTagsToUpdate(existingTags, newTags);
      Object.assign(tagsToUpdate, otherTags);
    } else {
      tagsToUpdate = getTagsToUpdate(existingTags, newTags);
    }

    if (!hasObjectEntries(tagsToUpdate)) {
      console.log("🏷️ No tag updates needed for authenticated user");
      clearPendingTags("authenticated");
      return;
    }

    if (!hasOneSignalTagMethods()) {
      console.warn(
        "⚠️ OneSignal tag methods not available - queuing authenticated tag update",
      );
      queuePendingTags("authenticated", tagsToUpdate);
      return;
    }

    // For authenticated users, allow tag setting even without push subscription ready
    const hasSubscription = isPushSubscriptionReady();
    if (!hasSubscription) {
      console.log(
        "ℹ️ Setting authenticated tags without push subscription (will be available when user subscribes)",
      );
    }

    // Double-check tags haven't been set already (race condition protection)
    const recentTags = await safeOneSignalOperation(() => getExistingTags());
    const finalTagsToUpdate = getTagsToUpdate(recentTags, tagsToUpdate);

    if (!hasObjectEntries(finalTagsToUpdate)) {
      console.log("ℹ️ Tags were set by another operation, skipping");
      clearPendingTags("authenticated");
      return;
    }

    console.log("🏷️ Updating authenticated user tags:", finalTagsToUpdate);

    const applied = await applyTagsWithFallback(finalTagsToUpdate);

    if (applied) {
      console.log("✅ Authenticated tags applied successfully");
      clearPendingTags("authenticated", Object.keys(tagsToUpdate));
    } else {
      console.warn(
        "⚠️ Unable to apply all authenticated tags immediately, queuing for retry",
      );
      queuePendingTags("authenticated", tagsToUpdate);
    }
  } catch (error) {
    console.error("��� Failed to set auth tags:", error);

    if (error.message?.includes("409") || error.message?.includes("Conflict")) {
      console.log("ℹ️ Auth tags may already exist - treating as success");
      clearPendingTags("authenticated", Object.keys(tagsToUpdate));
      return;
    }

    if (hasObjectEntries(tagsToUpdate)) {
      console.warn("⚠️ Queuing authenticated tags for later retry");
      queuePendingTags("authenticated", tagsToUpdate);
    }

    if (isSetPropertyError(error)) {
      schedulePendingFlush();
    }
  }
};

const setGuestUserTags = async () => {
  if (typeof window === "undefined") return;

  const newTags = createGuestTags();

  // Skip if duplicate operation
  if (shouldSkipOperation("guest", newTags)) {
    return;
  }

  if (!window.OneSignal?.User) {
    console.warn(
      "⚠️ OneSignal user context unavailable - queuing guest tag update",
    );
    queuePendingTags("guest", newTags);
    return;
  }

  let tagsToUpdate = {};

  try {
    const existingTags = await safeOneSignalOperation(() => getExistingTags());

    tagsToUpdate = getTagsToUpdate(existingTags, newTags);

    if (!hasObjectEntries(tagsToUpdate)) {
      console.log("🏷️ No tag updates needed for guest user");
      clearPendingTags("guest");
      return;
    }

    if (!hasOneSignalTagMethods()) {
      console.warn(
        "⚠️ OneSignal tag methods not available - queuing guest tag update",
      );
      queuePendingTags("guest", tagsToUpdate);
      return;
    }

    // For guest users, we'll try to set tags even if push subscription isn't ready
    // OneSignal allows setting tags before subscription
    const hasSubscription = isPushSubscriptionReady();
    if (!hasSubscription) {
      console.log(
        "ℹ️ Setting guest tags without push subscription (will be available when user subscribes)",
      );
    }

    // Double-check tags haven't been set already (race condition protection)
    const recentTags = await safeOneSignalOperation(() => getExistingTags());
    const finalTagsToUpdate = getTagsToUpdate(recentTags, tagsToUpdate);

    if (!hasObjectEntries(finalTagsToUpdate)) {
      console.log("ℹ️ Tags were set by another operation, skipping");
      clearPendingTags("guest");
      return;
    }

    console.log("🏷️ Setting guest user tags:", finalTagsToUpdate);

    const applied = await applyTagsWithFallback(finalTagsToUpdate);

    if (applied) {
      console.log("✅ Guest tags applied successfully");
      clearPendingTags("guest", Object.keys(tagsToUpdate));
    } else {
      console.warn(
        "⚠️ Unable to apply guest tags immediately, queuing for retry",
      );
      queuePendingTags("guest", tagsToUpdate);
    }
  } catch (error) {
    console.error("❌ Failed to set guest tags:", error);

    if (error.message?.includes("409") || error.message?.includes("Conflict")) {
      console.log("ℹ️ Guest tags may already exist - treating as success");
      clearPendingTags("guest", Object.keys(tagsToUpdate));
      return;
    }

    if (hasObjectEntries(tagsToUpdate)) {
      console.warn("⚠️ Queuing guest tags for later retry");
      queuePendingTags("guest", tagsToUpdate);
    }

    if (isSetPropertyError(error)) {
      schedulePendingFlush();
    }
  }
};

const createUserTags = (user) => {
  const tags = {
    user_type: "authenticated",
    user_id: user.id,
    user_role: user.user_metadata?.role || "user",
    notification_types: "personalized,orders,updates,ads,offers",
    last_login: new Date().toISOString().split("T")[0],
  };

  if (user.created_at) {
    tags.signup_date = new Date(user.created_at).toISOString().split("T")[0];
  }

  return tags;
};

const createGuestTags = () => {
  let guestSessionId = localStorage.getItem("guest_session_id");

  if (!guestSessionId) {
    guestSessionId = generateGuestSessionId();
    localStorage.setItem("guest_session_id", guestSessionId);
  }

  return {
    user_type: "guest",
    notification_types: "ads,offers,promotions",
    subscription_date: new Date().toISOString().split("T")[0],
    visitor_session: guestSessionId,
  };
};

const generateGuestSessionId = () =>
  `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// Helper function to handle smooth transition between user states
const handleUserStateTransition = async (fromState, toState, user = null) => {
  console.log(`🔄 Handling transition from ${fromState} to ${toState}`);

  try {
    // Clear any conflicting pending tags
    if (fromState !== toState) {
      clearPendingTags(fromState);

      // Add a small delay to let OneSignal process the state change
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    // If transitioning to authenticated, ensure we have user data
    if (toState === "authenticated" && user) {
      // Add delay to ensure SDK is fully ready for login
      await new Promise((resolve) => setTimeout(resolve, 500));

      const result = await retryOperation(async () => {
        let userNeedsLogin = false;

        try {
          // Verify SDK is ready before attempting to check external ID
          if (!window.OneSignal?.User?.PushSubscription) {
            throw new Error("SDK internal state not ready");
          }

          // Safely check external ID
          let currentExternalId = null;
          if ("externalId" in window.OneSignal.User) {
            currentExternalId = window.OneSignal.User.externalId;
          }
          userNeedsLogin = currentExternalId !== user.id;
        } catch (idCheckError) {
          console.warn(
            "⚠️ Could not check external ID, assuming login needed:",
            idCheckError?.message,
          );
          // If we can't check, assume we need to login
          userNeedsLogin = true;
        }

        if (userNeedsLogin && window.OneSignal?.login) {
          // Verify login function is truly callable
          if (typeof window.OneSignal.login !== "function") {
            throw new Error("OneSignal.login is not a function");
          }
          await window.OneSignal.login(user.id);
        }
        return true;
      }, 2);

      if (result?.success || result?.conflict || result === true) {
        console.log("✅ User login successful during transition");
      }
    }

    return true;
  } catch (error) {
    console.warn(
      `⚠️ Transition from ${fromState} to ${toState} encountered issues:`,
      error,
    );
    return false;
  }
};

const getExistingTags = async () => {
  try {
    // Enhanced safety check for OneSignal v16
    if (!window.OneSignal?.User?.getTags) {
      console.warn("⚠️ OneSignal.User.getTags not available");
      return null;
    }

    return (await window.OneSignal.User.getTags()) || null;
  } catch (error) {
    console.error("⚠️ Could not get tags:", error);
    return null;
  }
};

const safeOneSignalOperation = async (operation, fallbackValue = null) => {
  try {
    if (!window.OneSignal?.User) {
      console.warn("⚠️ OneSignal.User not available");
      return fallbackValue;
    }

    return await operation();
  } catch (error) {
    // Enhanced error handling for specific OneSignal errors
    if (isSetPropertyError(error)) {
      console.warn(
        "⚠️ OneSignal set-property operation failed:",
        error.message,
      );
      // For set-property errors, return fallback instead of throwing
      return fallbackValue;
    } else if (
      error.message?.includes("409") ||
      error.message?.includes("Conflict")
    ) {
      console.warn(
        "⚠️ OneSignal tag conflict - tags may already exist:",
        error.message,
      );
      return fallbackValue;
    } else {
      console.error("⚠️ OneSignal operation failed:", error);
      throw error;
    }
  }
};

const isOneSignalReady = () => {
  if (!window.OneSignal?.User) return false;
  if (typeof window.OneSignal.login !== "function") return false;
  if (!hasOneSignalTagMethods()) return false;

  // Additional check: Verify SDK internal state is initialized
  // The SDK has an internal property that must be ready before we can safely use it
  try {
    // Try accessing a safe property to verify internal state
    const testAccess = window.OneSignal.User.PushSubscription;
    return testAccess !== undefined;
  } catch (error) {
    // If any error accessing properties, SDK isn't fully ready
    return false;
  }
};

const hasOneSignalTagMethods = () => {
  const user = window.OneSignal?.User;
  if (!user) return false;

  return (
    typeof user.addTags === "function" ||
    typeof user.addTag === "function" ||
    typeof user.setProperty === "function"
  );
};

const getTagsToUpdate = (existingTags, newTags) => {
  if (!existingTags) return newTags;

  const tagsToUpdate = {};

  for (const [key, value] of Object.entries(newTags)) {
    // Normalize values for comparison (OneSignal stores everything as strings)
    const existingValue = String(existingTags[key] || "");
    const newValue = String(value || "");

    if (existingValue !== newValue) {
      tagsToUpdate[key] = value;
    }
  }

  return tagsToUpdate;
};

const updateUserPreferences = async (userId, preferences) => {
  try {
    const response = await fetch(API_ENDPOINTS.USER_PREFERENCES, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId,
        preferences: {
          ...preferences,
          updated_at: new Date().toISOString(),
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
  } catch (error) {
    console.error("❌ Failed to update preferences:", error);
  }
};

const trackAnalytics = async (endpoint, data) => {
  // Skip analytics in development mode unless explicitly enabled
  if (process.env.NODE_ENV === "development" && !ANALYTICS_CONFIG.enabled) {
    return;
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...data,
        timestamp: new Date().toISOString(),
        user_agent: navigator.userAgent,
      }),
    });

    // Silently fail for analytics - don't pollute console
    if (!response.ok && process.env.NODE_ENV === "development") {
      console.warn(
        `ℹ️ Analytics endpoint unavailable: ${endpoint.split("/").pop()}`,
      );
    }
  } catch (error) {
    // Silently fail - analytics is non-critical
    if (process.env.NODE_ENV === "development") {
      console.warn("ℹ️ Analytics tracking skipped (endpoint not available)");
    }
  }
};

export const triggerNotificationPrompt = async () => {
  if (!window.OneSignal) {
    console.error("⚠️ OneSignal not ready");
    return false;
  }

  try {
    // Check if we're in a user gesture context (critical for Firefox)
    if (isFirefox && !document.hasFocus()) {
      console.warn("🦊 Firefox: Waiting for user focus...");
      // Wait a bit for focus
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    const granted = await requestNotificationPermission();
    if (granted) {
      await handlePermissionGranted();
      console.log("✅ Notification permission granted");
    } else {
      console.log("ℹ️ Notification permission denied by user");
    }
    return granted;
  } catch (error) {
    console.error("❌ Manual prompt failed:", error);

    if (isFirefox && error.message?.includes("user gesture")) {
      console.error(
        "🦊 Firefox requires this action to be triggered by user interaction (click/tap)",
      );
    }

    return false;
  }
};

export const isUserSubscribed = async () => {
  try {
    return window.OneSignal?.User?.PushSubscription?.optedIn || false;
  } catch (error) {
    console.error("❌ Subscription check failed:", error);
    return false;
  }
};
