// lib/utils/trackingValidation.js

/**
 * Comprehensive tracking number validation utility
 * Supports multiple courier services with their specific formats
 */

/**
 * Common courier slugs for tracking
 */
export const COURIER_SLUGS = {
  FEDEX: 'fedex',
  UPS: 'ups',
  USPS: 'usps',
  DHL: 'dhl',
  ARAMEX: 'aramex',
  BLUE_DART: 'bluedart',
  DELHIVERY: 'delhivery',
  DTDC: 'dtdc',
  ECOM_EXPRESS: 'ecomexpress',
  INDIA_POST: 'indiapost',
  PROFESSIONAL_COURIERS: 'professional-couriers',
  XPRESSBEES: 'xpressbees'
};

/**
 * Gets courier name from courier slug
 * @param {string} courierSlug - The courier slug
 * @returns {string} Courier name
 */
export const getCourierName = (courierSlug) => {
  const courierNames = {
    'fedex': 'FedEx',
    'ups': 'UPS',
    'usps': 'USPS',
    'dhl': 'DHL',
    'aramex': 'Aramex',
    'bluedart': 'Blue Dart',
    'delhivery': 'Delhivery',
    'dtdc': 'DTDC',
    'ecomexpress': 'Ecom Express',
    'indiapost': 'India Post',
    'professional-couriers': 'Professional Couriers',
    'xpressbees': 'Xpressbees'
  };

  return courierNames[courierSlug] || courierSlug;
};

/**
 * Cleans and formats tracking number
 * @param {string} trackingNumber - The tracking number to clean
 * @returns {string} Cleaned tracking number
 */
export const cleanTrackingNumber = (trackingNumber) => {
  if (!trackingNumber || typeof trackingNumber !== 'string') {
    return '';
  }
  
  // Remove spaces, hyphens, and convert to uppercase
  return trackingNumber.replace(/[\s\-]/g, '').toUpperCase();
};

/**
 * Validates tracking number format based on courier
 * @param {string} trackingNumber - The tracking number to validate
 * @param {string} courierSlug - The courier slug
 * @returns {Object} Validation result with success flag and message
 */
export const validateTrackingNumber = (trackingNumber, courierSlug) => {
  if (!trackingNumber || typeof trackingNumber !== 'string') {
    return {
      isValid: false,
      message: 'Tracking number is required'
    };
  }

  if (!courierSlug || typeof courierSlug !== 'string') {
    return {
      isValid: false,
      message: 'Courier service is required'
    };
  }

  const cleanNumber = cleanTrackingNumber(trackingNumber);
  
  // Basic validation - at least 6 characters
  if (cleanNumber.length < 6) {
    return {
      isValid: false,
      message: 'Tracking number must be at least 6 characters long'
    };
  }

  // Courier-specific validation
  const validation = validateByCourier(cleanNumber, courierSlug.toLowerCase());
  
  return validation;
};

/**
 * Validates tracking number for specific courier
 * @param {string} cleanNumber - Clean tracking number
 * @param {string} courierSlug - Courier slug
 * @returns {Object} Validation result
 */
const validateByCourier = (cleanNumber, courierSlug) => {
  switch (courierSlug) {
    case COURIER_SLUGS.FEDEX:
      return validateFedEx(cleanNumber);
    
    case COURIER_SLUGS.UPS:
      return validateUPS(cleanNumber);
    
    case COURIER_SLUGS.USPS:
      return validateUSPS(cleanNumber);
    
    case COURIER_SLUGS.DHL:
      return validateDHL(cleanNumber);
    
    case COURIER_SLUGS.ARAMEX:
      return validateAramex(cleanNumber);
    
    case COURIER_SLUGS.BLUE_DART:
      return validateBlueDart(cleanNumber);
    
    case COURIER_SLUGS.DELHIVERY:
      return validateDelhivery(cleanNumber);
    
    case COURIER_SLUGS.DTDC:
      return validateDTDC(cleanNumber);
    
    case COURIER_SLUGS.ECOM_EXPRESS:
      return validateEcomExpress(cleanNumber);
    
    case COURIER_SLUGS.INDIA_POST:
      return validateIndiaPost(cleanNumber);
    
    case COURIER_SLUGS.PROFESSIONAL_COURIERS:
      return validateProfessionalCouriers(cleanNumber);
    
    case COURIER_SLUGS.XPRESSBEES:
      return validateXpressbees(cleanNumber);
    
    default:
      return validateGeneric(cleanNumber);
  }
};

/**
 * FedEx tracking number validation
 * Formats: 12 digits, 14 digits, or 20 digits
 */
const validateFedEx = (cleanNumber) => {
  const patterns = [
    /^\d{12}$/,  // Standard 12-digit format
    /^\d{14}$/,  // Express format
    /^\d{20}$/   // Ground format
  ];
  
  const isValid = patterns.some(pattern => pattern.test(cleanNumber));
  
  return {
    isValid,
    message: isValid ? 'Valid FedEx tracking number' : 'FedEx tracking numbers should be 12, 14, or 20 digits'
  };
};

/**
 * UPS tracking number validation
 * Formats: 18 digits (1Z format) or 12 digits
 */
const validateUPS = (cleanNumber) => {
  const patterns = [
    /^1Z[0-9A-Z]{16}$/,  // Standard 1Z format
    /^\d{12}$/,          // Alternative 12-digit format
    /^\d{18}$/           // 18-digit format
  ];
  
  const isValid = patterns.some(pattern => pattern.test(cleanNumber));
  
  return {
    isValid,
    message: isValid ? 'Valid UPS tracking number' : 'UPS tracking numbers should be in 1Z format (18 characters) or 12-18 digits'
  };
};

/**
 * USPS tracking number validation
 * Multiple formats supported
 */
const validateUSPS = (cleanNumber) => {
  const patterns = [
    /^\d{20,22}$/,                    // Priority Mail, Standard format
    /^[A-Z]{2}\d{9}[A-Z]{2}$/,       // International format
    /^[A-Z]{4}\d{10}$/,              // Certified Mail
    /^\d{13}$/,                      // Package Services
    /^9\d{15,21}$/                   // Tracking format starting with 9
  ];
  
  const isValid = patterns.some(pattern => pattern.test(cleanNumber));
  
  return {
    isValid,
    message: isValid ? 'Valid USPS tracking number' : 'Invalid USPS tracking number format'
  };
};

/**
 * DHL tracking number validation
 * Multiple formats: 10 digits, 11 digits, or 20 digits
 */
const validateDHL = (cleanNumber) => {
  const patterns = [
    /^\d{10}$/,                      // Standard 10-digit format
    /^\d{11}$/,                      // Extended 11-digit format
    /^\d{20}$/,                      // Long format (like your case)
    /^[A-Z]{3}\d{7}$/,              // 3 letters + 7 digits
    /^\d{4}\s?\d{4}\s?\d{4}$/,      // Grouped format (after cleaning)
    /^[A-Z]{2}\d{9}[A-Z]{2}$/       // International format
  ];
  
  const isValid = patterns.some(pattern => pattern.test(cleanNumber));
  
  return {
    isValid,
    message: isValid ? 'Valid DHL tracking number' : 'DHL tracking numbers should be 10, 11, or 20 digits, or specific letter-number combinations'
  };
};

/**
 * Aramex tracking number validation
 */
const validateAramex = (cleanNumber) => {
  const patterns = [
    /^\d{11}$/,                      // Standard 11-digit format
    /^\d{13}$/,                      // Extended format
    /^[A-Z]{2}\d{9}[A-Z]{2}$/       // International format
  ];
  
  const isValid = patterns.some(pattern => pattern.test(cleanNumber));
  
  return {
    isValid,
    message: isValid ? 'Valid Aramex tracking number' : 'Aramex tracking numbers should be 11 or 13 digits'
  };
};

/**
 * Blue Dart tracking number validation
 */
const validateBlueDart = (cleanNumber) => {
  const patterns = [
    /^\d{10}$/,                      // Standard 10-digit format
    /^\d{11}$/,                      // Extended format
    /^[A-Z]{2}\d{8}$/               // Letter-number combination
  ];
  
  const isValid = patterns.some(pattern => pattern.test(cleanNumber));
  
  return {
    isValid,
    message: isValid ? 'Valid Blue Dart tracking number' : 'Blue Dart tracking numbers should be 10-11 digits'
  };
};

/**
 * Delhivery tracking number validation
 */
const validateDelhivery = (cleanNumber) => {
  const patterns = [
    /^\d{11,13}$/,                   // 11-13 digits
    /^[A-Z]{2}\d{9,11}$/            // 2 letters + 9-11 digits
  ];
  
  const isValid = patterns.some(pattern => pattern.test(cleanNumber));
  
  return {
    isValid,
    message: isValid ? 'Valid Delhivery tracking number' : 'Delhivery tracking numbers should be 11-13 digits or 2 letters + 9-11 digits'
  };
};

/**
 * DTDC tracking number validation
 */
const validateDTDC = (cleanNumber) => {
  const patterns = [
    /^\d{12}$/,                      // Standard 12-digit format
    /^[A-Z]{2}\d{10}$/              // 2 letters + 10 digits
  ];
  
  const isValid = patterns.some(pattern => pattern.test(cleanNumber));
  
  return {
    isValid,
    message: isValid ? 'Valid DTDC tracking number' : 'DTDC tracking numbers should be 12 digits or 2 letters + 10 digits'
  };
};

/**
 * Ecom Express tracking number validation
 */
const validateEcomExpress = (cleanNumber) => {
  const patterns = [
    /^\d{13}$/,                      // Standard 13-digit format
    /^[A-Z]{2}\d{11}$/              // 2 letters + 11 digits
  ];
  
  const isValid = patterns.some(pattern => pattern.test(cleanNumber));
  
  return {
    isValid,
    message: isValid ? 'Valid Ecom Express tracking number' : 'Ecom Express tracking numbers should be 13 digits or 2 letters + 11 digits'
  };
};

/**
 * India Post tracking number validation
 */
const validateIndiaPost = (cleanNumber) => {
  const patterns = [
    /^[A-Z]{2}\d{9}[A-Z]{2}$/,      // International format
    /^\d{13}$/,                      // Domestic format
    /^[A-Z]{1}\d{12}$/              // Speed Post format
  ];
  
  const isValid = patterns.some(pattern => pattern.test(cleanNumber));
  
  return {
    isValid,
    message: isValid ? 'Valid India Post tracking number' : 'India Post tracking numbers should be in international format (2 letters + 9 digits + 2 letters) or 13 digits'
  };
};

/**
 * Professional Couriers tracking number validation
 */
const validateProfessionalCouriers = (cleanNumber) => {
  const patterns = [
    /^\d{10,12}$/,                   // 10-12 digits
    /^[A-Z]{2}\d{8,10}$/            // 2 letters + 8-10 digits
  ];
  
  const isValid = patterns.some(pattern => pattern.test(cleanNumber));
  
  return {
    isValid,
    message: isValid ? 'Valid Professional Couriers tracking number' : 'Professional Couriers tracking numbers should be 10-12 digits'
  };
};

/**
 * Xpressbees tracking number validation
 */
const validateXpressbees = (cleanNumber) => {
  const patterns = [
    /^\d{11,13}$/,                   // 11-13 digits
    /^[A-Z]{2}\d{9,11}$/            // 2 letters + 9-11 digits
  ];
  
  const isValid = patterns.some(pattern => pattern.test(cleanNumber));
  
  return {
    isValid,
    message: isValid ? 'Valid Xpressbees tracking number' : 'Xpressbees tracking numbers should be 11-13 digits'
  };
};

/**
 * Generic tracking number validation for unknown couriers
 */
const validateGeneric = (cleanNumber) => {
  // Basic validation - alphanumeric, 6-30 characters
  const isValid = /^[A-Z0-9]{6,30}$/.test(cleanNumber);
  
  return {
    isValid,
    message: isValid ? 'Valid tracking number format' : 'Tracking number should be 6-30 alphanumeric characters'
  };
};

/**
 * Validates and suggests corrections for tracking numbers
 * @param {string} trackingNumber - The tracking number to validate
 * @param {string} courierSlug - The courier slug
 * @returns {Object} Validation result with suggestions
 */
export const validateWithSuggestions = (trackingNumber, courierSlug) => {
  const validation = validateTrackingNumber(trackingNumber, courierSlug);
  
  if (!validation.isValid) {
    const suggestions = generateSuggestions(trackingNumber, courierSlug);
    return {
      ...validation,
      suggestions
    };
  }
  
  return validation;
};

/**
 * Generates suggestions for invalid tracking numbers
 * @param {string} trackingNumber - The invalid tracking number
 * @param {string} courierSlug - The courier slug
 * @returns {Array} Array of suggestions
 */
const generateSuggestions = (trackingNumber, courierSlug) => {
  const suggestions = [];
  
  if (!trackingNumber) {
    suggestions.push('Please enter a tracking number');
    return suggestions;
  }
  
  const cleanNumber = cleanTrackingNumber(trackingNumber);
  
  // Check if it's too short
  if (cleanNumber.length < 6) {
    suggestions.push('Tracking number seems too short. Please check and enter the complete number.');
  }
  
  // Check if it's too long
  if (cleanNumber.length > 30) {
    suggestions.push('Tracking number seems too long. Please check for any extra characters.');
  }
  
  // Check for common mistakes
  if (trackingNumber.includes(' ')) {
    suggestions.push('Remove spaces from the tracking number');
  }
  
  if (trackingNumber.includes('-')) {
    suggestions.push('Remove hyphens from the tracking number');
  }
  
  // Courier-specific suggestions
  switch (courierSlug?.toLowerCase()) {
    case COURIER_SLUGS.DHL:
      suggestions.push('DHL tracking numbers are usually 10, 11, or 20 digits long');
      break;
    case COURIER_SLUGS.FEDEX:
      suggestions.push('FedEx tracking numbers are usually 12, 14, or 20 digits long');
      break;
    case COURIER_SLUGS.UPS:
      suggestions.push('UPS tracking numbers usually start with "1Z" or are 12-18 digits long');
      break;
    case COURIER_SLUGS.USPS:
      suggestions.push('USPS tracking numbers are usually 20-22 digits or in specific letter-number formats');
      break;
  }
  
  return suggestions;
};

/**
 * Batch validation for multiple tracking numbers
 * @param {Array} trackingData - Array of {trackingNumber, courierSlug} objects
 * @returns {Array} Array of validation results
 */
export const validateBatch = (trackingData) => {
  return trackingData.map(({ trackingNumber, courierSlug }, index) => ({
    index,
    trackingNumber,
    courierSlug,
    ...validateTrackingNumber(trackingNumber, courierSlug)
  }));
};

/**
 * Gets tracking number format info for a courier
 * @param {string} courierSlug - The courier slug
 * @returns {Object} Format information
 */
export const getTrackingFormat = (courierSlug) => {
  const formats = {
    [COURIER_SLUGS.FEDEX]: {
      name: 'FedEx',
      formats: ['12 digits', '14 digits', '20 digits'],
      examples: ['123456789012', '12345678901234', '12345678901234567890']
    },
    [COURIER_SLUGS.UPS]: {
      name: 'UPS',
      formats: ['1Z + 16 characters', '12 digits', '18 digits'],
      examples: ['1Z123E456789012345', '123456789012', '123456789012345678']
    },
    [COURIER_SLUGS.USPS]: {
      name: 'USPS',
      formats: ['20-22 digits', 'Letters + numbers combinations'],
      examples: ['12345678901234567890', 'EA123456789US']
    },
    [COURIER_SLUGS.DHL]: {
      name: 'DHL',
      formats: ['10 digits', '11 digits', '20 digits'],
      examples: ['1234567890', '12345678901', '12345678901234567890']
    },
    [COURIER_SLUGS.ARAMEX]: {
      name: 'Aramex',
      formats: ['11 digits', '13 digits', 'Letters + numbers combinations'],
      examples: ['12345678901', '1234567890123', 'AR123456789']
    },
    [COURIER_SLUGS.BLUE_DART]: {
      name: 'Blue Dart',
      formats: ['10 digits', '11 digits', 'Letters + numbers combinations'],
      examples: ['1234567890', '12345678901', 'BD12345678']
    },
    [COURIER_SLUGS.TNT]: {
      name: 'TNT',
      formats: ['9 digits', 'Letters + numbers combinations'],
      examples: ['123456789', 'AB123456789']
    },
     [COURIER_SLUGS.DELHIVERY]: {
      name: 'Delhivery',
      formats: ['11-13 digits', '2 letters + 9-11 digits'],
      examples: ['12345678901', 'DL123456789']
    },
    [COURIER_SLUGS.DTDC]: {
      name: 'DTDC',
      formats: ['12 digits', '2 letters + 10 digits'],
      examples: ['123456789012', 'DT1234567890']
    },
    [COURIER_SLUGS.ECOM_EXPRESS]: {
      name: 'Ecom Express',
      formats: ['13 digits', '2 letters + 11 digits'],
      examples: ['1234567890123', 'EC12345678901']
    },
    [COURIER_SLUGS.INDIA_POST]: {
      name: 'India Post',
      formats: ['2 letters + 9 digits + 2 letters', '13 digits', '1 letter + 12 digits'],
      examples: ['EA123456789IN', '1234567890123', 'S123456789012']
    },
    [COURIER_SLUGS.PROFESSIONAL_COURIERS]: {
      name: 'Professional Couriers',
      formats: ['10-12 digits', '2 letters + 8-10 digits'],
      examples: ['1234567890', 'PC12345678']
    },
    [COURIER_SLUGS.XPRESSBEES]: {
      name: 'Xpressbees',
      formats: ['11-13 digits', '2 letters + 9-11 digits'],
      examples: ['12345678901', 'XB123456789']
    }
  };
  
  return formats[courierSlug?.toLowerCase()] || {
    name: 'Unknown',
    formats: ['6-30 alphanumeric characters'],
    examples: ['ABC123456789']
  };
};