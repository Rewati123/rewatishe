/**
 * Business Marketplace Utilities
 * Helper functions for delivery profiles, return policies, and shop sections
 */

import { validateShippingZones } from './shippingZoneUtils';
import { getCurrentShopUtils, formatCurrency } from './currentShopUtils';

/**
 * Validates delivery profile data
 * @param {Object} profileData - Profile data to validate
 * @returns {Object} Validation result with isValid and errors
 */
export const validateDeliveryProfile = (profileData) => {
  const errors = [];
  
  if (!profileData.profile_name?.trim()) {
    errors.push("Profile name is required");
  }
  
  if (profileData.profile_name?.trim().length > 100) {
    errors.push("Profile name must be 100 characters or less");
  }
  
  if (profileData.processing_time_min && profileData.processing_time_max) {
    const minTime = parseInt(profileData.processing_time_min);
    const maxTime = parseInt(profileData.processing_time_max);
    
    if (minTime < 1) {
      errors.push("Minimum processing time must be at least 1 day");
    }
    
    if (maxTime < minTime) {
      errors.push("Maximum processing time must be greater than minimum");
    }
    
    if (maxTime > 365) {
      errors.push("Maximum processing time cannot exceed 365 days");
    }
  }
  
  if (profileData.free_shipping_threshold && parseFloat(profileData.free_shipping_threshold) < 0) {
    errors.push("Free shipping threshold must be a positive number");
  }
  
  if (profileData.shipping_zones) {
    if (!Array.isArray(profileData.shipping_zones)) {
      errors.push("Shipping zones must be an array");
    } else if (profileData.shipping_zones.length > 0) {
      const zonesValidation = validateShippingZones(profileData.shipping_zones);
      if (!zonesValidation.isValid) {
        errors.push(...zonesValidation.errors);
      }
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validates return policy data
 * @param {Object} policyData - Policy data to validate
 * @returns {Object} Validation result with isValid and errors
 */
export const validateReturnPolicy = (policyData) => {
  const errors = [];
  
  if (!policyData.policy_name?.trim()) {
    errors.push("Policy name is required");
  }
  
  if (policyData.policy_name?.trim().length > 100) {
    errors.push("Policy name must be 100 characters or less");
  }
  
  if (policyData.return_window_days) {
    const windowDays = parseInt(policyData.return_window_days);
    if (windowDays < 1 || windowDays > 365) {
      errors.push("Return window must be between 1 and 365 days");
    }
  }
  
  if (policyData.return_shipping_paid_by && 
      !['buyer', 'seller'].includes(policyData.return_shipping_paid_by)) {
    errors.push("Return shipping paid by must be 'buyer' or 'seller'");
  }
  
  if (policyData.condition_description?.length > 500) {
    errors.push("Condition description must be 500 characters or less");
  }
  
  if (policyData.policy_details?.length > 1000) {
    errors.push("Policy details must be 1000 characters or less");
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validates shop section data
 * @param {Object} sectionData - Section data to validate
 * @returns {Object} Validation result with isValid and errors
 */
export const validateShopSection = (sectionData) => {
  const errors = [];
  
  if (!sectionData.section_name?.trim()) {
    errors.push("Section name is required");
  }
  
  if (sectionData.section_name?.trim().length > 100) {
    errors.push("Section name must be 100 characters or less");
  }
  
  if (sectionData.description?.length > 500) {
    errors.push("Description must be 500 characters or less");
  }
  
  if (sectionData.display_order && parseInt(sectionData.display_order) < 0) {
    errors.push("Display order must be a positive number");
  }
  
  if (sectionData.slug) {
    const slugRegex = /^[a-z0-9-]+$/;
    if (!slugRegex.test(sectionData.slug)) {
      errors.push("Slug must contain only lowercase letters, numbers, and hyphens");
    }
    
    if (sectionData.slug.length > 50) {
      errors.push("Slug must be 50 characters or less");
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Formats delivery profile for display
 * @param {Object} profile - Delivery profile object
 * @param {Object} currentShop - Current shop object for currency formatting
 * @returns {Object} Formatted profile
 */
export const formatDeliveryProfile = (profile, currentShop = null) => {
  if (!profile) return null;
  
  const shopUtils = getCurrentShopUtils(currentShop);
  
  return {
    ...profile,
    processing_time_display: `${profile.processing_time_min}-${profile.processing_time_max} days`,
    free_shipping_display: profile.free_shipping_threshold 
      ? `Free shipping on orders over ${shopUtils.formatAmount(profile.free_shipping_threshold)}`
      : 'No free shipping threshold',
    zones_count: profile.shipping_zones?.length || 0,
    is_default_display: profile.is_default ? 'Default' : 'Custom'
  };
};

/**
 * Get business marketplace utilities with current shop context
 * @param {Object} currentShop - Current shop object
 * @returns {Object} Business utilities with shop context
 */
export const getBusinessMarketplaceUtils = (currentShop) => {
  const shopUtils = getCurrentShopUtils(currentShop);
  
  return {
    ...shopUtils,
    formatDeliveryProfile: (profile) => formatDeliveryProfile(profile, currentShop),
    formatReturnPolicy: (policy) => formatReturnPolicy(policy),
    formatShopSection: (section) => formatShopSection(section),
    validateDeliveryProfile,
    validateReturnPolicy,
    validateShopSection,
    sortDeliveryProfiles,
    sortReturnPolicies,
    sortShopSections,
    getDefaultDeliveryProfile: () => getDefaultDeliveryProfile(shopUtils.shopName),
    getDefaultReturnPolicy: () => getDefaultReturnPolicy(shopUtils.shopName)
  };
};

/**
 * Formats return policy for display
 * @param {Object} policy - Return policy object
 * @returns {Object} Formatted policy
 */
export const formatReturnPolicy = (policy) => {
  if (!policy) return null;
  
  const acceptedServices = [];
  if (policy.accepts_returns) acceptedServices.push('Returns');
  if (policy.accepts_exchanges) acceptedServices.push('Exchanges');
  if (policy.accepts_refunds) acceptedServices.push('Refunds');
  
  return {
    ...policy,
    window_display: `${policy.return_window_days} days`,
    services_display: acceptedServices.join(', ') || 'None',
    shipping_display: policy.return_shipping_paid_by === 'buyer' ? 'Buyer pays' : 'Seller pays',
    is_default_display: policy.is_default ? 'Default' : 'Custom'
  };
};

/**
 * Formats shop section for display
 * @param {Object} section - Shop section object
 * @returns {Object} Formatted section
 */
export const formatShopSection = (section) => {
  if (!section) return null;
  
  return {
    ...section,
    display_order_formatted: `Order: ${section.display_order}`,
    has_description: !!section.description,
    has_slug: !!section.slug,
    created_display: new Date(section.created_at).toLocaleDateString()
  };
};

/**
 * Generates default delivery profile data
 * @param {string} shopName - Shop name for profile naming
 * @returns {Object} Default profile data
 */
export const getDefaultDeliveryProfile = (shopName = 'Shop') => ({
  profile_name: shopName ? `${shopName} Standard Delivery` : 'Standard Delivery',
  is_default: true,
  processing_time_min: 1,
  processing_time_max: 3,
  shipping_zones: [],
  free_shipping_threshold: null,
  delivery_metadata: {},
  is_active: true
});

/**
 * Generates default return policy data
 * @param {string} shopName - Shop name for policy naming
 * @returns {Object} Default policy data
 */
export const getDefaultReturnPolicy = (shopName = 'Shop') => ({
  policy_name: `${shopName} Return Policy`,
  is_default: true,
  return_window_days: 30,
  accepts_returns: true,
  accepts_exchanges: true,
  accepts_refunds: true,
  return_shipping_paid_by: 'buyer',
  condition_description: 'Items must be in original condition',
  policy_details: 'Standard return policy with 30-day window'
});

/**
 * Generates slug from section name
 * @param {string} sectionName - Section name
 * @returns {string} Generated slug
 */
export const generateSectionSlug = (sectionName) => {
  if (!sectionName) return '';
  
  return sectionName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .substring(0, 50);
};

/**
 * Sorts delivery profiles with default first
 * @param {Array} profiles - Array of delivery profiles
 * @returns {Array} Sorted profiles
 */
export const sortDeliveryProfiles = (profiles) => {
  if (!Array.isArray(profiles)) return [];
  
  return [...profiles].sort((a, b) => {
    if (a.is_default && !b.is_default) return -1;
    if (!a.is_default && b.is_default) return 1;
    return new Date(b.created_at) - new Date(a.created_at);
  });
};

/**
 * Sorts return policies with default first
 * @param {Array} policies - Array of return policies
 * @returns {Array} Sorted policies
 */
export const sortReturnPolicies = (policies) => {
  if (!Array.isArray(policies)) return [];
  
  return [...policies].sort((a, b) => {
    if (a.is_default && !b.is_default) return -1;
    if (!a.is_default && b.is_default) return 1;
    return new Date(b.created_at) - new Date(a.created_at);
  });
};

/**
 * Sorts shop sections by display order
 * @param {Array} sections - Array of shop sections
 * @returns {Array} Sorted sections
 */
export const sortShopSections = (sections) => {
  if (!Array.isArray(sections)) return [];
  
  return [...sections].sort((a, b) => {
    if (a.display_order !== b.display_order) {
      return a.display_order - b.display_order;
    }
    return new Date(a.created_at) - new Date(b.created_at);
  });
};

/**
 * Filters profiles/policies/sections by search term
 * @param {Array} items - Array of items to filter
 * @param {string} searchTerm - Search term
 * @param {string} nameField - Field name to search in
 * @returns {Array} Filtered items
 */
export const filterBySearchTerm = (items, searchTerm, nameField = 'name') => {
  if (!Array.isArray(items) || !searchTerm?.trim()) return items;
  
  const term = searchTerm.toLowerCase().trim();
  return items.filter(item => 
    item[nameField]?.toLowerCase().includes(term) ||
    item.description?.toLowerCase().includes(term)
  );
};

/**
 * Gets error message for specific error codes
 * @param {string} errorCode - Error code from service
 * @returns {string} User-friendly error message
 */
export const getErrorMessage = (errorCode) => {
  const errorMessages = {
    NOT_AUTHENTICATED: 'Please log in to continue',
    SHOP_ACCESS_DENIED: 'You do not have permission to access this shop',
    PROFILE_ACCESS_DENIED: 'You do not have permission to access this delivery profile',
    POLICY_ACCESS_DENIED: 'You do not have permission to access this return policy',
    SECTION_ACCESS_DENIED: 'You do not have permission to access this shop section',
    LISTING_ACCESS_DENIED: 'You do not have permission to access this listing',
    MISSING_PROFILE_NAME: 'Profile name is required',
    MISSING_POLICY_NAME: 'Policy name is required',
    MISSING_SECTION_NAME: 'Section name is required',
    SHOP_MISMATCH: 'Listing and section must belong to the same shop',
    ALREADY_IN_SECTION: 'Listing is already in this section',
    MAPPING_ACCESS_DENIED: 'You do not have permission to modify this section mapping',
    DATABASE_ERROR: 'A database error occurred. Please try again.',
    UNEXPECTED_ERROR: 'An unexpected error occurred. Please try again.',
    STORE_ERROR: 'A store error occurred. Please try again.'
  };
  
  return errorMessages[errorCode] || 'An error occurred. Please try again.';
};