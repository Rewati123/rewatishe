"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import useAuthStore from "@/stores/authStore";
import useShopStore from "@/stores/shopStore";
import { USER_ROLES } from "@/lib/constants";
import { logger } from "@/lib/log/logger";
import { ROUTE_CONFIG, FEATURE_FLAGS } from "@/config/middleware.config";

// === Utility functions ===

function getDefaultRouteForRole(userRole) {
  return ROUTE_CONFIG.DEFAULT_ROUTES[userRole] || "/";
}

function getRoleNames(roles) {
  const roleNames = {
    [USER_ROLES.ADMIN]: "Admin",
    [USER_ROLES.VENDOR]: "Vendor",
    [USER_ROLES.USER]: "User",
  };
  return roles.map((role) => roleNames[role] || role).join(" or ");
}

// === Core protection logic ===

const useBaseProtection = (allowedRoles = [], options = {}) => {
  const router = useRouter();

  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);
  const hasInitialized = useAuthStore((s) => s.hasInitialized);
  const isInitializing = useAuthStore((s) => s.isInitializing);
  const initializeAuth = useAuthStore((s) => s.initializeAuth);

  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [redirectPath, setRedirectPath] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [mounted, setMounted] = useState(false);

  const {
    redirectTo = null,
    requireVerification = false,
    allowUnauthenticated = false,
    onUnauthorized = null,
    showErrorMessage = true,
    customCheck = null,
  } = options;

  useEffect(() => {
    setMounted(true);
    if (!hasInitialized && !isInitializing) {
      initializeAuth?.();
    }
  }, [hasInitialized, isInitializing, initializeAuth]);

  return {
    router,
    user,
    profile,
    isAuthenticated,
    isLoading,
    hasInitialized,
    isInitializing,
    mounted,
    isAuthorized,
    setIsAuthorized,
    isChecking,
    setIsChecking,
    redirectPath,
    setRedirectPath,
    errorMessage,
    setErrorMessage,
    allowedRoles,
    redirectTo,
    requireVerification,
    allowUnauthenticated,
    onUnauthorized,
    showErrorMessage,
    customCheck,
  };
};

const checkAccessPermissions = async (state, customLogic = null) => {
  const {
    isAuthenticated,
    profile,
    allowedRoles,
    requireVerification,
    allowUnauthenticated,
    onUnauthorized,
    setRedirectPath,
    setIsAuthorized,
    setErrorMessage,
  } = state;

  // Guest-only routes
  if (allowUnauthenticated && isAuthenticated) {
    setIsAuthorized(false);
    setRedirectPath("/");
    setErrorMessage("You are already logged in");
    return false;
  }

  // Unauthenticated only
  if (!allowUnauthenticated && !isAuthenticated) {
    setIsAuthorized(false);
    setRedirectPath(null);
    setErrorMessage("Please log in to access this page");
    try {
      useAuthStore.getState().setShowLoginModal(true);
    } catch {}
    return false;
  }

  // Role-based access
  if (isAuthenticated && allowedRoles.length > 0) {
    if (!profile) return null;

    const userRole = profile.role;
    if (!allowedRoles.includes(userRole)) {
      setIsAuthorized(false);
      setRedirectPath(getDefaultRouteForRole(userRole));
      setErrorMessage(
        `Access denied. This page requires ${getRoleNames(
          allowedRoles
        )} access.`
      );
      if (onUnauthorized)
        onUnauthorized({
          userRole,
          allowedRoles,
          reason: "insufficient_permissions",
        });
      return false;
    }

    // Verification check (only if enabled in config)
    if (requireVerification && FEATURE_FLAGS.ENABLE_EMAIL_VERIFICATION) {
      if (!profile.is_verified) {
        setIsAuthorized(false);
        setRedirectPath("/?verification=required");
        setErrorMessage("Email verification required to access this feature");
        if (onUnauthorized)
          onUnauthorized({ userRole, reason: "verification_required" });
        return false;
      }
    }
  }

  if (customLogic) {
    try {
      const customResult = await customLogic(state);
      if (customResult !== undefined) {
        return customResult;
      }
    } catch (err) {
      logger?.error?.("Custom access check failed:", err);
      setIsAuthorized(false);
      setErrorMessage("An error occurred during access checks");
      return false;
    }
  }

  return true;
};

export const useRouteProtection = (allowedRoles = [], options = {}) => {
  const state = useBaseProtection(allowedRoles, options);

  useEffect(() => {
    if (!state.mounted || !state.hasInitialized || state.isInitializing) {
      state.setIsChecking(true);
      return;
    }

    const checkAccess = async () => {
      state.setIsChecking(true);
      state.setErrorMessage(null);

      try {
        if (state.isLoading) return;
        const accessResult = await checkAccessPermissions(
          state,
          state.customCheck
        );
        if (accessResult === null) return;
        if (accessResult === false) return;
        state.setIsAuthorized(true);
      } catch (error) {
        logger?.error?.("Route protection error:", error);
        state.setIsAuthorized(false);
        state.setErrorMessage("An error occurred while checking permissions");
      } finally {
        state.setIsChecking(false);
      }
    };

    checkAccess();
    // eslint-disable-next-line
  }, [
    state.mounted,
    state.hasInitialized,
    state.isInitializing,
    state.isLoading,
    state.isAuthenticated,
    state.profile,
  ]);

  useEffect(() => {
    if (!state.isChecking && !state.isAuthorized && state.redirectPath) {
      const redirect = state.redirectTo || state.redirectPath;
      state.router.push(redirect);
    }
    // eslint-disable-next-line
  }, [
    state.isChecking,
    state.isAuthorized,
    state.redirectPath,
    state.redirectTo,
    state.router,
  ]);

  return {
    isAuthorized: state.isAuthorized,
    isChecking: state.isChecking,
    errorMessage: state.errorMessage,
    redirectPath: state.redirectPath,
    user: state.user,
    profile: state.profile,
    userRole: state.profile?.role,
    isVerified: state.profile?.is_verified,
    isAuthenticated: state.isAuthenticated,
  };
};

// === Shortcuts for common role-based protection ===

export const useAdminProtection = (options = {}) =>
  useRouteProtection([USER_ROLES.ADMIN], {
    requireVerification: FEATURE_FLAGS.ENABLE_EMAIL_VERIFICATION,
    ...options,
  });

export const useVendorProtection = (options = {}) =>
  useRouteProtection([USER_ROLES.ADMIN, USER_ROLES.VENDOR], {
    requireVerification: FEATURE_FLAGS.ENABLE_EMAIL_VERIFICATION,
    ...options,
  });

export const useUserProtection = (options = {}) =>
  useRouteProtection(
    [USER_ROLES.ADMIN, USER_ROLES.VENDOR, USER_ROLES.USER],
    options
  );

export const useGuestProtection = (options = {}) =>
  useRouteProtection([], { allowUnauthenticated: true, ...options });

export const useChatProtection = (options = {}) => {
  const defaultOptions = {
    requireVerification: FEATURE_FLAGS.ENABLE_EMAIL_VERIFICATION,
    ...options,
  };

  const customChatCheck = async (state) => {
    if (!FEATURE_FLAGS.ENABLE_CHAT_BAN) return true;

    const {
      profile,
      setIsAuthorized,
      setRedirectPath,
      setErrorMessage,
      onUnauthorized,
    } = state;
    if (!profile) return null;

    if (profile.is_chat_banned) {
      setIsAuthorized(false);
      setRedirectPath("/");
      setErrorMessage("You are restricted from using chat");
      if (onUnauthorized)
        onUnauthorized({ userRole: profile.role, reason: "chat_banned" });
      return false;
    }
    return true;
  };

  return useRouteProtection(
    [USER_ROLES.ADMIN, USER_ROLES.VENDOR, USER_ROLES.USER],
    {
      ...defaultOptions,
      customCheck: options.customCheck || customChatCheck,
    }
  );
};

// Shop protection
export const useShopProtection = (options = {}) => {
  const { shop, isShopLoading } = useShopStore();

  const customShopCheck = (state) => {
    const { allowedRoles, setIsAuthorized, setRedirectPath, setErrorMessage } =
      state;
    if (allowedRoles.includes(USER_ROLES.VENDOR) && !shop) {
      setIsAuthorized(false);
      setRedirectPath("/vendor/setup");
      setErrorMessage("Please set up your shop to access this feature");
      return false;
    }
    return true;
  };

  const protection = useRouteProtection([USER_ROLES.ADMIN, USER_ROLES.VENDOR], {
    requireVerification: FEATURE_FLAGS.ENABLE_EMAIL_VERIFICATION,
    ...options,
    customCheck: customShopCheck,
  });

  return {
    ...protection,
    isChecking: protection.isChecking || isShopLoading,
  };
};

// Shop Creation route protection
export const useShopCreationProtection = (options = {}) => {
  const { getMyShop, currentShop, isLoadingShop } = useShopStore();
  const [hasCheckedShop, setHasCheckedShop] = useState(false);

  const customShopCreationCheck = async (state) => {
    const {
      profile,
      setIsAuthorized,
      setRedirectPath,
      setErrorMessage,
      onUnauthorized,
    } = state;
    if (!profile) return null;

    const userRole = profile.role;

    // CRITICAL: Check gender first if ENABLE_GENDER_VERIFICATION is enabled
    // Only female users (gender=true) can create shops
    if (FEATURE_FLAGS.ENABLE_GENDER_VERIFICATION && profile.gender !== true) {
      setIsAuthorized(false);
      setRedirectPath("/");
      setErrorMessage(
        "This platform is for women. Only female users can create shops."
      );
      if (onUnauthorized)
        onUnauthorized({
          userRole,
          reason: "gender_restriction",
          message: "Shop creation is restricted to female users only",
        });
      return false;
    }

    // Check role eligibility (from config)
    const allowedRoles = ROUTE_CONFIG.ACCESS["/create-shop"]?.roles || [
      USER_ROLES.ADMIN,
      USER_ROLES.VENDOR,
      USER_ROLES.USER,
    ];

    if (!allowedRoles.includes(userRole)) {
      setIsAuthorized(false);
      setRedirectPath(getDefaultRouteForRole(userRole));
      setErrorMessage("Access denied. Only eligible users can create shops.");
      if (onUnauthorized)
        onUnauthorized({
          userRole,
          allowedRoles,
          reason: "insufficient_permissions",
        });
      return false;
    }

    // Check if vendor already has shop
    if (userRole === USER_ROLES.VENDOR && !hasCheckedShop) {
      setHasCheckedShop(true);
      try {
        const shopResult = await getMyShop();
        if (shopResult.success && shopResult.data) {
          setIsAuthorized(false);
          setRedirectPath("/vendor/dashboard");
          setErrorMessage(
            "You already have a shop. Redirecting to your dashboard."
          );
          if (onUnauthorized)
            onUnauthorized({
              userRole,
              reason: "shop_already_exists",
              shop: shopResult.data,
            });
          return false;
        }
      } catch (error) {
        logger?.error?.("Error checking shop existence:", error);
      }
    }

    return true;
  };

  const protection = useRouteProtection([], {
    requireVerification: FEATURE_FLAGS.ENABLE_EMAIL_VERIFICATION,
    ...options,
    customCheck: customShopCreationCheck,
  });

  return {
    ...protection,
    isChecking: protection.isChecking || isLoadingShop,
    hasExistingShop: currentShop !== null,
  };
};

// Curate Shop protection (configurable)
export const useShopCurateProtection = (options = {}) => {
  const allowedRoles = ROUTE_CONFIG.ACCESS["/curate-shop"]?.roles || [
    USER_ROLES.ADMIN,
    USER_ROLES.VENDOR,
    USER_ROLES.USER,
  ];

  const protection = useRouteProtection(allowedRoles, {
    requireVerification: FEATURE_FLAGS.ENABLE_EMAIL_VERIFICATION,
    ...options,
  });

  return protection;
};

/**
 * Hook for checkout page protection
 */
export const useCheckoutProtection = (options = {}) => {
  const state = useBaseProtection([], options);
  const { requireVerification = false, onUnauthorized = null } = options;

  useEffect(() => {
    if (!state.mounted || !state.hasInitialized || state.isInitializing) {
      state.setIsChecking(true);
      return;
    }

    const checkAccess = async () => {
      state.setIsChecking(true);
      state.setErrorMessage(null);

      try {
        if (state.isLoading) return;

        if (!state.isAuthenticated) {
          state.setIsAuthorized(false);
          try {
            useAuthStore.getState().setShowLoginModal(true);
          } catch {}
          state.setErrorMessage("Please log in to proceed with checkout");
          return;
        }

        if (state.isAuthenticated) {
          if (!state.profile) return;

          if (requireVerification && FEATURE_FLAGS.ENABLE_EMAIL_VERIFICATION) {
            if (!state.profile.is_verified) {
              state.setIsAuthorized(false);
              state.setErrorMessage("Email verification required for checkout");
              if (onUnauthorized)
                onUnauthorized({
                  userRole: state.profile.role,
                  reason: "verification_required",
                });
              return;
            }
          }
        }

        state.setIsAuthorized(true);
      } catch (error) {
        logger?.error?.("Checkout protection error:", error);
        state.setIsAuthorized(false);
        state.setErrorMessage("An error occurred while checking permissions");
      } finally {
        state.setIsChecking(false);
      }
    };

    checkAccess();
    // eslint-disable-next-line
  }, [
    state.mounted,
    state.hasInitialized,
    state.isInitializing,
    state.isLoading,
    state.isAuthenticated,
    state.profile,
  ]);

  return {
    isAuthorized: state.isAuthorized,
    isChecking: state.isChecking,
    errorMessage: state.errorMessage,
    user: state.user,
    profile: state.profile,
    userRole: state.profile?.role,
    isVerified: state.profile?.is_verified,
    isAuthenticated: state.isAuthenticated,
  };
};

/**
 * HOC for protecting components as pages
 */
export const withRouteProtection = (
  Component,
  allowedRoles = [],
  options = {}
) => {
  return function ProtectedComponent(props) {
    const [mounted, setMounted] = useState(false);
    const protection = useRouteProtection(allowedRoles, options);

    useEffect(() => {
      setMounted(true);
    }, []);

    if (!mounted) {
      return <Component {...props} />;
    }

    if (protection.isChecking) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-pink-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Checking permissions...</p>
          </div>
        </div>
      );
    }

    if (!protection.isAuthorized) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="text-center max-w-md mx-auto px-4">
            <div className="bg-red-100 rounded-full p-3 mx-auto mb-4 w-fit">
              <svg
                className="w-8 h-8 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
                />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Access Denied
            </h2>
            <p className="text-gray-600 mb-4">{protection.errorMessage}</p>
            <button
              onClick={() => window.history.back()}
              className="px-4 py-2 bg-pink-600 text-white rounded-lg hover:bg-pink-700 transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      );
    }

    return <Component {...props} />;
  };
};

/**
 * Visual status indicator for use in UI
 */
export const RouteProtectionStatus = ({ allowedRoles, className = "" }) => {
  const { userRole, isVerified, isAuthenticated } =
    useRouteProtection(allowedRoles);

  if (!isAuthenticated) {
    return (
      <div className={`text-amber-600 text-sm ${className}`}>
        🔒 Authentication required
      </div>
    );
  }

  const hasAccess = allowedRoles.includes(userRole);

  return (
    <div className={className}>
      {hasAccess ? (
        <span className="text-green-600 text-sm">✅ Access granted</span>
      ) : (
        <span className="text-red-600 text-sm">❌ Access denied</span>
      )}
      {!isVerified && FEATURE_FLAGS.ENABLE_EMAIL_VERIFICATION && (
        <span className="text-amber-600 text-sm ml-2">
          ⚠️ Verification required
        </span>
      )}
    </div>
  );
};
