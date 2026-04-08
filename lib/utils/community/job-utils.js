/**
 * Job Utilities - Helper functions for job-related operations
 */

/**
 * Format job type for display
 * @param {string} jobType - Job type
 * @returns {string} Formatted job type
 */
export const formatJobType = (jobType) => {
  const jobTypeMap = {
    "full-time": "Full-time",
    "part-time": "Part-time",
    contract: "Contract",
    internship: "Internship",
    remote: "Remote",
  }

  return jobTypeMap[jobType] || jobType
}

/**
 * Format experience level for display
 * @param {string} level - Experience level
 * @returns {string} Formatted experience level
 */
export const formatExperienceLevel = (level) => {
  const levelMap = {
    entry: "Entry level",
    mid: "Mid level",
    senior: "Senior level",
    executive: "Executive",
  }

  return levelMap[level] || level
}

/**
 * Format application status for display
 * @param {string} status - Application status
 * @returns {Object} Status with color and label
 */
export const formatApplicationStatus = (status) => {
  const statusMap = {
    applied: {
      label: "Applied",
      color: "blue",
      bgColor: "bg-blue-100",
      textColor: "text-blue-800",
    },
    reviewed: {
      label: "Under Review",
      color: "yellow",
      bgColor: "bg-yellow-100",
      textColor: "text-yellow-800",
    },
    shortlisted: {
      label: "Shortlisted",
      color: "green",
      bgColor: "bg-green-100",
      textColor: "text-green-800",
    },
    interviewed: {
      label: "Interviewed",
      color: "purple",
      bgColor: "bg-purple-100",
      textColor: "text-purple-800",
    },
    rejected: {
      label: "Not Selected",
      color: "red",
      bgColor: "bg-red-100",
      textColor: "text-red-800",
    },
    hired: {
      label: "Hired",
      color: "green",
      bgColor: "bg-green-100",
      textColor: "text-green-800",
    },
  }

  return (
    statusMap[status] || {
      label: status,
      color: "gray",
      bgColor: "bg-gray-100",
      textColor: "text-gray-800",
    }
  )
}

/**
 * Get job type icon
 * @param {string} jobType - Job type
 * @returns {string} Icon name
 */
export const getJobTypeIcon = (jobType) => {
  const iconMap = {
    "full-time": "briefcase",
    "part-time": "clock",
    contract: "file-text",
    internship: "graduation-cap",
    remote: "home",
  }

  return iconMap[jobType] || "briefcase"
}

/**
 * Calculate time since job was posted
 * @param {string} createdAt - Job creation timestamp
 * @returns {string} Time ago string
 */
export const getTimeAgo = (createdAt) => {
  const now = new Date()
  const posted = new Date(createdAt)
  const diffInSeconds = Math.floor((now - posted) / 1000)

  if (diffInSeconds < 60) {
    return "Just now"
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60)
  if (diffInMinutes < 60) {
    return `${diffInMinutes} minute${diffInMinutes > 1 ? "s" : ""} ago`
  }

  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) {
    return `${diffInHours} hour${diffInHours > 1 ? "s" : ""} ago`
  }

  const diffInDays = Math.floor(diffInHours / 24)
  if (diffInDays < 7) {
    return `${diffInDays} day${diffInDays > 1 ? "s" : ""} ago`
  }

  const diffInWeeks = Math.floor(diffInDays / 7)
  if (diffInWeeks < 4) {
    return `${diffInWeeks} week${diffInWeeks > 1 ? "s" : ""} ago`
  }

  const diffInMonths = Math.floor(diffInDays / 30)
  return `${diffInMonths} month${diffInMonths > 1 ? "s" : ""} ago`
}

/**
 * Validate job form data
 * @param {Object} jobData - Job form data
 * @returns {Object} Validation result
 */
export const validateJobData = (jobData) => {
  const errors = {}

  if (!jobData.title?.trim()) {
    errors.title = "Job title is required"
  }

  if (!jobData.company_name?.trim()) {
    errors.company_name = "Company name is required"
  }

  if (!jobData.location?.trim()) {
    errors.location = "Location is required"
  }

  if (!jobData.job_type) {
    errors.job_type = "Job type is required"
  }

  if (!jobData.experience_level) {
    errors.experience_level = "Experience level is required"
  }

  if (!jobData.description?.trim()) {
    errors.description = "Job description is required"
  } else if (jobData.description.trim().length < 50) {
    errors.description = "Job description must be at least 50 characters"
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validate application data
 * @param {Object} applicationData - Application form data
 * @returns {Object} Validation result
 */
export const validateApplicationData = (applicationData) => {
  const errors = {}

  if (applicationData.cover_letter && applicationData.cover_letter.length > 2000) {
    errors.cover_letter = "Cover letter must be less than 2000 characters"
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Generate job search keywords
 * @param {Object} job - Job object
 * @returns {Array} Search keywords
 */
export const generateJobKeywords = (job) => {
  const keywords = []

  if (job.title) {
    keywords.push(...job.title.toLowerCase().split(" "))
  }

  if (job.company_name) {
    keywords.push(...job.company_name.toLowerCase().split(" "))
  }

  if (job.location) {
    keywords.push(...job.location.toLowerCase().split(" "))
  }

  if (job.job_type) {
    keywords.push(job.job_type.toLowerCase())
  }

  if (job.experience_level) {
    keywords.push(job.experience_level.toLowerCase())
  }

  return [...new Set(keywords.filter((keyword) => keyword.length > 2))]
}

/**
 * Format salary range
 * @param {string} salaryRange - Salary range string
 * @returns {string} Formatted salary range
 */
export const formatSalaryRange = (salaryRange) => {
  if (!salaryRange) return null

  // Handle different salary formats
  const cleanSalary = salaryRange.replace(/[^\d-k]/gi, "")

  if (cleanSalary.includes("-")) {
    const [min, max] = cleanSalary.split("-")
    return `₹${min}${min.includes("k") ? "" : "k"} - ₹${max}${max.includes("k") ? "" : "k"}`
  }

  return `₹${cleanSalary}${cleanSalary.includes("k") ? "" : "k"}`
}

/**
 * Check if job is expired
 * @param {string} expiresAt - Job expiration timestamp
 * @returns {boolean} Whether job is expired
 */
export const isJobExpired = (expiresAt) => {
  if (!expiresAt) return false
  return new Date(expiresAt) < new Date()
}

/**
 * Get days until job expires
 * @param {string} expiresAt - Job expiration timestamp
 * @returns {number} Days until expiration
 */
export const getDaysUntilExpiry = (expiresAt) => {
  if (!expiresAt) return null

  const now = new Date()
  const expiry = new Date(expiresAt)
  const diffInDays = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24))

  return Math.max(0, diffInDays)
}

/**
 * Filter jobs by criteria
 * @param {Array} jobs - Jobs array
 * @param {Object} filters - Filter criteria
 * @returns {Array} Filtered jobs
 */
export const filterJobs = (jobs, filters) => {
  return jobs.filter((job) => {
    // Search query filter
    if (filters.query) {
      const query = filters.query.toLowerCase()
      const searchableText = `${job.title} ${job.company_name} ${job.description}`.toLowerCase()
      if (!searchableText.includes(query)) return false
    }

    // Location filter
    if (filters.location && !job.location.toLowerCase().includes(filters.location.toLowerCase())) {
      return false
    }

    // Job type filter
    if (filters.jobType && job.job_type !== filters.jobType) {
      return false
    }

    // Experience level filter
    if (filters.experienceLevel && job.experience_level !== filters.experienceLevel) {
      return false
    }

    // Remote filter
    if (filters.isRemote !== null && job.is_remote !== filters.isRemote) {
      return false
    }

    return true
  })
}

/**
 * Sort jobs by criteria
 * @param {Array} jobs - Jobs array
 * @param {string} sortBy - Sort criteria
 * @returns {Array} Sorted jobs
 */
export const sortJobs = (jobs, sortBy = "newest") => {
  const sortedJobs = [...jobs]

  switch (sortBy) {
    case "newest":
      return sortedJobs.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    case "oldest":
      return sortedJobs.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    case "title":
      return sortedJobs.sort((a, b) => a.title.localeCompare(b.title))
    case "company":
      return sortedJobs.sort((a, b) => a.company_name.localeCompare(b.company_name))
    case "location":
      return sortedJobs.sort((a, b) => a.location.localeCompare(b.location))
    default:
      return sortedJobs
  }
}

/**
 * Get job application statistics
 * @param {Array} applications - Applications array
 * @returns {Object} Statistics
 */
export const getApplicationStats = (applications) => {
  const total = applications.length
  const statusCounts = applications.reduce((acc, app) => {
    acc[app.status] = (acc[app.status] || 0) + 1
    return acc
  }, {})

  return {
    total,
    applied: statusCounts.applied || 0,
    reviewed: statusCounts.reviewed || 0,
    shortlisted: statusCounts.shortlisted || 0,
    interviewed: statusCounts.interviewed || 0,
    rejected: statusCounts.rejected || 0,
    hired: statusCounts.hired || 0,
  }
}
