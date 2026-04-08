// lib/utils/address-utils.js

import {
  Home,
  Building2,
  Package,
  CreditCard,
  Store,
  MapPin,
} from "lucide-react";

// export the address types
export const ADDRESS_TYPES = {
  home: "Home",
  work: "Work",
  shipping: "Shipping",
  billing: "Billing",
  business: "Business",
};

// Constants for address utilities
export const ADDRESS_DISPLAY_LABELS = {
  home: "Home",
  work: "Work",
  shipping: "Shipping",
  billing: "Billing",
  business: "Business",
};

export const COUNTRY_CODES = {
  IN: "India",
  US: "United States",
  CA: "Canada",
  GB: "United Kingdom",
  AU: "Australia",
};

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Delhi",
];

/**
 * Format address into a readable string
 * @param {Object} address - Address object
 * @returns {string} Formatted address string
 */
export const formatAddressString = (address) => {
  if (!address) return "";

  const parts = [
    address.address_line_1,
    address.address_line_2,
    address.city,
    address.state,
    address.postal_code,
    address.country !== "India" ? address.country : null,
  ].filter(Boolean);

  return parts.join(", ");
};

/**
 * Format address for display with line breaks
 * @param {Object} address - Address object
 * @returns {string} Multi-line formatted address
 */
export const formatAddressMultiline = (address) => {
  if (!address) return "";

  const lines = [
    address.address_line_1,
    address.address_line_2,
    `${address.city}, ${address.state} ${address.postal_code}`,
    address.country !== "India" ? address.country : null,
  ].filter(Boolean);

  return lines.join("\n");
};

/**
 * Get display label for address type
 * @param {string} addressType - Address type
 * @returns {string} Display label
 */
export const getAddressTypeLabel = (addressType) => {
  return ADDRESS_DISPLAY_LABELS[addressType] || addressType;
};

/**
 * Validate Indian postal code format
 * @param {string} postalCode - Postal code to validate
 * @returns {boolean} Is valid Indian postal code
 */
export const isValidIndianPostalCode = (postalCode) => {
  const indianPostalRegex = /^[1-9][0-9]{5}$/;
  return indianPostalRegex.test(postalCode);
};

/**
 * Get address type icon (for UI components)
 * @param {string} addressType - Address type
 * @returns {React.Component} Lucide icon component
 */
export const getAddressTypeIcon = (addressType) => {
  const iconMap = {
    home: Home,
    work: Building2,
    shipping: Package,
    billing: CreditCard,
    business: Store,
  };
  return iconMap[addressType] || MapPin;
};

/**
 * Sort addresses by priority (default first, then by type)
 * @param {Array} addresses - Array of addresses
 * @returns {Array} Sorted addresses
 */
export const sortAddressesByPriority = (addresses) => {
  if (!Array.isArray(addresses)) return [];

  return [...addresses].sort((a, b) => {
    // Default addresses first
    if (a.is_default && !b.is_default) return -1;
    if (!a.is_default && b.is_default) return 1;

    // Then by type priority
    const typePriority = {
      home: 1,
      work: 2,
      shipping: 3,
      billing: 4,
      business: 5,
    };

    const aPriority = typePriority[a.address_type] || 999;
    const bPriority = typePriority[b.address_type] || 999;

    if (aPriority !== bPriority) {
      return aPriority - bPriority;
    }

    // Finally by creation date (newest first)
    return new Date(b.created_at) - new Date(a.created_at);
  });
};

/**
 * Group addresses by type
 * @param {Array} addresses - Array of addresses
 * @returns {Object} Grouped addresses by type
 */
export const groupAddressesByType = (addresses) => {
  if (!Array.isArray(addresses)) return {};

  return addresses.reduce((groups, address) => {
    const type = address.address_type;
    if (!groups[type]) groups[type] = [];
    groups[type].push(address);
    return groups;
  }, {});
};

/**
 * Find default address for a specific type
 * @param {Array} addresses - Array of addresses
 * @param {string} addressType - Address type to find default for
 * @returns {Object|null} Default address or null
 */
export const findDefaultAddressByType = (addresses, addressType) => {
  if (!Array.isArray(addresses)) return null;
  return (
    addresses.find(
      (addr) => addr.address_type === addressType && addr.is_default
    ) || null
  );
};

/**
 * Create address summary for quick display
 * @param {Object} address - Address object
 * @returns {string} Short address summary
 */
export const createAddressSummary = (address) => {
  if (!address) return "";

  const label =
    address.address_label || getAddressTypeLabel(address.address_type);
  const location = `${address.city}, ${address.state}`;

  return `${label} - ${location}`;
};

/**
 * Validate address completeness
 * @param {Object} address - Address object to validate
 * @returns {Object} Validation result with missing fields
 */
export const validateAddressCompleteness = (address) => {
  const requiredFields = {
    address_line_1: "Address Line 1",
    city: "City",
    state: "State",
    postal_code: "Postal Code",
  };

  const missingFields = [];

  Object.entries(requiredFields).forEach(([field, label]) => {
    if (!address[field]?.trim()) {
      missingFields.push(label);
    }
  });

  return {
    isComplete: missingFields.length === 0,
    missingFields,
    completeness: ((4 - missingFields.length) / 4) * 100,
  };
};

/**
 * Generate address search keywords
 * @param {Object} address - Address object
 * @returns {Array} Array of search keywords
 */
export const generateAddressKeywords = (address) => {
  if (!address) return [];

  const keywords = [
    address.address_line_1,
    address.address_line_2,
    address.city,
    address.state,
    address.postal_code,
    address.address_label,
    getAddressTypeLabel(address.address_type),
  ]
    .filter(Boolean)
    .map((keyword) => keyword.toLowerCase().trim())
    .filter((keyword) => keyword.length > 0);

  return [...new Set(keywords)]; // Remove duplicates
};

/**
 * Check if address is likely residential
 * @param {Object} address - Address object
 * @returns {boolean} Is likely residential
 */
export const isResidentialAddress = (address) => {
  if (!address) return false;

  const residentialTypes = ["home", "shipping"];
  const residentialKeywords = [
    "apartment",
    "flat",
    "house",
    "home",
    "residence",
  ];

  if (residentialTypes.includes(address.address_type)) return true;

  const addressText = formatAddressString(address).toLowerCase();
  return residentialKeywords.some((keyword) => addressText.includes(keyword));
};

/**
 * Get estimated delivery time based on address
 * @param {Object} address - Address object
 * @returns {string} Estimated delivery time
 */
export const getEstimatedDeliveryTime = (address) => {
  if (!address) return "Unknown";

  // Major cities get faster delivery
  const majorCities = [
    "mumbai",
    "delhi",
    "bangalore",
    "hyderabad",
    "ahmedabad",
    "chennai",
    "kolkata",
    "surat",
    "pune",
    "jaipur",
    "lucknow",
    "kanpur",
    "nagpur",
    "indore",
    "thane",
    "bhopal",
    "visakhapatnam",
  ];

  const city = address.city.toLowerCase();
  const isMajorCity = majorCities.includes(city);

  if (isMajorCity) return "1-2 business days";
  if (address.state === "Maharashtra" || address.state === "Karnataka") {
    return "2-3 business days";
  }

  return "3-5 business days";
};

/**
 * Convert address object to form data format compatible with Zod schema
 * @param {Object} address - Address object from database
 * @returns {Object} Form-friendly address data
 */
export const convertToFormData = (address) => {
  if (!address) return {};

  return {
    addressLine1: address.address_line_1 || "",
    addressLine2: address.address_line_2 || "",
    city: address.city || "",
    state: address.state || "",
    postalCode: address.postal_code || "",
    country: address.country || "India",
    addressType: address.address_type || "home",
    isDefault: address.is_default || false,
    addressLabel: address.address_label || "",
  };
};

/**
 * Convert form data to service format (camelCase for API calls)
 * @param {Object} formData - Form data object
 * @returns {Object} Service-friendly address data
 */
export const convertFromFormData = (formData) => {
  if (!formData) return {};

  return {
    addressLine1: formData.addressLine1?.trim() || "",
    addressLine2: formData.addressLine2?.trim() || null,
    city: formData.city?.trim() || "",
    state: formData.state?.trim() || "",
    postalCode: formData.postalCode?.trim() || "",
    country: formData.country?.trim() || "India",
    addressType: formData.addressType || "home",
    isDefault: formData.isDefault || false,
    addressLabel: formData.addressLabel?.trim() || null,
  };
};

/**
 * Convert service data to database format (snake_case for database)
 * @param {Object} serviceData - Service data object with camelCase fields
 * @returns {Object} Database-friendly address data with snake_case fields
 */
export const convertToDbFormat = (serviceData) => {
  if (!serviceData) return {};

  return {
    address_line_1: serviceData.addressLine1?.trim() || "",
    address_line_2: serviceData.addressLine2?.trim() || null,
    city: serviceData.city?.trim() || "",
    state: serviceData.state?.trim() || "",
    postal_code: serviceData.postalCode?.trim() || "",
    country: serviceData.country?.trim() || "India",
    address_type: serviceData.addressType || "home",
    is_default: serviceData.isDefault || false,
    address_label: serviceData.addressLabel?.trim() || null,
  };
};
