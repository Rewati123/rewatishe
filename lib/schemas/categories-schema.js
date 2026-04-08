/**
 * Categories Schema Validation (Yup)
 */

import * as Yup from "yup";

// Category status validation
const CATEGORY_STATUS = ["A", "D", "H"]; // Active, Disabled, Hidden
const LANGUAGE_CODES = ["en", "hi", "es", "fr", "de"];

// Category ID pattern validation (supports both legacy numeric and new CAT_uuid format)
const CATEGORY_ID_PATTERN = /^(CAT_[a-f0-9-]+|\d+)$/i;

// SEO name pattern validation (URL-friendly)
const SEO_NAME_PATTERN = /^[a-z0-9-_]+$/;

const trim = (s) => (typeof s === "string" ? s.trim() : s);

/**
 * Base category data schema
 */
export const baseCategorySchema = Yup.object({
  category: Yup.string()
    .transform(trim)
    .min(1, "Category name is required")
    .max(200, "Category name must be less than 200 characters")
    .required(),
  description: Yup.string()
    .transform(trim)
    .max(1000, "Description must be less than 1000 characters")
    .notRequired()
    .nullable(),
  status: Yup.mixed().oneOf(CATEGORY_STATUS).default("A"),
  position: Yup.number()
    .integer()
    .min(0, "Position must be non-negative")
    .default(0),
  lang_code: Yup.mixed().oneOf(LANGUAGE_CODES).default("en"),
});

/**
 * SEO fields schema
 */
export const seoFieldsSchema = Yup.object({
  seo_name: Yup.string()
    .transform(trim)
    .matches(
      SEO_NAME_PATTERN,
      "SEO name must contain only lowercase letters, numbers, hyphens, and underscores",
    )
    .min(1, "SEO name is required")
    .max(100, "SEO name must be less than 100 characters")
    .notRequired()
    .nullable(),
  meta_keywords: Yup.string()
    .transform(trim)
    .max(500, "Meta keywords must be less than 500 characters")
    .notRequired()
    .nullable(),
  meta_description: Yup.string()
    .transform(trim)
    .max(300, "Meta description must be less than 300 characters")
    .notRequired()
    .nullable(),
  page_title: Yup.string()
    .transform(trim)
    .max(100, "Page title must be less than 100 characters")
    .notRequired()
    .nullable(),
});

/**
 * Image/media schema for categories
 */
export const categoryMediaSchema = Yup.object({
  icon: Yup.string().url("Icon must be a valid URL").notRequired(),
  detailed: Yup.object({
    url: Yup.string().url("Detailed image must be a valid URL").required(),
    alt_text: Yup.string()
      .max(200, "Alt text must be less than 200 characters")
      .notRequired(),
    width: Yup.number()
      .integer()
      .moreThan(0, "Width must be positive")
      .notRequired(),
    height: Yup.number()
      .integer()
      .moreThan(0, "Height must be positive")
      .notRequired(),
  }).notRequired(),
}).notRequired();

/**
 * Category metadata schema
 */
export const categoryMetadataSchema = Yup.object({
  featured: Yup.boolean().notRequired(),
  color_code: Yup.string()
    .matches(/^#[0-9A-Fa-f]{6}$/, "Color must be a valid hex code")
    .notRequired(),
  tags: Yup.array(Yup.string().transform(trim).min(1))
    .max(10, "Maximum 10 tags allowed")
    .notRequired(),
  external_id: Yup.string().max(100).notRequired(),
}).notRequired();

/**
 * Create category schema
 */
export const createCategorySchema = baseCategorySchema
  .concat(seoFieldsSchema)
  .shape({
    parent_id: Yup.string()
      .matches(CATEGORY_ID_PATTERN, "Invalid parent category ID format")
      .notRequired()
      .nullable(),
    main_pair: categoryMediaSchema,
    category_meta: categoryMetadataSchema,
  });

/**
 * Update category schema (all fields optional except validation rules)
 */
export const updateCategorySchema = createCategorySchema.concat(
  Yup.object({
    category_id: Yup.string()
      .matches(CATEGORY_ID_PATTERN, "Invalid category ID format")
      .required(),
  }),
);

/**
 * Category query/filter schema
 */
export const categoryQuerySchema = Yup.object({
  parent_id: Yup.string()
    .matches(CATEGORY_ID_PATTERN, "Invalid parent category ID format")
    .notRequired()
    .nullable(),
  status: Yup.mixed().oneOf(CATEGORY_STATUS).notRequired(),
  lang_code: Yup.mixed().oneOf(LANGUAGE_CODES).notRequired(),
  level: Yup.number()
    .integer()
    .min(0)
    .max(10, "Maximum hierarchy level is 10")
    .notRequired(),
  search_term: Yup.string()
    .transform(trim)
    .test(
      'min-when-present',
      'Search term must not be empty',
      (value) => !value || value.length >= 1
    )
    .max(100, "Search term too long")
    .notRequired()
    .nullable(),
  include_children: Yup.boolean().default(false),
  limit: Yup.number()
    .integer()
    .min(1, "Limit must be at least 1")
    .max(500, "Limit cannot exceed 500")
    .default(20),
  offset: Yup.number()
    .integer()
    .min(0, "Offset must be non-negative")
    .default(0),
});

/**
 * Category translation schema
 */
export const categoryTranslationSchema = Yup.object({
  category_id: Yup.string()
    .matches(CATEGORY_ID_PATTERN, "Invalid category ID format")
    .required(),
  lang_code: Yup.mixed().oneOf(LANGUAGE_CODES).required(),
  category: Yup.string()
    .transform(trim)
    .min(1, "Translated category name is required")
    .max(200, "Translated category name must be less than 200 characters")
    .required(),
  description: Yup.string()
    .transform(trim)
    .max(1000, "Translated description must be less than 1000 characters")
    .notRequired()
    .nullable(),
  meta_keywords: Yup.string()
    .transform(trim)
    .max(500, "Translated meta keywords must be less than 500 characters")
    .notRequired()
    .nullable(),
  meta_description: Yup.string()
    .transform(trim)
    .max(300, "Translated meta description must be less than 300 characters")
    .notRequired()
    .nullable(),
  page_title: Yup.string()
    .transform(trim)
    .max(100, "Translated page title must be less than 100 characters")
    .notRequired()
    .nullable(),
});

/**
 * Category assignment schema
 */
export const categoryAssignmentSchema = Yup.object({
  category_id: Yup.string()
    .matches(CATEGORY_ID_PATTERN, "Invalid category ID format")
    .required(),
  listing_id: Yup.string().uuid("Invalid listing ID format").required(),
  is_primary: Yup.boolean().default(false),
});

/**
 * Bulk category assignment schema
 */
export const bulkCategoryAssignmentSchema = Yup.object({
  listing_id: Yup.string().uuid("Invalid listing ID format").required(),
  categories: Yup.array(
    Yup.object({
      category_id: Yup.string()
        .matches(CATEGORY_ID_PATTERN, "Invalid category ID format")
        .required(),
      is_primary: Yup.boolean().default(false),
    }),
  )
    .min(1, "At least one category is required")
    .max(10, "Maximum 10 categories allowed per listing")
    .test(
      "one-primary",
      "Only one category can be marked as primary",
      (cats) => !cats || cats.filter((c) => c.is_primary).length <= 1,
    ),
});

/**
 * Category hierarchy move schema
 */
export const moveCategorySchema = Yup.object({
  category_id: Yup.string()
    .matches(CATEGORY_ID_PATTERN, "Invalid category ID format")
    .required(),
  new_parent_id: Yup.string()
    .matches(CATEGORY_ID_PATTERN, "Invalid parent category ID format")
    .notRequired()
    .nullable(),
  new_position: Yup.number()
    .integer()
    .min(0, "Position must be non-negative")
    .notRequired(),
});

/**
 * Validation helper functions
 */
export const validateCategoryUniqueness = (
  categoryName,
  parentId = null,
  excludeId = null,
) => {
  if (!categoryName || typeof categoryName !== "string") {
    return { isValid: false, error: "Category name is required" };
  }
  return {
    isValid: true,
    checkRequired: true,
    params: { categoryName: categoryName.trim(), parentId, excludeId },
  };
};

export const validateHierarchyDepth = (parentId) => {
  if (!parentId) return { isValid: true, level: 0 };
  return { isValid: true, checkRequired: true, params: { parentId } };
};

export const validateSeoNameUniqueness = (seoName, excludeId = null) => {
  if (!seoName) return { isValid: true };
  if (!SEO_NAME_PATTERN.test(seoName)) {
    return {
      isValid: false,
      error:
        "SEO name must contain only lowercase letters, numbers, hyphens, and underscores",
    };
  }
  return { isValid: true, checkRequired: true, params: { seoName, excludeId } };
};

export const transformCategoryData = (categoryData) => {
  const timestamp = Math.floor(Date.now() / 1000);
  return {
    ...categoryData,
    timestamp,
    main_pair: categoryData.main_pair || {},
    category_meta: categoryData.category_meta || {},
  };
};

/**
 * Validate category data for specific operation
 */
export const validateCategoryOperation = (data, operation) => {
  try {
    let schema;
    switch (operation) {
      case "create":
        schema = createCategorySchema;
        break;
      case "update":
        schema = updateCategorySchema;
        break;
      case "query":
        schema = categoryQuerySchema;
        break;
      case "assignment":
        schema = categoryAssignmentSchema;
        break;
      case "bulk-assignment":
        schema = bulkCategoryAssignmentSchema;
        break;
      case "move":
        schema = moveCategorySchema;
        break;
      case "translation":
        schema = categoryTranslationSchema;
        break;
      default:
        return { isValid: false, error: "Invalid operation type" };
    }
    const validatedData = schema.validateSync(data, { abortEarly: false });
    return { isValid: true, data: validatedData, errors: {} };
  } catch (err) {
    const errors = {};
    if (err && err.inner && Array.isArray(err.inner)) {
      err.inner.forEach((e) => {
        const path = e.path;
        if (path && !errors[path]) errors[path] = e.message;
      });
    }
    return { isValid: false, data: null, errors };
  }
};

export const CONSTANTS = {
  CATEGORY_STATUS,
  LANGUAGE_CODES,
  CATEGORY_ID_PATTERN,
  SEO_NAME_PATTERN,
  MAX_HIERARCHY_DEPTH: 10,
  MAX_CATEGORIES_PER_LISTING: 10,
  MAX_CATEGORY_NAME_LENGTH: 200,
  MAX_DESCRIPTION_LENGTH: 1000,
};
