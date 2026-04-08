/**
 * Phone utilities using E.164 rules.
 * We avoid external heavy libs to keep bundle small.
 */

/**
 * Check if a phone number is valid E.164 (+ and up to 15 digits, minimum 7 digits).
 * This ensures validity with country code.
 */
export const isValidPhoneE164 = (phone) => {
  if (!phone || typeof phone !== "string") return false;
  const trimmed = phone.trim();
  return /^\+[1-9]\d{6,14}$/.test(trimmed);
};

/**
 * Format arbitrary input to E.164 by stripping non-digits and prefixing +.
 * Returns empty string if nothing to format.
 */
export const formatToE164 = (input) => {
  if (!input) return "";
  const digits = String(input).replace(/[^\d]/g, "");
  if (!digits) return "";
  return `+${digits}`;
};

/**
 * Mask for display – keeps E.164 if already valid, otherwise returns original.
 */
export const formatPhoneForDisplayIntl = (phone) => {
  if (!phone) return "";
  const trimmed = phone.trim();
  if (isValidPhoneE164(trimmed)) return trimmed;
  return trimmed;
};

/**
 * Country code to country name mapping for react-phone-input-2
 */
const COUNTRY_CODES = {
  1: "us", // USA
  7: "ru", // Russia
  20: "eg", // Egypt
  27: "za", // South Africa
  30: "gr", // Greece
  31: "nl", // Netherlands
  32: "be", // Belgium
  33: "fr", // France
  34: "es", // Spain
  36: "hu", // Hungary
  39: "it", // Italy
  40: "ro", // Romania
  41: "ch", // Switzerland
  43: "at", // Austria
  44: "gb", // UK
  45: "dk", // Denmark
  46: "se", // Sweden
  47: "no", // Norway
  48: "pl", // Poland
  49: "de", // Germany
  51: "pe", // Peru
  52: "mx", // Mexico
  55: "br", // Brazil
  56: "cl", // Chile
  57: "co", // Colombia
  58: "ve", // Venezuela
  60: "my", // Malaysia
  61: "au", // Australia
  62: "id", // Indonesia
  63: "ph", // Philippines
  64: "nz", // New Zealand
  65: "sg", // Singapore
  66: "th", // Thailand
  81: "jp", // Japan
  82: "kr", // South Korea
  84: "vn", // Vietnam
  86: "cn", // China
  90: "tr", // Turkey
  91: "in", // India
  92: "pk", // Pakistan
  93: "af", // Afghanistan
  94: "lk", // Sri Lanka
  98: "ir", // Iran
  212: "ma", // Morocco
  213: "dz", // Algeria
  216: "tn", // Tunisia
  234: "ng", // Nigeria
  254: "ke", // Kenya
  255: "tz", // Tanzania
  380: "ua", // Ukraine
  385: "hr", // Croatia
  386: "si", // Slovenia
  387: "ba", // Bosnia
  420: "cz", // Czech Republic
  421: "sk", // Slovakia
  423: "li", // Liechtenstein
  500: "fk", // Falkland Islands
  501: "bz", // Belize
  502: "gt", // Guatemala
  503: "sv", // El Salvador
  504: "hn", // Honduras
  505: "ni", // Nicaragua
  506: "cr", // Costa Rica
  507: "pa", // Panama
  508: "pm", // Saint Pierre
  509: "ht", // Haiti
  590: "gp", // Guadeloupe
  591: "bo", // Bolivia
  592: "gy", // Guyana
  593: "ec", // Ecuador
  594: "gf", // French Guiana
  595: "py", // Paraguay
  596: "mq", // Martinique
  597: "sr", // Suriname
  598: "uy", // Uruguay
  599: "cw", // Curacao
};

/**
 * Extract country code from a phone number string
 * Handles formats like: 919560794164, +919560794164, 91-9560794164
 * Returns: { countryCode: string (e.g., "in"), countryCallingCode: number (e.g., 91), nationalNumber: string }
 */
export const extractCountryCode = (phoneInput) => {
  if (!phoneInput)
    return { countryCode: "in", countryCallingCode: 91, nationalNumber: "" };

  const digits = String(phoneInput).replace(/\D/g, "");
  if (!digits)
    return { countryCode: "in", countryCallingCode: 91, nationalNumber: "" };

  // Try common calling codes (sorted by length, longest first)
  const callingCodes = [
    212, 213, 216, 234, 254, 255, 380, 385, 386, 387, 420, 421, 423, 500, 501,
    502, 503, 504, 505, 506, 507, 508, 509, 590, 591, 592, 593, 594, 595, 596,
    597, 598, 599, 1, 7, 20, 27, 30, 31, 32, 33, 34, 36, 39, 40, 41, 43, 44, 45,
    46, 47, 48, 49, 51, 52, 55, 56, 57, 58, 60, 61, 62, 63, 64, 65, 66, 81, 82,
    84, 86, 90, 91, 92, 93, 94, 98,
  ].sort((a, b) => b - a);

  for (const callingCode of callingCodes) {
    const callingCodeStr = String(callingCode);
    if (digits.startsWith(callingCodeStr)) {
      const countryCode = COUNTRY_CODES[callingCode] || "in";
      const nationalNumber = digits.substring(callingCodeStr.length);
      return { countryCode, countryCallingCode: callingCode, nationalNumber };
    }
  }

  // Default to India if can't detect
  return { countryCode: "in", countryCallingCode: 91, nationalNumber: digits };
};

/**
 * Format phone number with auto-detected country code for PhoneInput component
 * Input: "919560794164" or "+919560794164"
 * Output: { formattedPhone: "+919560794164", countryCode: "in" }
 */
export const formatPhoneWithCountry = (phoneInput) => {
  if (!phoneInput) return { formattedPhone: "", countryCode: "in" };

  const extracted = extractCountryCode(phoneInput);
  const formattedPhone = `+${extracted.countryCallingCode}${extracted.nationalNumber}`;

  return {
    formattedPhone,
    countryCode: extracted.countryCode,
  };
};
