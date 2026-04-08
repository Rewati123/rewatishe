export const PROFILE_CONFIG = {
  AVATAR_MAX_SIZE: 5 * 1024 * 1024, // 5MB
  AVATAR_ALLOWED_TYPES: ["image/jpeg", "image/png", "image/webp"],
  MAX_SKILLS: 50,
  MAX_EXPERIENCES: 20,
  MAX_EDUCATION: 10,
  EMPLOYMENT_TYPES: [
    { value: "full-time", label: "Full-time" },
    { value: "part-time", label: "Part-time" },
    { value: "contract", label: "Contract" },
    { value: "internship", label: "Internship" },
    { value: "freelance", label: "Freelance" },
    { value: "volunteer", label: "Volunteer" },
  ],
  PROFICIENCY_LEVELS: [
    { value: "beginner", label: "Beginner" },
    { value: "intermediate", label: "Intermediate" },
    { value: "advanced", label: "Advanced" },
    { value: "expert", label: "Expert" },
  ],
}

export const PROFILE_MESSAGES = {
  PROFILE_UPDATED: "Profile updated successfully",
  AVATAR_UPLOADED: "Profile picture updated successfully",
  EXPERIENCE_ADDED: "Experience added successfully",
  EXPERIENCE_UPDATED: "Experience updated successfully",
  EXPERIENCE_DELETED: "Experience deleted successfully",
  EDUCATION_ADDED: "Education added successfully",
  EDUCATION_UPDATED: "Education updated successfully",
  EDUCATION_DELETED: "Education deleted successfully",
  SKILL_ADDED: "Skill added successfully",
  SKILL_DELETED: "Skill removed successfully",
  GENERIC_ERROR: "Something went wrong. Please try again.",
}

/**
 * Validate profile data
 * @param {Object} profile - Profile data
 * @returns {Object} Validation result
 */
export const validateProfile = (profile) => {
  const errors = {}

  if (!profile.full_name?.trim()) {
    errors.full_name = "Full name is required"
  } else if (profile.full_name.length > 100) {
    errors.full_name = "Full name must be less than 100 characters"
  }

  if (profile.headline && profile.headline.length > 220) {
    errors.headline = "Headline must be less than 220 characters"
  }

  if (profile.about && profile.about.length > 2600) {
    errors.about = "About section must be less than 2600 characters"
  }

  if (profile.location && profile.location.length > 100) {
    errors.location = "Location must be less than 100 characters"
  }

  if (profile.phone && !validatePhoneNumber(profile.phone)) {
    errors.phone = "Please enter a valid phone number"
  }

  if (profile.website && !validateURL(profile.website)) {
    errors.website = "Please enter a valid website URL"
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validate experience data
 * @param {Object} experience - Experience data
 * @returns {Object} Validation result
 */
export const validateExperience = (experience) => {
  const errors = {}

  if (!experience.title?.trim()) {
    errors.title = "Job title is required"
  } else if (experience.title.length > 100) {
    errors.title = "Job title must be less than 100 characters"
  }

  if (!experience.company?.trim()) {
    errors.company = "Company name is required"
  } else if (experience.company.length > 100) {
    errors.company = "Company name must be less than 100 characters"
  }

  if (!experience.start_year) {
    errors.start_year = "Start year is required"
  } else if (experience.start_year < 1900 || experience.start_year > new Date().getFullYear() + 10) {
    errors.start_year = "Please enter a valid start year"
  }

  if (!experience.is_current && !experience.end_year) {
    errors.end_year = "End year is required for past positions"
  }

  if (
    experience.end_year &&
    (experience.end_year < experience.start_year ||
      (experience.end_year === experience.start_year && experience.end_month < experience.start_month))
  ) {
    errors.end_year = "End date must be after start date"
  }

  if (experience.description && experience.description.length > 2000) {
    errors.description = "Description must be less than 2000 characters"
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validate education data
 * @param {Object} education - Education data
 * @returns {Object} Validation result
 */
export const validateEducation = (education) => {
  const errors = {}

  if (!education.school?.trim()) {
    errors.school = "School name is required"
  } else if (education.school.length > 100) {
    errors.school = "School name must be less than 100 characters"
  }

  if (education.degree && education.degree.length > 100) {
    errors.degree = "Degree must be less than 100 characters"
  }

  if (education.field_of_study && education.field_of_study.length > 100) {
    errors.field_of_study = "Field of study must be less than 100 characters"
  }

  if (education.start_year && (education.start_year < 1900 || education.start_year > new Date().getFullYear() + 10)) {
    errors.start_year = "Please enter a valid start year"
  }

  if (education.end_year && (education.end_year < 1900 || education.end_year > new Date().getFullYear() + 10)) {
    errors.end_year = "Please enter a valid end year"
  }

  if (education.start_year && education.end_year && education.end_year < education.start_year) {
    errors.end_year = "End year must be after start year"
  }

  if (education.description && education.description.length > 1000) {
    errors.description = "Description must be less than 1000 characters"
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validate skill data
 * @param {Object} skill - Skill data
 * @returns {Object} Validation result
 */
export const validateSkill = (skill) => {
  const errors = {}

  if (!skill.skill_name?.trim()) {
    errors.skill_name = "Skill name is required"
  } else if (skill.skill_name.length > 50) {
    errors.skill_name = "Skill name must be less than 50 characters"
  }

  if (skill.years_of_experience && (skill.years_of_experience < 0 || skill.years_of_experience > 50)) {
    errors.years_of_experience = "Years of experience must be between 0 and 50"
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validate phone number
 * @param {string} phone - Phone number
 * @returns {boolean} Whether phone is valid
 */
export const validatePhoneNumber = (phone) => {
  if (!phone || typeof phone !== "string") return false
  return /^\+[1-9]\d{6,14}$/.test(phone.trim())
}

/**
 * Validate URL
 * @param {string} url - URL to validate
 * @returns {boolean} Whether URL is valid
 */
export const validateURL = (url) => {
  try {
    new URL(url.startsWith("http") ? url : `https://${url}`)
    return true
  } catch {
    return false
  }
}

/**
 * Validate image file
 * @param {File} file - Image file
 * @returns {Object} Validation result
 */
export const validateImageFile = (file) => {
  const errors = []

  if (!PROFILE_CONFIG.AVATAR_ALLOWED_TYPES.includes(file.type)) {
    errors.push("Please upload a JPEG, PNG, or WebP image")
  }

  if (file.size > PROFILE_CONFIG.AVATAR_MAX_SIZE) {
    errors.push("Image size must be less than 5MB")
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Format date range for display
 * @param {number} startMonth - Start month
 * @param {number} startYear - Start year
 * @param {number} endMonth - End month
 * @param {number} endYear - End year
 * @param {boolean} isCurrent - Is current position
 * @returns {string} Formatted date range
 */
export const formatDateRange = (startMonth, startYear, endMonth, endYear, isCurrent = false) => {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

  const startDate = startMonth ? `${months[startMonth - 1]} ${startYear}` : startYear?.toString() || ""

  if (isCurrent) {
    return `${startDate} - Present`
  }

  const endDate = endMonth ? `${months[endMonth - 1]} ${endYear}` : endYear?.toString() || ""

  return endDate ? `${startDate} - ${endDate}` : startDate
}

/**
 * Calculate duration between dates
 * @param {number} startMonth - Start month
 * @param {number} startYear - Start year
 * @param {number} endMonth - End month
 * @param {number} endYear - End year
 * @param {boolean} isCurrent - Is current position
 * @returns {string} Duration string
 */
export const calculateDuration = (startMonth, startYear, endMonth, endYear, isCurrent = false) => {
  const currentDate = new Date()
  const startDate = new Date(startYear, (startMonth || 1) - 1)
  const endDate = isCurrent ? currentDate : new Date(endYear, (endMonth || 12) - 1)

  const diffTime = endDate - startDate
  const diffMonths = Math.floor(diffTime / (1000 * 60 * 60 * 24 * 30.44))

  const years = Math.floor(diffMonths / 12)
  const months = diffMonths % 12

  if (years === 0) {
    return months <= 1 ? "1 month" : `${months} months`
  } else if (months === 0) {
    return years === 1 ? "1 year" : `${years} years`
  } else {
    const yearText = years === 1 ? "1 year" : `${years} years`
    const monthText = months === 1 ? "1 month" : `${months} months`
    return `${yearText} ${monthText}`
  }
}

/**
 * Generate initials from name
 * @param {string} name - Full name
 * @returns {string} Initials
 */
export const generateInitials = (name) => {
  if (!name) return "U"

  return name
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase())
    .slice(0, 2)
    .join("")
}

/**
 * Format number with commas
 * @param {number} num - Number to format
 * @returns {string} Formatted number
 */
export const formatNumber = (num) => {
  return new Intl.NumberFormat().format(num)
}

/**
 * Get employment type label
 * @param {string} type - Employment type value
 * @returns {string} Employment type label
 */
export const getEmploymentTypeLabel = (type) => {
  const employmentType = PROFILE_CONFIG.EMPLOYMENT_TYPES.find((et) => et.value === type)
  return employmentType?.label || type
}

/**
 * Get proficiency level label
 * @param {string} level - Proficiency level value
 * @returns {string} Proficiency level label
 */
export const getProficiencyLevelLabel = (level) => {
  const proficiencyLevel = PROFILE_CONFIG.PROFICIENCY_LEVELS.find((pl) => pl.value === level)
  return proficiencyLevel?.label || level
}

/**
 * Truncate text with ellipsis
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated text
 */
export const truncateText = (text, maxLength) => {
  if (!text || text.length <= maxLength) return text
  return text.substring(0, maxLength).trim() + "..."
}

/**
 * Generate profile completion percentage
 * @param {Object} profile - Profile data
 * @param {Array} experiences - Experiences array
 * @param {Array} education - Education array
 * @param {Array} skills - Skills array
 * @returns {number} Completion percentage
 */
export const calculateProfileCompletion = (profile, experiences = [], education = [], skills = []) => {
  let completed = 0
  const total = 10

  // Basic info (4 points)
  if (profile?.full_name) completed++
  if (profile?.headline) completed++
  if (profile?.location) completed++
  if (profile?.avatar_url) completed++

  // About section (1 point)
  if (profile?.bio) completed++ // ✅ Change from 'about' to 'bio'

  // Contact info (1 point)
  if (profile?.phone || profile?.website) completed++

  // Experience (2 points)
  if (experiences?.length > 0) completed++
  if (experiences?.some((exp) => exp.description)) completed++

  // Education (1 point)
  if (education?.length > 0) completed++

  // Skills (1 point)
  if (skills?.length >= 3) completed++

  return Math.round((completed / total) * 100)
}
