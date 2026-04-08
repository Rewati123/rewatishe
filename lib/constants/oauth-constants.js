/**
 * OAuth Constants
 * Shared constants for OAuth functionality
 */

// Supported OAuth platforms
export const OAUTH_PLATFORMS = {
  ZOOM: 'zoom',
  GOOGLE: 'google'
}

// Platform display names
export const OAUTH_PLATFORM_NAMES = {
  [OAUTH_PLATFORMS.ZOOM]: 'Zoom',
  [OAUTH_PLATFORMS.GOOGLE]: 'Google'
}

// OAuth scopes for each platform
export const OAUTH_SCOPES = {
  [OAUTH_PLATFORMS.ZOOM]: 'meeting:write meeting:read user:read',
  [OAUTH_PLATFORMS.GOOGLE]: 'https://www.googleapis.com/auth/calendar'
}
