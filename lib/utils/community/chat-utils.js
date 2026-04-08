/**
 * Chat utility functions for real-time messaging
 */

/**
 * Debounce function for search and typing indicators
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export const debounce = (func, wait) => {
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
 * Throttle function for scroll events
 * @param {Function} func - Function to throttle
 * @param {number} limit - Time limit in milliseconds
 * @returns {Function} Throttled function
 */
export const throttle = (func, limit) => {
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
 * Scroll to bottom of chat container
 * @param {HTMLElement} container - Chat container element
 * @param {boolean} smooth - Whether to scroll smoothly
 */
export const scrollToBottom = (container, smooth = true) => {
  if (!container) return

  const scrollOptions = {
    top: container.scrollHeight,
    behavior: smooth ? "smooth" : "instant",
  }

  container.scrollTo(scrollOptions)
}

/**
 * Check if user is at bottom of chat
 * @param {HTMLElement} container - Chat container element
 * @param {number} threshold - Threshold in pixels
 * @returns {boolean} True if at bottom
 */
export const isAtBottom = (container, threshold = 100) => {
  if (!container) return false

  const { scrollTop, scrollHeight, clientHeight } = container
  return scrollHeight - scrollTop - clientHeight < threshold
}

/**
 * Handle file upload for images
 * @param {File} file - File to upload
 * @returns {Promise<Object>} Upload result
 */
export const handleImageUpload = async (file) => {
  try {
    // Validate file type
    if (!file.type.startsWith("image/")) {
      throw new Error("Please select an image file")
    }

    // Validate file size (5MB limit)
    const maxSize = 5 * 1024 * 1024
    if (file.size > maxSize) {
      throw new Error("Image size must be less than 5MB")
    }

    // Create form data
    const formData = new FormData()
    formData.append("file", file)

    // Upload to your storage service (implement based on your setup)
    // This is a placeholder - replace with actual upload logic
    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    })

    if (!response.ok) {
      throw new Error("Failed to upload image")
    }

    const result = await response.json()

    return {
      success: true,
      url: result.url,
      message: "Image uploaded successfully",
    }
  } catch (error) {
    return {
      success: false,
      error: error.message,
    }
  }
}

/**
 * Format file size for display
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted file size
 */
export const formatFileSize = (bytes) => {
  if (bytes === 0) return "0 Bytes"

  const k = 1024
  const sizes = ["Bytes", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
}

/**
 * Generate unique message ID for optimistic updates
 * @returns {string} Unique ID
 */
export const generateTempMessageId = () => {
  return `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

/**
 * Check if device is mobile
 * @returns {boolean} True if mobile device
 */
export const isMobileDevice = () => {
  return window.innerWidth < 768
}

/**
 * Handle keyboard shortcuts
 * @param {KeyboardEvent} event - Keyboard event
 * @param {Object} handlers - Object with handler functions
 */
export const handleKeyboardShortcuts = (event, handlers) => {
  const { key, ctrlKey, metaKey, shiftKey } = event
  const isModifierPressed = ctrlKey || metaKey

  // Ctrl/Cmd + Enter to send message
  if (isModifierPressed && key === "Enter" && handlers.send) {
    event.preventDefault()
    handlers.send()
  }

  // Escape to close/cancel
  if (key === "Escape" && handlers.escape) {
    event.preventDefault()
    handlers.escape()
  }

  // Arrow keys for navigation
  if (key === "ArrowUp" && handlers.arrowUp) {
    event.preventDefault()
    handlers.arrowUp()
  }

  if (key === "ArrowDown" && handlers.arrowDown) {
    event.preventDefault()
    handlers.arrowDown()
  }
}

/**
 * Copy text to clipboard
 * @param {string} text - Text to copy
 * @returns {Promise<boolean>} Success status
 */
export const copyToClipboard = async (text) => {
  const fallbackCopy = () => {
    try {
      const textArea = document.createElement("textarea")
      textArea.value = text
      textArea.setAttribute("readonly", "")
      textArea.style.position = "fixed"
      textArea.style.left = "-9999px"
      textArea.style.top = "-9999px"
      document.body.appendChild(textArea)

      const selection = document.getSelection()
      const selectedRange = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null

      textArea.select()
      const success = document.execCommand("copy")

      document.body.removeChild(textArea)

      if (selectedRange && selection) {
        selection.removeAllRanges()
        selection.addRange(selectedRange)
      }

      return success
    } catch (e) {
      console.warn('Fallback copy failed:', e)
      return false
    }
  }

  const promptFallback = () => {
    try {
      const res = window.prompt('Copy this text:', text)
      // If user sees prompt, consider it handled even if they cancel
      return typeof res !== 'undefined'
    } catch {
      return false
    }
  }

  // Validate input
  if (!text || typeof text !== 'string') {
    console.warn('Invalid text provided for clipboard copy')
    return false
  }

  try {
    // Prefer fallbacks in iframes due to Permissions-Policy restrictions
    const inIframe = (() => { try { return window.top !== window.self } catch { return true } })()

    // Check if clipboard API is available and allowed
    if (!inIframe && navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch (clipboardError) {
        console.warn('Clipboard API failed, trying fallback:', clipboardError)
        const ok = fallbackCopy()
        return ok ? true : promptFallback()
      }
    }
    // Fallback for iframe/non-secure contexts or unavailable clipboard API
    const ok = fallbackCopy()
    return ok ? true : promptFallback()
  } catch (error) {
    console.warn('Copy to clipboard failed:', error)
    const ok = fallbackCopy()
    return ok ? true : promptFallback()
  }
}

/**
 * Play notification sound
 * @param {string} soundType - Type of sound to play
 */
export const playNotificationSound = (soundType = "message") => {
  try {
    // Create audio context if it doesn't exist
    if (!window.audioContext) {
      window.audioContext = new (window.AudioContext || window.webkitAudioContext)()
    }

    // Simple beep sound for message notification
    if (soundType === "message") {
      const oscillator = window.audioContext.createOscillator()
      const gainNode = window.audioContext.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(window.audioContext.destination)

      oscillator.frequency.value = 800
      oscillator.type = "sine"

      gainNode.gain.setValueAtTime(0.1, window.audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, window.audioContext.currentTime + 0.1)

      oscillator.start(window.audioContext.currentTime)
      oscillator.stop(window.audioContext.currentTime + 0.1)
    }
  } catch (error) {
    console.error("Failed to play notification sound:", error)
  }
}

/**
 * Request notification permission
 * @returns {Promise<boolean>} Permission granted status
 */
export const requestNotificationPermission = async () => {
  try {
    if (!("Notification" in window)) {
      return false
    }

    if (Notification.permission === "granted") {
      return true
    }

    if (Notification.permission === "denied") {
      return false
    }

    const permission = await Notification.requestPermission()
    return permission === "granted"
  } catch (error) {
    console.error("Failed to request notification permission:", error)
    return false
  }
}

/**
 * Show browser notification
 * @param {string} title - Notification title
 * @param {Object} options - Notification options
 */
export const showNotification = (title, options = {}) => {
  try {
    if (Notification.permission === "granted") {
      new Notification(title, {
        icon: "/favicon.ico",
        badge: "/favicon.ico",
        ...options,
      })
    }
  } catch (error) {
    console.error("Failed to show notification:", error)
  }
}

/**
 * Detect if user is typing
 * @param {string} currentText - Current input text
 * @param {string} previousText - Previous input text
 * @returns {boolean} True if user is typing
 */
export const detectTyping = (currentText, previousText) => {
  return currentText !== previousText && currentText.length > 0
}

/**
 * Generate typing indicator text
 * @param {Array} typingUsers - Array of typing user names
 * @returns {string} Typing indicator text
 */
export const generateTypingText = (typingUsers) => {
  if (!typingUsers || typingUsers.length === 0) {
    return ""
  }

  if (typingUsers.length === 1) {
    return `${typingUsers[0]} is typing...`
  }

  if (typingUsers.length === 2) {
    return `${typingUsers[0]} and ${typingUsers[1]} are typing...`
  }

  return `${typingUsers.length} people are typing...`
}
