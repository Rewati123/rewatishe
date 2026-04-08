// Enhanced case converter utility for SHEconomy platform
// Provides consistent text formatting across all components

import { toTitleCase, toTitleCaseStrict, toSentenceCase } from './text-case';

// Brand-specific terms that should maintain their casing
const BRAND_TERMS = new Set([
  'SHE', 'SHEPAY', 'SHECONOMY', 'SHEconomy', 'SHEPay',
  'AI', 'API', 'URL', 'SMS', 'OTP', 'GST', 'INR', 'USD', 'EUR',
  'OAuth', 'GitHub', 'Google', 'Facebook', 'PayPal', 'Stripe',
  'WhatsApp', 'LinkedIn', 'Instagram', 'Twitter', 'YouTube'
]);

// Context-aware case conversion
export const CaseConverter = {
  // For headings, titles, navigation items
  heading: (text) => {
    if (!text) return text;
    return toTitleCaseStrict(text);
  },

  // For product titles, shop names
  title: (text) => {
    if (!text) return text;
    return toTitleCase(text);
  },

  // For descriptions, body text
  sentence: (text) => {
    if (!text) return text;
    return toSentenceCase(text);
  },

  // For labels, form fields
  label: (text) => {
    if (!text) return text;
    return toTitleCase(text);
  },

  // For buttons, actions
  button: (text) => {
    if (!text) return text;
    return toTitleCase(text);
  },

  // For categories, tags
  category: (text) => {
    if (!text) return text;
    return toTitleCase(text);
  },

  // For status messages
  status: (text) => {
    if (!text) return text;
    return toSentenceCase(text);
  },

  // For error messages
  error: (text) => {
    if (!text) return text;
    return toSentenceCase(text);
  },

  // For success messages
  success: (text) => {
    if (!text) return text;
    return toSentenceCase(text);
  },

  // For menu items, navigation
  menu: (text) => {
    if (!text) return text;
    return toTitleCase(text);
  },

  // For placeholders
  placeholder: (text) => {
    if (!text) return text;
    return toSentenceCase(text);
  }
};

// React hook for case conversion
export const useCaseConverter = () => {
  return CaseConverter;
};

// Higher-order component for automatic text conversion
export const withCaseConversion = (Component, caseType = 'title') => {
  return function CaseConvertedComponent(props) {
    const converter = CaseConverter[caseType] || CaseConverter.title;
    
    // Convert text props
    const convertedProps = { ...props };
    if (props.children && typeof props.children === 'string') {
      convertedProps.children = converter(props.children);
    }
    if (props.title && typeof props.title === 'string') {
      convertedProps.title = converter(props.title);
    }
    if (props.label && typeof props.label === 'string') {
      convertedProps.label = converter(props.label);
    }
    if (props.placeholder && typeof props.placeholder === 'string') {
      convertedProps.placeholder = CaseConverter.placeholder(props.placeholder);
    }

    return <Component {...convertedProps} />;
  };
};

// Utility functions for specific use cases
export const formatProductTitle = (title) => {
  if (!title || typeof title !== 'string') return title;
  // Always use strict title case for product titles to avoid uppercase words
  return toTitleCaseStrict(title);
};
export const formatShopName = (name) => CaseConverter.title(name);
export const formatCategoryName = (category) => CaseConverter.category(category);
export const formatButtonText = (text) => CaseConverter.button(text);
export const formatHeading = (heading) => CaseConverter.heading(heading);
export const formatDescription = (description) => CaseConverter.sentence(description);
export const formatLabel = (label) => CaseConverter.label(label);
export const formatStatus = (status) => CaseConverter.status(status);
export const formatError = (error) => CaseConverter.error(error);
export const formatSuccess = (success) => CaseConverter.success(success);

// Batch conversion for arrays
export const convertArray = (items, caseType = 'title') => {
  if (!Array.isArray(items)) return items;
  const converter = CaseConverter[caseType] || CaseConverter.title;
  return items.map(item => 
    typeof item === 'string' ? converter(item) : item
  );
};

// Object property conversion
export const convertObjectProperties = (obj, propertyMap = {}) => {
  if (!obj || typeof obj !== 'object') return obj;
  
  const converted = { ...obj };
  Object.entries(propertyMap).forEach(([property, caseType]) => {
    if (converted[property] && typeof converted[property] === 'string') {
      const converter = CaseConverter[caseType] || CaseConverter.title;
      converted[property] = converter(converted[property]);
    }
  });
  
  return converted;
};

export default CaseConverter;