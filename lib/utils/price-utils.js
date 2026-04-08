/**
 * Price and Currency Utilities
 */

// Currency symbols mapping
const CURRENCY_SYMBOLS = {
  'INR': '₹',
  'USD': '$',
  'EUR': '€',
  'GBP': '£',
  'AUD': 'A$',
  'CAD': 'C$',
  'SGD': 'S$',
  'AED': 'د.إ',
  'JPY': '¥',
  'CNY': '¥',
  'KRW': '₩'
};

// Currency names mapping
const CURRENCY_NAMES = {
  'INR': 'Indian Rupee',
  'USD': 'US Dollar',
  'EUR': 'Euro',
  'GBP': 'British Pound',
  'AUD': 'Australian Dollar',
  'CAD': 'Canadian Dollar',
  'SGD': 'Singapore Dollar',
  'AED': 'UAE Dirham',
  'JPY': 'Japanese Yen',
  'CNY': 'Chinese Yuan',
  'KRW': 'South Korean Won'
};

/**
 * Get currency symbol for a given currency code
 * @param {string} currencyCode - ISO currency code (e.g., 'INR', 'USD')
 * @returns {string} Currency symbol
 */
export function getCurrencySymbol(currencyCode) {
  if (!currencyCode) return '₹'; // Default to INR
  return CURRENCY_SYMBOLS[currencyCode.toUpperCase()] || currencyCode;
}

/**
 * Get currency name for a given currency code
 * @param {string} currencyCode - ISO currency code
 * @returns {string} Currency name
 */
export function getCurrencyName(currencyCode) {
  if (!currencyCode) return 'Indian Rupee';
  return CURRENCY_NAMES[currencyCode.toUpperCase()] || currencyCode;
}

/**
 * Format price with currency symbol and proper formatting
 * @param {number|string} price - Price value
 * @param {string} currencyCode - ISO currency code
 * @param {Object} options - Formatting options
 * @returns {string} Formatted price string
 */
export function formatCurrency(price, currencyCode = 'INR', options = {}) {
  const {
    showSymbol = true,
    showCode = false,
    minimumFractionDigits = 0,
    maximumFractionDigits = 2,
    locale = 'en-IN'
  } = options;

  if (price === null || price === undefined || isNaN(price)) {
    return showSymbol ? `${getCurrencySymbol(currencyCode)}0` : '0';
  }

  const numericPrice = typeof price === 'string' ? parseFloat(price) : price;
  
  if (isNaN(numericPrice)) {
    return showSymbol ? `${getCurrencySymbol(currencyCode)}0` : '0';
  }

  // Format the number based on currency
  let formattedNumber;
  
  try {
    // Use Intl.NumberFormat for proper locale formatting
    formattedNumber = new Intl.NumberFormat(locale, {
      minimumFractionDigits,
      maximumFractionDigits,
      useGrouping: true
    }).format(numericPrice);
  } catch (error) {
    // Fallback to basic formatting
    formattedNumber = numericPrice.toLocaleString(locale, {
      minimumFractionDigits,
      maximumFractionDigits
    });
  }

  // Build the final string
  let result = '';
  
  if (showSymbol) {
    const symbol = getCurrencySymbol(currencyCode);
    result = `${symbol}${formattedNumber}`;
  } else {
    result = formattedNumber;
  }
  
  if (showCode) {
    result += ` ${currencyCode.toUpperCase()}`;
  }
  
  return result;
}

/**
 * Format listing price (wrapper for formatCurrency with common settings)
 * @param {number|string} price - Price value
 * @param {string} currencyCode - ISO currency code
 * @returns {string} Formatted price string
 */
export function formatListingPrice(price, currencyCode = 'INR') {
  return formatCurrency(price, currencyCode, {
    showSymbol: true,
    showCode: false,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });
}

/**
 * Calculate discount percentage
 * @param {number} originalPrice - Original price
 * @param {number} salePrice - Sale/discounted price
 * @returns {number} Discount percentage (rounded)
 */
export function calculateDiscountPercentage(originalPrice, salePrice) {
  if (!originalPrice || !salePrice || originalPrice <= salePrice) {
    return 0;
  }
  
  const discount = ((originalPrice - salePrice) / originalPrice) * 100;
  return Math.round(discount);
}

/**
 * Format discount percentage
 * @param {number} originalPrice - Original price
 * @param {number} salePrice - Sale price
 * @returns {string} Formatted discount string (e.g., "25% OFF")
 */
export function formatDiscount(originalPrice, salePrice) {
  const percentage = calculateDiscountPercentage(originalPrice, salePrice);
  return percentage > 0 ? `${percentage}% OFF` : '';
}

/**
 * Format price range
 * @param {number} minPrice - Minimum price
 * @param {number} maxPrice - Maximum price
 * @param {string} currencyCode - ISO currency code
 * @returns {string} Formatted price range
 */
export function formatPriceRange(minPrice, maxPrice, currencyCode = 'INR') {
  if (!minPrice && !maxPrice) return '';
  
  if (!maxPrice || minPrice === maxPrice) {
    return formatListingPrice(minPrice, currencyCode);
  }
  
  return `${formatListingPrice(minPrice, currencyCode)} - ${formatListingPrice(maxPrice, currencyCode)}`;
}

/**
 * Convert price between currencies (placeholder - would need exchange rate API)
 * @param {number} amount - Amount to convert
 * @param {string} fromCurrency - Source currency code
 * @param {string} toCurrency - Target currency code
 * @returns {Promise<number>} Converted amount
 */
export async function convertCurrency(amount, fromCurrency, toCurrency) {
  // This is a placeholder - in a real app, you'd use an exchange rate API
  if (fromCurrency === toCurrency) return amount;
  
  // Mock exchange rates (you'd fetch these from an API)
  const exchangeRates = {
    'USD': { 'INR': 83.0, 'EUR': 0.85, 'GBP': 0.73 },
    'INR': { 'USD': 0.012, 'EUR': 0.010, 'GBP': 0.009 },
    'EUR': { 'USD': 1.18, 'INR': 98.0, 'GBP': 0.86 },
    'GBP': { 'USD': 1.37, 'INR': 114.0, 'EUR': 1.16 }
  };
  
  const rate = exchangeRates[fromCurrency]?.[toCurrency] || 1;
  return amount * rate;
}

/**
 * Validate currency code
 * @param {string} currencyCode - Currency code to validate
 * @returns {boolean} Whether the currency code is valid
 */
export function isValidCurrency(currencyCode) {
  if (!currencyCode) return false;
  return Object.keys(CURRENCY_SYMBOLS).includes(currencyCode.toUpperCase());
}

/**
 * Get all supported currencies
 * @returns {Array} Array of currency objects with code, symbol, and name
 */
export function getSupportedCurrencies() {
  return Object.keys(CURRENCY_SYMBOLS).map(code => ({
    code,
    symbol: CURRENCY_SYMBOLS[code],
    name: CURRENCY_NAMES[code]
  }));
}

/**
 * Format price for display in different contexts
 * @param {number} price - Price value
 * @param {string} currencyCode - Currency code
 * @param {string} context - Display context ('card', 'detail', 'list')
 * @returns {string} Context-appropriate formatted price
 */
export function formatPriceForContext(price, currencyCode = 'INR', context = 'card') {
  const contexts = {
    'card': {
      showSymbol: true,
      showCode: false,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    },
    'detail': {
      showSymbol: true,
      showCode: false,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    },
    'list': {
      showSymbol: true,
      showCode: false,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    },
    'checkout': {
      showSymbol: true,
      showCode: true,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }
  };
  
  const options = contexts[context] || contexts['card'];
  return formatCurrency(price, currencyCode, options);
}

export default {
  getCurrencySymbol,
  getCurrencyName,
  formatCurrency,
  formatListingPrice,
  calculateDiscountPercentage,
  formatDiscount,
  formatPriceRange,
  convertCurrency,
  isValidCurrency,
  getSupportedCurrencies,
  formatPriceForContext
};
