/**
 * Mobile App Configuration
 *
 * Configure your mobile app links and deep linking scheme here
 * Update these values with your actual app store URLs when your apps are published
 */

export const MOBILE_APP_CONFIG = {
  // ===== APP STORE URLS =====
  // Replace these with your actual app store URLs
  appStore: {
    android:
      process.env.NEXT_PUBLIC_ANDROID_APP_URL ||
      "https://play.google.com/store/apps/details?id=com.sheconomy.ecommerce",
    ios:
      process.env.NEXT_PUBLIC_IOS_APP_URL ||
      "https://apps.apple.com/in/app/sheconomy/id6499198194",
  },

  // ===== ANDROID PACKAGE ID =====
  // Your Android app's package name (required for Intent URLs)
  androidPackageId:
    process.env.NEXT_PUBLIC_ANDROID_PACKAGE_ID || "com.sheconomy.ecommerce",

  // ===== DEEP LINKING =====
  // Your app's custom URL scheme for deep linking
  // Example: If your scheme is "sheconomy://", the app can open links like:
  // - sheconomy://product/123
  // - sheconomy://shop/my-shop
  // - sheconomy://community
  deepLinkScheme: process.env.NEXT_PUBLIC_APP_DEEP_LINK || "sheconomy://",

  // Universal Links (iOS) / App Links (Android)
  // These allow https:// URLs to open in your app
  universalLinkDomain:
    process.env.NEXT_PUBLIC_APP_DOMAIN || "app.sheconomy.com",

  // ===== BANNER SETTINGS =====
  banner: {
    // Show banner on tablets (in addition to phones)?
    showOnTablets: false,

    // Number of days before showing banner again after dismissal
    dismissDurationDays: 7,

    // Delay (ms) before showing banner after page load
    displayDelay: 1000,

    // Banner style: 'top' or 'bottom'
    position: "top", // 'top' | 'bottom'

    // Banner variant: 'full' or 'minimal'
    variant: "full", // 'full' | 'minimal'
  },

  // ===== APP DETECTION =====
  detection: {
    // Timeout (ms) for detecting if app is installed
    appDetectionTimeout: 3000,

    // Automatically try to open app on mobile?
    autoOpen: true, // Enabled - auto-redirect to app on page load

    // Skip banner and directly open app/store?
    skipBanner: true, // No prompt: auto-open app or fallback store directly

    // Use fallback to store immediately if app doesn't open
    useFallback: true,

    // Delay before auto-opening app on mobile visit (ms)
    autoOpenDelay: 400,

    // Minimum time between auto-open attempts in the same browser session (ms)
    autoOpenCooldownMs: 120000,
  },

  // ===== METADATA =====
  app: {
    name: "SHEconomy",
    shortName: "SHEconomy",
    description: "Free E-commerce Platform for Women Entrepreneurs",
    icon: "/android-chrome-192x192.png",
  },
};

/**
 * Get the appropriate app store URL based on device OS
 * @param {string} os - Operating system ('ios' or 'android')
 * @returns {string} App store URL
 */
export function getAppStoreUrl(os) {
  if (os === "ios") {
    return MOBILE_APP_CONFIG.appStore.ios;
  } else if (os === "android") {
    return MOBILE_APP_CONFIG.appStore.android;
  }
  return MOBILE_APP_CONFIG.appStore.android; // Default to Android
}

/**
 * Generate a deep link URL for a specific path
 * @param {string} path - Path to link to (e.g., '/product/123')
 * @returns {string} Deep link URL
 */
export function generateAppDeepLink(path = "") {
  const cleanPath = path.startsWith("/") ? path.slice(1) : path;
  return `${MOBILE_APP_CONFIG.deepLinkScheme}${cleanPath}`;
}

/**
 * Generate a universal link (https URL that opens in app if installed)
 * @param {string} path - Path to link to
 * @returns {string} Universal link URL
 */
export function generateUniversalLink(path = "") {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `https://${MOBILE_APP_CONFIG.universalLinkDomain}${cleanPath}`;
}

/**
 * Check if banner should be displayed based on configuration
 * @param {Object} deviceInfo - Device information
 * @returns {boolean} Whether to show banner
 */
export function shouldShowBanner(deviceInfo) {
  if (!deviceInfo || !deviceInfo.isMobile) {
    return false;
  }

  // Check if it's a tablet and tablets are disabled
  if (deviceInfo.isTablet && !MOBILE_APP_CONFIG.banner.showOnTablets) {
    return false;
  }

  return true;
}
