/**
 * Location Detection Utility
 * Detects user's country and preferred currency based on browser/location
 * Methods: Browser API, Timezone, IP-based geolocation
 */

// Country to Currency Mapping (Primary currency for each country)
const COUNTRY_TO_CURRENCY = {
  // North America
  US: "USD",
  CA: "CAD",
  MX: "MXN",

  // Europe
  GB: "GBP",
  DE: "EUR",
  FR: "EUR",
  IT: "EUR",
  ES: "EUR",
  NL: "EUR",
  BE: "EUR",
  AT: "EUR",
  PT: "EUR",
  IE: "EUR",
  FI: "EUR",
  GR: "EUR",
  LU: "EUR",
  SI: "EUR",
  CY: "EUR",
  MT: "EUR",
  SK: "EUR",
  EE: "EUR",
  LV: "EUR",
  LT: "EUR",
  CH: "CHF",
  NO: "NOK",
  SE: "SEK",
  DK: "DKK",
  IS: "ISK",
  PL: "PLN",
  CZ: "CZK",
  HU: "HUF",
  RO: "RON",
  BG: "BGN",
  HR: "HRK",
  RS: "RSD",
  UA: "UAH",
  BY: "BYN",
  TR: "TRY",

  // Asia
  IN: "INR",
  CN: "CNY",
  JP: "JPY",
  KR: "KRW",
  SG: "SGD",
  HK: "HKD",
  TW: "TWD",
  TH: "THB",
  MY: "MYR",
  ID: "IDR",
  PH: "PHP",
  VN: "VND",
  BD: "BDT",
  PK: "PKR",
  LK: "LKR",
  NP: "NPR",
  MM: "MMK",
  KH: "KHR",
  LA: "LAK",
  MN: "MNT",
  KZ: "KZT",
  UZ: "UZS",
  GE: "GEL",
  AM: "AMD",
  AZ: "AZN",

  // Middle East
  AE: "AED",
  SA: "SAR",
  QA: "QAR",
  KW: "KWD",
  BH: "BHD",
  OM: "OMR",
  JO: "JOD",
  LB: "LBP",
  IQ: "IQD",
  IL: "ILS",
  EG: "EGP",
  IR: "IRR",

  // Oceania
  AU: "AUD",
  NZ: "NZD",
  FJ: "FJD",
  PG: "PGK",
  SB: "SBD",
  VU: "VUV",
  WS: "WST",
  TO: "TOP",

  // Africa
  ZA: "ZAR",
  NG: "NGN",
  KE: "KES",
  GH: "GHS",
  TZ: "TZS",
  UG: "UGX",
  ET: "ETB",
  MA: "MAD",
  DZ: "DZD",
  TN: "TND",
  LY: "LYD",
  SD: "SDG",
  AO: "AOA",
  ZW: "ZWL",
  MZ: "MZN",

  // South America
  BR: "BRL",
  AR: "ARS",
  CL: "CLP",
  CO: "COP",
  PE: "PEN",
  VE: "VES",
  EC: "USD",
  BO: "BOB",
  PY: "PYG",
  UY: "UYU",
};

// Timezone to Country/Currency mapping (fallback method)
const TIMEZONE_TO_CURRENCY = {
  "America/New_York": "USD",
  "America/Chicago": "USD",
  "America/Los_Angeles": "USD",
  "America/Denver": "USD",
  "America/Toronto": "CAD",
  "America/Vancouver": "CAD",
  "America/Mexico_City": "MXN",
  "America/Sao_Paulo": "BRL",
  "America/Buenos_Aires": "ARS",
  "Europe/London": "GBP",
  "Europe/Paris": "EUR",
  "Europe/Berlin": "EUR",
  "Europe/Rome": "EUR",
  "Europe/Madrid": "EUR",
  "Europe/Amsterdam": "EUR",
  "Europe/Brussels": "EUR",
  "Europe/Zurich": "CHF",
  "Europe/Stockholm": "SEK",
  "Europe/Oslo": "NOK",
  "Europe/Copenhagen": "DKK",
  "Europe/Warsaw": "PLN",
  "Europe/Prague": "CZK",
  "Europe/Budapest": "HUF",
  "Europe/Istanbul": "TRY",
  "Asia/Kolkata": "INR",
  "Asia/Calcutta": "INR", // Old name for Kolkata
  "Asia/Mumbai": "INR",
  "Asia/Delhi": "INR",
  "Asia/Shanghai": "CNY",
  "Asia/Hong_Kong": "HKD",
  "Asia/Tokyo": "JPY",
  "Asia/Seoul": "KRW",
  "Asia/Singapore": "SGD",
  "Asia/Bangkok": "THB",
  "Asia/Jakarta": "IDR",
  "Asia/Manila": "PHP",
  "Asia/Dubai": "AED",
  "Asia/Riyadh": "SAR",
  "Asia/Karachi": "PKR",
  "Asia/Dhaka": "BDT",
  "Australia/Sydney": "AUD",
  "Australia/Melbourne": "AUD",
  "Pacific/Auckland": "NZD",
  "Africa/Johannesburg": "ZAR",
  "Africa/Cairo": "EGP",
  "Africa/Lagos": "NGN",
};

// Cache configuration
const CACHE_KEY = "user_location_data";
const CACHE_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * Location Detector Class
 */
class LocationDetector {
  constructor() {
    this.detectedLocation = null;
  }

  /**
   * Get cached location data
   */
  getCachedLocation() {
    if (typeof window === "undefined") return null;

    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (!cached) return null;

      const { location, timestamp } = JSON.parse(cached);
      const now = Date.now();

      // Check if cache is still valid
      if (now - timestamp < CACHE_DURATION) {
        return location;
      }

      // Cache expired
      localStorage.removeItem(CACHE_KEY);
      return null;
    } catch (error) {
      console.error("Error reading cached location:", error);
      return null;
    }
  }

  /**
   * Save location to cache
   */
  setCachedLocation(location) {
    if (typeof window === "undefined") return;

    try {
      const cacheData = {
        location,
        timestamp: Date.now(),
      };
      localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
    } catch (error) {
      console.error("Error caching location:", error);
    }
  }

  /**
   * Detect country from browser's Intl API
   * Priority: Timezone (most reliable) > Locale (can be misleading)
   */
  detectFromIntl() {
    try {
      if (typeof Intl !== "undefined" && Intl.DateTimeFormat) {
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const locale = navigator.language || navigator.userLanguage;

        console.log("[LocationDetector] Browser timezone:", timeZone);
        console.log("[LocationDetector] Browser locale:", locale);

        // METHOD 1: Try timezone first (most reliable for actual location)
        const currencyFromTimezone = TIMEZONE_TO_CURRENCY[timeZone];

        if (currencyFromTimezone) {
          // Extract country from timezone-to-country mapping
          let countryFromTimezone = null;

          // Map timezone to country code
          const timezoneToCountry = {
            // India (multiple timezone names)
            "Asia/Kolkata": "IN",
            "Asia/Calcutta": "IN", // Old name
            "Asia/Mumbai": "IN",
            "Asia/Delhi": "IN",

            // United States
            "America/New_York": "US",
            "America/Chicago": "US",
            "America/Los_Angeles": "US",
            "America/Denver": "US",
            "America/Phoenix": "US",
            "America/Anchorage": "US",
            "America/Honolulu": "US",

            // Canada
            "America/Toronto": "CA",
            "America/Vancouver": "CA",
            "America/Montreal": "CA",
            "America/Halifax": "CA",

            // Europe
            "Europe/London": "GB",
            "Europe/Paris": "FR",
            "Europe/Berlin": "DE",
            "Europe/Rome": "IT",
            "Europe/Madrid": "ES",
            "Europe/Amsterdam": "NL",
            "Europe/Brussels": "BE",
            "Europe/Vienna": "AT",
            "Europe/Zurich": "CH",
            "Europe/Stockholm": "SE",
            "Europe/Oslo": "NO",
            "Europe/Copenhagen": "DK",
            "Europe/Warsaw": "PL",
            "Europe/Prague": "CZ",
            "Europe/Budapest": "HU",
            "Europe/Istanbul": "TR",
            "Europe/Athens": "GR",
            "Europe/Dublin": "IE",
            "Europe/Lisbon": "PT",
            "Europe/Helsinki": "FI",

            // Asia
            "Asia/Tokyo": "JP",
            "Asia/Shanghai": "CN",
            "Asia/Beijing": "CN",
            "Asia/Hong_Kong": "HK",
            "Asia/Singapore": "SG",
            "Asia/Seoul": "KR",
            "Asia/Bangkok": "TH",
            "Asia/Jakarta": "ID",
            "Asia/Manila": "PH",
            "Asia/Dubai": "AE",
            "Asia/Riyadh": "SA",
            "Asia/Karachi": "PK",
            "Asia/Dhaka": "BD",
            "Asia/Taipei": "TW",
            "Asia/Kuala_Lumpur": "MY",
            "Asia/Ho_Chi_Minh": "VN",

            // Australia & Oceania
            "Australia/Sydney": "AU",
            "Australia/Melbourne": "AU",
            "Australia/Perth": "AU",
            "Australia/Brisbane": "AU",
            "Pacific/Auckland": "NZ",

            // South America
            "America/Sao_Paulo": "BR",
            "America/Buenos_Aires": "AR",
            "America/Santiago": "CL",
            "America/Bogota": "CO",
            "America/Lima": "PE",
            "America/Mexico_City": "MX",

            // Africa
            "Africa/Johannesburg": "ZA",
            "Africa/Cairo": "EG",
            "Africa/Lagos": "NG",
            "Africa/Nairobi": "KE",
          };

          countryFromTimezone = timezoneToCountry[timeZone];

          console.log("[LocationDetector] Detected from timezone:", {
            timezone: timeZone,
            country: countryFromTimezone,
            currency: currencyFromTimezone,
          });

          return {
            country: countryFromTimezone || null,
            currency: currencyFromTimezone,
            method: "intl_timezone",
            timezone: timeZone,
          };
        }

        // METHOD 2: Fallback to locale (less reliable, can be language preference)
        // Only use this if timezone detection failed
        const countryFromLocale = locale.split("-")[1];

        if (countryFromLocale && COUNTRY_TO_CURRENCY[countryFromLocale]) {
          console.log("[LocationDetector] Fallback to locale:", {
            locale,
            country: countryFromLocale,
            currency: COUNTRY_TO_CURRENCY[countryFromLocale],
          });

          return {
            country: countryFromLocale,
            currency: COUNTRY_TO_CURRENCY[countryFromLocale],
            method: "intl_locale_fallback",
            timezone: timeZone,
          };
        }
      }
    } catch (error) {
      console.error("Error detecting from Intl API:", error);
    }

    return null;
  }

  /**
   * Detect location from IP using free geolocation API
   * Using ipapi.co (free tier: 1000 requests/day)
   */
  async detectFromIP() {
    try {
      const response = await fetch("https://ipapi.co/json/", {
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("IP geolocation request failed");
      }

      const data = await response.json();

      if (data.country_code && COUNTRY_TO_CURRENCY[data.country_code]) {
        return {
          country: data.country_code,
          countryName: data.country_name,
          currency: COUNTRY_TO_CURRENCY[data.country_code],
          city: data.city,
          region: data.region,
          timezone: data.timezone,
          method: "ip_geolocation",
        };
      }
    } catch (error) {
      console.error("Error detecting from IP:", error);
    }

    return null;
  }

  /**
   * Detect user location and currency (with multiple fallback methods)
   */
  async detectLocation(forceRefresh = false) {
    // Check cache first (unless force refresh)
    if (!forceRefresh) {
      const cached = this.getCachedLocation();
      if (cached) {
        this.detectedLocation = cached;
        return cached;
      }
    }

    let location = null;

    // Method 1: Try browser Intl API (fastest, privacy-friendly)
    location = this.detectFromIntl();

    // Method 2: Try IP-based geolocation (more accurate but requires API call)
    if (!location || !location.country) {
      location = await this.detectFromIP();
    }

    // Method 3: Fallback to default (India as per project default)
    if (!location) {
      location = {
        country: "IN",
        currency: "INR",
        method: "fallback",
      };
    }

    // Cache the result
    this.setCachedLocation(location);
    this.detectedLocation = location;

    return location;
  }

  /**
   * Get user's preferred currency
   */
  async getUserCurrency() {
    const location = await this.detectLocation();
    return location.currency || "INR";
  }

  /**
   * Get user's country
   */
  async getUserCountry() {
    const location = await this.detectLocation();
    return location.country || "IN";
  }

  /**
   * Get full location info
   */
  async getLocationInfo() {
    return await this.detectLocation();
  }

  /**
   * Clear cached location (useful for testing or manual refresh)
   */
  clearCache() {
    if (typeof window !== "undefined") {
      localStorage.removeItem(CACHE_KEY);
    }
    this.detectedLocation = null;
  }

  /**
   * Get currency for a specific country code
   */
  getCurrencyForCountry(countryCode) {
    return COUNTRY_TO_CURRENCY[countryCode] || "USD";
  }

  /**
   * Check if a country is supported
   */
  isCountrySupported(countryCode) {
    return countryCode in COUNTRY_TO_CURRENCY;
  }
}

// Singleton instance
let detectorInstance = null;

/**
 * Get location detector instance
 */
export const getLocationDetector = () => {
  if (!detectorInstance) {
    detectorInstance = new LocationDetector();
  }
  return detectorInstance;
};

/**
 * Quick functions for common operations
 */
export const detectUserLocation = async (forceRefresh = false) => {
  const detector = getLocationDetector();
  return detector.detectLocation(forceRefresh);
};

export const getUserCurrency = async () => {
  const detector = getLocationDetector();
  return detector.getUserCurrency();
};

export const getUserCountry = async () => {
  const detector = getLocationDetector();
  return detector.getUserCountry();
};

export const getCurrencyForCountry = (countryCode) => {
  return COUNTRY_TO_CURRENCY[countryCode] || "USD";
};

export { COUNTRY_TO_CURRENCY, TIMEZONE_TO_CURRENCY };

export default getLocationDetector;
