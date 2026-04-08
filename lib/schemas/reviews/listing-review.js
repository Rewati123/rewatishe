/**
 * Review Schemas - Yup validation schemas for reviews
 */

import * as Yup from "yup";

// Helpers
const trim = (s) => (typeof s === "string" ? s.trim() : s);

// ===================================
// ENUM SCHEMAS
// ===================================

export const ReviewStatusSchema = Yup.mixed().oneOf(
  ["pending", "approved", "rejected", "flagged", "hidden", "spam"],
  "Invalid review status"
);

export const ReviewTypeSchema = Yup.mixed().oneOf(
  ["listing", "variation", "service"],
  "Invalid review type"
);

export const SentimentSchema = Yup.mixed().oneOf(
  ["very_positive", "positive", "neutral", "negative", "very_negative"],
  "Invalid sentiment value"
);

export const ReportReasonSchema = Yup.mixed().oneOf(
  [
    "spam",
    "fake_review",
    "inappropriate_language",
    "personal_attack",
    "off_topic",
    "copyright_violation",
    "harassment",
    "misleading",
    "other",
  ],
  "Invalid report reason"
);

export const SortOrderSchema = Yup.mixed().oneOf(["asc", "desc"], "Sort order must be asc or desc");

// ===================================
// BASE SCHEMAS
// ===================================

export const RatingSchema = Yup.number()
  .typeError("Rating must be a number")
  .integer("Rating must be a whole number")
  .min(1, "Rating must be at least 1")
  .max(5, "Rating cannot exceed 5");

export const UUIDSchema = Yup.string().uuid("Invalid UUID format");

export const ReviewTextSchema = Yup.string()
  .min(10, "Review text must be at least 10 characters")
  .max(2000, "Review text cannot exceed 2000 characters")
  .transform(trim)
  .required("Review text is required");

export const ReviewTitleSchema = Yup.string()
  .min(3, "Title must be at least 3 characters")
  .max(200, "Title cannot exceed 200 characters")
  .transform(trim)
  .notRequired();

export const ReplyTextSchema = Yup.string()
  .min(5, "Reply must be at least 5 characters")
  .max(1000, "Reply cannot exceed 1000 characters")
  .transform(trim)
  .required("Reply is required");

// ===================================
// MEDIA SCHEMAS
// ===================================

export const ReviewImageSchema = Yup.object({
  url: Yup.string().url("Invalid image URL").required(),
  alt_text: Yup.string().max(200, "Alt text too long").notRequired(),
  width: Yup.number().moreThan(0, "Width must be positive").notRequired(),
  height: Yup.number().moreThan(0, "Height must be positive").notRequired(),
  file_size: Yup.number().moreThan(0, "File size must be positive").notRequired(),
});

export const ReviewVideoSchema = Yup.object({
  url: Yup.string().url("Invalid video URL").required(),
  thumbnail_url: Yup.string().url("Invalid thumbnail URL").notRequired(),
  duration: Yup.number().moreThan(0, "Duration must be positive").notRequired(),
  file_size: Yup.number().moreThan(0, "File size must be positive").notRequired(),
});

// ===================================
// MAIN REVIEW SCHEMAS
// ===================================

export const CreateReviewSchema = Yup.object({
  listing_id: UUIDSchema.required(),
  rating: RatingSchema.required(),
  title: ReviewTitleSchema.notRequired(),
  review_text: ReviewTextSchema.notRequired(),
  quality_rating: RatingSchema.notRequired(),
  value_rating: RatingSchema.notRequired(),
  shipping_rating: RatingSchema.notRequired(),
  service_rating: RatingSchema.notRequired(),
  variation_id: UUIDSchema.notRequired(),
  review_type: ReviewTypeSchema.default("listing"),
  review_images: Yup.array(ReviewImageSchema).max(5, "Maximum 5 images allowed").default([]),
  review_videos: Yup.array(ReviewVideoSchema).max(2, "Maximum 2 videos allowed").default([]),
  order_id: UUIDSchema.notRequired(),
}).test(
  "variation-requires-id",
  "Variation ID required for variation reviews",
  (data) => !(data?.review_type === "variation" && !data?.variation_id)
);

export const UpdateReviewSchema = Yup.object({
  rating: RatingSchema.notRequired(),
  title: ReviewTitleSchema.notRequired(),
  review_text: ReviewTextSchema.notRequired(),
  quality_rating: RatingSchema.notRequired(),
  value_rating: RatingSchema.notRequired(),
  shipping_rating: RatingSchema.notRequired(),
  service_rating: RatingSchema.notRequired(),
  variation_id: UUIDSchema.notRequired(),
  review_images: Yup.array(ReviewImageSchema).max(5).notRequired(),
  review_videos: Yup.array(ReviewVideoSchema).max(2).notRequired(),
  order_id: UUIDSchema.notRequired(),
}).test("has-some-field", "At least one field must be updated", (d) => d && Object.keys(d).length > 0);

// ===================================
// FILTER SCHEMAS
// ===================================

export const ReviewFilterSchema = Yup.object({
  listing_ids: Yup.array(UUIDSchema).max(100, "Too many listing IDs").notRequired(),
  shop_id: UUIDSchema.notRequired(),
  rating: Yup.array(RatingSchema).max(5, "Invalid rating filter").notRequired(),
  status: Yup.array(ReviewStatusSchema).max(10, "Invalid status filter").notRequired(),
  verified_only: Yup.boolean().default(false),
  sentiment: Yup.array(SentimentSchema).max(10, "Invalid sentiment filter").notRequired(),
  date_from: Yup.string().notRequired(),
  date_to: Yup.string().notRequired(),
  search_term: Yup.string().max(100, "Search term too long").transform(trim).notRequired(),
  has_images: Yup.boolean().notRequired(),
  has_replies: Yup.boolean().notRequired(),
  min_helpfulness: Yup.number().min(0, "Minimum helpfulness must be non-negative").notRequired(),
  sort_by: Yup.mixed().oneOf(["created_at", "rating", "helpfulness", "replies"]).default("created_at"),
  sort_order: SortOrderSchema.default("desc"),
  limit: Yup.number().integer().min(1).max(100).default(20),
  offset: Yup.number().integer().min(0).default(0),
}).test("date-range", "Start date must be before end date", (d) => {
  if (d?.date_from && d?.date_to) return new Date(d.date_from) <= new Date(d.date_to);
  return true;
});

// ===================================
// REPLY SCHEMAS
// ===================================

export const CreateReplySchema = Yup.object({
  review_id: UUIDSchema.required(),
  reply_text: ReplyTextSchema.required(),
  parent_reply_id: UUIDSchema.notRequired(),
  is_public: Yup.boolean().default(true),
  is_pinned: Yup.boolean().default(false),
});

export const UpdateReplySchema = Yup.object({
  reply_text: ReplyTextSchema.notRequired(),
  is_public: Yup.boolean().notRequired(),
  is_pinned: Yup.boolean().notRequired(),
}).test("has-some", "At least one field must be updated", (d) => d && Object.keys(d).length > 0);

// ===================================
// HELPFULNESS SCHEMAS
// ===================================

export const HelpfulnessVoteSchema = Yup.object({
  review_id: UUIDSchema.required(),
  is_helpful: Yup.boolean().required(),
});

// ===================================
// REPORT SCHEMAS
// ===================================

export const CreateReportSchema = Yup.object({
  review_id: UUIDSchema.required(),
  report_reason: ReportReasonSchema.required(),
  report_description: Yup.string()
    .min(10, "Description must be at least 10 characters")
    .max(500, "Description cannot exceed 500 characters")
    .transform(trim)
    .notRequired(),
  evidence_urls: Yup.array(Yup.string().url("Invalid evidence URL")).max(5, "Maximum 5 evidence URLs allowed").default([]),
});

// ===================================
// ANALYTICS SCHEMAS
// ===================================

export const AnalyticsParamsSchema = Yup.object({
  listing_ids: Yup.array(UUIDSchema).max(100, "Too many listing IDs").notRequired(),
  shop_id: UUIDSchema.notRequired(),
  date_from: Yup.string().notRequired(),
  date_to: Yup.string().notRequired(),
  rating_filter: Yup.array(RatingSchema).max(5, "Invalid rating filter").notRequired(),
  status_filter: Yup.array(ReviewStatusSchema).max(10, "Invalid status filter").notRequired(),
  verified_only: Yup.boolean().default(false),
  sentiment_filter: Yup.array(SentimentSchema).max(10, "Invalid sentiment filter").notRequired(),
  group_by: Yup.mixed().oneOf(["listing", "shop", "date", "rating"]).default("listing"),
  include_trends: Yup.boolean().default(true),
}).test("ids-or-shop", "Either listing_ids or shop_id must be provided", (d) => !!(d?.listing_ids || d?.shop_id));

export const TimeframeSchema = Yup.object({
  date_from: Yup.string().notRequired(),
  date_to: Yup.string().notRequired(),
}).test("time-order", "Start date must be before end date", (d) => {
  if (d?.date_from && d?.date_to) return new Date(d.date_from) <= new Date(d.date_to);
  return true;
});

// ===================================
// BATCH OPERATION SCHEMAS
// ===================================

export const BatchUpdateReviewsSchema = Yup.object({
  review_ids: Yup.array(UUIDSchema).min(1, "At least one review ID required").max(50, "Maximum 50 reviews per batch").required(),
  updates: Yup.object({
    review_status: ReviewStatusSchema.notRequired(),
    moderation_reason: Yup.string().max(500, "Moderation reason too long").notRequired(),
  }).test("some-update", "At least one update field required", (d) => d && Object.keys(d).length > 0),
});

// ===================================
// FORM VALIDATION SCHEMAS (Formik/Yup)
// ===================================

export const ReviewFormSchema = Yup.object({
  rating: RatingSchema.required(),
  title: ReviewTitleSchema.notRequired(),
  review_text: ReviewTextSchema.required(),
  quality_rating: RatingSchema.notRequired(),
  value_rating: RatingSchema.notRequired(),
  shipping_rating: RatingSchema.notRequired(),
  service_rating: RatingSchema.notRequired(),
  images: Yup.array().max(5, "Maximum 5 images allowed").default([]),
  videos: Yup.array().max(2, "Maximum 2 videos allowed").default([]),
});

export const ReplyFormSchema = Yup.object({
  reply_text: ReplyTextSchema.required(),
  is_public: Yup.boolean().default(true),
});

export const ReportFormSchema = Yup.object({
  report_reason: ReportReasonSchema.required(),
  report_description: Yup.string()
    .min(10, "Please provide more details about the issue")
    .max(500, "Description too long")
    .transform(trim)
    .required(),
});

// ===================================
// EXPORT VALIDATION FUNCTIONS
// ===================================

export function validateWithSchema(data, schema) {
  try {
    const validatedData = schema.validateSync(data, { abortEarly: false });
    return { success: true, data: validatedData, errors: null };
  } catch (err) {
    const errors = {};
    if (err && err.inner && Array.isArray(err.inner)) {
      err.inner.forEach((e) => {
        const path = e.path;
        if (path && !errors[path]) errors[path] = e.message;
      });
    }
    return { success: false, data: null, errors };
  }
}

export function safeValidate(data, schema, defaults = {}) {
  try {
    return schema.validateSync(data, { abortEarly: false });
  } catch {
    return defaults;
  }
}

export default {
  ReviewStatusSchema,
  ReviewTypeSchema,
  SentimentSchema,
  ReportReasonSchema,
  SortOrderSchema,
  RatingSchema,
  UUIDSchema,
  ReviewTextSchema,
  ReviewTitleSchema,
  ReplyTextSchema,
  ReviewImageSchema,
  ReviewVideoSchema,
  CreateReviewSchema,
  UpdateReviewSchema,
  ReviewFilterSchema,
  CreateReplySchema,
  UpdateReplySchema,
  HelpfulnessVoteSchema,
  CreateReportSchema,
  AnalyticsParamsSchema,
  TimeframeSchema,
  BatchUpdateReviewsSchema,
  ReviewFormSchema,
  ReplyFormSchema,
  ReportFormSchema,
  validateWithSchema,
  safeValidate,
};
