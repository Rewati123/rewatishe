/**
 * useCurrencyConversion Hook
 * React hook for converting and displaying prices based on user location
 */

import { useState, useEffect, useMemo, useCallback } from "react";
import { getCurrencyConverter } from "@/lib/utils/currency-converter";
import { getLocationDetector } from "@/lib/utils/location-detector";
import { getCurrencySymbol } from "@/lib/utils/price-utils";

/**
 * Hook for converting prices based on user location
 * @param {Object} options - Configuration options
 * @returns {Object} Conversion utilities and state
 */
export function useCurrencyConversion(options = {}) {
  const {
    autoDetect = true,
    defaultCurrency = "INR",
    cacheResults = true,
  } = options;

  const [userCurrency, setUserCurrency] = useState(defaultCurrency);
  const [userCountry, setUserCountry] = useState(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isDetected, setIsDetected] = useState(false);
  const [conversionCache, setConversionCache] = useState({});

  // Detect user location on mount
  useEffect(() => {
    if (autoDetect && !isDetected) {
      detectUserLocation();
    }
  }, [autoDetect, isDetected]);

  /**
   * Detect user location and currency
   */
  const detectUserLocation = useCallback(async () => {
    setIsDetecting(true);
    try {
      const detector = getLocationDetector();
      const location = await detector.detectLocation();

      if (location) {
        setUserCurrency(location.currency);
        setUserCountry(location.country);
        setIsDetected(true);
      }
    } catch (error) {
      console.error("Error detecting location:", error);
      setUserCurrency(defaultCurrency);
    } finally {
      setIsDetecting(false);
    }
  }, [defaultCurrency]);

  /**
   * Convert price from shop currency to user currency
   */
  const convertPrice = useCallback(
    async (price, shopCurrency) => {
      if (!price || price <= 0) return 0;
      if (shopCurrency === userCurrency) return price;

      // Check cache
      const cacheKey = `${shopCurrency}_${userCurrency}_${price}`;
      if (cacheResults && conversionCache[cacheKey]) {
        return conversionCache[cacheKey];
      }

      try {
        const converter = getCurrencyConverter();
        const converted = await converter.convert(
          price,
          shopCurrency,
          userCurrency
        );

        // Update cache
        if (cacheResults) {
          setConversionCache((prev) => ({
            ...prev,
            [cacheKey]: converted,
          }));
        }

        return converted;
      } catch (error) {
        console.error("Price conversion error:", error);
        return price; // Return original price on error
      }
    },
    [userCurrency, cacheResults, conversionCache]
  );

  /**
   * Format price with currency symbol
   */
  const formatPrice = useCallback(
    (price, currency = userCurrency, options = {}) => {
      const {
        minimumFractionDigits = 0,
        maximumFractionDigits = 2,
        locale = "en-US",
      } = options;

      const symbol = getCurrencySymbol(currency);
      const formatted = new Intl.NumberFormat(locale, {
        minimumFractionDigits,
        maximumFractionDigits,
        useGrouping: true,
      }).format(price);

      return `${symbol}${formatted}`;
    },
    [userCurrency]
  );

  /**
   * Clear conversion cache
   */
  const clearCache = useCallback(() => {
    setConversionCache({});
  }, []);

  /**
   * Manually set user currency
   */
  const setManualCurrency = useCallback((currency) => {
    setUserCurrency(currency);
    setConversionCache({}); // Clear cache when currency changes
  }, []);

  return {
    userCurrency,
    userCountry,
    isDetecting,
    isDetected,
    convertPrice,
    formatPrice,
    detectUserLocation,
    clearCache,
    setUserCurrency: setManualCurrency,
  };
}

/**
 * Hook for converting a single price
 * @param {number} price - Price to convert
 * @param {string} shopCurrency - Shop's currency
 * @param {Object} options - Display options
 * @returns {Object} Converted price data
 */
export function useConvertedPrice(price, shopCurrency, options = {}) {
  const { showOriginal = false, autoDetect = true } = options;

  const [convertedPrice, setConvertedPrice] = useState(null);
  const [isConverting, setIsConverting] = useState(false);
  const [userCurrency, setUserCurrency] = useState("INR");

  useEffect(() => {
    const convertAndUpdate = async () => {
      if (!price || !shopCurrency) return;

      setIsConverting(true);
      try {
        // Detect user currency if autoDetect is enabled
        if (autoDetect) {
          const detector = getLocationDetector();
          const location = await detector.detectLocation();
          setUserCurrency(location.currency);

          // If same currency, no conversion needed
          if (location.currency === shopCurrency) {
            setConvertedPrice({
              amount: price,
              currency: shopCurrency,
              formatted: null,
              needsConversion: false,
            });
            setIsConverting(false);
            return;
          }
        }

        // Convert price
        const converter = getCurrencyConverter();
        const result = await converter.convertAndFormat(
          price,
          shopCurrency,
          userCurrency,
          { showOriginal }
        );

        setConvertedPrice({
          ...result,
          needsConversion: shopCurrency !== userCurrency,
        });
      } catch (error) {
        console.error("Error converting price:", error);
        // Fallback to original price
        setConvertedPrice({
          amount: price,
          currency: shopCurrency,
          formatted: null,
          needsConversion: false,
        });
      } finally {
        setIsConverting(false);
      }
    };

    convertAndUpdate();
  }, [price, shopCurrency, showOriginal, autoDetect]);

  return {
    convertedPrice,
    isConverting,
    userCurrency,
  };
}

/**
 * Hook for batch converting multiple prices
 * Useful for product lists where multiple products need conversion
 * @param {Array} items - Array of {price, currency} objects
 * @returns {Object} Converted items and utilities
 */
export function useBatchConversion(items = []) {
  const [convertedItems, setConvertedItems] = useState([]);
  const [isConverting, setIsConverting] = useState(false);
  const [userCurrency, setUserCurrency] = useState("INR");

  useEffect(() => {
    const convertItems = async () => {
      if (!items || items.length === 0) return;

      setIsConverting(true);
      try {
        // Detect user currency
        const detector = getLocationDetector();
        const location = await detector.detectLocation();
        setUserCurrency(location.currency);

        // Convert all items
        const converter = getCurrencyConverter();
        const converted = await Promise.all(
          items.map(async (item) => {
            if (!item.price || !item.currency) return item;

            if (item.currency === location.currency) {
              return {
                ...item,
                convertedPrice: item.price,
                needsConversion: false,
              };
            }

            const convertedPrice = await converter.convert(
              item.price,
              item.currency,
              location.currency
            );

            return {
              ...item,
              convertedPrice,
              originalPrice: item.price,
              originalCurrency: item.currency,
              targetCurrency: location.currency,
              needsConversion: true,
            };
          })
        );

        setConvertedItems(converted);
      } catch (error) {
        console.error("Error in batch conversion:", error);
        setConvertedItems(items);
      } finally {
        setIsConverting(false);
      }
    };

    convertItems();
  }, [items]);

  return {
    convertedItems,
    isConverting,
    userCurrency,
  };
}

export default useCurrencyConversion;
