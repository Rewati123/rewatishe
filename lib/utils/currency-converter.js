/**
 * Currency Conversion Utility
 * Reads exchange rates from static JSON file updated daily by GitHub Action
 * No runtime API calls - scalable and production-safe
 */

// Import exchange rates from static JSON file
// This file is updated daily by GitHub Action at 2 AM UTC
import exchangeRatesData from "@/data/exchange-rates.json";

/**
 * Currency Converter Class
 */
class CurrencyConverter {
  constructor() {
    // Load rates from static JSON file
    this.exchangeRates = exchangeRatesData;
    // console.log(
    //   `[CurrencyConverter] Loaded rates from JSON (last updated: ${this.exchangeRates.last_updated})`
    // );
  }

  /**
   * Get exchange rates from static JSON file
   * No API calls, no caching needed - rates are updated daily by GitHub Action
   */
  getExchangeRates(baseCurrency = "USD") {
    // All rates are stored with USD as base
    // If user wants different base, we'll convert on the fly
    return {
      base: this.exchangeRates.base,
      rates: this.exchangeRates.rates,
      lastUpdated: this.exchangeRates.last_updated,
    };
  }

  /**
   * Convert amount from one currency to another
   * Uses USD as intermediary currency for all conversions
   * @param {number} amount - Amount to convert
   * @param {string} fromCurrency - Source currency code
   * @param {string} toCurrency - Target currency code
   * @returns {number} Converted amount
   */
  convert(amount, fromCurrency, toCurrency) {
    if (!amount || amount <= 0) return 0;
    if (fromCurrency === toCurrency) return amount;

    try {
      const { rates } = this.getExchangeRates();

      // Check if both currencies exist in rates
      const fromRate = rates[fromCurrency];
      const toRate = rates[toCurrency];

      if (!fromRate || !toRate) {
        console.error(
          `Currency not found: ${!fromRate ? fromCurrency : toCurrency}`
        );
        return amount; // Return original if currency not found
      }

      // Convert: amount -> USD -> target currency
      // Example: 1000 INR -> USD: 1000 / 83.5 = 11.98 USD
      // Then: 11.98 USD -> EUR: 11.98 * 0.92 = 11.02 EUR
      const amountInUSD = amount / fromRate;
      const convertedAmount = amountInUSD * toRate;

      return convertedAmount;
    } catch (error) {
      console.error("Currency conversion error:", error);
      return amount; // Return original amount if conversion fails
    }
  }

  /**
   * Convert and format price
   * @param {number} amount - Amount to convert
   * @param {string} fromCurrency - Source currency code
   * @param {string} toCurrency - Target currency code
   * @param {Object} formatOptions - Formatting options
   * @returns {Promise<Object>} Object with converted amount and formatted string
   */
  async convertAndFormat(amount, fromCurrency, toCurrency, formatOptions = {}) {
    const convertedAmount = this.convert(amount, fromCurrency, toCurrency);

    const {
      showOriginal = false,
      locale = "en-US",
      minimumFractionDigits = 0,
      maximumFractionDigits = 2,
    } = formatOptions;

    // Import currency symbol function
    const { getCurrencySymbol } = await import("./price-utils");

    const formatted = new Intl.NumberFormat(locale, {
      minimumFractionDigits,
      maximumFractionDigits,
      useGrouping: true,
    }).format(convertedAmount);

    const symbol = getCurrencySymbol(toCurrency);
    const formattedPrice = `${symbol}${formatted}`;

    const result = {
      originalAmount: amount,
      originalCurrency: fromCurrency,
      convertedAmount,
      targetCurrency: toCurrency,
      formatted: formattedPrice,
      symbol,
      lastUpdated: this.exchangeRates.last_updated,
    };

    // Add original price if requested
    if (showOriginal && fromCurrency !== toCurrency) {
      const originalSymbol = getCurrencySymbol(fromCurrency);
      const originalFormatted = new Intl.NumberFormat(locale, {
        minimumFractionDigits,
        maximumFractionDigits,
        useGrouping: true,
      }).format(amount);

      result.originalFormatted = `${originalSymbol}${originalFormatted}`;
    }

    return result;
  }

  /**
   * Get last update time of exchange rates
   */
  getLastUpdated() {
    return this.exchangeRates.last_updated;
  }

  /**
   * Get all available currency codes
   */
  getAvailableCurrencies() {
    return Object.keys(this.exchangeRates.rates);
  }
}

// Singleton instance
let converterInstance = null;
/**
 * Get currency converter instance
 */
export const getCurrencyConverter = () => {
  if (!converterInstance) {
    converterInstance = new CurrencyConverter();
  }
  return converterInstance;
};

/**
 * Quick conversion function
 */
export const convertCurrency = (amount, fromCurrency, toCurrency) => {
  const converter = getCurrencyConverter();
  return converter.convert(amount, fromCurrency, toCurrency);
};

/**
 * Convert and format price
 */
export const convertAndFormatPrice = async (
  amount,
  fromCurrency,
  toCurrency,
  options = {}
) => {
  const converter = getCurrencyConverter();
  return converter.convertAndFormat(amount, fromCurrency, toCurrency, options);
};

export default getCurrencyConverter;
