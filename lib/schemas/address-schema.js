import { z } from "zod";

// Common validation messages
const VALIDATION_MESSAGES = {
  REQUIRED: "This field is required",
  ADDRESS_LINE_1: {
    REQUIRED: "Address line 1 is required",
    MAX_LENGTH: "Address line 1 must be less than 255 characters",
  },
  ADDRESS_LINE_2: {
    MAX_LENGTH: "Address line 2 must be less than 255 characters",
  },
  CITY: {
    REQUIRED: "City is required",
    MAX_LENGTH: "City must be less than 100 characters",
  },
  STATE: {
    REQUIRED: "State is required",
    MAX_LENGTH: "State must be less than 100 characters",
  },
  POSTAL_CODE: {
    REQUIRED: "Postal code is required",
    INVALID: "Please enter a valid postal code",
  },
  ADDRESS_LABEL: {
    MAX_LENGTH: "Address label must be less than 50 characters",
  },
};

// Postal code validation by country
const isValidPostalCode = (postalCode, country) => {
  if (typeof postalCode !== "string") return false;
  const trimmedCode = postalCode.trim();

  // Postal code patterns by canonical country key
  const patterns = {
    India: /^[1-9][0-9]{5}$/, // 6 digits, first digit cannot be 0
    USA: /^\d{5}(-\d{4})?$/, // 5 digits or 5+4 format
    UK: /^[A-Z]{1,2}\d{1,2}[A-Z]?\s?\d[A-Z]{2}$/i, // UK postcode format
    Canada: /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/i, // Canadian postal code
    Australia: /^\d{4}$/, // 4 digits
    Germany: /^\d{5}$/, // 5 digits
    France: /^\d{5}$/, // 5 digits
    // Add more countries as needed
  };

  // Normalize country input (accept many common variants)
  let countryKey = null;
  if (country && typeof country === "string") {
    const norm = country
      .toString()
      .trim()
      .toLowerCase()
      .replace(/[\.\,]/g, "")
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
      countryKey = "USA";
    } else if (["india", "in"].includes(norm)) {
      countryKey = "India";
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
      countryKey = "UK";
    } else if (["canada", "ca", "can"].includes(norm)) {
      countryKey = "Canada";
    } else if (["australia", "au", "aus"].includes(norm)) {
      countryKey = "Australia";
    } else if (["germany", "de", "deutschland"].includes(norm)) {
      countryKey = "Germany";
    } else if (["france", "fr"].includes(norm)) {
      countryKey = "France";
    }
  }

  // Choose a pattern: mapped country pattern or generic fallback
  const pattern = countryKey ? patterns[countryKey] : /^[\w\s-]{3,10}$/;
  return pattern.test(trimmedCode);
};

// Address form validation schema
export const addressFormSchema = z.object({
  addressLine1: z
    .string()
    .min(1, { message: VALIDATION_MESSAGES.ADDRESS_LINE_1.REQUIRED })
    .max(255, { message: VALIDATION_MESSAGES.ADDRESS_LINE_1.MAX_LENGTH })
    .trim(),

  addressLine2: z
    .string()
    .max(255, { message: VALIDATION_MESSAGES.ADDRESS_LINE_2.MAX_LENGTH })
    .optional()
    .or(z.literal("")),

  city: z
    .string()
    .min(1, { message: VALIDATION_MESSAGES.CITY.REQUIRED })
    .max(100, { message: VALIDATION_MESSAGES.CITY.MAX_LENGTH })
    .trim(),

  state: z
    .string()
    .min(1, { message: VALIDATION_MESSAGES.STATE.REQUIRED })
    .max(100, { message: VALIDATION_MESSAGES.STATE.MAX_LENGTH })
    .trim(),

  postalCode: z
    .string()
    .min(1, { message: VALIDATION_MESSAGES.POSTAL_CODE.REQUIRED })
    .min(3, { message: VALIDATION_MESSAGES.POSTAL_CODE.INVALID })
    .max(10, { message: VALIDATION_MESSAGES.POSTAL_CODE.INVALID }),

  country: z.string().default("India"),

  addressType: z
    .enum(["home", "work", "shipping", "billing", "business"])
    .default("home"),

  isDefault: z.boolean().default(false),

  addressLabel: z
    .string()
    .max(50, { message: VALIDATION_MESSAGES.ADDRESS_LABEL.MAX_LENGTH })
    .optional()
    .or(z.literal("")),
});

// Validation function
export const validateAddressForm = (data) => {
  try {
    const validatedData = addressFormSchema.parse(data);

    // Additional postal code validation based on country
    if (!isValidPostalCode(validatedData.postalCode, validatedData.country)) {
      return {
        success: false,
        data: null,
        errors: { postalCode: VALIDATION_MESSAGES.POSTAL_CODE.INVALID },
      };
    }

    return { success: true, data: validatedData, errors: null };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors = error.errors.reduce((acc, curr) => {
        const field = curr.path[0];
        acc[field] = curr.message;
        return acc;
      }, {});
      return { success: false, data: null, errors };
    }
    throw error;
  }
};

// Partial validation for individual fields
export const validateAddressField = (field, value, country) => {
  try {
    const fieldSchema = addressFormSchema.pick({ [field]: true });
    fieldSchema.parse({ [field]: value });

    // Additional postal code validation for the specific field
    if (field === "postalCode" && !isValidPostalCode(value, country)) {
      return {
        isValid: false,
        error: VALIDATION_MESSAGES.POSTAL_CODE.INVALID,
      };
    }

    return { isValid: true, error: null };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        isValid: false,
        error: error.errors[0]?.message || "Invalid value",
      };
    }
    return { isValid: false, error: "Validation failed" };
  }
};
