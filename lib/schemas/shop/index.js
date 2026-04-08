import { z } from "zod";
import {
  SUPPORTED_CURRENCIES,
  SHOP_CREATION_STEPS,
} from "@/lib/utils/shop-utils";

// Phone validation regex (E.164 format)
const PHONE_E164_REGEX = /^\+[1-9]\d{6,14}$/;

// Email validation regex
const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

// URL validation regex - improved to handle common URL formats
const URL_REGEX = /^https?:\/\/[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+([\/?].*)?$/i;

// Valid social media platforms
const VALID_SOCIAL_PLATFORMS = [
  "facebook",
  "instagram",
  "twitter",
  "linkedin",
  "youtube",
  "pinterest",
  "tiktok",
  "whatsapp",
];

// ============= SCHEMA DEFINITIONS =============

const phoneSchema = z
  .string()
  .refine(
    (val) => !val || val === "" || PHONE_E164_REGEX.test(val),
    "Please enter a valid phone number with country code (e.g., +914155552671)",
  )
  .optional()
  .default("");

const emailSchema = z
  .string()
  .refine(
    (val) => !val || val === "" || EMAIL_REGEX.test(val.toLowerCase()),
    "Please enter a valid email address",
  )
  .optional()
  .default("");

const urlSchema = z
  .string()
  .transform((val) => (typeof val === "string" ? val.trim() : ""))
  .refine(
    (val) => !val || val === "" || URL_REGEX.test(val),
    "Please enter a valid URL (e.g., https://example.com)",
  )
  .optional()
  .default("");

const socialLinksSchema = z
  .record(
    z.enum(VALID_SOCIAL_PLATFORMS),
    z
      .string()
      .transform((val) => (typeof val === "string" ? val.trim() : ""))
      .refine(
        (val) => !val || val === "" || URL_REGEX.test(val),
        "Please enter a valid URL (e.g., https://facebook.com/yourpage)",
      ),
  )
  .optional()
  .default({});

// ============= MAIN SHOP CREATION SCHEMA =============

export const shopCreationSchema = z
  .object({
    shop_name: z
      .string()
      .min(2, "Shop name must be at least 2 characters long")
      .max(200, "Shop name must be less than 200 characters")
      .refine((val) => val.trim().length > 0, "Shop name is required"),

    shop_description: z
      .string()
      .max(1000, "Description must be less than 1000 characters")
      .optional()
      .default(""),

    shop_phone_number: phoneSchema,

    shop_email: emailSchema,

    website_url: urlSchema,

    shop_categories: z
      .array(z.string().min(1, "Category name is required"))
      .max(5, "You can select up to 5 categories")
      .optional()
      .default([]),

    shop_currency: z
      .string()
      .refine(
        (val) => SUPPORTED_CURRENCIES.some((c) => c.code === val),
        "Please select a valid currency",
      )
      .default("INR"),

    social_links: socialLinksSchema,

    shop_hours: z.any().optional().default({}),

    shop_metadata: z.any().optional().default({}),

    shop_address_id: z.string().uuid().nullable().optional(),
  })
  .refine((data) => data.shop_email || data.shop_phone_number, {
    message: "Please provide either an email address or phone number",
    path: ["shop_contact"],
  });

// ============= STEP VALIDATION SCHEMAS =============

export const createStepValidationSchemas = () => {
  const stepSchemas = {};

  SHOP_CREATION_STEPS.forEach((step) => {
    const fields = {};

    step.fields.forEach((field) => {
      switch (field) {
        case "shop_name":
          fields[field] = z
            .string()
            .min(2, "Shop name must be at least 2 characters long")
            .max(200, "Shop name must be less than 200 characters")
            .refine((val) => val.trim().length > 0, "Shop name is required");
          break;

        case "shop_description":
          fields[field] = z
            .string()
            .max(1000, "Description must be less than 1000 characters")
            .optional()
            .default("");
          break;

        case "shop_email":
          fields[field] = emailSchema;
          break;

        case "shop_phone_number":
          fields[field] = phoneSchema;
          break;

        case "website_url":
          fields[field] = urlSchema;
          break;

        case "shop_categories":
          fields[field] = z
            .array(z.string())
            .max(5, "You can select up to 5 categories")
            .optional()
            .default([]);
          break;

        case "shop_currency":
          fields[field] = z
            .string()
            .refine(
              (val) => SUPPORTED_CURRENCIES.some((c) => c.code === val),
              "Please select a valid currency",
            )
            .default("INR");
          break;

        case "social_links":
          fields[field] = socialLinksSchema;
          break;

        default:
          break;
      }
    });

    stepSchemas[step.id] = z.object(fields);
  });

  return stepSchemas;
};

// ============= VALIDATION HELPERS =============

// Field-specific validation with clear error messages
const fieldValidators = {
  shop_name: (value) => {
    if (!value || (typeof value === "string" && !value.trim())) {
      return { isValid: false, error: "Shop name is required" };
    }
    const trimmed = value.trim();
    if (trimmed.length < 2) {
      return {
        isValid: false,
        error: "Shop name must be at least 2 characters",
      };
    }
    if (trimmed.length > 200) {
      return {
        isValid: false,
        error: "Shop name must be less than 200 characters",
      };
    }
    return { isValid: true, error: null };
  },

  shop_description: (value) => {
    if (!value || value === "") return { isValid: true, error: null };
    if (typeof value !== "string") {
      return { isValid: false, error: "Description must be text" };
    }
    if (value.length > 1000) {
      return {
        isValid: false,
        error: "Description must be less than 1000 characters",
      };
    }
    return { isValid: true, error: null };
  },

  shop_email: (value) => {
    if (!value || value === "") return { isValid: true, error: null };
    const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    if (!EMAIL_REGEX.test(value.toLowerCase().trim())) {
      return {
        isValid: false,
        error: "Please enter a valid email address (e.g., name@example.com)",
      };
    }
    return { isValid: true, error: null };
  },

  shop_phone_number: (value) => {
    if (!value || value === "") return { isValid: true, error: null };
    const PHONE_E164_REGEX = /^\+[1-9]\d{6,14}$/;
    if (!PHONE_E164_REGEX.test(value.trim())) {
      return {
        isValid: false,
        error:
          "Please enter a valid phone number with country code (e.g., +91 98765 43210)",
      };
    }
    return { isValid: true, error: null };
  },

  website_url: (value) => {
    if (!value || value === "") return { isValid: true, error: null };
    const URL_REGEX = /^https?:\/\/[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+([\/?].*)?$/i;
    if (!URL_REGEX.test(value.trim())) {
      return {
        isValid: false,
        error: "Please enter a valid URL starting with http:// or https://",
      };
    }
    return { isValid: true, error: null };
  },

  shop_currency: (value) => {
    if (!value || value === "") return { isValid: true, error: null };
    if (!SUPPORTED_CURRENCIES.some((c) => c.code === value)) {
      return { isValid: false, error: "Please select a valid currency" };
    }
    return { isValid: true, error: null };
  },

  shop_categories: (value) => {
    if (!value || !Array.isArray(value) || value.length === 0) {
      return { isValid: true, error: null };
    }
    if (value.length > 5) {
      return { isValid: false, error: "You can select up to 5 categories" };
    }
    return { isValid: true, error: null };
  },
};

/**
 * Validate a single field
 * @param {string} field - Field name
 * @param {any} value - Field value
 * @returns {Object} { isValid, error }
 */
export const validateShopField = (field, value) => {
  // Use direct validator if available
  const validator = fieldValidators[field];
  if (validator) {
    return validator(value);
  }

  // Fallback for fields without specific validator
  return { isValid: true, error: null };
};

/**
 * Validate current step - checks both validation and completion
 * @param {Object} stepData - Step data object
 * @param {string} stepId - Step ID
 * @returns {Object} { isValid, errors, isComplete }
 */
export const validateShopStep = (stepData, stepId) => {
  const errors = {};
  let isComplete = false;

  switch (stepId) {
    case "basicInfo":
      // shop_name is required
      const nameValidation = validateShopField("shop_name", stepData.shop_name);
      if (!nameValidation.isValid) {
        errors.shop_name = nameValidation.error;
      }
      // shop_description is optional but validate if present
      const descValidation = validateShopField(
        "shop_description",
        stepData.shop_description,
      );
      if (!descValidation.isValid) {
        errors.shop_description = descValidation.error;
      }
      // Step is complete only if shop_name is filled and valid
      isComplete = !!(
        stepData.shop_name &&
        stepData.shop_name.trim().length >= 2 &&
        Object.keys(errors).length === 0
      );
      break;

    case "contact":
      // At least one contact method required
      const hasEmail = stepData.shop_email && stepData.shop_email.trim();
      const hasPhone =
        stepData.shop_phone_number && stepData.shop_phone_number.trim();

      if (!hasEmail && !hasPhone) {
        errors.shop_contact =
          "Please provide either an email address or phone number";
      }

      // Validate email if provided
      if (hasEmail) {
        const emailValidation = validateShopField(
          "shop_email",
          stepData.shop_email,
        );
        if (!emailValidation.isValid) {
          errors.shop_email = emailValidation.error;
        }
      }

      // Validate phone if provided
      if (hasPhone) {
        const phoneValidation = validateShopField(
          "shop_phone_number",
          stepData.shop_phone_number,
        );
        if (!phoneValidation.isValid) {
          errors.shop_phone_number = phoneValidation.error;
        }
      }

      // Validate website if provided
      if (stepData.website_url && stepData.website_url.trim()) {
        const urlValidation = validateShopField(
          "website_url",
          stepData.website_url,
        );
        if (!urlValidation.isValid) {
          errors.website_url = urlValidation.error;
        }
      }

      // Step is complete if at least one valid contact method exists
      isComplete = (hasEmail || hasPhone) && Object.keys(errors).length === 0;
      break;

    case "categories":
      // Categories are optional - only complete if user has selected at least one
      const catValidation = validateShopField(
        "shop_categories",
        stepData.shop_categories,
      );
      if (!catValidation.isValid) {
        errors.shop_categories = catValidation.error;
      }
      // Only mark as complete if user has actually selected categories
      const hasCategories = stepData.shop_categories && stepData.shop_categories.length > 0;
      isComplete = hasCategories && Object.keys(errors).length === 0;
      break;

    case "currency":
      // Currency has a default - only mark complete if user explicitly selected one
      const currValidation = validateShopField(
        "shop_currency",
        stepData.shop_currency,
      );
      if (!currValidation.isValid) {
        errors.shop_currency = currValidation.error;
      }
      // Mark complete only if a currency is actually set
      isComplete = !!stepData.shop_currency && Object.keys(errors).length === 0;
      break;

    case "socialMedia":
      // Social media is optional - only complete if user has added at least one link
      if (stepData.social_links && typeof stepData.social_links === "object") {
        Object.entries(stepData.social_links).forEach(([platform, url]) => {
          if (url && url.trim()) {
            const urlValidation = validateShopField("website_url", url);
            if (!urlValidation.isValid) {
              errors[`social_${platform}`] =
                `${platform}: ${urlValidation.error}`;
            }
          }
        });
      }
      // Only mark complete if user has added at least one valid social link
      const hasSocialLinks = stepData.social_links &&
        Object.values(stepData.social_links).some(url => url && url.trim());
      isComplete = hasSocialLinks && Object.keys(errors).length === 0;
      break;

    default:
      return {
        isValid: false,
        errors: { step: "Invalid step" },
        isComplete: false,
      };
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    isComplete,
  };
};

/**
 * Validate complete shop form using direct validators for consistent error messages
 * @param {Object} shopData - Complete shop data
 * @returns {Object} { isValid, data, errors }
 */
export const validateCompleteShop = (shopData) => {
  const errors = {};

  // Validate shop_name (required)
  const nameValidation = validateShopField("shop_name", shopData.shop_name);
  if (!nameValidation.isValid) {
    errors.shop_name = nameValidation.error;
  }

  // Validate shop_description (optional)
  const descValidation = validateShopField(
    "shop_description",
    shopData.shop_description,
  );
  if (!descValidation.isValid) {
    errors.shop_description = descValidation.error;
  }

  // Validate contact - at least one required
  const hasEmail = shopData.shop_email && shopData.shop_email.trim();
  const hasPhone =
    shopData.shop_phone_number && shopData.shop_phone_number.trim();

  if (!hasEmail && !hasPhone) {
    errors.shop_contact =
      "Please provide either an email address or phone number";
  }

  // Validate email if provided
  if (hasEmail) {
    const emailValidation = validateShopField(
      "shop_email",
      shopData.shop_email,
    );
    if (!emailValidation.isValid) {
      errors.shop_email = emailValidation.error;
    }
  }

  // Validate phone if provided
  if (hasPhone) {
    const phoneValidation = validateShopField(
      "shop_phone_number",
      shopData.shop_phone_number,
    );
    if (!phoneValidation.isValid) {
      errors.shop_phone_number = phoneValidation.error;
    }
  }

  // Validate website if provided
  if (shopData.website_url && shopData.website_url.trim()) {
    const urlValidation = validateShopField(
      "website_url",
      shopData.website_url,
    );
    if (!urlValidation.isValid) {
      errors.website_url = urlValidation.error;
    }
  }

  // Validate categories
  const catValidation = validateShopField(
    "shop_categories",
    shopData.shop_categories,
  );
  if (!catValidation.isValid) {
    errors.shop_categories = catValidation.error;
  }

  // Validate currency
  const currValidation = validateShopField(
    "shop_currency",
    shopData.shop_currency,
  );
  if (!currValidation.isValid) {
    errors.shop_currency = currValidation.error;
  }

  // Validate social links
  if (shopData.social_links && typeof shopData.social_links === "object") {
    Object.entries(shopData.social_links).forEach(([platform, url]) => {
      if (url && url.trim()) {
        const urlValidation = validateShopField("website_url", url);
        if (!urlValidation.isValid) {
          errors[`social_links.${platform}`] =
            `${platform}: ${urlValidation.error}`;
        }
      }
    });
  }

  const isValid = Object.keys(errors).length === 0;

  return {
    isValid,
    data: isValid ? shopData : null,
    errors,
  };
};

/**
 * Check if shop is ready for submission
 * @param {Object} shopData - Shop data
 * @returns {Object} { isReady, missingFields, completionPercentage }
 */
export const isShopReadyForSubmission = (shopData) => {
  const requiredFields = ["shop_name"];
  const missingFields = requiredFields.filter((field) => {
    const value = shopData[field];
    return !value || (typeof value === "string" && value.trim() === "");
  });

  return {
    isReady: missingFields.length === 0,
    missingFields,
    completionPercentage: Math.round(
      ((requiredFields.length - missingFields.length) / requiredFields.length) *
        100,
    ),
  };
};

/**
 * Validate required field
 * @param {string} field - Field name
 * @param {any} value - Field value
 * @returns {string|null} Error message or null
 */
export const validateRequiredField = (field, value) => {
  const fieldValidations = {
    shop_name: (val) => {
      if (!val || val.trim() === "") return "Shop name is required";
      if (val.trim().length < 2)
        return "Shop name must be at least 2 characters";
      if (val.trim().length > 200) return "Shop name is too long";
      return null;
    },
  };

  const validator = fieldValidations[field];
  if (!validator) return null;
  return validator(value);
};

export { SUPPORTED_CURRENCIES };
