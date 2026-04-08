/**
 * Mobile Device Detection and App Redirect Utilities
 *
 * Provides comprehensive mobile detection and smart app redirect functionality
 * Detects if user has app installed and redirects or shows install prompts
 */

import {
  MOBILE_APP_CONFIG,
  getAppStoreUrl,
  generateAppDeepLink,
} from "@/config/mobile-app.config";

/**
 * Detect if the user is on a mobile device
 * @param {string} userAgent - User agent string from request or navigator
 * @returns {Object} Mobile detection result
 */
export function detectMobileDevice(userAgent) {
  if (!userAgent) {
    if (typeof window !== "undefined") {
      userAgent = window.navigator.userAgent;
    } else {
      return {
        isMobile: false,
        isTablet: false,
        isDesktop: true,
        os: "unknown",
        browser: "unknown",
      };
    }
  }

  const ua = userAgent.toLowerCase();

  // Mobile OS Detection
  const isAndroid = /android/i.test(ua);
  const isIOS = /iphone|ipad|ipod/i.test(ua);
  const isWindowsPhone = /windows phone/i.test(ua);
  const isBlackBerry = /blackberry|bb10/i.test(ua);

  // Tablet Detection (more specific)
  // Only check navigator if we're in the browser (client-side)
  let isIPad = /ipad/i.test(ua);
  if (typeof navigator !== "undefined" && !isIPad) {
    // Additional iPad detection for desktop mode Safari on iPad
    isIPad =
      navigator?.platform === "MacIntel" && navigator?.maxTouchPoints > 1;
  }
  const isAndroidTablet = isAndroid && !/mobile/i.test(ua);
  const isTablet = isIPad || isAndroidTablet;

  // Mobile Phone Detection (exclude tablets)
  const isMobilePhone =
    (isAndroid || isIOS || isWindowsPhone || isBlackBerry) && !isTablet;

  // Overall mobile detection
  const isMobile = isMobilePhone || isTablet;

  // OS Detection
  let os = "unknown";
  if (isIOS) os = "ios";
  else if (isAndroid) os = "android";
  else if (isWindowsPhone) os = "windows";
  else if (isBlackBerry) os = "blackberry";

  // Browser Detection
  let browser = "unknown";
  if (/chrome/i.test(ua) && !/edg/i.test(ua)) browser = "chrome";
  else if (/safari/i.test(ua) && !/chrome/i.test(ua)) browser = "safari";
  else if (/firefox/i.test(ua)) browser = "firefox";
  else if (/edg/i.test(ua)) browser = "edge";
  else if (/opera|opr/i.test(ua)) browser = "opera";

  // Device Type
  const deviceType = isTablet ? "tablet" : isMobilePhone ? "phone" : "desktop";

  return {
    isMobile,
    isTablet,
    isMobilePhone,
    isDesktop: !isMobile,
    os,
    browser,
    deviceType,
    isAndroid,
    isIOS,
    isWindowsPhone,
    userAgent,
  };
}

/**
 * Get app store URLs for download
 * @returns {Object} App store URLs
 */
export function getAppStoreUrls() {
  return {
    android: MOBILE_APP_CONFIG.appStore.android,
    ios: MOBILE_APP_CONFIG.appStore.ios,
    // Deep link scheme for opening app if installed
    deepLink: MOBILE_APP_CONFIG.deepLinkScheme,
  };
}

/**
 * Build Android Play Store URLs that prefer opening the Play Store app.
 * Priority: market:// (Play Store app) → intent:// (with fallback) → web
 * @returns {{market: string, intent: string, web: string}}
 */
export function getAndroidStoreLinks() {
  const packageId = MOBILE_APP_CONFIG.androidPackageId;
  const webUrl = MOBILE_APP_CONFIG.appStore.android;
  // market:// scheme opens Play Store app directly (most reliable)
  const marketUrl = `market://details?id=${packageId}`;
  // Intent URL with Play Store package and web fallback
  const intentUrl = `intent://details?id=${packageId}#Intent;scheme=market;package=com.android.vending;S.browser_fallback_url=${encodeURIComponent(
    webUrl,
  )};end`;

  return {
    market: marketUrl,
    intent: intentUrl,
    web: webUrl,
  };
}

/**
 * Open Play Store app on Android when available, otherwise fallback to web store.
 * Uses multiple techniques to ensure Play Store APP opens (not web store):
 * 1. First tries market:// scheme (direct Play Store app)
 * 2. If that fails, falls back to intent:// with web fallback
 * 3. Last resort: web Play Store
 */
export function openAndroidStore() {
  if (typeof window === "undefined") return;

  const links = getAndroidStoreLinks();

  // Track if we successfully navigated away
  let navigated = false;

  const onVisibilityChange = () => {
    if (document.hidden) {
      navigated = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
    }
  };

  document.addEventListener("visibilitychange", onVisibilityChange);

  // Create hidden iframe to try market:// scheme first
  // This avoids showing error pages if Play Store app handles it
  const iframe = document.createElement("iframe");
  iframe.style.display = "none";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.position = "absolute";
  iframe.style.top = "-1000px";
  iframe.style.left = "-1000px";

  const cleanup = () => {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };

  // Try market:// scheme first (opens Play Store app directly)
  try {
    document.body.appendChild(iframe);
    iframe.src = links.market;

    // Also try direct location change as backup for some browsers
    // Small delay to let iframe attempt work first
    setTimeout(() => {
      if (!navigated && !document.hidden) {
        // iframe didn't work, try direct window.location with market://
        window.location.href = links.market;
      }
    }, 300);

    // If after 1 second we're still here, try intent:// fallback
    setTimeout(() => {
      if (!navigated && !document.hidden) {
        console.log("[Play Store] market:// failed, trying intent://");
        window.location.href = links.intent;
      }
    }, 1000);

    // Final fallback to web store after 2 seconds
    setTimeout(() => {
      cleanup();
      if (!navigated && !document.hidden) {
        console.log("[Play Store] All app schemes failed, opening web store");
        window.location.href = links.web;
      }
    }, 2000);
  } catch (error) {
    console.log("[Play Store] Error with market://, trying fallbacks:", error);
    cleanup();

    // Try intent:// as secondary
    try {
      window.location.href = links.intent;

      // Final web fallback
      setTimeout(() => {
        if (!navigated && !document.hidden) {
          window.location.href = links.web;
        }
      }, 1500);
    } catch (intentError) {
      // Last resort: web store
      window.location.href = links.web;
    }
  }
}

/**
 * Generate custom deep link for specific pages
 * @param {string} path - Current path to redirect to in app
 * @returns {string} Deep link URL
 */
export function generateDeepLink(path = "") {
  return generateAppDeepLink(path);
}

/**
 * Build iOS App Store URLs that prefer opening the App Store app.
 * itms-apps:// scheme opens App Store app directly (not Safari)
 * @returns {{itmsApps: string, web: string}}
 */
export function getIOSStoreLinks() {
  const webUrl = MOBILE_APP_CONFIG.appStore.ios;
  // Convert https://apps.apple.com/... to itms-apps://apps.apple.com/...
  // itms-apps:// scheme opens the App Store app directly
  const itmsAppsUrl = webUrl.replace("https://", "itms-apps://");

  return {
    itmsApps: itmsAppsUrl,
    web: webUrl,
  };
}

/**
 * Open App Store app on iOS directly (not Safari/web App Store).
 * Uses itms-apps:// scheme which opens App Store app.
 */
export function openIOSAppStore() {
  if (typeof window === "undefined") return;

  const links = getIOSStoreLinks();

  // Track if we successfully navigated away
  let navigated = false;

  const onVisibilityChange = () => {
    if (document.hidden) {
      navigated = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
    }
  };

  document.addEventListener("visibilitychange", onVisibilityChange);

  try {
    // Try itms-apps:// scheme first (opens App Store app directly)
    window.location.href = links.itmsApps;

    // Fallback to web store after 1.5 seconds if still on page
    setTimeout(() => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (!navigated && !document.hidden) {
        console.log("[App Store] itms-apps:// failed, opening web store");
        window.location.href = links.web;
      }
    }, 1500);
  } catch (error) {
    console.log("[App Store] Error with itms-apps://, using web store:", error);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.location.href = links.web;
  }
}

/**
 * Generate Android Intent URL for opening app or fallback to Play Store
 * @param {string} path - Path to open in app
 * @returns {string} Android Intent URL
 */
export function generateAndroidIntentUrl(path = "") {
  const cleanPath = path.startsWith("/") ? path.slice(1) : path;
  const packageId = MOBILE_APP_CONFIG.androidPackageId;
  const playStoreUrl = MOBILE_APP_CONFIG.appStore.android;
  const scheme = (MOBILE_APP_CONFIG.deepLinkScheme || "sheconomy://")
    .replace("://", "")
    .replace(":", "");

  // Android Intent URL format that opens app if installed, otherwise redirects to Play Store
  // Format: intent://path#Intent;scheme=scheme;package=com.package;S.browser_fallback_url=url;end
  const intentUrl = `intent://${cleanPath}#Intent;scheme=${scheme};package=${packageId};S.browser_fallback_url=${encodeURIComponent(
    playStoreUrl,
  )};end`;

  return intentUrl;
}

const AUTO_OPEN_ATTEMPT_KEY = "sheconomy_mobile_app_auto_open_last_attempt";

/**
 * Check whether auto-open attempt is currently allowed.
 * Uses a session-level cooldown to prevent repeated interrupts on every route change.
 * @returns {boolean}
 */
export function isAutoOpenAllowed() {
  if (typeof window === "undefined") return false;

  const cooldownMs = MOBILE_APP_CONFIG.detection.autoOpenCooldownMs || 120000;

  try {
    const raw = sessionStorage.getItem(AUTO_OPEN_ATTEMPT_KEY);
    if (!raw) return true;

    const lastAttempt = parseInt(raw, 10);
    if (Number.isNaN(lastAttempt)) return true;

    return Date.now() - lastAttempt > cooldownMs;
  } catch (error) {
    return true;
  }
}

/**
 * Mark that an auto-open attempt has been made in this browser session.
 */
export function markAutoOpenAttempt() {
  if (typeof window === "undefined") return;

  try {
    sessionStorage.setItem(AUTO_OPEN_ATTEMPT_KEY, Date.now().toString());
  } catch (error) {
    // Ignore storage failures in restricted browsing modes.
  }
}

/**
 * Try to open app using hidden iframe (Safari-safe method)
 * This prevents the "Safari cannot open the page" error
 * @param {string} deepLink - Deep link URL to test
 * @returns {Promise<boolean>} True if app likely opened
 */
function tryOpenAppWithIframe(deepLink) {
  return new Promise((resolve) => {
    // Create hidden iframe
    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "none";
    iframe.style.position = "absolute";
    iframe.style.top = "-1000px";
    iframe.style.left = "-1000px";

    let resolved = false;
    let hasVisibilityChange = false;

    const cleanup = () => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", onPageHide);
    };

    const onVisibilityChange = () => {
      if (document.hidden && !resolved) {
        resolved = true;
        cleanup();
        resolve(true);
      }
    };

    const onPageHide = () => {
      if (!resolved) {
        resolved = true;
        cleanup();
        resolve(true);
      }
    };

    // Listen for app opening (page becomes hidden)
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", onPageHide);

    // Set timeout - if no response, app is not installed
    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        cleanup();
        resolve(false);
      }
    }, 2500);

    // Try to open the app via iframe
    try {
      document.body.appendChild(iframe);
      iframe.src = deepLink;
    } catch (error) {
      console.log("[Deep Link] Iframe method failed:", error);
      clearTimeout(timer);
      cleanup();
      resolve(false);
    }
  });
}

/**
 * Try to open app using window.location (fallback method)
 * @param {string} deepLink - Deep link URL
 * @param {number} timeout - Timeout in ms
 * @returns {Promise<boolean>} True if app likely opened
 */
function tryOpenAppWithLocation(deepLink, timeout = 2500) {
  return new Promise((resolve) => {
    let resolved = false;

    const onVisibilityChange = () => {
      if (document.hidden && !resolved) {
        resolved = true;
        document.removeEventListener("visibilitychange", onVisibilityChange);
        resolve(true);
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        document.removeEventListener("visibilitychange", onVisibilityChange);
        resolve(false);
      }
    }, timeout);

    try {
      window.location.href = deepLink;
    } catch (error) {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      resolve(false);
    }
  });
}

/**
 * Check if the app is likely installed (client-side only)
 * Uses Safari-safe methods to avoid "invalid address" errors
 * @param {string} deepLink - Deep link URL to test
 * @param {string} os - Operating system ('ios' or 'android')
 * @param {number} timeout - Timeout in ms (default 3000ms)
 * @returns {Promise<boolean>} True if app likely installed
 */
export function checkIfAppInstalled(deepLink, os, timeout = 3000) {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }

    // Android is more reliable with direct scheme open + visibility detection.
    // This avoids false Play Store redirects caused by strict package matching.
    if (os === "android") {
      tryOpenAppWithLocation(deepLink, timeout).then((opened) => {
        resolve(opened);
      });
      return;
    }

    // For iOS Safari, we need special handling
    // The iframe method is more Safari-friendly and avoids the "invalid address" error
    console.log("[Deep Link] Attempting to open app with Safari-safe method");

    tryOpenAppWithIframe(deepLink).then((opened) => {
      if (opened) {
        console.log("[Deep Link] App opened via iframe method");
        resolve(true);
      } else {
        console.log("[Deep Link] App not detected, will redirect to store");
        resolve(false);
      }
    });
  });
}

/**
 * Attempt to open the app or redirect to store
 * @param {Object} options - Configuration options
 * @param {string} options.path - Current path to open in app
 * @param {string} options.os - Operating system (ios/android)
 * @param {Function} options.onAppNotInstalled - Callback if app not installed
 * @param {Function} options.onAppOpened - Callback if app opened
 */
export async function openAppOrStore({
  path = "",
  os,
  onAppNotInstalled,
  onAppOpened,
}) {
  if (typeof window === "undefined") return;

  const storeUrls = getAppStoreUrls();

  // For Android, try opening app via scheme first, then store fallback.
  if (os === "android") {
    const androidTimeout =
      MOBILE_APP_CONFIG.detection.appDetectionTimeout || 3000;
    const deepLink = generateDeepLink(path);
    console.log("Opening Android app with deep link:", deepLink);

    let appOpened = await checkIfAppInstalled(deepLink, os, androidTimeout);

    // Some apps only register the root scheme and not every route.
    if (!appOpened && path) {
      const rootDeepLink = generateDeepLink("");
      appOpened = await checkIfAppInstalled(
        rootDeepLink,
        os,
        Math.min(1500, androidTimeout),
      );
    }

    if (appOpened) {
      if (onAppOpened) onAppOpened();
      return;
    }

    if (onAppNotInstalled) onAppNotInstalled();
    openAndroidStore();
    return;
  }

  // For iOS, use custom URL scheme with detection
  const deepLink = generateDeepLink(path);
  console.log("Opening iOS app with deep link:", deepLink);

  // Try to open the app
  const appInstalled = await checkIfAppInstalled(
    deepLink,
    os,
    MOBILE_APP_CONFIG.detection.appDetectionTimeout,
  );

  if (appInstalled) {
    // App opened successfully
    console.log("App opened successfully");
    if (onAppOpened) onAppOpened();
  } else {
    // App not installed - redirect to App Store app directly (not web)
    console.log("App not detected, redirecting to App Store app");
    if (onAppNotInstalled) onAppNotInstalled();

    // Small delay to ensure callback executes, then open App Store app
    setTimeout(() => {
      openIOSAppStore();
    }, 100);
  }
}

/**
 * Get local storage key for banner dismissal
 */
const BANNER_DISMISSED_KEY = "sheconomy_app_banner_dismissed";
const BANNER_DISMISSED_EXPIRY =
  MOBILE_APP_CONFIG.banner.dismissDurationDays * 24 * 60 * 60 * 1000;

/**
 * Check if user has dismissed the app banner recently
 * @returns {boolean} True if banner was dismissed
 */
export function isAppBannerDismissed() {
  if (typeof window === "undefined") return false;

  try {
    const dismissed = localStorage.getItem(BANNER_DISMISSED_KEY);
    if (!dismissed) return false;

    const dismissedTime = parseInt(dismissed, 10);
    const now = Date.now();

    // Check if dismissal has expired
    if (now - dismissedTime > BANNER_DISMISSED_EXPIRY) {
      localStorage.removeItem(BANNER_DISMISSED_KEY);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error checking banner dismissal:", error);
    return false;
  }
}

/**
 * Mark the app banner as dismissed
 */
export function dismissAppBanner() {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(BANNER_DISMISSED_KEY, Date.now().toString());
  } catch (error) {
    console.error("Error dismissing banner:", error);
  }
}

/**
 * Server-side mobile detection for middleware
 * @param {Request} request - Next.js request object
 * @returns {Object} Mobile detection result
 */
export function detectMobileFromRequest(request) {
  const userAgent = request.headers.get("user-agent") || "";
  return detectMobileDevice(userAgent);
}
