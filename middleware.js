/**
 * 🛡️ SHEconomy Enhanced Middleware - Secure Hybrid Authentication
 * With configurable routes and policies (no hardcoding)
 */

import { NextResponse } from "next/server";
import { createMiddlewareSupabaseClient } from "./lib/supabase-server";
import { supabaseAdmin } from "./lib/supabase-admin";
import { logger } from "./lib/log/logger";
import { autoInitializeNotificationService } from "./lib/services/server/notification/index.js";
import { detectMobileDevice } from "./lib/utils/mobile-detection";
import {
  ROUTE_CONFIG,
  FEATURE_FLAGS,
  SECURITY_CONFIG,
  requiresGenderVerification,
} from "./config/middleware.config";

const USER_ROLES = {
  ADMIN: "admin",
  VENDOR: "vendor",
  USER: "user",
};

const ROLE_SHORT_MAP = {
  A: USER_ROLES.ADMIN,
  V: USER_ROLES.VENDOR,
  U: USER_ROLES.USER,
};

function normalizeRole(roleValue) {
  if (!roleValue) return null;
  if (typeof roleValue === "string" && roleValue.length > 1) {
    return roleValue.toLowerCase();
  }
  const key = String(roleValue).toUpperCase();
  return ROLE_SHORT_MAP[key] || null;
}

// Environment-aware configuration
const CONFIG = {
  RATE_LIMITS: {
    GENERAL: process.env.NODE_ENV === "production" ? 100 : 1000,
    AUTH: process.env.NODE_ENV === "production" ? 20 : 200,
    API: process.env.NODE_ENV === "production" ? 200 : 2000,
    UPLOAD: process.env.NODE_ENV === "production" ? 10 : 100,
    BURST: process.env.NODE_ENV === "production" ? 20 : 200,
  },
  SECURITY: {
    LOG_THROTTLE_MS: 30000,
    SESSION_TIMEOUT: 3600000,
  },
  PERFORMANCE: {
    SKIP_AUTH_FOR_PATTERNS: [
      "/_next/",
      "/favicon",
      "/api/public/",
      "/.well-known/",
    ],
  },
};

const requestTracker = new Map();
const burstTracker = new Map();

class SecurityService {
  static checkRateLimit(ip, type = "GENERAL") {
    const now = Date.now();
    const minute = Math.floor(now / 60000);
    const tenSeconds = Math.floor(now / 10000);

    const key = `${ip}:${minute}`;
    const burstKey = `${ip}:${tenSeconds}`;

    const burstCount = burstTracker.get(burstKey) || 0;
    if (burstCount >= CONFIG.RATE_LIMITS.BURST) return false;
    burstTracker.set(burstKey, burstCount + 1);

    this.cleanOldEntries(burstTracker, tenSeconds - 6, true);

    const count = requestTracker.get(key) || 0;
    const limit = CONFIG.RATE_LIMITS[type] || CONFIG.RATE_LIMITS.GENERAL;

    if (count >= limit) return false;

    requestTracker.set(key, count + 1);
    this.cleanOldEntries(requestTracker, minute - 5, false);

    return true;
  }

  static cleanOldEntries(tracker, threshold, isBurst = false) {
    for (const [key] of tracker.entries()) {
      const keyTime = parseInt(key.split(":")[1]);
      if (keyTime < threshold) {
        tracker.delete(key);
      }
    }
  }

  static getClientIP(request) {
    const headers = [
      "x-forwarded-for",
      "x-real-ip",
      "x-vercel-forwarded-for",
      "cf-connecting-ip",
    ];

    for (const header of headers) {
      const value = request.headers.get(header);
      if (value) {
        return value.split(",")[0].trim();
      }
    }

    return "127.0.0.1";
  }
}

class RouteAccessService {
  static isPublicRoute(pathname) {
    return ROUTE_CONFIG.PUBLIC_ROUTES.some(
      (route) =>
        pathname === route ||
        pathname.startsWith(route + "/") ||
        pathname.startsWith("/api/public")
    );
  }

  static shouldSkipAuth(pathname) {
    return (
      CONFIG.PERFORMANCE.SKIP_AUTH_FOR_PATTERNS.some((pattern) =>
        pathname.startsWith(pattern)
      ) || pathname.includes(".")
    );
  }

  static checkRouteAccess(pathname, userRole, isAuthenticated) {
    const routeConfig = this.getRouteConfig(pathname);

    switch (routeConfig.access) {
      case "PUBLIC":
        return { allowed: true, reason: "Public route" };

      case "GUEST_ONLY":
        if (isAuthenticated) {
          return { allowed: false, reason: "Guest only route", redirect: "/" };
        }
        return { allowed: true, reason: "Guest route" };

      case "AUTH_ONLY":
        if (!isAuthenticated) {
          return {
            allowed: false,
            reason: "Authentication required",
            redirect: this.buildLoginUrl(pathname),
          };
        }
        return { allowed: true, reason: "Authenticated user access granted" };

      default:
        return this.handleRoleBasedAccess(
          pathname,
          routeConfig.roles,
          userRole,
          isAuthenticated
        );
    }
  }

  static getRouteConfig(pathname) {
    for (const [route, config] of Object.entries(ROUTE_CONFIG.ACCESS)) {
      if (pathname.startsWith(route)) {
        return config;
      }
    }
    return ROUTE_CONFIG.DEFAULT;
  }

  static buildLoginUrl(pathname) {
    const separator = pathname.includes("?") ? "&" : "?";
    return `${pathname}${separator}login=1`;
  }

  static handleRoleBasedAccess(
    pathname,
    requiredRoles,
    userRole,
    isAuthenticated
  ) {
    if (!isAuthenticated) {
      return {
        allowed: false,
        reason: "Authentication required",
        redirect: this.buildLoginUrl(pathname),
      };
    }

    if (!userRole) {
      return this.handleIncompleteProfile(pathname);
    }

    if (!requiredRoles.includes(userRole)) {
      return {
        allowed: false,
        reason: `Insufficient permissions. Required: ${requiredRoles.join(
          ", "
        )}`,
        redirect: ROUTE_CONFIG.DEFAULT_ROUTES[userRole] || "/",
      };
    }

    return { allowed: true, reason: "Role-based access granted" };
  }

  static handleIncompleteProfile(pathname) {
    const allowedPaths = ROUTE_CONFIG.ALLOWED_FOR_INCOMPLETE_PROFILES;
    const isAllowedPath = allowedPaths.some((path) =>
      pathname.startsWith(path)
    );

    if (isAllowedPath) {
      return {
        allowed: true,
        reason: "Incomplete profile - basic access granted",
      };
    }

    return {
      allowed: false,
      reason: "Profile incomplete. Please complete your profile setup.",
      redirect: "/profile?setup=required",
    };
  }
}

class AuthService {
  static async fetchUserProfile(userClient, userId) {
    try {
      const { data: profile, error: rlsError } = await userClient
        .from("profiles")
        .select("role, is_verified, gender, full_name")
        .eq("id", userId)
        .single();

      if (!rlsError && profile) {
        return { data: profile, error: null, method: "rls" };
      }

      if (rlsError?.code === "42501" || rlsError?.message?.includes("policy")) {
        return await this.fetchWithServiceRole(userId, "rls_fallback");
      }

      return { data: null, error: rlsError, method: "rls_failed" };
    } catch (error) {
      return await this.fetchWithServiceRole(userId, "service_role_emergency");
    }
  }

  static async fetchWithServiceRole(userId, method) {
    const { data: adminProfile, error: adminError } = await supabaseAdmin
      .from("profiles")
      .select("role, is_verified, gender, full_name")
      .eq("id", userId)
      .single();

    return {
      data: adminProfile,
      error: adminError,
      method,
    };
  }

  static hasAuthCookies(request) {
    const authCookiePatterns = [
      "sb-access-token",
      "sb-refresh-token",
      "-auth-token",
      "sb-session-timestamp",
    ];

    const allCookies = request.cookies.getAll();

    return authCookiePatterns.some((pattern) =>
      allCookies.some((cookie) => cookie.name.includes(pattern))
    );
  }
}

class LoggingService {
  static logThrottle = new Map();

  static logSecurityEvent(event, data) {
    if (this.shouldThrottleLog(event, data)) {
      return;
    }

    const logData = {
      type: "security",
      component: "middleware",
      action: event,
      timestamp: new Date().toISOString(),
      ...data,
    };

    this.logWithLevel(event, logData);
  }

  static shouldThrottleLog(event, data) {
    if (
      event === "AUTH_ERROR" &&
      RouteAccessService.isPublicRoute(data.pathname)
    ) {
      return true;
    }

    const throttleKey = `${event}:${data.ip}:${data.pathname}`;
    const lastLogged = this.logThrottle.get(throttleKey);
    const now = Date.now();

    if (lastLogged && now - lastLogged < CONFIG.SECURITY.LOG_THROTTLE_MS) {
      return true;
    }

    this.logThrottle.set(throttleKey, now);
    this.cleanThrottleEntries(now);
    return false;
  }

  static cleanThrottleEntries(now) {
    for (const [key, timestamp] of this.logThrottle.entries()) {
      if (now - timestamp > CONFIG.SECURITY.LOG_THROTTLE_MS * 2) {
        this.logThrottle.delete(key);
      }
    }
  }

  static logWithLevel(event, logData) {
    const criticalEvents = [
      "RATE_LIMIT_EXCEEDED",
      "BRUTE_FORCE_ATTEMPT",
      "MIDDLEWARE_ERROR",
    ];
    const warningEvents = [
      "ACCESS_DENIED",
      "VERIFICATION_REQUIRED",
      "AUTH_ERROR",
      "SESSION_ERROR",
    ];

    if (criticalEvents.includes(event)) {
      logger?.error(logData, `🛡️ SECURITY CRITICAL: ${event}`);
    } else if (warningEvents.includes(event)) {
      logger?.warn(logData, `🛡️ SECURITY WARNING: ${event}`);
    } else {
      logger?.info(logData, `🛡️ SECURITY INFO: ${event}`);
    }
  }
}

class ResponseService {
  static addSecurityHeaders(response, deviceInfo = null) {
    const headers = {
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "X-XSS-Protection": "1; mode=block",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=self, microphone=self, geolocation=self",
    };

    Object.entries(headers).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    if (deviceInfo) {
      response.headers.set(
        "X-Device-Mobile",
        deviceInfo.isMobile ? "true" : "false"
      );
      response.headers.set("X-Device-Type", deviceInfo.deviceType || "unknown");
      response.headers.set("X-Device-OS", deviceInfo.os || "unknown");
    }

    return response;
  }

  static createRateLimitResponse() {
    return new NextResponse(
      JSON.stringify({
        error: "Too many requests. Please try again later.",
        code: "RATE_LIMIT_EXCEEDED",
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": "60",
        },
      }
    );
  }

  static createRedirectResponse(url, requestUrl) {
    return NextResponse.redirect(new URL(url, requestUrl));
  }
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const ip = SecurityService.getClientIP(request);

  const userAgent = request.headers.get("user-agent") || "";
  const deviceInfo = detectMobileDevice(userAgent);

  autoInitializeNotificationService().catch((error) => {
    console.error("Notification service init failed:", error);
  });

  try {
    if (!checkRateLimitForPath(pathname, ip)) {
      LoggingService.logSecurityEvent("RATE_LIMIT_EXCEEDED", { ip, pathname });
      return ResponseService.createRateLimitResponse();
    }

    if (shouldSkipMiddleware(pathname)) {
      const response = NextResponse.next();
      return ResponseService.addSecurityHeaders(response, deviceInfo);
    }

    if (RouteAccessService.isPublicRoute(pathname)) {
      const response = NextResponse.next();
      return ResponseService.addSecurityHeaders(response, deviceInfo);
    }

    if (!AuthService.hasAuthCookies(request) && !pathname.startsWith("/api/")) {
      const response = NextResponse.next();
      return ResponseService.addSecurityHeaders(response, deviceInfo);
    }

    let response = NextResponse.next();
    const { client: supabase, response: updatedResponse } =
      createMiddlewareSupabaseClient(request, response);

    if (updatedResponse) {
      response = updatedResponse;
    }

    let authenticatedUser = null;
    let isAuthenticated = false;
    let userError = null;

    try {
      const getUserPromise = supabase.auth.getUser();
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Auth timeout")), 5000)
      );

      const { data: userData, error } = await Promise.race([
        getUserPromise,
        timeoutPromise,
      ]);

      if (error) {
        userError = error;
      } else if (userData?.user) {
        authenticatedUser = userData.user;
        isAuthenticated = true;
      }
    } catch (error) {
      userError = error;
    }

    if (
      userError &&
      !RouteAccessService.isPublicRoute(pathname) &&
      AuthService.hasAuthCookies(request)
    ) {
      LoggingService.logSecurityEvent("AUTH_ERROR", {
        ip,
        pathname,
        error: userError.message,
      });
    }

    let userRole = null;
    let userProfile = null;

    if (isAuthenticated) {
      const profileResult = await AuthService.fetchUserProfile(
        supabase,
        authenticatedUser.id
      );

      if (profileResult.error) {
        LoggingService.logSecurityEvent("PROFILE_FETCH_ERROR", {
          ip,
          pathname,
          userId: authenticatedUser.id,
          error: profileResult.error.message,
        });
      } else {
        const rawRole = profileResult.data?.role;
        userRole = normalizeRole(rawRole);
        userProfile = profileResult.data;
      }
    }

    const accessCheck = RouteAccessService.checkRouteAccess(
      pathname,
      userRole,
      isAuthenticated
    );

    if (!accessCheck.allowed) {
      LoggingService.logSecurityEvent("ACCESS_DENIED", {
        ip,
        pathname,
        userRole,
        isAuthenticated,
        reason: accessCheck.reason,
      });

      if (accessCheck.redirect) {
        return ResponseService.createRedirectResponse(
          accessCheck.redirect,
          request.url
        );
      }
    }

    // Check verification only if route requires it
    if (isAuthenticated && userProfile && requiresVerification(pathname)) {
      if (!userProfile.is_verified) {
        LoggingService.logSecurityEvent("VERIFICATION_REQUIRED", {
          ip,
          pathname,
          userId: authenticatedUser.id,
        });
        return ResponseService.createRedirectResponse(
          "/?verification=required",
          request.url
        );
      }
    }

    // Gender-based access control for shop creation routes
    // Only female users (gender=true) can access create-shop
    if (
      FEATURE_FLAGS.ENABLE_GENDER_VERIFICATION &&
      isAuthenticated &&
      userProfile &&
      requiresGenderVerification(pathname)
    ) {
      if (userProfile.gender !== true) {
        LoggingService.logSecurityEvent("GENDER_RESTRICTION", {
          ip,
          pathname,
          userId: authenticatedUser.id,
          gender: userProfile.gender,
        });
        return ResponseService.createRedirectResponse(
          "/?gender=restricted",
          request.url
        );
      }
    }

    return ResponseService.addSecurityHeaders(response, deviceInfo);
  } catch (error) {
    LoggingService.logSecurityEvent("MIDDLEWARE_ERROR", {
      ip,
      pathname,
      error: error.message,
      stack: error.stack,
    });

    const response = NextResponse.next();
    return ResponseService.addSecurityHeaders(response, deviceInfo);
  }
}

function checkRateLimitForPath(pathname, ip) {
  let rateLimitType = "GENERAL";

  if (pathname.startsWith("/api/auth") || pathname.startsWith("/auth")) {
    rateLimitType = "AUTH";
  } else if (pathname.startsWith("/api/upload")) {
    rateLimitType = "UPLOAD";
  } else if (pathname.startsWith("/api")) {
    rateLimitType = "API";
  }

  return SecurityService.checkRateLimit(ip, rateLimitType);
}

function shouldSkipMiddleware(pathname) {
  return (
    RouteAccessService.shouldSkipAuth(pathname) ||
    pathname.startsWith("/api/public")
  );
}

function requiresVerification(pathname) {
  const verificationRoutes = ROUTE_CONFIG.REQUIRES_VERIFICATION || [];
  return verificationRoutes.some((route) => pathname.startsWith(route));
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
