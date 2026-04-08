/**
 * Shipping Zone Utilities
 * Helper functions for shipping zone management and validation
 */

// Load shipping templates only when running in Node (server). Avoid
// importing `fs`/`path` at module top-level because bundlers include
// shims that can cause runtime errors in the browser.
let SHIPPING_TEMPLATES = null;
if (
  typeof window === "undefined" &&
  typeof process !== "undefined" &&
  process.versions &&
  process.versions.node
) {
  try {
    const fs = require("fs");
    const path = require("path");
    const templatesPath = path.resolve(
      process.cwd(),
      "data",
      "shipping-templates.json"
    );
    if (fs.existsSync(templatesPath)) {
      const raw = fs.readFileSync(templatesPath, "utf8");
      const parsed = JSON.parse(raw);
      SHIPPING_TEMPLATES = parsed.shipping_templates_by_country || {};
    }
  } catch (err) {
    // don't throw — we'll fall back to the built-in country list
    // log only on server where console is expected to be available
    // and the error is useful for debugging.
    // eslint-disable-next-line no-console
    console.error(
      "Could not load shipping templates for validation:",
      err && err.message
    );
  }
}

const MASTER_COUNTRIES_FROM_TEMPLATES = SHIPPING_TEMPLATES
  ? Object.keys(SHIPPING_TEMPLATES).map((code) => ({
      code,
      name: SHIPPING_TEMPLATES[code].country_name || code,
    }))
  : null;

/**
 * Country data organized by zone types
 * Note: domestic zones use the shop's country dynamically
 */
const COUNTRIES_DATA = {
  international: [
    { code: "US", name: "United States" },
    { code: "GB", name: "United Kingdom" },
    { code: "CA", name: "Canada" },
    { code: "AU", name: "Australia" },
    { code: "DE", name: "Germany" },
    { code: "FR", name: "France" },
    { code: "JP", name: "Japan" },
    { code: "SG", name: "Singapore" },
    { code: "AE", name: "UAE" },
    { code: "NL", name: "Netherlands" },
    { code: "IT", name: "Italy" },
    { code: "ES", name: "Spain" },
    { code: "CH", name: "Switzerland" },
    { code: "SE", name: "Sweden" },
    { code: "NO", name: "Norway" },
    { code: "IN", name: "India" },
    { code: "BR", name: "Brazil" },
  ],
};

/**
 * Country code to name mapping for all supported countries
 */
const COUNTRY_NAMES = {
  IN: "India",
  US: "United States",
  GB: "United Kingdom",
  UK: "United Kingdom", // Alias
  CA: "Canada",
  AU: "Australia",
  DE: "Germany",
  FR: "France",
  JP: "Japan",
  SG: "Singapore",
  AE: "UAE",
  NL: "Netherlands",
  IT: "Italy",
  ES: "Spain",
  CH: "Switzerland",
  SE: "Sweden",
  NO: "Norway",
  BR: "Brazil",
};

/**
 * Get country name from country code
 * @param {string} countryCode - ISO country code
 * @returns {string} Country name or the code if not found
 */
export const getCountryName = (countryCode) => {
  if (!countryCode) return "Unknown";
  return COUNTRY_NAMES[countryCode.toUpperCase()] || countryCode;
};

/**
 * Get countries available for a specific zone type
 * @param {string} zoneType - Zone type (domestic, international)
 * @param {string} shopCountry - Shop's country code for domestic zones
 * @returns {Array} Array of country objects
 */
export const getCountriesByZoneType = (zoneType, shopCountry = null) => {
  // For domestic zones, return the shop's country
  if (zoneType === "domestic") {
    if (shopCountry) {
      const countryName = getCountryName(shopCountry);
      return [{ code: shopCountry.toUpperCase(), name: countryName }];
    }
    // Fallback to India if no shop country provided
    return [{ code: "IN", name: "India" }];
  }

  // For international, return all countries except shop's country
  if (zoneType === "international") {
    const allCountries = COUNTRIES_DATA.international || [];
    if (shopCountry) {
      // Exclude the shop's domestic country from international options
      return allCountries.filter(
        (c) => c.code.toUpperCase() !== shopCountry.toUpperCase()
      );
    }
    return allCountries;
  }

  return [];
};

/**
 * Get all available countries
 * @returns {Array} Array of all country objects
 */
export const getAllCountries = () => {
  // Prefer the list derived from shipping templates when available —
  // that keeps validation consistent with configured templates.
  if (
    MASTER_COUNTRIES_FROM_TEMPLATES &&
    MASTER_COUNTRIES_FROM_TEMPLATES.length > 0
  ) {
    return [...MASTER_COUNTRIES_FROM_TEMPLATES].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }

  // Return all countries from the COUNTRY_NAMES mapping
  const allCountries = Object.entries(COUNTRY_NAMES)
    .filter(([code]) => code.length === 2) // Exclude aliases like "UK"
    .map(([code, name]) => ({ code, name }));

  return allCountries.sort((a, b) => a.name.localeCompare(b.name));
};

/**
 * Validate shipping zone data
 * @param {Object} zoneData - Zone data to validate
 * @returns {Object} Validation result with isValid and errors
 */
export const validateShippingZone = (zoneData) => {
  const errors = [];

  // Zone type is optional for shop-level configuration. Accept common
  // types plus a `shop` type used by the simplified manager.
  if (
    zoneData.zone &&
    !["domestic", "international", "shop"].includes(zoneData.zone)
  ) {
    errors.push("Invalid zone type");
  }

  if (!Array.isArray(zoneData.countries) || zoneData.countries.length === 0) {
    errors.push("At least one country must be selected");
  }

  if (zoneData.zone_name && zoneData.zone_name.length > 100) {
    errors.push("Zone name must be 100 characters or less");
  }

  if (zoneData.description && zoneData.description.length > 500) {
    errors.push("Description must be 500 characters or less");
  }

  // Validate country codes exist in the project's shipping templates (preferred)
  // or in the known COUNTRIES_DATA fallback.
  if (zoneData.countries) {
    const masterCountries = getAllCountries();
    const masterCodes = masterCountries.map((c) => c.code);
    const invalidCountries = zoneData.countries.filter(
      (code) => !masterCodes.includes(code)
    );
    if (invalidCountries.length > 0) {
      errors.push(`Invalid country codes: ${invalidCountries.join(", ")}`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validate shipping rate data
 * @param {Object} rateData - Rate data to validate
 * @returns {Object} Validation result with isValid and errors
 */
export const validateShippingRate = (rateData) => {
  const errors = [];

  if (rateData.fee === undefined || rateData.fee === null || rateData.fee < 0) {
    errors.push("Shipping fee must be 0 or greater");
  }

  if (
    rateData.min_order === undefined ||
    rateData.min_order === null ||
    rateData.min_order < 0
  ) {
    errors.push("Minimum order must be 0 or greater");
  }

  if (rateData.max_order !== null && rateData.max_order !== undefined) {
    if (rateData.max_order < 0) {
      errors.push("Maximum order must be greater than 0");
    }

    if (rateData.min_order && rateData.max_order <= rateData.min_order) {
      errors.push("Maximum order must be greater than minimum order");
    }
  }

  if (
    rateData.max_weight !== null &&
    rateData.max_weight !== undefined &&
    rateData.max_weight <= 0
  ) {
    errors.push("Maximum weight must be greater than 0");
  }

  if (
    rateData.estimated_days !== null &&
    rateData.estimated_days !== undefined &&
    rateData.estimated_days < 1
  ) {
    errors.push("Estimated days must be at least 1");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validate complete shipping zones array
 * @param {Array} zones - Array of shipping zones
 * @returns {Object} Validation result with isValid and errors
 */
export const validateShippingZones = (zones) => {
  const errors = [];

  if (!Array.isArray(zones)) {
    errors.push("Shipping zones must be an array");
    return { isValid: false, errors };
  }

  if (zones.length === 0) {
    errors.push("At least one shipping zone is required");
    return { isValid: false, errors };
  }

  // Check for duplicate countries across zones
  const allCountries = [];
  zones.forEach((zone, zoneIndex) => {
    if (zone.countries) {
      zone.countries.forEach((country) => {
        if (allCountries.includes(country)) {
          errors.push(`Country ${country} is assigned to multiple zones`);
        } else {
          allCountries.push(country);
        }
      });
    }

    // Validate each zone
    const zoneValidation = validateShippingZone(zone);
    if (!zoneValidation.isValid) {
      errors.push(`Zone ${zoneIndex + 1}: ${zoneValidation.errors.join(", ")}`);
    }

    // Validate rates in each zone
    if (zone.rates && Array.isArray(zone.rates)) {
      zone.rates.forEach((rate, rateIndex) => {
        const rateValidation = validateShippingRate(rate);
        if (!rateValidation.isValid) {
          errors.push(
            `Zone ${zoneIndex + 1}, Rate ${
              rateIndex + 1
            }: ${rateValidation.errors.join(", ")}`
          );
        }
      });

      // Check for overlapping rate ranges within the same zone
      const sortedRates = [...zone.rates].sort(
        (a, b) => a.min_order - b.min_order
      );
      for (let i = 0; i < sortedRates.length - 1; i++) {
        const currentRate = sortedRates[i];
        const nextRate = sortedRates[i + 1];

        if (
          currentRate.max_order &&
          nextRate.min_order < currentRate.max_order
        ) {
          errors.push(
            `Zone ${zoneIndex + 1}: Overlapping rate ranges detected`
          );
          break;
        }
      }
    }
  });

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Format shipping rate for display
 * @param {Object} rate - Shipping rate object
 * @returns {Object} Formatted rate
 */
export const formatShippingRate = (rate) => {
  if (!rate) return null;

  let orderRange = `$${rate.min_order}+`;
  if (rate.max_order) {
    orderRange = `$${rate.min_order} - $${rate.max_order}`;
  }

  return {
    ...rate,
    fee_display: `$${rate.fee}`,
    order_range_display: orderRange,
    weight_display: rate.max_weight
      ? `Up to ${rate.max_weight}kg`
      : "No weight limit",
    delivery_display: rate.estimated_days
      ? `${rate.estimated_days} days`
      : "No estimate",
  };
};

/**
 * Format shipping zone for display
 * @param {Object} zone - Shipping zone object
 * @returns {Object} Formatted zone
 */
export const formatShippingZone = (zone) => {
  if (!zone) return null;

  const countryNames =
    zone.countries?.map((code) => {
      const allCountries = getAllCountries();
      const country = allCountries.find((c) => c.code === code);
      return country ? country.name : code;
    }) || [];

  return {
    ...zone,
    display_name:
      zone.zone_name ||
      `${zone.zone.charAt(0).toUpperCase() + zone.zone.slice(1)} Zone`,
    countries_display: countryNames.join(", "),
    rates_count: zone.rates?.length || 0,
    has_rates: zone.rates && zone.rates.length > 0,
  };
};

/**
 * Get shipping rate for specific order value and zone
 * @param {Object} zone - Shipping zone
 * @param {number} orderValue - Order value
 * @param {number} weight - Package weight (optional)
 * @returns {Object|null} Applicable shipping rate or null
 */
export const getApplicableRate = (zone, orderValue, weight = null) => {
  if (!zone.rates || zone.rates.length === 0) return null;

  const applicableRates = zone.rates.filter((rate) => {
    // Check order value range
    if (orderValue < rate.min_order) return false;
    if (rate.max_order && orderValue > rate.max_order) return false;

    // Check weight limit
    if (weight && rate.max_weight && weight > rate.max_weight) return false;

    return true;
  });

  if (applicableRates.length === 0) return null;

  // Return the rate with the highest min_order (most specific)
  return applicableRates.reduce((best, current) =>
    current.min_order > best.min_order ? current : best
  );
};

/**
 * Calculate shipping cost for order
 * @param {Array} zones - Available shipping zones
 * @param {string} countryCode - Destination country
 * @param {number} orderValue - Order value
 * @param {number} weight - Package weight (optional)
 * @returns {Object} Shipping calculation result
 */
export const calculateShipping = (
  zones,
  countryCode,
  orderValue,
  weight = null
) => {
  const applicableZone = zones.find(
    (zone) => zone.countries && zone.countries.includes(countryCode)
  );

  if (!applicableZone) {
    return {
      success: false,
      error: "Shipping not available to this country",
      zone: null,
      rate: null,
      cost: null,
    };
  }

  const applicableRate = getApplicableRate(applicableZone, orderValue, weight);

  if (!applicableRate) {
    return {
      success: false,
      error: "No shipping rate available for this order",
      zone: applicableZone,
      rate: null,
      cost: null,
    };
  }

  return {
    success: true,
    error: null,
    zone: applicableZone,
    rate: applicableRate,
    cost: applicableRate.fee,
    estimated_days: applicableRate.estimated_days,
  };
};

/**
 * Generate default shipping zones based on common patterns
 * @returns {Array} Array of default shipping zones
 */
export const getDefaultShippingZones = () => {
  return [
    {
      zone: "domestic",
      zone_name: "Domestic Shipping",
      description: "Shipping within India",
      countries: ["IN"],
      rates: [
        { fee: 50, min_order: 0, max_order: 500 },
        { fee: 30, min_order: 500, max_order: 1000 },
        { fee: 0, min_order: 1000 },
      ],
    },
    {
      zone: "international",
      zone_name: "International Shipping",
      description: "Shipping to international destinations",
      countries: ["US", "GB", "CA", "AU"],
      rates: [{ fee: 500, min_order: 0 }],
    },
  ];
};

/**
 * Convert shipping zones to JSON format for database storage
 * @param {Array} zones - Shipping zones array
 * @returns {string} JSON string
 */
export const serializeShippingZones = (zones) => {
  try {
    return JSON.stringify(zones);
  } catch (error) {
    console.error("Error serializing shipping zones:", error);
    return "[]";
  }
};

/**
 * Parse shipping zones from JSON format
 * @param {string} zonesJson - JSON string of shipping zones
 * @returns {Array} Parsed shipping zones array
 */
export const deserializeShippingZones = (zonesJson) => {
  try {
    if (!zonesJson) return [];
    const parsed = JSON.parse(zonesJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Error parsing shipping zones:", error);
    return [];
  }
};
