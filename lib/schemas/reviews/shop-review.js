import * as Yup from "yup";
import {
  REVIEWS_STATUS,
  REPORTS_REASONS,
  RATING_LIMITS,
  TEXT_LIMITS,
  IMAGE_LIMITS,
} from "@/lib/utils/reviews/shop-reviews";

const trim = (s) => (typeof s === "string" ? s.trim() : s);

// Base rating schema
const ratingSchema = Yup.number()
  .integer("Rating must be a whole number")
  .min(RATING_LIMITS.MIN, `Rating must be at least ${RATING_LIMITS.MIN}`)
  .max(RATING_LIMITS.MAX, `Rating cannot exceed ${RATING_LIMITS.MAX}`);

// Optional rating schema
const optionalRatingSchema = ratingSchema.notRequired().nullable();

// Text validation schemas
const titleSchema = Yup.string()
  .transform(trim)
  .min(TEXT_LIMITS.TITLE_MIN, `Title must be at least ${TEXT_LIMITS.TITLE_MIN} characters`)
  .max(TEXT_LIMITS.TITLE_MAX, `Title cannot exceed ${TEXT_LIMITS.TITLE_MAX} characters`)
  .notRequired()
  .nullable();

const reviewTextSchema = Yup.string()
  .transform(trim)
  .min(TEXT_LIMITS.REVIEW_MIN, `Review must be at least ${TEXT_LIMITS.REVIEW_MIN} characters`)
  .max(TEXT_LIMITS.REVIEW_MAX, `Review cannot exceed ${TEXT_LIMITS.REVIEW_MAX} characters`)
  .notRequired()
  .nullable();

// UUID schema
const uuidSchema = Yup.string().uuid("Invalid UUID format");

// Image schema
const imageSchema = Yup.object({
  url: Yup.string().url("Invalid image URL").required(),
  alt: Yup.string().notRequired(),
  caption: Yup.string().max(200).notRequired(),
});

// Review images array schema
const reviewImagesSchema = Yup.array(imageSchema)
  .max(IMAGE_LIMITS.MAX_FILES, `Cannot upload more than ${IMAGE_LIMITS.MAX_FILES} images`)
  .default([]);

// Metadata schema
const metadataSchema = Yup.mixed().default({});

/**
 * Create Review Schema
 */
export const createReviewSchema = Yup.object({
  shopId: uuidSchema.required(),
  rating: ratingSchema.required(),
  title: titleSchema,
  reviewText: reviewTextSchema,
  productQualityRating: optionalRatingSchema,
  customerServiceRating: optionalRatingSchema,
  shippingSpeedRating: optionalRatingSchema,
  valueForMoneyRating: optionalRatingSchema,
  isVerifiedPurchase: Yup.boolean().default(false),
  orderId: uuidSchema.notRequired().nullable(),
  reviewImages: reviewImagesSchema,
  reviewMetadata: metadataSchema,
});

/**
 * Update Review Schema
 */
export const updateReviewSchema = Yup.object({
  rating: ratingSchema.notRequired(),
  title: titleSchema,
  reviewText: reviewTextSchema,
  productQualityRating: optionalRatingSchema,
  customerServiceRating: optionalRatingSchema,
  shippingSpeedRating: optionalRatingSchema,
  valueForMoneyRating: optionalRatingSchema,
  reviewImages: reviewImagesSchema.notRequired(),
  reviewMetadata: metadataSchema.notRequired(),
});

/**
 * Review Response Schema
 */
export const reviewResponseSchema = Yup.object({
  responseText: Yup.string()
    .transform(trim)
    .min(TEXT_LIMITS.RESPONSE_MIN, `Response must be at least ${TEXT_LIMITS.RESPONSE_MIN} characters`)
    .max(TEXT_LIMITS.RESPONSE_MAX, `Response cannot exceed ${TEXT_LIMITS.RESPONSE_MAX} characters`)
    .required(),
  isPublic: Yup.boolean().default(true),
});

/**
 * Report Review Schema
 */
export const reportReviewSchema = Yup.object({
  reason: Yup.mixed().oneOf(Object.values(REPORTS_REASONS), "Please select a valid report reason").required(),
  description: Yup.string()
    .transform(trim)
    .max(TEXT_LIMITS.REPORT_DESCRIPTION_MAX, `Description cannot exceed ${TEXT_LIMITS.REPORT_DESCRIPTION_MAX} characters`)
    .notRequired()
    .nullable(),
});

/**
 * Review Helpfulness Vote Schema
 */
export const helpfulnessVoteSchema = Yup.object({
  isHelpful: Yup.boolean().required(),
});

/**
 * Review Filters Schema
 */
export const reviewFiltersSchema = Yup.object({
  status: Yup.mixed().oneOf(Object.values(REVIEWS_STATUS)).notRequired(),
  minRating: ratingSchema.notRequired(),
  maxRating: ratingSchema.notRequired(),
  verifiedOnly: Yup.boolean().notRequired(),
  dateFrom: Yup.string().notRequired(),
  dateTo: Yup.string().notRequired(),
  searchTerm: Yup.string().transform(trim).max(100).notRequired(),
  sortBy: Yup.mixed().oneOf(["created_at", "rating", "helpfulness"]).default("created_at"),
  sortOrder: Yup.mixed().oneOf(["asc", "desc"]).default("desc"),
});

/**
 * Pagination Schema
 */
export const paginationSchema = Yup.object({
  page: Yup.number().integer().min(1).default(1),
  limit: Yup.number().integer().min(5).max(50).default(10),
});

/**
 * Shop Review Query Schema
 */
export const shopReviewQuerySchema = Yup.object({
  shopId: uuidSchema.required(),
  ...reviewFiltersSchema.fields,
  ...paginationSchema.fields,
  includeResponses: Yup.boolean().default(true),
});

/**
 * Review Moderation Schema (Admin only)
 */
export const reviewModerationSchema = Yup.object({
  status: Yup.mixed().oneOf(Object.values(REVIEWS_STATUS)).required(),
  moderationReason: Yup.string().transform(trim).max(500, "Moderation reason cannot exceed 500 characters").notRequired().nullable(),
});

/**
 * Bulk Review Actions Schema
 */
export const bulkReviewActionSchema = Yup.object({
  reviewIds: Yup.array(uuidSchema).min(1, "At least one review ID is required").required(),
  action: Yup.mixed().oneOf(["approve", "reject", "flag", "hide"]).required(),
  reason: Yup.string().transform(trim).max(500).notRequired(),
});

/**
 * Review Statistics Query Schema
 */
export const reviewStatsQuerySchema = Yup.object({
  shopId: uuidSchema.required(),
  dateFrom: Yup.string().notRequired(),
  dateTo: Yup.string().notRequired(),
  includeCategoryRatings: Yup.boolean().default(true),
});

/**
 * File Upload Schema for Review Images
 */
export const reviewImageUploadSchema = Yup.object({
  file: Yup.mixed()
    .test("is-file", "Must be a valid file", (file) => typeof File !== "undefined" ? file instanceof File : !!file)
    .test(
      "max-size",
      `File size cannot exceed ${IMAGE_LIMITS.MAX_SIZE_MB}MB`,
      (file) => !file || file.size <= IMAGE_LIMITS.MAX_SIZE_MB * 1024 * 1024
    )
    .test(
      "allowed-type",
      `File type must be one of: ${IMAGE_LIMITS.ALLOWED_TYPES.join(", ")}`,
      (file) => !file || IMAGE_LIMITS.ALLOWED_TYPES.includes(file.type)
    )
    .required(),
  caption: Yup.string().max(200).notRequired(),
});

/**
 * Review Export Schema
 */
export const reviewExportSchema = Yup.object({
  shopId: uuidSchema.notRequired(),
  format: Yup.mixed().oneOf(["csv", "json", "excel"]).default("csv"),
  dateFrom: Yup.string().notRequired(),
  dateTo: Yup.string().notRequired(),
  includeResponses: Yup.boolean().default(true),
  includeReports: Yup.boolean().default(false),
});

// Export base schemas
export const ratingSchema_export = ratingSchema;
export const optionalRatingSchema_export = optionalRatingSchema;
export const titleSchema_export = titleSchema;
export const reviewTextSchema_export = reviewTextSchema;
export const uuidSchema_export = uuidSchema;
export const imageSchema_export = imageSchema;
export const reviewImagesSchema_export = reviewImagesSchema;
export const metadataSchema_export = metadataSchema;

// Validation helper functions (Yup version)
function toResult(fn) {
  try {
    const data = fn();
    return { success: true, data };
  } catch (err) {
    const errors = {};
    if (err && err.inner && Array.isArray(err.inner)) {
      err.inner.forEach((e) => {
        const path = e.path;
        if (path && !errors[path]) errors[path] = e.message;
      });
    }
    return { success: false, errors };
  }
}

export const validateCreateReview = (data) => toResult(() => createReviewSchema.validateSync(data, { abortEarly: false }));
export const validateUpdateReview = (data) => toResult(() => updateReviewSchema.validateSync(data, { abortEarly: false }));
export const validateReviewResponse = (data) => toResult(() => reviewResponseSchema.validateSync(data, { abortEarly: false }));
export const validateReportReview = (data) => toResult(() => reportReviewSchema.validateSync(data, { abortEarly: false }));
export const validateReviewFilters = (data) => toResult(() => reviewFiltersSchema.validateSync(data, { abortEarly: false }));
export const validatePagination = (data) => toResult(() => paginationSchema.validateSync(data, { abortEarly: false }));
export const validateShopReviewQuery = (data) => toResult(() => shopReviewQuerySchema.validateSync(data, { abortEarly: false }));
export const validateReviewModeration = (data) => toResult(() => reviewModerationSchema.validateSync(data, { abortEarly: false }));
export const validateBulkReviewAction = (data) => toResult(() => bulkReviewActionSchema.validateSync(data, { abortEarly: false }));
export const validateReviewStats = (data) => toResult(() => reviewStatsQuerySchema.validateSync(data, { abortEarly: false }));
export const validateReviewImageUpload = (data) => toResult(() => reviewImageUploadSchema.validateSync(data, { abortEarly: false }));
export const validateReviewExport = (data) => toResult(() => reviewExportSchema.validateSync(data, { abortEarly: false }));
export const validateHelpfulnessVote = (data) => toResult(() => helpfulnessVoteSchema.validateSync(data, { abortEarly: false }));

export const reviewSchemas = {
  create: createReviewSchema,
  update: updateReviewSchema,
  response: reviewResponseSchema,
  report: reportReviewSchema,
  filters: reviewFiltersSchema,
  pagination: paginationSchema,
  query: shopReviewQuerySchema,
  moderation: reviewModerationSchema,
  bulkAction: bulkReviewActionSchema,
  stats: reviewStatsQuerySchema,
  imageUpload: reviewImageUploadSchema,
  export: reviewExportSchema,
  helpfulness: helpfulnessVoteSchema,
  rating: ratingSchema,
  optionalRating: optionalRatingSchema,
  title: titleSchema,
  reviewText: reviewTextSchema,
  uuid: uuidSchema,
  image: imageSchema,
  reviewImages: reviewImagesSchema,
  metadata: metadataSchema,
};

export const reviewValidators = {
  create: validateCreateReview,
  update: validateUpdateReview,
  response: validateReviewResponse,
  report: validateReportReview,
  filters: validateReviewFilters,
  pagination: validatePagination,
  query: validateShopReviewQuery,
  moderation: validateReviewModeration,
  bulkAction: validateBulkReviewAction,
  stats: validateReviewStats,
  imageUpload: validateReviewImageUpload,
  export: validateReviewExport,
  helpfulness: validateHelpfulnessVote,
};

export const allReviewSchemas = {
  createReviewSchema,
  updateReviewSchema,
  reviewResponseSchema,
  reportReviewSchema,
  helpfulnessVoteSchema,
  reviewFiltersSchema,
  paginationSchema,
  shopReviewQuerySchema,
  reviewModerationSchema,
  bulkReviewActionSchema,
  reviewStatsQuerySchema,
  reviewImageUploadSchema,
  reviewExportSchema,
  ratingSchema,
  optionalRatingSchema,
  titleSchema,
  reviewTextSchema,
  uuidSchema,
  imageSchema,
  reviewImagesSchema,
  metadataSchema,
};

export const allReviewValidators = {
  validateCreateReview,
  validateUpdateReview,
  validateReviewResponse,
  validateReportReview,
  validateReviewFilters,
  validatePagination,
  validateShopReviewQuery,
  validateReviewModeration,
  validateBulkReviewAction,
  validateReviewStats,
  validateReviewImageUpload,
  validateReviewExport,
  validateHelpfulnessVote,
};

export default {
  schemas: allReviewSchemas,
  validators: allReviewValidators,
  collections: { reviewSchemas, reviewValidators },
};

export const getSchemaNames = () => Object.keys(allReviewSchemas);
export const getValidatorNames = () => Object.keys(allReviewValidators);
export const validateWithSchema = (schemaName, data) => {
  const schema = allReviewSchemas[schemaName];
  if (!schema) throw new Error(`Schema "${schemaName}" not found`);
  try {
    const dataOut = schema.validateSync(data, { abortEarly: false });
    return { success: true, data: dataOut };
  } catch (err) {
    const errors = {};
    if (err && err.inner && Array.isArray(err.inner)) {
      err.inner.forEach((e) => {
        const path = e.path;
        if (path && !errors[path]) errors[path] = e.message;
      });
    }
    return { success: false, errors };
  }
};
