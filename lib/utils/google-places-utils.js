/**
 * Utility functions for Google Places API integration
 */

/**
 * Extract country and state from formattedAddress string
 * Examples:
 * "Paschim Vihar, New Delhi, Delhi, 110087, India" -> { country: "India", state: "Delhi" }
 * "Bihar 847109, India" -> { country: "India", state: "Bihar" }
 * "New Orleans, LA 70123, USA" -> { country: "USA", state: "LA" }
 */
export function extractLocationFromAddress(formattedAddress) {
  if (!formattedAddress) {
    return { country: "", state: "", city: "" };
  }

  const parts = formattedAddress
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  // Initialize
  let country = "";
  let state = "";
  let city = "";

  // Helper: normalize country-like tokens
  const normalize = (s = "") => s.toString().trim();
  const last = parts[parts.length - 1] || "";
  const secondLast = parts[parts.length - 2] || "";

  // Known country names (simple set)
  const knownCountries = [
    "India",
    "USA",
    "United States",
    "United States of America",
    "UK",
    "United Kingdom",
    "Canada",
    "Australia",
  ];

  // If last part looks like a country, set it
  if (knownCountries.includes(last)) {
    country = last;
  }

  // If last part contains a country token (e.g., 'USA') inside, extract it
  if (!country) {
    const lc = last.toLowerCase();
    if (lc.includes("usa") || lc.includes("united states")) country = "USA";
    else if (lc.includes("india")) country = "India";
    else if (lc.includes("uk") || lc.includes("united kingdom")) country = "UK";
    else if (lc.includes("canada")) country = "Canada";
  }

  // City is usually the first part
  city = parts[0] || "";

  // Determine state when possible.
  // Cases to handle:
  // 1) "City, ST ZIP" -> parts.length === 2, second contains state code + zip
  // 2) "City, State, ZIP, Country" -> state often at parts[parts.length - 3] or parts[parts.length - 2]
  // 3) "City, State ZIP, Country" -> state and zip together in second-last

  const stateZipRegex =
    /([A-Za-z]{2,}?)\s+\d{5}(-\d{4})?$|\b([A-Z]{2})\b\s*\d{5}(-\d{4})?$/; // matches 'Nevada 89109' or 'NV 89109'

  if (parts.length === 2) {
    // e.g., 'Las Vegas, NV 89109' or 'Las Vegas, NV 89109 USA' (country may be absent)
    const second = parts[1];
    const m = second.match(stateZipRegex);
    if (m) {
      // try to extract state code (2-letter) or full name
      const twoLetter = second.match(/\b([A-Z]{2})\b/);
      if (twoLetter) state = twoLetter[1];
      else {
        // try to extract name before zip
        const nameBeforeZip = second.match(/^(.+?)\s+\d{5}/);
        if (nameBeforeZip) state = nameBeforeZip[1].trim();
      }
    } else if (/^\d{5}(-\d{4})?$/.test(second)) {
      // only zip present, no state
      state = "";
    }
    // special-case: if last part is a known country and first part contains state+zip (e.g. 'Bihar 847109, India')
    if (!state && country && parts[0]) {
      const first = parts[0];
      const m0 = first.match(stateZipRegex);
      if (m0) {
        const twoLetter0 = first.match(/\b([A-Z]{2})\b/);
        if (twoLetter0) state = twoLetter0[1];
        else {
          const nameBeforeZip0 = first.match(/^(.+?)\s+\d{5}/);
          if (nameBeforeZip0) {
            state = nameBeforeZip0[1].trim();
            city = ""; // no clear city in this format
          }
        }
      }
    }
  } else if (parts.length >= 3) {
    // look at the part before last (could be 'State ZIP' or just 'State')
    const candidate = parts[parts.length - (country ? 2 : 1)];
    // candidate may be like 'NV 89109' or 'Nevada 89109' or just 'Nevada'
    const m = candidate.match(stateZipRegex);
    if (m) {
      const twoLetter = candidate.match(/\b([A-Z]{2})\b/);
      if (twoLetter) state = twoLetter[1];
      else {
        const nameBeforeZip = candidate.match(/^(.+?)\s+\d{5}/);
        if (nameBeforeZip) state = nameBeforeZip[1].trim();
      }
    } else {
      // fallback: if candidate contains no digits, it may be the state name
      if (!/\d/.test(candidate) && candidate.length > 1) {
        state = candidate;
      }
    }
  }

  // If we still don't have a state but country is present, try scanning backwards to find a non-numeric part
  if (!state && parts.length >= 3) {
    for (let i = parts.length - (country ? 2 : 1); i >= 0; i--) {
      if (!/\d/.test(parts[i]) && parts[i].length > 1 && parts[i] !== city) {
        state = parts[i];
        break;
      }
    }
  }

  // If we determined country from last part that actually contained state+zip (e.g. 'NV 89109'), clear country
  if (country && /\d/.test(country)) {
    country = "";
  }

  // If state looks like a 2-letter US code and country is missing, assume USA
  if (!country && /^[A-Z]{2}$/.test((state || "").toString().trim())) {
    country = "USA";
  }

  return { country, state, city };
}

/**
 * Parse address components from Google Places API response
 */
export function parseAddressComponents(addressComponents) {
  const result = {
    streetNumber: "",
    route: "",
    locality: "",
    administrativeAreaLevel1: "",
    administrativeAreaLevel2: "",
    country: "",
    postalCode: "",
  };

  if (!addressComponents || !Array.isArray(addressComponents)) {
    return result;
  }

  addressComponents.forEach((component) => {
    const types = component.types || [];
    const longName = component.longText || "";
    const shortName = component.shortText || "";

    if (types.includes("street_number")) {
      result.streetNumber = longName;
    } else if (types.includes("route")) {
      result.route = longName;
    } else if (types.includes("locality")) {
      result.locality = longName;
    } else if (types.includes("administrative_area_level_1")) {
      result.administrativeAreaLevel1 = longName;
    } else if (types.includes("administrative_area_level_2")) {
      result.administrativeAreaLevel2 = longName;
    } else if (types.includes("country")) {
      result.country = longName;
    } else if (types.includes("postal_code")) {
      result.postalCode = longName;
    }
  });

  return result;
}

/**
 * Build address line from components or formatted address
 * Extracts the street address portion (everything before city)
 */
export function buildAddressLine(components, formattedAddress = "") {
  // First try to build from components
  const parts = [];

  if (components.streetNumber) {
    parts.push(components.streetNumber);
  }
  if (components.route) {
    parts.push(components.route);
  }

  // If we got a complete address from components, return it
  if (parts.length > 0) {
    return parts.join(" ");
  }

  // Otherwise, extract from formatted address
  // Split by comma and take the first part (street address)
  if (formattedAddress) {
    const addressParts = formattedAddress.split(",").map((p) => p.trim());
    return addressParts[0] || "";
  }

  return "";
}

/**
 * Extract full street address from formatted address
 * This gets everything before the city/state/zip
 */
export function extractStreetAddress(formattedAddress) {
  if (!formattedAddress) return "";

  const parts = formattedAddress.split(",").map((p) => p.trim());

  // For most addresses, the first 1-2 parts are the street address
  // Examples:
  // "123 Main St, City, State, ZIP" -> "123 Main St"
  // "Apt 4, 123 Main St, City, State" -> "Apt 4, 123 Main St"
  // "Gali Number 112, Satya Vihar, Sant Nagar, Burari, Delhi" -> "Gali Number 112, Satya Vihar, Sant Nagar, Burari"

  // Strategy: Take everything except the last 2-3 parts (which are usually city, state/zip, country)
  if (parts.length <= 2) {
    return parts[0] || "";
  }

  // For longer addresses, we need to identify where the street ends and city begins
  // Common pattern: street parts don't contain just numbers (zip codes) or known country names
  const knownCountries = [
    "India",
    "USA",
    "United States",
    "UK",
    "Canada",
    "Australia",
  ];
  const streetParts = [];

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];

    // Stop if we hit a known country
    if (knownCountries.includes(part)) break;

    // Stop if we hit what looks like a zip code at the end
    if (i === parts.length - 2 && /^\d{4,6}(-\d{4})?$/.test(part)) break;

    // Stop if this is the last part (likely state or country)
    if (i === parts.length - 1) break;

    // For India: stop at state/city level (parts after neighborhood/colony)
    // For US: stop before "State ZIP" pattern
    if (i === parts.length - 2) {
      // Check if next part looks like "State ZIP"
      const nextPart = parts[i + 1];
      if (/^[A-Z]{2}\s+\d{5}/.test(nextPart)) break;
    }

    streetParts.push(part);
  }

  return streetParts.join(", ") || parts[0] || "";
}

/**
 * Get city from address components or locality
 */
export function getCityFromComponents(components, extractedCity = "") {
  return (
    components.locality ||
    components.administrativeAreaLevel2 ||
    extractedCity ||
    ""
  );
}

/**
 * Get state from address components
 */
export function getStateFromComponents(components, extractedState = "") {
  return components.administrativeAreaLevel1 || extractedState || "";
}

/**
 * Debounce function for API calls
 */
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Validate postal code format
 */
export function isValidPostalCode(postalCode, country) {
  if (typeof postalCode !== "string") return false;
  const trimmed = postalCode.trim();

  // Patterns keyed by canonical country
  const patterns = {
    India: /^[1-9][0-9]{5}$/, // 6 digits, first digit not 0
    USA: /^\d{5}(-\d{4})?$/, // 5 or 5-4
    UK: /^[A-Z]{1,2}\d{1,2}[A-Z]?\s?\d[A-Z]{2}$/i,
    Canada: /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/i,
    Australia: /^\d{4}$/,
    Germany: /^\d{5}$/,
    France: /^\d{5}$/,
  };

  // Normalize common country strings to keys above
  let key = null;
  if (country && typeof country === "string") {
    const norm = country
      .toString()
      .trim()
      .toLowerCase()
      .replace(/[\.,]/g, "")
      .replace(/\s+/g, " ");
    if (
      [
        "us",
        "usa",
        "united states",
        "united states of america",
        "unitedstates",
        "unitedstatesofamerica",
      ].includes(norm)
    ) {
      key = "USA";
    } else if (["india", "in"].includes(norm)) {
      key = "India";
    } else if (
      [
        "uk",
        "gb",
        "gbr",
        "united kingdom",
        "great britain",
        "england",
      ].includes(norm)
    ) {
      key = "UK";
    } else if (["canada", "ca", "can"].includes(norm)) {
      key = "Canada";
    } else if (["australia", "au", "aus"].includes(norm)) {
      key = "Australia";
    } else if (["germany", "de", "deutschland"].includes(norm)) {
      key = "Germany";
    } else if (["france", "fr"].includes(norm)) {
      key = "France";
    }
  }

  const pattern = key ? patterns[key] : /^[\w\s-]{3,10}$/;
  return pattern.test(trimmed);
}
