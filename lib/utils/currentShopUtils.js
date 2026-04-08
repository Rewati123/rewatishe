/**
 * Current Shop Utilities
 * Helper functions for current shop data and currency formatting
 */

// Currency symbols mapping
const CURRENCY_SYMBOLS = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  INR: '₹',
  CAD: 'C$',
  AUD: 'A$',
  CHF: 'CHF',
  CNY: '¥',
  SEK: 'kr',
  NOK: 'kr',
  MXN: '$',
  BRL: 'R$',
  RUB: '₽',
  KRW: '₩',
  SGD: 'S$',
  HKD: 'HK$',
  NZD: 'NZ$',
  TRY: '₺',
  ZAR: 'R',
  PLN: 'zł',
  CZK: 'Kč',
  HUF: 'Ft',
  ILS: '₪',
  CLP: '$',
  PHP: '₱',
  AED: 'د.إ',
  SAR: '﷼',
  EGP: '£',
  QAR: '﷼',
  KWD: 'د.ك',
  BHD: '.د.ب',
  OMR: '﷼',
  JOD: 'د.ا',
  LBP: '£',
  PKR: '₨',
  LKR: '₨',
  BDT: '৳',
  NPR: '₨',
  MMK: 'K',
  THB: '฿',
  VND: '₫',
  IDR: 'Rp',
  MYR: 'RM',
  TWD: 'NT$',
  DKK: 'kr',
  ISK: 'kr',
  BGN: 'лв',
  RON: 'lei',
  HRK: 'kn',
  RSD: 'дин',
  UAH: '₴',
  BYN: 'Br',
  GEL: '₾',
  AMD: '֏',
  AZN: '₼',
  KZT: '₸',
  UZS: 'лв',
  KGS: 'лв',
  TJS: 'SM',
  TMT: 'T',
  MNT: '₮',
  LAK: '₭',
  KHR: '៛',
  MOP: 'MOP$',
  FJD: 'FJ$',
  TOP: 'T$',
  WST: 'WS$',
  VUV: 'VT',
  SBD: 'SI$',
  PGK: 'K',
  NCX: '₣',
  XPF: '₣'
};

/**
 * Get currency symbol for a given currency code
 * @param {string} currencyCode - Currency code (e.g., 'USD', 'INR')
 * @returns {string} Currency symbol
 */
export const getCurrencySymbol = (currencyCode) => {
  if (!currencyCode) return '$';
  return CURRENCY_SYMBOLS[currencyCode.toUpperCase()] || currencyCode;
};

/**
 * Format currency amount with symbol
 * @param {number|string} amount - Amount to format
 * @param {string} currencyCode - Currency code
 * @param {Object} options - Formatting options
 * @returns {string} Formatted currency string
 */
export const formatCurrency = (amount, currencyCode = 'USD', options = {}) => {
  const {
    showSymbol = true,
    showCode = false,
    decimals = 2,
    locale = 'en-US'
  } = options;

  const numAmount = parseFloat(amount) || 0;
  const symbol = getCurrencySymbol(currencyCode);
  
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(numAmount);

  if (showSymbol && showCode) {
    return `${symbol}${formatted} ${currencyCode}`;
  } else if (showSymbol) {
    return `${symbol}${formatted}`;
  } else if (showCode) {
    return `${formatted} ${currencyCode}`;
  }
  
  return formatted;
};

/**
 * Get current shop utilities from shop data
 * @param {Object} currentShop - Current shop object from store
 * @returns {Object} Shop utilities object
 */
export const getCurrentShopUtils = (currentShop) => {
  if (!currentShop) {
    return {
      currency: 'USD',
      currencySymbol: '$',
      formatAmount: (amount, options) => formatCurrency(amount, 'USD', options),
      shopName: '',
      shopId: null,
      isValid: false
    };
  }

  const currency = currentShop.shop_currency || 'USD';
  const currencySymbol = getCurrencySymbol(currency);

  return {
    currency,
    currencySymbol,
    formatAmount: (amount, options = {}) => formatCurrency(amount, currency, options),
    shopName: currentShop.shop_name || '',
    shopId: currentShop.id || null,
    shopEmail: currentShop.shop_email || '',
    shopPhone: currentShop.shop_phone_number || '',
    shopAddress: currentShop.shop_address_id || null,
    shopCategories: currentShop.shop_categories || [],
    shopHours: currentShop.shop_hours || {},
    socialLinks: currentShop.social_links || {},
    logoUrl: currentShop.logo_url || '',
    websiteUrl: currentShop.website_url || '',
    shopDescription: currentShop.shop_description || '',
    shopMetadata: currentShop.shop_metadata || {},
    isValid: true
  };
};

/**
 * Get currency display options for forms
 * @param {string} currencyCode - Currency code
 * @returns {Object} Display options
 */
export const getCurrencyDisplayOptions = (currencyCode) => {
  const symbol = getCurrencySymbol(currencyCode);
  
  return {
    symbol,
    code: currencyCode,
    placeholder: `0.00`,
    label: `Amount (${symbol})`,
    inputLabel: `(${symbol})`,
    displayText: `${symbol} ${currencyCode}`
  };
};

/**
 * Validate currency code
 * @param {string} currencyCode - Currency code to validate
 * @returns {boolean} Is valid currency code
 */
export const isValidCurrency = (currencyCode) => {
  return currencyCode && CURRENCY_SYMBOLS.hasOwnProperty(currencyCode.toUpperCase());
};

/**
 * Get all supported currencies
 * @returns {Array} Array of currency objects
 */
export const getSupportedCurrencies = () => {
  return Object.keys(CURRENCY_SYMBOLS).map(code => ({
    code,
    symbol: CURRENCY_SYMBOLS[code],
    display: `${CURRENCY_SYMBOLS[code]} ${code}`
  }));
};