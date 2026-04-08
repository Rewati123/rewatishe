/**
 * Text Processing Utilities
 * Helper functions for text formatting and processing
 */

// ==================== CONSTANTS ====================

export const MENTION_REGEX = /@(\w+)/g
export const HASHTAG_REGEX = /#(\w+)/g
export const URL_REGEX = /(https?:\/\/[^\s]+)/g
export const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g

// ==================== TEXT FORMATTING ====================

/**
 * Truncate text with ellipsis
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string}
 */
export function truncateText(text, maxLength) {
  if (!text || text.length <= maxLength) return text
  return text.substring(0, maxLength).trim() + "..."
}

/**
 * Convert line breaks to HTML
 * @param {string} text - Text with line breaks
 * @returns {string}
 */
export function nl2br(text) {
  return text.replace(/\n/g, "<br>")
}

/**
 * Strip HTML tags from text
 * @param {string} html - HTML string
 * @returns {string}
 */
export function stripHtml(html) {
  return html.replace(/<[^>]*>/g, "")
}

/**
 * Escape HTML characters
 * @param {string} text - Text to escape
 * @returns {string}
 */
export function escapeHtml(text) {
  const div = document.createElement("div")
  div.textContent = text
  return div.innerHTML
}

/**
 * Count words in text
 * @param {string} text - Text to count
 * @returns {number}
 */
export function countWords(text) {
  return text
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0).length
}

/**
 * Count characters excluding whitespace
 * @param {string} text - Text to count
 * @returns {number}
 */
export function countCharacters(text) {
  return text.replace(/\s/g, "").length
}

/**
 * Get reading time estimate
 * @param {string} text - Text to analyze
 * @param {number} wordsPerMinute - Reading speed
 * @returns {number}
 */
export function getReadingTime(text, wordsPerMinute = 200) {
  const wordCount = countWords(text)
  return Math.ceil(wordCount / wordsPerMinute)
}

// ==================== CONTENT PROCESSING ====================

/**
 * Process text for rich display
 * @param {string} text - Raw text
 * @returns {Object}
 */
export function processRichText(text) {
  const mentions = []
  const hashtags = []
  const urls = []
  const emails = []

  const processedText = text

  // Extract mentions
  let match
  while ((match = MENTION_REGEX.exec(text)) !== null) {
    mentions.push({
      username: match[1],
      start: match.index,
      end: match.index + match[0].length,
      text: match[0],
    })
  }

  // Extract hashtags
  HASHTAG_REGEX.lastIndex = 0
  while ((match = HASHTAG_REGEX.exec(text)) !== null) {
    hashtags.push({
      tag: match[1],
      start: match.index,
      end: match.index + match[0].length,
      text: match[0],
    })
  }

  // Extract URLs
  URL_REGEX.lastIndex = 0
  while ((match = URL_REGEX.exec(text)) !== null) {
    urls.push({
      url: match[1],
      start: match.index,
      end: match.index + match[0].length,
      text: match[0],
    })
  }

  // Extract emails
  EMAIL_REGEX.lastIndex = 0
  while ((match = EMAIL_REGEX.exec(text)) !== null) {
    emails.push({
      email: match[0],
      start: match.index,
      end: match.index + match[0].length,
      text: match[0],
    })
  }

  return {
    originalText: text,
    processedText,
    mentions,
    hashtags,
    urls,
    emails,
    hasRichContent: mentions.length > 0 || hashtags.length > 0 || urls.length > 0 || emails.length > 0,
  }
}

/**
 * Highlight search terms in text
 * @param {string} text - Text to search
 * @param {string} searchTerm - Term to highlight
 * @returns {string}
 */
export function highlightSearchTerm(text, searchTerm) {
  if (!searchTerm) return text

  const regex = new RegExp(`(${searchTerm})`, "gi")
  return text.replace(regex, "<mark>$1</mark>")
}

/**
 * Generate text preview
 * @param {string} text - Full text
 * @param {number} maxLength - Maximum preview length
 * @returns {Object}
 */
export function generatePreview(text, maxLength = 150) {
  const stripped = stripHtml(text).trim()
  const truncated = truncateText(stripped, maxLength)

  return {
    preview: truncated,
    isTruncated: stripped.length > maxLength,
    fullLength: stripped.length,
  }
}

// ==================== VALIDATION ====================

/**
 * Check if text contains profanity
 * @param {string} text - Text to check
 * @returns {boolean}
 */
export function containsProfanity(text) {
  // Basic profanity filter - in production, use a proper service
  const profanityWords = ["spam", "scam"] // Add more as needed
  const lowerText = text.toLowerCase()

  return profanityWords.some((word) => lowerText.includes(word))
}

/**
 * Check if text is spam
 * @param {string} text - Text to check
 * @returns {boolean}
 */
export function isSpam(text) {
  // Basic spam detection
  const spamIndicators = [
    /(.)\1{4,}/, // Repeated characters
    /[A-Z]{10,}/, // Too many caps
    /\b(buy now|click here|free money)\b/i, // Spam phrases
  ]

  return spamIndicators.some((pattern) => pattern.test(text))
}

/**
 * Validate text content
 * @param {string} text - Text to validate
 * @param {Object} options - Validation options
 * @returns {Object}
 */
export function validateText(text, options = {}) {
  const { minLength = 1, maxLength = 3000, allowEmpty = false, checkProfanity = true, checkSpam = true } = options

  const errors = []

  if (!allowEmpty && (!text || !text.trim())) {
    errors.push("Text content is required")
  }

  if (text && text.length < minLength) {
    errors.push(`Text must be at least ${minLength} characters`)
  }

  if (text && text.length > maxLength) {
    errors.push(`Text must be less than ${maxLength} characters`)
  }

  if (checkProfanity && containsProfanity(text)) {
    errors.push("Text contains inappropriate content")
  }

  if (checkSpam && isSpam(text)) {
    errors.push("Text appears to be spam")
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}
