/**
 * HTML Utilities
 * Global utilities for handling HTML content safely
 */

/**
 * Decode HTML entities safely
 * @param {string} text - Text with HTML entities
 * @returns {string} - Decoded text
 */
export function decodeHtmlEntities(text) {
  if (!text) return '';

  // Create a temporary element to decode entities (client-side)
  if (typeof window !== 'undefined') {
    const textarea = document.createElement('textarea');
    textarea.innerHTML = text;
    return textarea.value;
  }

  // Fallback for server-side rendering
  const entities = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&#x27;': "'",
    '&nbsp;': ' ',
    '&apos;': "'",
    '&#x2F;': '/',
    '&#x60;': '`',
    '&#x3D;': '='
  };

  let decoded = text;

  // Replace common entities first
  Object.entries(entities).forEach(([entity, char]) => {
    decoded = decoded.replace(new RegExp(entity, 'g'), char);
  });

  // Handle numeric entities
  decoded = decoded.replace(/&#(\d+);/g, (match, dec) => {
    return String.fromCharCode(dec);
  });

  // Handle hex entities
  decoded = decoded.replace(/&#x([0-9a-f]+);/gi, (match, hex) => {
    return String.fromCharCode(parseInt(hex, 16));
  });

  return decoded;
}

/**
 * Sanitize HTML content for safe rendering
 * @param {string} content - HTML content
 * @returns {string} - Sanitized HTML
 */
export function sanitizeHtml(content) {
  if (!content) return '';
  
  // Decode HTML entities first
  let processed = decodeHtmlEntities(content);
  
  // Remove dangerous tags
  processed = processed
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[^>]*>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[^>]*>[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[^>]*>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '');
  
  return processed.trim();
}

/**
 * Convert text content to safe HTML
 * @param {string} text - Plain text
 * @returns {string} - HTML with proper formatting
 */
export function textToHtml(text) {
  if (!text) return '';
  
  return text
    .replace(/\n/g, '<br>')
    .replace(/(https?:\/\/[^\s<>"]+)/gi, '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline">$1</a>')
    .replace(/#([a-zA-Z0-9_]+)/g, '<span class="text-blue-600 font-medium">#$1</span>')
    .replace(/@([a-zA-Z0-9_]+)/g, '<span class="text-blue-600 font-medium">@$1</span>');
}
