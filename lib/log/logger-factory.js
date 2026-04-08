import { edgeLogger } from "./edge-logger.js";
import {
  sanitizeLogData,
  sanitizeLogString,
  sanitizeForProduction,
} from "./sanitize-log.js";

/**
 * Detect if we're running in Edge Runtime (middleware)
 * @returns {boolean} True if in Edge Runtime
 */
function isEdgeRuntime() {
  // Edge Runtime doesn't have process.versions.node
  return (
    typeof process === "undefined" ||
    !process.versions?.node ||
    process.env.NEXT_RUNTIME === "edge"
  );
}

/**
 * Create appropriate logger based on runtime environment with sanitization
 * @returns {Object|null} Logger instance or null for client-side
 */
export function createLogger() {
  // Client-side - return null, use clientLogger instead
  if (typeof window !== "undefined") {
    return null;
  }

  const isProduction = process.env.NODE_ENV === "production";

  // Edge Runtime (middleware) - use simple edge logger
  if (isEdgeRuntime()) {
    return edgeLogger;
  }

  // Server-side (API routes, SSR) - try Winston, fallback to console
  try {
    // Only try Winston in Node.js environment, not Edge Runtime
    if (typeof require !== "undefined") {
      const createWinstonLogger = require("../winston-logger.js").default;
      const winstonLogger = createWinstonLogger();

      if (winstonLogger) {
        return winstonLogger;
      }
    }
    throw new Error("Winston logger not available in this environment");
  } catch (error) {
    // Fallback to console logger with sanitization
    console.warn(
      "Winston logger not available, falling back to console:",
      error.message
    );
    return {
      info: (obj, msg) => {
        const sanitizedMsg = sanitizeLogString(msg || "", { isProduction });
        const sanitizedObj = isProduction
          ? sanitizeForProduction(obj)
          : sanitizeLogData(obj);
        const logEntry = {
          level: "info",
          timestamp: new Date().toISOString(),
          runtime: "node-fallback",
          ...sanitizedObj,
        };
        console.log(sanitizedMsg, logEntry);
      },
      error: (obj, msg) => {
        const sanitizedMsg = sanitizeLogString(msg || "", { isProduction });
        const sanitizedObj = isProduction
          ? sanitizeForProduction(obj)
          : sanitizeLogData(obj);
        const logEntry = {
          level: "error",
          timestamp: new Date().toISOString(),
          runtime: "node-fallback",
          severity: "HIGH",
          ...sanitizedObj,
        };
        console.error(sanitizedMsg, logEntry);
      },
      warn: (obj, msg) => {
        const sanitizedMsg = sanitizeLogString(msg || "", { isProduction });
        const sanitizedObj = isProduction
          ? sanitizeForProduction(obj)
          : sanitizeLogData(obj);
        const logEntry = {
          level: "warn",
          timestamp: new Date().toISOString(),
          runtime: "node-fallback",
          ...sanitizedObj,
        };
        console.warn(sanitizedMsg, logEntry);
      },
    };
  }
}
