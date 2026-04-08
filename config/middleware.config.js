/**
 * Centralized Middleware Configuration
 * All routes, roles, and policies defined here for easy management
 * No hardcoding in middleware.ts!
 */

const USER_ROLES = {
  ADMIN: "admin",
  VENDOR: "vendor",
  USER: "user",
};

export const ROUTE_CONFIG = {
  // Public routes accessible to everyone
  PUBLIC_ROUTES: [
    "/",
    "/product",
    "/category",
    "/shop",
    "/commerce",
    "/radio",
    "/privacy",
    "/terms",
    "/support",
    "/account-deletion-guide",
    "/accessibility",
    "/curate-shop",
    "/community/post",
  ],

  // Routes allowed for users with incomplete profiles
  ALLOWED_FOR_INCOMPLETE_PROFILES: ["/profile", "/community", "/cart", "/chat"],

  // Default redirect routes by role
  DEFAULT_ROUTES: {
    [USER_ROLES.ADMIN]: "/admin/dashboard",
    [USER_ROLES.VENDOR]: "/vendor/dashboard",
    [USER_ROLES.USER]: "/community",
  },

  // Detailed access control per route
  // NOTE: More specific routes must come before broader ones so getRouteConfig matches correctly
  ACCESS: {
    "/community/post": { access: "PUBLIC" },
    "/admin": { access: "ROLE_BASED", roles: [USER_ROLES.ADMIN] },
    "/api/admin": { access: "ROLE_BASED", roles: [USER_ROLES.ADMIN] },
    "/vendor": {
      access: "ROLE_BASED",
      roles: [USER_ROLES.ADMIN, USER_ROLES.VENDOR],
    },
    "/create-listing": {
      access: "ROLE_BASED",
      roles: [USER_ROLES.ADMIN, USER_ROLES.VENDOR],
    },
    "/api/vendor": {
      access: "ROLE_BASED",
      roles: [USER_ROLES.ADMIN, USER_ROLES.VENDOR],
    },
    "/api/places": { access: "AUTH_ONLY" },
    "/api/listings": {
      access: "ROLE_BASED",
      roles: [USER_ROLES.ADMIN, USER_ROLES.VENDOR],
    },
    "/api/shops": {
      access: "ROLE_BASED",
      roles: [USER_ROLES.ADMIN, USER_ROLES.VENDOR],
    },
    "/oauth/callback": {
      access: "ROLE_BASED",
      roles: [USER_ROLES.ADMIN, USER_ROLES.VENDOR],
    },
    "/profile": {
      access: "ROLE_BASED",
      roles: [USER_ROLES.ADMIN, USER_ROLES.VENDOR, USER_ROLES.USER],
    },
    "/community": {
      access: "ROLE_BASED",
      roles: [USER_ROLES.ADMIN, USER_ROLES.VENDOR, USER_ROLES.USER],
    },
    "/chat": {
      access: "ROLE_BASED",
      roles: [USER_ROLES.ADMIN, USER_ROLES.VENDOR, USER_ROLES.USER],
    },
    "/orders": {
      access: "ROLE_BASED",
      roles: [USER_ROLES.ADMIN, USER_ROLES.VENDOR, USER_ROLES.USER],
    },
    "/checkout": {
      access: "ROLE_BASED",
      roles: [USER_ROLES.ADMIN, USER_ROLES.VENDOR, USER_ROLES.USER],
    },
    "/auth": { access: "GUEST_ONLY" },
    "/oauth": { access: "GUEST_ONLY" },
  },

  // Routes that require email/gender verification
  REQUIRES_VERIFICATION: ["/vendor", "/create-listing"],

  // Default policy for unmatched routes
  DEFAULT: { access: "PUBLIC" },
};

export const SECURITY_CONFIG = {
  // Routes with gender-based restrictions (empty = no restrictions)
  GENDER_RESTRICTED_ROUTES: [
    "/create-shop",
    "/vendor",
    "/create-listing",
    "/chat",
  ],

  // Routes restricted by other custom fields
  CUSTOM_RESTRICTIONS: {
    // Example: "/some-route": { field: "is_chat_banned", value: true }
  },
};

export const FEATURE_FLAGS = {
  ENABLE_GENDER_VERIFICATION: true, // Set to true to enable gender checks
  ENABLE_EMAIL_VERIFICATION: true,
  ENABLE_CHAT_BAN: true,
  ENABLE_SHOP_RESTRICTIONS: true, // Set to true to restrict shop creation
};

/**
 * Helper function to check if a route requires gender verification
 */
export function requiresGenderVerification(pathname) {
  return SECURITY_CONFIG.GENDER_RESTRICTED_ROUTES.some((route) =>
    pathname.startsWith(route),
  );
}

/**
 * Helper function to check if a route is public
 */
export function isPublicRoute(pathname) {
  return ROUTE_CONFIG.PUBLIC_ROUTES.some(
    (route) =>
      pathname === route ||
      pathname.startsWith(route + "/") ||
      pathname.startsWith("/api/public"),
  );
}

/**
 * Get access level for a route
 */
export function getRouteAccessLevel(pathname) {
  for (const [route, config] of Object.entries(ROUTE_CONFIG.ACCESS)) {
    if (pathname.startsWith(route)) {
      return config;
    }
  }
  return ROUTE_CONFIG.DEFAULT;
}
