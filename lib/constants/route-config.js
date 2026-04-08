// lib/constants/route-config.js
export const ROUTE_CONFIG = {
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
  ],

  ALLOWED_FOR_INCOMPLETE_PROFILES: [
    "/profile",
    "/create-shop",
    "/community",
    "/cart",
    "/chat",
  ],

  DEFAULT_ROUTES: {
    [USER_ROLES.ADMIN]: "/admin/dashboard",
    [USER_ROLES.VENDOR]: "/vendor/dashboard",
    [USER_ROLES.USER]: "/community",
  },

  ACCESS: {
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
    "/create-shop": {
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
    "/auth": { access: "GUEST_ONLY" },
    "/oauth": { access: "GUEST_ONLY" },
  },

  DEFAULT: { access: "PUBLIC" },
};
