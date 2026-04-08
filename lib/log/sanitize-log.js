/**
 * 🛡️ Enterprise-Grade Log Sanitization Utility
 *
 * Comprehensive protection against log injection attacks and data leakage
 *
 * Usage:
 *   import { sanitizeLogString, sanitizeLogData, sanitizeForProduction } from './sanitize-log.js';
 *   logger.info(sanitizeLogData(obj), sanitizeLogString(msg));
 *
 * Features:
 *   - Removes control characters, newlines, tabs
 *   - Escapes quotes and backslashes
 *   - Strips HTML/XML tags and script content
 *   - Encodes dangerous characters and command injection patterns
 *   - Handles deeply nested objects and arrays
 *   - Special handling for Error objects
 *   - PII (Personally Identifiable Information) detection and masking
 *   - SQL injection pattern detection
 *   - XSS payload detection and neutralization
 *   - URL sanitization for safe logging
 *   - Custom sanitizer support
 *   - Production-safe data redaction
 */

// Common PII patterns for detection
const PII_PATTERNS = {
  email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
  phone: /(\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}/g,
  ssn: /\b\d{3}-?\d{2}-?\d{4}\b/g,
  creditCard: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g,
  ipAddress: /\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b/g,
  token: /\b[A-Za-z0-9_-]{20,}\b/g,
  password:
    /(?:password|pwd|pass|token|key|secret)[\s]*[:=][\s]*[^\s\n\r,;}]+/gi,
};

// Dangerous injection patterns
const INJECTION_PATTERNS = {
  sql: /(union|select|insert|update|delete|drop|create|alter|exec|execute)\s+/gi,
  xss: /<script[^>]*>.*?<\/script>/gi,
  command: /[;&|`$(){}[\]]/g,
  path: /\.\.\/|\.\.\\|\.\.[/\\]/g,
  ldap: /[()&|!*]/g,
};

/**
 * Strips HTML/XML tags and dangerous script content
 * @param {string} str
 * @returns {string}
 */
function stripHtmlAndScripts(str) {
  return str
    .replace(/<script[^>]*>.*?<\/script>/gi, "[SCRIPT_REMOVED]") // Remove script tags
    .replace(/<style[^>]*>.*?<\/style>/gi, "[STYLE_REMOVED]") // Remove style tags
    .replace(/<!--.*?-->/g, "[COMMENT_REMOVED]") // Remove HTML comments
    .replace(/<[^>]*>/g, "") // Remove all HTML tags
    .replace(/&[a-zA-Z0-9#]+;/g, " "); // Remove HTML entities
}

/**
 * Detects and masks PII (Personally Identifiable Information)
 * @param {string} str
 * @returns {string}
 */
function maskPIIData(str) {
  let masked = str;

  // Mask emails
  masked = masked.replace(PII_PATTERNS.email, (match) => {
    const [local, domain] = match.split("@");
    return `${local.slice(0, 2)}***@${domain}`;
  });

  // Mask phone numbers
  masked = masked.replace(PII_PATTERNS.phone, "***-***-****");

  // Mask SSN
  masked = masked.replace(PII_PATTERNS.ssn, "***-**-****");

  // Mask credit cards
  masked = masked.replace(PII_PATTERNS.creditCard, "**** **** **** ****");

  // Mask long tokens (keep first 4 chars)
  masked = masked.replace(PII_PATTERNS.token, (match) => {
    if (match.length > 20) {
      return match.slice(0, 4) + "*".repeat(Math.min(match.length - 4, 12));
    }
    return match;
  });

  // Mask passwords/secrets
  masked = masked.replace(PII_PATTERNS.password, (match) => {
    const [key] = match.split(/[:=]/);
    return `${key.trim()}=[REDACTED]`;
  });

  return masked;
}

/**
 * Detects and neutralizes injection patterns
 * @param {string} str
 * @returns {string}
 */
function neutralizeInjectionsInternal(str) {
  let safe = str;

  // Replace SQL injection patterns
  safe = safe.replace(
    INJECTION_PATTERNS.sql,
    (match) => `[SQL_BLOCKED:${match.trim().toUpperCase()}]`
  );

  // Remove XSS script tags
  safe = safe.replace(INJECTION_PATTERNS.xss, "[XSS_SCRIPT_BLOCKED]");

  // Escape command injection characters
  safe = safe.replace(INJECTION_PATTERNS.command, (char) => `\\${char}`);

  // Block path traversal
  safe = safe.replace(INJECTION_PATTERNS.path, "[PATH_TRAVERSAL_BLOCKED]");

  // Escape LDAP injection characters
  safe = safe.replace(INJECTION_PATTERNS.ldap, (char) => `\\${char}`);

  return safe;
}

/**
 * Encodes dangerous characters for safe logging
 * @param {string} str
 * @returns {string}
 */
function encodeDangerousChars(str) {
  return str
    .replace(/[`$]/g, "") // Remove backticks and dollar signs
    .replace(/%/g, "%25") // Encode percent
    .replace(/'/g, "\\'") // Escape single quotes
    .replace(/"/g, '\\"') // Escape double quotes
    .replace(/;/g, "") // Remove semicolons
    .replace(/\u2028|\u2029/g, " ") // Remove line/paragraph separators
    .replace(/\u0000/g, "") // Remove null bytes
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ""); // Remove other control chars
}

/**
 * Sanitizes URLs for safe logging
 * @param {string} url
 * @returns {string}
 */
function sanitizeUrlInternal(url) {
  try {
    const urlObj = new URL(url);
    // Remove sensitive query parameters
    const sensitiveParams = [
      "password",
      "token",
      "key",
      "secret",
      "auth",
      "session",
    ];
    sensitiveParams.forEach((param) => {
      if (urlObj.searchParams.has(param)) {
        urlObj.searchParams.set(param, "[REDACTED]");
      }
    });
    return urlObj.toString();
  } catch {
    // If URL parsing fails, just sanitize as string
    return url.replace(
      /[?&](password|token|key|secret|auth|session)=[^&\s]*/gi,
      "$1=[REDACTED]"
    );
  }
}

/**
 * Enterprise-grade string sanitization with comprehensive protection
 * @param {string} input - The string to sanitize
 * @param {Object} options - Sanitization options
 * @param {boolean} options.maskPII - Whether to mask PII (default: true)
 * @param {boolean} options.neutralizeInjections - Whether to neutralize injections (default: true)
 * @param {boolean} options.isProduction - Whether running in production (default: false)
 * @param {Function} options.customSanitizer - Optional custom sanitizer
 * @returns {string} - The sanitized string
 */
export function sanitizeLogString(input, options = {}) {
  if (input === null || input === undefined) {
    return "";
  }

  if (typeof input !== "string") {
    try {
      input = String(input);
    } catch (e) {
      return "[Conversion Error]";
    }
  }

  const {
    maskPII: shouldMaskPII = true,
    neutralizeInjections: shouldNeutralizeInjections = true,
    isProduction = process.env.NODE_ENV === "production",
    customSanitizer,
  } = options;

  // Apply custom sanitizer first if provided
  if (customSanitizer && typeof customSanitizer === "function") {
    input = customSanitizer(input);
  }

  // Strip HTML and dangerous scripts
  input = stripHtmlAndScripts(input);

  // Mask PII if enabled
  if (shouldMaskPII) {
    input = maskPIIData(input);
  }

  // Neutralize injection patterns if enabled
  if (shouldNeutralizeInjections) {
    input = neutralizeInjectionsInternal(input);
  }

  // Encode dangerous characters
  input = encodeDangerousChars(input);

  // Replace control characters and normalize whitespace
  input = input
    .replace(/[\r\n\t\v\f]/g, " ") // Replace newlines and tabs with spaces
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, "") // Remove control characters
    .replace(/[\\]/g, "\\\\") // Escape backslashes
    .replace(/\s+/g, " ") // Normalize multiple spaces
    .trim(); // Remove leading/trailing whitespace

  // In production, further limit log length to prevent bloat
  if (isProduction && input.length > 500) {
    input = input.substring(0, 497) + "...";
  }

  return input;
}

/**
 * Sanitizes URLs specifically for logging
 * @param {string} url - URL to sanitize
 * @param {boolean} maskSensitive - Whether to mask sensitive parameters
 * @returns {string} - Sanitized URL
 */
export function sanitizeUrl(url, maskSensitive = true) {
  if (!url || typeof url !== "string") {
    return "";
  }

  if (maskSensitive) {
    return sanitizeUrlInternal(url);
  }

  return sanitizeLogString(url);
}

/**
 * Production-safe data sanitization with aggressive redaction
 * @param {any} data - Data to sanitize for production logging
 * @returns {any} - Sanitized data safe for production logs
 */
export function sanitizeForProduction(data) {
  if (data === null || data === undefined) {
    return data;
  }

  // For production, be more aggressive about what we log
  const productionOptions = {
    maskPII: true,
    neutralizeInjections: true,
    isProduction: true,
  };

  return sanitizeLogData(data, productionOptions);
}

/**
 * Recursively sanitizes an object's values with comprehensive protection
 * @param {Object|Array|string|number|boolean} data - The data to sanitize
 * @param {Object} options - Sanitization options (same as sanitizeLogString)
 * @returns {Object|Array|string|number|boolean} - The sanitized data
 */
export function sanitizeLogData(data, options = {}) {
  if (data === null || data === undefined) {
    return data;
  }

  // Prevent circular references
  const seen = new WeakSet();

  function sanitizeRecursive(obj, depth = 0) {
    // Prevent infinite recursion
    if (depth > 10) {
      return "[MAX_DEPTH_REACHED]";
    }

    if (obj === null || obj === undefined) {
      return obj;
    }

    // Handle primitive types
    if (typeof obj !== "object") {
      return typeof obj === "string" ? sanitizeLogString(obj, options) : obj;
    }

    // Check for circular references
    if (seen.has(obj)) {
      return "[Circular Reference]";
    }
    seen.add(obj);

    // Handle Date objects
    if (obj instanceof Date) {
      return obj.toISOString();
    }

    // Handle RegExp objects
    if (obj instanceof RegExp) {
      return obj.toString();
    }

    // Handle Error objects with full stack trace sanitization
    if (obj instanceof Error) {
      return {
        name: sanitizeLogString(obj.name, options),
        message: sanitizeLogString(obj.message, options),
        stack: sanitizeLogString(obj.stack || "", options),
        code: obj.code || undefined,
        status: obj.status || undefined,
      };
    }

    // Handle arrays
    if (Array.isArray(obj)) {
      // Limit array size in production
      const maxLength = options.isProduction ? 50 : 100;
      const limitedArray = obj.slice(0, maxLength);
      const result = limitedArray.map((item) =>
        sanitizeRecursive(item, depth + 1)
      );
      if (obj.length > maxLength) {
        result.push(`[...and ${obj.length - maxLength} more items]`);
      }
      return result;
    }

    // Handle plain objects
    const sanitized = {};
    const entries = Object.entries(obj);

    // Limit object properties in production
    const maxProps = options.isProduction ? 20 : 50;
    const limitedEntries = entries.slice(0, maxProps);

    for (const [key, value] of limitedEntries) {
      // Skip functions and symbols
      if (typeof value === "function" || typeof value === "symbol") {
        continue;
      }

      // Sanitize the key as well
      const sanitizedKey = sanitizeLogString(key, options);

      // Handle specific sensitive keys
      if (
        /^(password|pwd|pass|token|key|secret|auth|session|cookie|jwt)$/i.test(
          key
        )
      ) {
        sanitized[sanitizedKey] = "[REDACTED]";
      } else if (/^(error|err)$/i.test(key) && value instanceof Error) {
        sanitized[sanitizedKey] = sanitizeRecursive(value, depth + 1);
      } else {
        sanitized[sanitizedKey] = sanitizeRecursive(value, depth + 1);
      }
    }

    if (entries.length > maxProps) {
      sanitized["[truncated]"] = `${entries.length - maxProps} more properties`;
    }

    return sanitized;
  }

  return sanitizeRecursive(data);
}
