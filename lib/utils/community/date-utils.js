/**
 * Date utility functions for profile features
 */

export const MONTHS = [
  { value: 1, label: "January", short: "Jan" },
  { value: 2, label: "February", short: "Feb" },
  { value: 3, label: "March", short: "Mar" },
  { value: 4, label: "April", short: "Apr" },
  { value: 5, label: "May", short: "May" },
  { value: 6, label: "June", short: "Jun" },
  { value: 7, label: "July", short: "Jul" },
  { value: 8, label: "August", short: "Aug" },
  { value: 9, label: "September", short: "Sep" },
  { value: 10, label: "October", short: "Oct" },
  { value: 11, label: "November", short: "Nov" },
  { value: 12, label: "December", short: "Dec" },
]

/**
 * Generate array of years
 * @param {number} startYear - Start year
 * @param {number} endYear - End year
 * @returns {Array} Array of year objects
 */
export const generateYears = (startYear = 1950, endYear = new Date().getFullYear() + 10) => {
  const years = []
  for (let year = endYear; year >= startYear; year--) {
    years.push({ value: year, label: year.toString() })
  }
  return years
}

/**
 * Get current year
 * @returns {number} Current year
 */
export const getCurrentYear = () => {
  return new Date().getFullYear()
}

/**
 * Get current month
 * @returns {number} Current month (1-12)
 */
export const getCurrentMonth = () => {
  return new Date().getMonth() + 1
}

/**
 * Format date for display
 * @param {Date|string} date - Date to format
 * @param {Object} options - Formatting options
 * @returns {string} Formatted date
 */
export const formatDate = (date, options = {}) => {
  if (!date) return ""

  const dateObj = typeof date === "string" ? new Date(date) : date

  const defaultOptions = {
    year: "numeric",
    month: "long",
    day: "numeric",
  }

  return dateObj.toLocaleDateString("en-US", { ...defaultOptions, ...options })
}

/**
 * Format relative time (e.g., "2 hours ago")
 * @param {Date|string} date - Date to format
 * @returns {string} Relative time string
 */
export const formatRelativeTime = (date) => {
  if (!date) return ""

  const dateObj = typeof date === "string" ? new Date(date) : date
  const now = new Date()
  const diffInSeconds = Math.floor((now - dateObj) / 1000)

  const intervals = [
    { label: "year", seconds: 31536000 },
    { label: "month", seconds: 2592000 },
    { label: "week", seconds: 604800 },
    { label: "day", seconds: 86400 },
    { label: "hour", seconds: 3600 },
    { label: "minute", seconds: 60 },
  ]

  for (const interval of intervals) {
    const count = Math.floor(diffInSeconds / interval.seconds)
    if (count >= 1) {
      return `${count} ${interval.label}${count > 1 ? "s" : ""} ago`
    }
  }

  return "Just now"
}

/**
 * Check if date is in the future
 * @param {number} month - Month (1-12)
 * @param {number} year - Year
 * @returns {boolean} Whether date is in future
 */
export const isDateInFuture = (month, year) => {
  const currentDate = new Date()
  const currentYear = currentDate.getFullYear()
  const currentMonth = currentDate.getMonth() + 1

  return year > currentYear || (year === currentYear && month > currentMonth)
}

/**
 * Validate date range
 * @param {Object} startDate - Start date {month, year}
 * @param {Object} endDate - End date {month, year}
 * @returns {boolean} Whether date range is valid
 */
export const isValidDateRange = (startDate, endDate) => {
  if (!startDate.year || !endDate.year) return true

  if (startDate.year > endDate.year) return false

  if (startDate.year === endDate.year && startDate.month && endDate.month) {
    return startDate.month <= endDate.month
  }

  return true
}

/**
 * Get month name from number
 * @param {number} monthNumber - Month number (1-12)
 * @param {boolean} short - Whether to return short name
 * @returns {string} Month name
 */
export const getMonthName = (monthNumber, short = false) => {
  const month = MONTHS.find((m) => m.value === monthNumber)
  return month ? (short ? month.short : month.label) : ""
}

/**
 * Parse date string to month/year object
 * @param {string} dateString - Date string
 * @returns {Object} {month, year}
 */
export const parseDateString = (dateString) => {
  if (!dateString) return { month: null, year: null }

  const date = new Date(dateString)
  return {
    month: date.getMonth() + 1,
    year: date.getFullYear(),
  }
}

/**
 * Create date from month/year
 * @param {number} month - Month (1-12)
 * @param {number} year - Year
 * @returns {Date} Date object
 */
export const createDateFromMonthYear = (month, year) => {
  return new Date(year, (month || 1) - 1, 1)
}
