/**
 * Text case transformation utilities
 * Provides consistent text formatting across the application
 *
 * Note: These utilities are designed to be hydration-safe by ensuring
 * consistent output between server and client rendering.
 */

/**
 * Convert text to sentence case (first letter capitalized, rest lowercase)
 * Example: "HELLO WORLD" -> "Hello world"
 */
export const toSentenceCase = (text) => {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
};

/**
 * Convert text to title case (every word capitalized)
 * Example: "hello world" -> "Hello World"
 * Handles articles, prepositions, and conjunctions appropriately
 */
export const toTitleCase = (text) => {
  if (!text) return '';

  const lowercaseWords = [
    'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'if', 'in', 'nor', 'of',
    'on', 'or', 'so', 'the', 'to', 'up', 'yet', 'with', 'from', 'into', 'onto',
    'upon', 'amid', 'over', 'under', 'about', 'above', 'after', 'below', 'beneath'
  ];

  return text
    .toLowerCase()
    .split(' ')
    .map((word, index, arr) => {
      if (index === 0 || index === arr.length - 1) {
        return capitalizeWord(word);
      }
      if (lowercaseWords.includes(word)) {
        return word;
      }
      return capitalizeWord(word);
    })
    .join(' ');
};

/**
 * Convert text to lowercase
 */
export const toLowerCase = (text) => {
  if (!text) return '';
  return text.toLowerCase();
};

/**
 * Convert text to uppercase
 */
export const toUpperCase = (text) => {
  if (!text) return '';
  return text.toUpperCase();
};

/**
 * Capitalize a single word (first letter uppercase, rest lowercase)
 */
const capitalizeWord = (word) => {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
};

/**
 * Smart case conversion based on context
 */
export const smartCase = (text, context = 'sentence') => {
  if (!text) return '';

  switch (context) {
    case 'navigation':
    case 'button':
    case 'heading':
      return toTitleCase(text);
    case 'label':
      return toSentenceCase(text);
    case 'sentence':
    default:
      return toSentenceCase(text);
  }
};

/**
 * Format menu items consistently
 */
export const formatMenuItem = (text) => {
  if (!text) return '';

  const specialCases = {
    'sheconomy': 'SHEconomy',
    'ai': 'AI',
    'api': 'API',
    'url': 'URL',
    'sms': 'SMS',
    'qr': 'QR',
    'pdf': 'PDF',
    'csv': 'CSV',
    'xml': 'XML',
    'json': 'JSON',
    'html': 'HTML',
    'css': 'CSS',
    'js': 'JavaScript',
    'typescript': 'TypeScript',
    'react': 'React',
    'nextjs': 'Next.js',
    'nodejs': 'Node.js',
    'linkedin': 'LinkedIn',
    'facebook': 'Facebook',
    'twitter': 'Twitter',
    'instagram': 'Instagram',
    'youtube': 'YouTube',
    'tiktok': 'TikTok',
    'whatsapp': 'WhatsApp',
    'snapchat': 'Snapchat',
    'google': 'Google',
    'microsoft': 'Microsoft',
    'apple': 'Apple',
    'amazon': 'Amazon',
    'netflix': 'Netflix',
    'spotify': 'Spotify'
  };

  const lowerText = text.toLowerCase();

  if (specialCases[lowerText]) {
    return specialCases[lowerText];
  }

  const knownBrands = Object.values(specialCases);
  if (knownBrands.includes(text)) {
    return text;
  }

  const titleCased = toTitleCase(text);
  if (text === titleCased) {
    return text;
  }

  return toTitleCase(text);
};

/**
 * Format form field labels consistently
 */
export const formatLabel = (text) => {
  const cleanText = text.replace(/[:*]+$/, '');
  const formatted = toSentenceCase(cleanText);

  if (text.includes('*')) {
    return formatted + ' *';
  }

  return formatted;
};

/**
 * Format button text consistently
 */
export const formatButtonText = (text) => {
  return toTitleCase(text);
};

/**
 * Format page titles consistently
 */
export const formatPageTitle = (text) => {
  return toTitleCase(text);
};

/**
 * Truncate text with proper case formatting
 */
export const truncateText = (text, maxLength, context = 'sentence') => {
  if (!text) return '';

  const formattedText = smartCase(text, context);

  if (formattedText.length <= maxLength) {
    return formattedText;
  }

  return formattedText.slice(0, maxLength - 3) + '...';
};

/**
 * Clean and format user input text
 */
export const cleanAndFormat = (text, context = 'sentence') => {
  if (!text) return '';

  const cleaned = text.trim().replace(/\s+/g, ' ');
  return smartCase(cleaned, context);
};

/**
 * Format breadcrumb items
 */
export const formatBreadcrumb = (text) => {
  return toTitleCase(text);
};

/**
 * Format status text (for badges, alerts, etc.)
 */
export const formatStatus = (text) => {
  return toSentenceCase(text);
};

/**
 * Utility to check if text is already in title case
 */
export const isTitleCase = (text) => {
  return text === toTitleCase(text);
};

/**
 * Utility to check if text is already in sentence case
 */
export const isSentenceCase = (text) => {
  return text === toSentenceCase(text);
};
