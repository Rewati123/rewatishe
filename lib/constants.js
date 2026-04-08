/**
 * Application Constants
 * Central place for all constants used across the application
 */

// User Roles
export const USER_ROLES = {
  ADMIN: "A",
  VENDOR: "V",
  USER: "U",
};

// Profile Completion
export const PROFILE_COMPLETION = {
  MINIMUM_THRESHOLD: 10, // Minimum score to skip basic info modal (reduced from 30)
  BASIC_INFO_FIELDS: ["full_name", "avatar_url", "bio", "role"],
};

// Modal States
export const MODAL_STATES = {
  BASIC_PROFILE_INFO: "BASIC_PROFILE_INFO",
};

// Profile Field Validation
export const PROFILE_VALIDATION = {
  FULL_NAME: {
    MIN_LENGTH: 2,
    MAX_LENGTH: 100,
  },
  BIO: {
    MAX_LENGTH: 500,
  },
  BUSINESS_NAME: {
    MIN_LENGTH: 2,
    MAX_LENGTH: 100,
  },
};

// Storage Keys
export const STORAGE_KEYS = {
  BASIC_PROFILE_COMPLETED: "basic-profile-completed",
  BASIC_PROFILE_SKIPPED: "basic-profile-skipped",
};

export default {
  USER_ROLES,
  PROFILE_COMPLETION,
  MODAL_STATES,
  PROFILE_VALIDATION,
  STORAGE_KEYS,
};
