/**
 * Message utility functions
 */

/**
 * Format message timestamp
 * @param {string} timestamp - ISO timestamp string
 * @returns {string} Formatted time string
 */
export const formatMessageTime = (timestamp) => {
  if (!timestamp) return ""

  const date = new Date(timestamp)
  const now = new Date()
  const diffInHours = (now - date) / (1000 * 60 * 60)

  if (diffInHours < 1) {
    // Less than 1 hour - show minutes
    const minutes = Math.floor(diffInHours * 60)
    return minutes <= 1 ? "now" : `${minutes}m`
  } else if (diffInHours < 24) {
    // Less than 24 hours - show hours
    const hours = Math.floor(diffInHours)
    return `${hours}h`
  } else if (diffInHours < 168) {
    // Less than 7 days - show days
    const days = Math.floor(diffInHours / 24)
    return `${days}d`
  } else {
    // More than 7 days - show date
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    })
  }
}

/**
 * Format conversation timestamp
 * @param {string} timestamp - ISO timestamp string
 * @returns {string} Formatted time string
 */
export const formatConversationTime = (timestamp) => {
  if (!timestamp) return ""

  const date = new Date(timestamp)
  const now = new Date()
  const diffInHours = (now - date) / (1000 * 60 * 60)

  if (diffInHours < 24) {
    // Today - show time
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
  } else if (diffInHours < 168) {
    // This week - show day
    return date.toLocaleDateString("en-US", {
      weekday: "short",
    })
  } else {
    // Older - show date
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    })
  }
}

/**
 * Truncate message content for preview
 * @param {string} content - Message content
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated content
 */
export const truncateMessage = (content, maxLength = 50) => {
  if (!content) return ""

  if (content.length <= maxLength) {
    return content
  }

  return content.substring(0, maxLength).trim() + "..."
}

/**
 * Check if message is from current user
 * @param {Object} message - Message object
 * @param {string} currentUserId - Current user ID
 * @returns {boolean} True if message is from current user
 */
export const isMessageFromCurrentUser = (message, currentUserId) => {
  return message?.sender_id === currentUserId
}

/**
 * Group messages by date
 * @param {Array} messages - Array of messages
 * @returns {Array} Grouped messages with date separators
 */
export const groupMessagesByDate = (messages) => {
  if (!messages || messages.length === 0) return []

  const grouped = []
  let currentDate = null

  messages.forEach((message, index) => {
    const messageDate = new Date(message.created_at).toDateString()

    if (messageDate !== currentDate) {
      currentDate = messageDate
      grouped.push({
        type: "date-separator",
        date: messageDate,
        id: `date-${index}`,
      })
    }

    grouped.push({
      type: "message",
      ...message,
    })
  })

  return grouped
}

/**
 * Format date separator
 * @param {string} dateString - Date string
 * @returns {string} Formatted date
 */
export const formatDateSeparator = (dateString) => {
  const date = new Date(dateString)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  if (date.toDateString() === today.toDateString()) {
    return "Today"
  } else if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday"
  } else {
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }
}

/**
 * Validate message content
 * @param {string} content - Message content
 * @returns {Object} Validation result
 */
export const validateMessageContent = (content) => {
  if (!content || !content.trim()) {
    return {
      isValid: false,
      error: "Message cannot be empty",
    }
  }

  if (content.length > 1000) {
    return {
      isValid: false,
      error: "Message is too long (max 1000 characters)",
    }
  }

  return {
    isValid: true,
    error: null,
  }
}

/**
 * Extract mentions from message content
 * @param {string} content - Message content
 * @returns {Array} Array of mentioned user IDs
 */
export const extractMentions = (content) => {
  if (!content) return []

  const mentionRegex = /@\[([^\]]+)\]$$([^)]+)$$/g
  const mentions = []
  let match

  while ((match = mentionRegex.exec(content)) !== null) {
    mentions.push({
      name: match[1],
      id: match[2],
    })
  }

  return mentions
}

/**
 * Process message content for display (handle mentions, links, etc.)
 * @param {string} content - Raw message content
 * @returns {string} Processed content
 */
export const processMessageContent = (content) => {
  if (!content) return ""

  let processed = content

  // Convert mentions to readable format
  processed = processed.replace(/@\[([^\]]+)\]$$([^)]+)$$/g, '<span class="text-blue-600 font-medium">@$1</span>')

  // Convert URLs to links
  processed = processed.replace(
    /(https?:\/\/[^\s]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-blue-600 underline">$1</a>',
  )

  return processed
}

/**
 * Get conversation ID from two user IDs
 * @param {string} userId1 - First user ID
 * @param {string} userId2 - Second user ID
 * @returns {string} Conversation ID
 */
export const getConversationId = (userId1, userId2) => {
  return userId1 < userId2 ? userId1 + userId2 : userId2 + userId1
}

/**
 * Check if user is online (placeholder for future implementation)
 * @param {string} userId - User ID
 * @returns {boolean} Online status
 */
export const isUserOnline = (userId) => {
  // Placeholder - implement with presence system
  return false
}

/**
 * Generate message preview for notifications
 * @param {Object} message - Message object
 * @returns {string} Preview text
 */
export const generateMessagePreview = (message) => {
  if (!message) return ""

  if (message.message_type === "image") {
    return "📷 Photo"
  }

  return truncateMessage(message.content, 100)
}

/**
 * Sort conversations by last message time
 * @param {Array} conversations - Array of conversations
 * @returns {Array} Sorted conversations
 */
export const sortConversationsByTime = (conversations) => {
  return [...conversations].sort((a, b) => new Date(b.last_message_at) - new Date(a.last_message_at))
}

/**
 * Filter conversations by search query
 * @param {Array} conversations - Array of conversations
 * @param {string} query - Search query
 * @returns {Array} Filtered conversations
 */
export const filterConversations = (conversations, query) => {
  if (!query || !query.trim()) return conversations

  const searchTerm = query.toLowerCase().trim()

  return conversations.filter(
    (conversation) =>
      conversation.other_user_name?.toLowerCase().includes(searchTerm) ||
      conversation.last_message?.toLowerCase().includes(searchTerm),
  )
}
