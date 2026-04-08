/**
 * Feed Utilities
 * Helper functions for feed operations and formatting
 */

// ==================== CONSTANTS ====================

export const REACTION_TYPES = {
  like: {
    emoji: "👍",
    label: "Like",
    color: "text-blue-600",
    bgColor: "bg-blue-50 hover:bg-blue-100",
  },
  love: {
    emoji: "❤️",
    label: "Love",
    color: "text-red-600",
    bgColor: "bg-red-50 hover:bg-red-100",
  },
  celebrate: {
    emoji: "🎉",
    label: "Celebrate",
    color: "text-yellow-600",
    bgColor: "bg-yellow-50 hover:bg-yellow-100",
  },
  support: {
    emoji: "🤝",
    label: "Support",
    color: "text-green-600",
    bgColor: "bg-green-50 hover:bg-green-100",
  },
  insightful: {
    emoji: "💡",
    label: "Insightful",
    color: "text-purple-600",
    bgColor: "bg-purple-50 hover:bg-purple-100",
  },
  funny: {
    emoji: "😂",
    label: "Funny",
    color: "text-orange-600",
    bgColor: "bg-orange-50 hover:bg-orange-100",
  },
}

export const FEED_SORT_OPTIONS = {
  recent: {
    label: "Recent",
    description: "Most recent posts first",
  },
  top: {
    label: "Top",
    description: "Most popular posts first",
  },
}

export const POST_VISIBILITY_OPTIONS = {
  public: {
    label: "Anyone",
    description: "Anyone on or off LinkedIn",
    icon: "🌐",
  },
  connections: {
    label: "Connections only",
    description: "Connections on LinkedIn",
    icon: "👥",
  },
  private: {
    label: "Only you",
    description: "Only visible to you",
    icon: "🔒",
  },
}

export const MAX_POST_LENGTH = 3000
export const MAX_COMMENT_LENGTH = 1000
export const MAX_IMAGE_SIZE = 10 * 1024 * 1024 // 10MB
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"]

// ==================== FORMATTING FUNCTIONS ====================

/**
 * Format time ago string
 * @param {string|Date} date - Date to format
 * @returns {string}
 */
export function formatTimeAgo(date) {
  const now = new Date()
  const postDate = new Date(date)
  const diffInSeconds = Math.floor((now - postDate) / 1000)

  if (diffInSeconds < 60) {
    return "now"
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60)
  if (diffInMinutes < 60) {
    return `${diffInMinutes}m`
  }

  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) {
    return `${diffInHours}h`
  }

  const diffInDays = Math.floor(diffInHours / 24)
  if (diffInDays < 7) {
    return `${diffInDays}d`
  }

  const diffInWeeks = Math.floor(diffInDays / 7)
  if (diffInWeeks < 4) {
    return `${diffInWeeks}w`
  }

  const diffInMonths = Math.floor(diffInDays / 30)
  if (diffInMonths < 12) {
    return `${diffInMonths}mo`
  }

  const diffInYears = Math.floor(diffInDays / 365)
  return `${diffInYears}y`
}

/**
 * Format reaction count
 * @param {number} count - Reaction count
 * @returns {string}
 */
export function formatReactionCount(count) {
  if (count === 0) return ""
  if (count < 1000) return count.toString()
  if (count < 1000000) return `${(count / 1000).toFixed(1)}K`
  return `${(count / 1000000).toFixed(1)}M`
}

/**
 * Format comment count
 * @param {number} count - Comment count
 * @returns {string}
 */
export function formatCommentCount(count) {
  if (count === 0) return "Comment"
  if (count === 1) return "1 comment"
  if (count < 1000) return `${count} comments`
  if (count < 1000000) return `${(count / 1000).toFixed(1)}K comments`
  return `${(count / 1000000).toFixed(1)}M comments`
}

/**
 * Format view count
 * @param {number} count - View count
 * @returns {string}
 */
export function formatViewCount(count) {
  if (count === 0) return ""
  if (count === 1) return "1 view"
  if (count < 1000) return `${count} views`
  if (count < 1000000) return `${(count / 1000).toFixed(1)}K views`
  return `${(count / 1000000).toFixed(1)}M views`
}

/**
 * Get reaction display info
 * @param {string} reactionType - Reaction type
 * @returns {Object}
 */
export function getReactionInfo(reactionType) {
  return REACTION_TYPES[reactionType] || REACTION_TYPES.like
}

/**
 * Get dominant reactions for display
 * @param {Object} reactions - Reactions object
 * @param {number} maxDisplay - Maximum reactions to display
 * @returns {Array}
 */
export function getDominantReactions(reactions, maxDisplay = 3) {
  const reactionCounts = Object.entries(reactions)
    .map(([type, users]) => ({
      type,
      count: users.length,
      info: getReactionInfo(type),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, maxDisplay)

  return reactionCounts
}

// ==================== VALIDATION FUNCTIONS ====================

/**
 * Validate post content
 * @param {string} content - Post content
 * @returns {Object}
 */
export function validatePostContent(content) {
  if (!content || !content.trim()) {
    return {
      isValid: false,
      error: "Post content is required",
    }
  }

  if (content.length > MAX_POST_LENGTH) {
    return {
      isValid: false,
      error: `Post content must be less than ${MAX_POST_LENGTH} characters`,
    }
  }

  return {
    isValid: true,
    error: null,
  }
}

/**
 * Validate comment content
 * @param {string} content - Comment content
 * @returns {Object}
 */
export function validateCommentContent(content) {
  if (!content || !content.trim()) {
    return {
      isValid: false,
      error: "Comment content is required",
    }
  }

  if (content.length > MAX_COMMENT_LENGTH) {
    return {
      isValid: false,
      error: `Comment must be less than ${MAX_COMMENT_LENGTH} characters`,
    }
  }

  return {
    isValid: true,
    error: null,
  }
}

/**
 * Validate image file
 * @param {File} file - Image file
 * @returns {Object}
 */
export function validateImageFile(file) {
  if (!file) {
    return {
      isValid: false,
      error: "No file selected",
    }
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      isValid: false,
      error: "Invalid file type. Please select a JPEG, PNG, GIF, or WebP image.",
    }
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return {
      isValid: false,
      error: `File size must be less than ${MAX_IMAGE_SIZE / (1024 * 1024)}MB`,
    }
  }

  return {
    isValid: true,
    error: null,
  }
}

// ==================== TEXT PROCESSING FUNCTIONS ====================

/**
 * Extract mentions from text
 * @param {string} text - Text content
 * @returns {Array}
 */
export function extractMentions(text) {
  const mentionRegex = /@(\w+)/g
  const mentions = []
  let match

  while ((match = mentionRegex.exec(text)) !== null) {
    mentions.push({
      username: match[1],
      start: match.index,
      end: match.index + match[0].length,
    })
  }

  return mentions
}

/**
 * Extract hashtags from text
 * @param {string} text - Text content
 * @returns {Array}
 */
export function extractHashtags(text) {
  const hashtagRegex = /#(\w+)/g
  const hashtags = []
  let match

  while ((match = hashtagRegex.exec(text)) !== null) {
    hashtags.push({
      tag: match[1],
      start: match.index,
      end: match.index + match[0].length,
    })
  }

  return hashtags
}

/**
 * Extract URLs from text
 * @param {string} text - Text content
 * @returns {Array}
 */
export function extractUrls(text) {
  const urlRegex = /(https?:\/\/[^\s]+)/g
  const urls = []
  let match

  while ((match = urlRegex.exec(text)) !== null) {
    urls.push({
      url: match[1],
      start: match.index,
      end: match.index + match[0].length,
    })
  }

  return urls
}

/**
 * Process post content for display
 * @param {string} content - Raw content
 * @returns {Object}
 */
export function processPostContent(content) {
  const mentions = extractMentions(content)
  const hashtags = extractHashtags(content)
  const urls = extractUrls(content)

  return {
    content,
    mentions,
    hashtags,
    urls,
    hasMedia: mentions.length > 0 || hashtags.length > 0 || urls.length > 0,
  }
}

// ==================== UTILITY FUNCTIONS ====================

/**
 * Debounce function
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function}
 */
export function debounce(func, wait) {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

/**
 * Throttle function
 * @param {Function} func - Function to throttle
 * @param {number} limit - Time limit in milliseconds
 * @returns {Function}
 */
export function throttle(func, limit) {
  let inThrottle
  return function executedFunction(...args) {
    if (!inThrottle) {
      func.apply(this, args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }
}

/**
 * Generate unique ID
 * @returns {string}
 */
export function generateId() {
  return Math.random().toString(36).substr(2, 9)
}

/**
 * Check if user is post owner
 * @param {Object} post - Post object
 * @param {string} userId - Current user ID
 * @returns {boolean}
 */
export function isPostOwner(post, userId) {
  return post.userId === userId
}

/**
 * Check if user is comment owner
 * @param {Object} comment - Comment object
 * @param {string} userId - Current user ID
 * @returns {boolean}
 */
export function isCommentOwner(comment, userId) {
  return comment.userId === userId
}

/**
 * Get post engagement rate
 * @param {Object} post - Post object
 * @returns {number}
 */
export function getEngagementRate(post) {
  const { reactions, comments, views } = post.stats
  if (views === 0) return 0
  return ((reactions + comments) / views) * 100
}

/**
 * Sort reactions by count
 * @param {Object} reactions - Reactions object
 * @returns {Array}
 */
export function sortReactionsByCount(reactions) {
  return Object.entries(reactions)
    .map(([type, users]) => ({
      type,
      count: users.length,
      users,
      info: getReactionInfo(type),
    }))
    .sort((a, b) => b.count - a.count)
}

/**
 * Get reaction summary text
 * @param {Object} reactions - Reactions object
 * @param {string} currentUserId - Current user ID
 * @returns {string}
 */
export function getReactionSummary(reactions, currentUserId) {
  const sortedReactions = sortReactionsByCount(reactions)
  const totalCount = sortedReactions.reduce((sum, r) => sum + r.count, 0)

  if (totalCount === 0) return ""

  const userReacted = sortedReactions.some((r) => r.users.some((u) => u.userId === currentUserId))

  if (totalCount === 1) {
    return userReacted ? "You" : "1 person"
  }

  if (userReacted) {
    if (totalCount === 2) {
      return "You and 1 other"
    }
    return `You and ${totalCount - 1} others`
  }

  return `${totalCount} people`
}
