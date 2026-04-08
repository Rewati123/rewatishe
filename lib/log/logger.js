import { createLogger } from "./logger-factory.js";
import { edgeLogger } from "./edge-logger.js";
import {
  sanitizeLogData,
  sanitizeLogString,
  sanitizeForProduction,
} from "./sanitize-log.js";

// Import device info helper, but handle if it's not available in Edge Runtime
let getDeviceInfo;
try {
  if (
    typeof window !== "undefined" ||
    (typeof process !== "undefined" && process.versions?.node)
  ) {
    import("../profile-helpers")
      .then((mod) => {
        getDeviceInfo = mod.getDeviceInfo;
      })
      .catch(() => {
        getDeviceInfo = null;
      });
  }
} catch (error) {
  // Edge Runtime or other environment where this isn't available
  getDeviceInfo = null;
}

/**
 * Detect runtime environment and return appropriate logger
 * @returns {Object|null} Logger instance
 */
function getServerLogger() {
  // Edge Runtime detection
  if (
    typeof process === "undefined" ||
    !process.versions?.node ||
    process.env.NEXT_RUNTIME === "edge"
  ) {
    return edgeLogger;
  }

  // Regular server-side (API routes, SSR)
  return createLogger();
}

// Server-side logger (works in all server environments)
export const logger = getServerLogger();

// Smart client-side logger that only sends important logs to server with sanitization
export const clientLogger = {
  info: (obj, msg) => {
    // Only console log in development
    if (process.env.NODE_ENV === "development") {
      const sanitizedMsg = sanitizeLogString(msg || "");
      const sanitizedObj = sanitizeLogData(obj);
      console.log(sanitizedMsg, sanitizedObj);
    }
    // Don't send info logs to server - too verbose
  },
  error: (obj, msg) => {
    const sanitizedMsg = sanitizeLogString(msg || "");
    const sanitizedObj = sanitizeLogData(obj);
    console.error(sanitizedMsg, sanitizedObj);
    // Only send errors to server (with sanitization)
    sendLogToServer("error", sanitizedMsg, sanitizedObj);
  },
  warn: (obj, msg) => {
    const sanitizedMsg = sanitizeLogString(msg || "");
    const sanitizedObj = sanitizeLogData(obj);
    console.warn(sanitizedMsg, sanitizedObj);
    // Only send warnings to server if they're important
    if (
      msg &&
      (msg.includes("failed") ||
        msg.includes("error") ||
        msg.includes("timeout"))
    ) {
      sendLogToServer("warn", sanitizedMsg, sanitizedObj);
    }
  },
};

// Helper function to send logs to server with sanitization
async function sendLogToServer(level, message, meta) {
  if (typeof window === "undefined") return; // Don't send from server-side

  try {
    // Sanitize data before sending to server
    const sanitizedMeta = sanitizeForProduction(meta);
    const sanitizedMessage = sanitizeLogString(message, { isProduction: true });

    await fetch("/api/logs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        level,
        message: sanitizedMessage,
        meta: sanitizedMeta,
        timestamp: new Date().toISOString(),
        source: "client",
      }),
    });
  } catch (error) {
    // Silently fail - don't want logging to break the app
  }
}

// Universal logger that works everywhere
export const universalLogger =
  typeof window === "undefined" ? logger : clientLogger;

// Helper functions with professional logging practices
export const logAuth = (action, userId, details = {}) => {
  // Only log important auth events
  const importantAuthActions = [
    "login_failed",
    "registration",
    "password_reset",
    "account_locked",
  ];

  if (importantAuthActions.includes(action)) {
    const logData = {
      type: "auth",
      component: "auth",
      action,
      userId,
      timestamp: new Date().toISOString(),
      ip: details.ip,
      ...details,
    };

    universalLogger?.info(logData, `Auth: ${action}`);
  }
};

function enrichLogContext(context = {}) {
  // Try to fill missing fields
  let enriched = { ...context };

  // On client, get device info
  if (typeof window !== "undefined") {
    const device = getDeviceInfo?.() || {};
    enriched.userAgent = enriched.userAgent || device.user_agent || null;
    enriched.ip = enriched.ip || null; // Optionally, fetch from a service if needed
    enriched.sessionId = enriched.sessionId || window.__SESSION_ID__ || null;
    enriched.userId = enriched.userId || window.__USER_ID__ || null;
  }
  // On server, try to get from context (if available)
  else {
    enriched.userAgent = enriched.userAgent || context.userAgent || null;
    enriched.ip = enriched.ip || context.ip || null;
    enriched.sessionId = enriched.sessionId || context.sessionId || null;
    enriched.userId = enriched.userId || context.userId || null;
  }
  // Always ensure duration is present if possible
  if (typeof enriched.duration === "undefined" && context.startTime) {
    enriched.duration = Date.now() - context.startTime;
  }
  return enriched;
}

export const logError = (error, context = {}) => {
  const sanitizedContext = sanitizeLogData(context);
  const logData = {
    error: {
      message: sanitizeLogString(error.message),
      stack: sanitizeLogString(error.stack),
      name: sanitizeLogString(error.name),
    },
    component: sanitizedContext.component || "unknown",
    action: sanitizedContext.action || "error",
    userId: sanitizedContext.userId,
    timestamp: new Date().toISOString(),
    ...enrichLogContext(sanitizedContext),
  };
  universalLogger?.error(logData, `Error: ${error.message}`);
};

export const logSupabase = (operation, table, details = {}) => {
  if (details.error || (details.duration && details.duration > 2000)) {
    const logData = {
      type: "database",
      component: "database",
      operation,
      table,
      timestamp: new Date().toISOString(),
      duration: details.duration,
      userId: details.userId,
      ...enrichLogContext(details),
    };
    const level = details.error ? "error" : "warn";
    universalLogger?.[level](logData, `DB: ${operation} on ${table}`);
  }
};

export const logListing = (action, listingId, details = {}) => {
  const importantListingActions = [
    "published",
    "creation_failed",
    "deleted",
    "featured",
  ];
  if (importantListingActions.includes(action)) {
    const logData = {
      type: "listing",
      component: "listing",
      action,
      listingId,
      timestamp: new Date().toISOString(),
      userId: details.userId,
      shopId: details.shopId,
      ...enrichLogContext(details),
    };
    universalLogger?.info(logData, `Listing: ${action}`);
  }
};

export const logShop = (action, shopId, details = {}) => {
  const importantShopActions = ["created", "verified", "suspended", "featured"];
  if (importantShopActions.includes(action)) {
    const logData = {
      type: "shop",
      component: "shop",
      action,
      shopId,
      timestamp: new Date().toISOString(),
      userId: details.userId,
      ...enrichLogContext(details),
    };
    universalLogger?.info(logData, `Shop: ${action}`);
  }
};

export const logProfile = (action, userId, details = {}) => {
  const importantProfileActions = [
    "completed",
    "verification_failed",
    "suspended",
  ];
  if (importantProfileActions.includes(action)) {
    const logData = {
      type: "profile",
      component: "profile",
      action,
      userId,
      timestamp: new Date().toISOString(),
      ...enrichLogContext(details),
    };
    universalLogger?.info(logData, `Profile: ${action}`);
  }
};

export const logAPI = (method, url, status, details = {}) => {
  const logData = {
    component: "api",
    action: "request",
    method,
    url,
    status,
    timestamp: new Date().toISOString(),
    duration: details.duration,
    userId: details.userId,
    ip: details.ip,
    userAgent: details.userAgent,
    requestId: details.requestId,
    ...enrichLogContext(details),
  };
  const level = status >= 400 ? "error" : status >= 300 ? "warn" : "info";
  universalLogger?.[level](logData, `API: ${method} ${url} - ${status}`);
};

export const logPerformance = (operation, duration, details = {}) => {
  const logData = {
    component: "performance",
    action: "timing",
    operation,
    duration,
    timestamp: new Date().toISOString(),
    userId: details.userId,
    ...enrichLogContext(details),
  };
  universalLogger?.info(
    logData,
    `Performance: ${operation} took ${duration}ms`
  );
};

// Performance tracking helper
export const withPerformanceLogging = async (operation, fn, context = {}) => {
  const startTime = Date.now();
  try {
    const result = await fn();
    const duration = Date.now() - startTime;
    logPerformance(operation, duration, { success: true, ...context });
    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    logPerformance(operation, duration, {
      success: false,
      error: error.message,
      ...context,
    });
    logError(error, {
      component: "performance",
      operation,
      duration,
      ...context,
    });
    throw error;
  }
};
