/**
 * 🚀 Edge Runtime Compatible Logger
 *
 * Enterprise-grade logger with sanitization for Next.js Edge Runtime (middleware)
 * No external dependencies, console-based logging with comprehensive protection
 */
import {
  sanitizeLogString,
  sanitizeLogData,
  sanitizeForProduction,
} from "./sanitize-log.js";

/**
 * Create a secure logger for Edge Runtime with comprehensive sanitization
 * @returns {Object} Logger instance
 */
export function createEdgeLogger() {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    info: (obj, msg) => {
      const sanitizedMsg = sanitizeLogString(msg || "", { isProduction });
      const sanitizedObj = isProduction
        ? sanitizeForProduction(obj)
        : sanitizeLogData(obj);
      const logEntry = {
        level: "info",
        timestamp: new Date().toISOString(),
        message: sanitizedMsg,
        runtime: "edge",
        ...sanitizedObj,
      };
      // console.log(
      //   `[INFO] ${logEntry.timestamp}: ${logEntry.message}`,
      //   logEntry
      // );
    },

    warn: (obj, msg) => {
      const sanitizedMsg = sanitizeLogString(msg || "", { isProduction });
      const sanitizedObj = isProduction
        ? sanitizeForProduction(obj)
        : sanitizeLogData(obj);
      const logEntry = {
        level: "warn",
        timestamp: new Date().toISOString(),
        message: sanitizedMsg,
        runtime: "edge",
        ...sanitizedObj,
      };
      console.warn(
        `[WARN] ${logEntry.timestamp}: ${logEntry.message}`,
        logEntry
      );
    },

    error: (obj, msg) => {
      const sanitizedMsg = sanitizeLogString(msg || "", { isProduction });
      const sanitizedObj = isProduction
        ? sanitizeForProduction(obj)
        : sanitizeLogData(obj);
      const logEntry = {
        level: "error",
        timestamp: new Date().toISOString(),
        message: sanitizedMsg,
        runtime: "edge",
        severity: "HIGH",
        ...sanitizedObj,
      };
      console.error(
        `[ERROR] ${logEntry.timestamp}: ${logEntry.message}`,
        logEntry
      );
    },

  };
}

// Export a singleton instance for Edge Runtime
export const edgeLogger = createEdgeLogger();
