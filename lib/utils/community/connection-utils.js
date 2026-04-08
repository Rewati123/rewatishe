/**
 * Connection Utilities
 * Helper functions for connection-related operations
 */

/**
 * Get connection status display text
 * @param {string} status - Connection status
 * @param {boolean} isSender - Whether current user is the sender
 * @returns {string} Display text for the status
 */
export const getConnectionStatusText = (status, isSender = false) => {
  switch (status) {
    case "pending":
      return isSender ? "Request Sent" : "Accept Request"
    case "accepted":
      return "Connected"
    case "rejected":
      return "Request Declined"
    default:
      return "Connect"
  }
}

/**
 * Get connection button variant based on status
 * @param {string} status - Connection status
 * @param {boolean} isSender - Whether current user is the sender
 * @returns {string} Button variant
 */
export const getConnectionButtonVariant = (status, isSender = false) => {
  switch (status) {
    case "pending":
      return isSender ? "outline" : "default"
    case "accepted":
      return "outline"
    default:
      return "default"
  }
}

/**
 * Get connection button color classes
 * @param {string} status - Connection status
 * @param {boolean} isSender - Whether current user is the sender
 * @returns {string} CSS classes for button styling
 */
export const getConnectionButtonClasses = (status, isSender = false) => {
  switch (status) {
    case "pending":
      return isSender ? "border-gray-300 text-gray-600 hover:bg-gray-50" : "bg-blue-600 text-white hover:bg-blue-700"
    case "accepted":
      return "border-gray-300 text-gray-600 hover:bg-gray-50"
    default:
      return "bg-blue-600 text-white hover:bg-blue-700"
  }
}

/**
 * Format mutual connections count
 * @param {number} count - Number of mutual connections
 * @returns {string} Formatted text
 */
export const formatMutualConnections = (count) => {
  if (!count || count === 0) return ""
  if (count === 1) return "1 mutual connection"
  return `${count} mutual connections`
}

/**
 * Get connection action based on status
 * @param {string} status - Connection status
 * @param {boolean} isSender - Whether current user is the sender
 * @returns {string} Action to perform
 */
export const getConnectionAction = (status, isSender = false) => {
  switch (status) {
    case "pending":
      return isSender ? "withdraw" : "accept"
    case "accepted":
      return "remove"
    default:
      return "connect"
  }
}

/**
 * Validate connection request message
 * @param {string} message - Message to validate
 * @returns {{isValid: boolean, error?: string}} Validation result
 */
export const validateConnectionMessage = (message) => {
  if (!message) {
    return { isValid: true } // Message is optional
  }

  const trimmedMessage = message.trim()

  if (trimmedMessage.length > 300) {
    return {
      isValid: false,
      error: "Message must be 300 characters or less",
    }
  }

  if (trimmedMessage.length < 10) {
    return {
      isValid: false,
      error: "Message must be at least 10 characters long",
    }
  }

  return { isValid: true }
}

/**
 * Format connection date
 * @param {string} dateString - ISO date string
 * @returns {string} Formatted date
 */
export const formatConnectionDate = (dateString) => {
  if (!dateString) return ""

  const date = new Date(dateString)
  const now = new Date()
  const diffInMs = now - date
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24))

  if (diffInDays === 0) {
    return "Today"
  } else if (diffInDays === 1) {
    return "Yesterday"
  } else if (diffInDays < 7) {
    return `${diffInDays} days ago`
  } else if (diffInDays < 30) {
    const weeks = Math.floor(diffInDays / 7)
    return weeks === 1 ? "1 week ago" : `${weeks} weeks ago`
  } else if (diffInDays < 365) {
    const months = Math.floor(diffInDays / 30)
    return months === 1 ? "1 month ago" : `${months} months ago`
  } else {
    const years = Math.floor(diffInDays / 365)
    return years === 1 ? "1 year ago" : `${years} years ago`
  }
}

/**
 * Get user initials for avatar fallback
 * @param {string} fullName - User's full name
 * @returns {string} User initials
 */
export const getUserInitials = (fullName) => {
  if (!fullName) return "U"

  const names = fullName.trim().split(" ")
  if (names.length === 1) {
    return names[0].charAt(0).toUpperCase()
  }

  return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase()
}

/**
 * Truncate text with ellipsis
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated text
 */
export const truncateText = (text, maxLength = 100) => {
  if (!text || text.length <= maxLength) return text
  return text.substring(0, maxLength).trim() + "..."
}

/**
 * Generate avatar URL or return fallback
 * @param {string} avatarUrl - Avatar URL
 * @param {string} fullName - User's full name for fallback
 * @returns {string} Avatar URL or placeholder
 */
export const getAvatarUrl = (avatarUrl, fullName) => {
  if (avatarUrl && avatarUrl.trim()) {
    return avatarUrl
  }

  // Generate placeholder avatar with initials
  const initials = getUserInitials(fullName)
  return `/placeholder.svg?height=40&width=40&text=${encodeURIComponent(initials)}`
}

/**
 * Sort connections by various criteria
 * @param {Array} connections - Array of connections
 * @param {string} sortBy - Sort criteria ('name', 'date', 'mutual')
 * @param {string} order - Sort order ('asc', 'desc')
 * @returns {Array} Sorted connections
 */
export const sortConnections = (connections, sortBy = "date", order = "desc") => {
  if (!connections || !Array.isArray(connections)) return []

  const sorted = [...connections].sort((a, b) => {
    let aValue, bValue

    switch (sortBy) {
      case "name":
        aValue = a.full_name?.toLowerCase() || ""
        bValue = b.full_name?.toLowerCase() || ""
        break
      case "date":
        aValue = new Date(a.created_at || 0)
        bValue = new Date(b.created_at || 0)
        break
      case "mutual":
        aValue = a.mutual_count || 0
        bValue = b.mutual_count || 0
        break
      default:
        return 0
    }

    if (aValue < bValue) return order === "asc" ? -1 : 1
    if (aValue > bValue) return order === "asc" ? 1 : -1
    return 0
  })

  return sorted
}

/**
 * Filter connections by search query
 * @param {Array} connections - Array of connections
 * @param {string} query - Search query
 * @returns {Array} Filtered connections
 */
export const filterConnections = (connections, query) => {
  if (!connections || !Array.isArray(connections)) return []
  if (!query || !query.trim()) return connections

  const searchTerm = query.toLowerCase().trim()

  return connections.filter((connection) => {
    const name = connection.full_name?.toLowerCase() || ""
    const headline = connection.headline?.toLowerCase() || ""

    return name.includes(searchTerm) || headline.includes(searchTerm)
  })
}

/**
 * Group connections by first letter of name
 * @param {Array} connections - Array of connections
 * @returns {Object} Grouped connections
 */
export const groupConnectionsByLetter = (connections) => {
  if (!connections || !Array.isArray(connections)) return {}

  const grouped = {}

  connections.forEach((connection) => {
    const firstLetter = (connection.full_name?.charAt(0) || "#").toUpperCase()
    if (!grouped[firstLetter]) {
      grouped[firstLetter] = []
    }
    grouped[firstLetter].push(connection)
  })

  // Sort each group by name
  Object.keys(grouped).forEach((letter) => {
    grouped[letter].sort((a, b) => (a.full_name || "").localeCompare(b.full_name || ""))
  })

  return grouped
}

/**
 * Check if user can perform connection action
 * @param {string} status - Connection status
 * @param {boolean} isSender - Whether current user is the sender
 * @param {string} action - Action to perform
 * @returns {boolean} Whether action is allowed
 */
export const canPerformConnectionAction = (status, isSender, action) => {
  switch (action) {
    case "connect":
      return !status
    case "withdraw":
      return status === "pending" && isSender
    case "accept":
      return status === "pending" && !isSender
    case "reject":
      return status === "pending" && !isSender
    case "remove":
      return status === "accepted"
    default:
      return false
  }
}

/**
 * Get connection statistics summary
 * @param {Object} stats - Connection statistics
 * @returns {Array} Array of stat objects for display
 */
export const getConnectionStatsSummary = (stats) => {
  if (!stats) return []

  return [
    {
      label: "Connections",
      value: stats.total_connections || 0,
      icon: "Users",
      color: "blue",
    },
    {
      label: "Pending Sent",
      value: stats.pending_sent || 0,
      icon: "Clock",
      color: "yellow",
    },
    {
      label: "Pending Received",
      value: stats.pending_received || 0,
      icon: "UserPlus",
      color: "green",
    },
  ]
}
