/**
 * Currency Provider
 * Global context for managing currency conversion settings
 */

"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { getLocationDetector } from "@/lib/utils/location-detector";
import { getCurrencySymbol } from "@/lib/utils/price-utils";

const CurrencyContext = createContext(null);

/**
 * Currency Provider Component
 * Wraps the app to provide currency conversion context
 */
export function CurrencyProvider({ children, defaultCurrency = "INR" }) {
  const [userCurrency, setUserCurrency] = useState(defaultCurrency);
  const [userCountry, setUserCountry] = useState(null);
  const [isDetecting, setIsDetecting] = useState(true);
  const [isAutoConvertEnabled, setIsAutoConvertEnabled] = useState(true);
  const [showOriginalPrices, setShowOriginalPrices] = useState(false);

  /**
   * Detect user location on mount
   */
  useEffect(() => {
    const detectLocation = async () => {
      setIsDetecting(true);
      try {
        const detector = getLocationDetector();
        const location = await detector.detectLocation();

        if (location) {
          setUserCurrency(location.currency);
          setUserCountry(location.country);
        }
      } catch (error) {
        console.error("Error detecting location:", error);
      } finally {
        setIsDetecting(false);
      }
    };

    detectLocation();
  }, []);

  /**
   * Load saved preferences from localStorage
   */
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedPrefs = localStorage.getItem("currency_preferences");
      if (savedPrefs) {
        try {
          const prefs = JSON.parse(savedPrefs);
          if (prefs.currency) setUserCurrency(prefs.currency);
          if (prefs.autoConvert !== undefined)
            setIsAutoConvertEnabled(prefs.autoConvert);
          if (prefs.showOriginal !== undefined)
            setShowOriginalPrices(prefs.showOriginal);
        } catch (error) {
          console.error("Error loading currency preferences:", error);
        }
      }
    }
  }, []);

  /**
   * Save preferences to localStorage
   */
  const savePreferences = useCallback((prefs) => {
    if (typeof window !== "undefined") {
      try {
        const current = JSON.parse(
          localStorage.getItem("currency_preferences") || "{}"
        );
        const updated = { ...current, ...prefs };
        localStorage.setItem("currency_preferences", JSON.stringify(updated));
      } catch (error) {
        console.error("Error saving currency preferences:", error);
      }
    }
  }, []);

  /**
   * Manually set user currency
   */
  const setCurrency = useCallback(
    (currency) => {
      setUserCurrency(currency);
      savePreferences({ currency });
    },
    [savePreferences]
  );

  /**
   * Toggle auto-conversion
   */
  const toggleAutoConvert = useCallback(() => {
    setIsAutoConvertEnabled((prev) => {
      const newValue = !prev;
      savePreferences({ autoConvert: newValue });
      return newValue;
    });
  }, [savePreferences]);

  /**
   * Toggle showing original prices
   */
  const toggleShowOriginal = useCallback(() => {
    setShowOriginalPrices((prev) => {
      const newValue = !prev;
      savePreferences({ showOriginal: newValue });
      return newValue;
    });
  }, [savePreferences]);

  /**
   * Reset to detected location currency
   */
  const resetToDetected = useCallback(async () => {
    setIsDetecting(true);
    try {
      const detector = getLocationDetector();
      // Force refresh detection
      const location = await detector.detectLocation(true);

      if (location) {
        setUserCurrency(location.currency);
        setUserCountry(location.country);
        savePreferences({ currency: location.currency });
      }
    } catch (error) {
      console.error("Error resetting currency:", error);
    } finally {
      setIsDetecting(false);
    }
  }, [savePreferences]);

  /**
   * Get currency symbol
   */
  const currencySymbol = getCurrencySymbol(userCurrency);

  const value = {
    // State
    userCurrency,
    userCountry,
    currencySymbol,
    isDetecting,
    isAutoConvertEnabled,
    showOriginalPrices,

    // Actions
    setCurrency,
    toggleAutoConvert,
    toggleShowOriginal,
    resetToDetected,
  };

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

/**
 * Hook to use currency context
 */
export function useCurrency() {
  const context = useContext(CurrencyContext);

  if (!context) {
    throw new Error("useCurrency must be used within a CurrencyProvider");
  }

  return context;
}

/**
 * Hook to check if currency conversion is needed
 */
export function useNeedsConversion(shopCurrency) {
  const { userCurrency, isAutoConvertEnabled } = useCurrency();
  return isAutoConvertEnabled && shopCurrency !== userCurrency;
}

export default CurrencyProvider;
