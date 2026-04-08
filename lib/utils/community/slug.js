// utils/slugUtils.js

// lib/utils/community/slug.js
export function generateSlugFromName(fullName) {
  if (!fullName || fullName.trim() === "") return ""
  
  return fullName
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')          // Replace spaces with hyphens
    .replace(/[^a-z0-9\-]/g, '')   // Remove special characters
    .replace(/-+/g, '-')           // Replace multiple hyphens with single hyphen
    .replace(/^-|-$/g, '')         // Remove leading/trailing hyphens
}

export function generateProfileSlug(fullName, userId) {
  const namePart = fullName?.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9\-]/g, "")
  return `${namePart}-${userId}`
}

export function extractUserIdFromSlug(slug) {
  const uuidRegex = /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return slug?.match(uuidRegex)?.[0] || null
}