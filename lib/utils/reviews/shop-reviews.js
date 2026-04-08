import {
  REVIEW_STATUS,
  REPORT_REASONS,
  RATING_CATEGORIES,
} from "@/lib/services/shared/reviews/shop/shop-review";

/**
 * Review Utilities - Helper functions for review operations
 * Follows DRY principles and provides reusable review logic
 */

/**
 * Calculate average rating from review array
 * @param {Array} reviews - Array of review objects
 * @param {string} ratingField - Rating field to calculate (default: 'rating')
 * @returns {number} Average rating rounded to 1 decimal place
 */
export const calculateAverageRating = (reviews, ratingField = "rating") => {
  if (!Array.isArray(reviews) || reviews.length === 0) return 0;

  const validReviews = reviews.filter(
    (review) =>
      review[ratingField] &&
      typeof review[ratingField] === "number" &&
      review.review_status === REVIEW_STATUS.APPROVED
  );

  if (validReviews.length === 0) return 0;

  const sum = validReviews.reduce(
    (acc, review) => acc + review[ratingField],
    0
  );
  return Math.round((sum / validReviews.length) * 10) / 10;
};

/**
 * Get rating distribution for display
 * @param {Array} reviews - Array of review objects
 * @returns {Object} Rating distribution with counts and percentages
 */
export const getRatingDistribution = (reviews) => {
  if (!Array.isArray(reviews)) return {};

  const approvedReviews = reviews.filter(
    (review) => review.review_status === REVIEW_STATUS.APPROVED
  );

  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const total = approvedReviews.length;

  approvedReviews.forEach((review) => {
    if (review.rating >= 1 && review.rating <= 5) {
      distribution[review.rating]++;
    }
  });

  // Calculate percentages
  const result = {};
  Object.entries(distribution).forEach(([rating, count]) => {
    result[rating] = {
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0,
    };
  });

  return result;
};

/**
 * Format review for display
 * @param {Object} review - Review object
 * @returns {Object} Formatted review with display fields
 */
export const formatReviewForDisplay = (review) => {
  if (!review) return null;

  // Normalize common fields from service responses so components can rely on
  // a consistent shape regardless of whether the source used snake_case or
  // camelCase, or renamed fields (eg. review_id vs id, has_response vs hasResponse)
  const normalized = {
    // prefer existing id, fall back to review_id
    id: review.id || review.review_id,
    // keep original status and also expose a property named the components expect
    review_status: review.review_status || review.REVIEWS_STATUS || null,
    REVIEWS_STATUS: review.review_status || review.REVIEWS_STATUS || null,
    // responses can come from different keys depending on the query
    hasResponse:
      typeof review.hasResponse === "boolean"
        ? review.hasResponse
        : typeof review.has_response === "boolean"
        ? review.has_response
        : Boolean(review.shop_review_responses?.length),
    has_response:
      typeof review.has_response === "boolean"
        ? review.has_response
        : typeof review.hasResponse === "boolean"
        ? review.hasResponse
        : Boolean(review.shop_review_responses?.length),
    // normalize profile information
    profiles:
      review.profiles ||
      (review.reviewer_name || review.reviewer_avatar
        ? {
            display_name: review.reviewer_name || review.profiles?.display_name,
            avatar_url: review.reviewer_avatar || review.profiles?.avatar_url,
          }
        : null),
  };

  return {
    ...review,
    ...normalized,
    displayRating: "★".repeat(review.rating || 0) + "☆".repeat(5 - (review.rating || 0)),
    shortText: truncateText(review.review_text, 150),
    timeAgo: formatTimeAgo(review.created_at),
    categoryRatings: extractCategoryRatings(review),
    isRecent: isRecentReview(review.created_at),
  };
};

/**
 * Extract category ratings from review
 * @param {Object} review - Review object
 * @returns {Array} Array of category rating objects
 */
export const extractCategoryRatings = (review) => {
  const categories = [
    { key: "product_quality_rating", label: "Product Quality", icon: "📦" },
    { key: "customer_service_rating", label: "Customer Service", icon: "👥" },
    { key: "shipping_speed_rating", label: "Shipping Speed", icon: "🚚" },
    { key: "value_for_money_rating", label: "Value for Money", icon: "💰" },
  ];

  return categories
    .filter((category) => review[category.key])
    .map((category) => ({
      ...category,
      rating: review[category.key],
      displayRating:
        "★".repeat(review[category.key]) + "☆".repeat(5 - review[category.key]),
    }));
};

/**
 * Check if review is recent (within last 7 days)
 * @param {string} createdAt - ISO date string
 * @returns {boolean} Whether review is recent
 */
export const isRecentReview = (createdAt) => {
  if (!createdAt) return false;

  const reviewDate = new Date(createdAt);
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  return reviewDate > weekAgo;
};

/**
 * Truncate text with ellipsis
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated text
 */
export const truncateText = (text, maxLength = 100) => {
  if (!text || text.length <= maxLength) return text || "";
  return text.substring(0, maxLength).trim() + "...";
};

/**
 * Format time ago string
 * @param {string} dateString - ISO date string
 * @returns {string} Human readable time ago
 */
export const formatTimeAgo = (dateString) => {
  if (!dateString) return "";

  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  const intervals = [
    { label: "year", seconds: 31536000 },
    { label: "month", seconds: 2592000 },
    { label: "week", seconds: 604800 },
    { label: "day", seconds: 86400 },
    { label: "hour", seconds: 3600 },
    { label: "minute", seconds: 60 },
  ];

  for (const interval of intervals) {
    const count = Math.floor(diffInSeconds / interval.seconds);
    if (count >= 1) {
      return `${count} ${interval.label}${count > 1 ? "s" : ""} ago`;
    }
  }

  return "Just now";
};

/**
 * Validate review rating value
 * @param {number} rating - Rating value to validate
 * @returns {boolean} Whether rating is valid
 */
export const isValidRating = (rating) => {
  return Number.isInteger(rating) && rating >= 1 && rating <= 5;
};

/**
 * Check if user can edit review
 * @param {Object} review - Review object
 * @param {string} userId - Current user ID
 * @returns {boolean} Whether user can edit review
 */
export const canEditReview = (review, userId) => {
  if (!review || !userId) return false;

  return (
    review.reviewer_id === userId &&
    review.review_status === REVIEW_STATUS.PENDING
  );
};

/**
 * Check if user can respond to review
 * @param {Object} review - Review object
 * @param {string} userId - Current user ID
 * @returns {boolean} Whether user can respond to review
 */
export const canRespondToReview = (review, userId) => {
  if (!review || !userId) return false;

  return (
    review.shops?.user_id === userId &&
    review.review_status === REVIEW_STATUS.APPROVED &&
    !review.shop_review_responses?.length
  );
};

/**
 * Get review status badge props
 * @param {string} status - Review status
 * @returns {Object} Badge styling properties
 */
export const getReviewStatusBadge = (status) => {
  const statusConfig = {
    [REVIEW_STATUS.PENDING]: {
      color: "yellow",
      text: "Pending Review",
      icon: "⏳",
    },
    [REVIEW_STATUS.APPROVED]: {
      color: "green",
      text: "Approved",
      icon: "✅",
    },
    [REVIEW_STATUS.REJECTED]: {
      color: "red",
      text: "Rejected",
      icon: "❌",
    },
    [REVIEW_STATUS.FLAGGED]: {
      color: "orange",
      text: "Flagged",
      icon: "🚩",
    },
    [REVIEW_STATUS.HIDDEN]: {
      color: "gray",
      text: "Hidden",
      icon: "👁️‍🗨️",
    },
  };

  return statusConfig[status] || statusConfig[REVIEW_STATUS.PENDING];
};

/**
 * Sort reviews by various criteria
 * @param {Array} reviews - Array of reviews
 * @param {string} sortBy - Sort field
 * @param {string} order - Sort order (asc/desc)
 * @returns {Array} Sorted reviews
 */
export const sortReviews = (reviews, sortBy = "created_at", order = "desc") => {
  if (!Array.isArray(reviews)) return [];

  const sortedReviews = [...reviews].sort((a, b) => {
    let aValue = a[sortBy];
    let bValue = b[sortBy];

    // Handle date sorting
    if (sortBy === "created_at" || sortBy === "updated_at") {
      aValue = new Date(aValue);
      bValue = new Date(bValue);
    }

    // Handle helpfulness sorting
    if (sortBy === "helpfulness") {
      aValue = a.helpful_count - a.not_helpful_count;
      bValue = b.helpful_count - b.not_helpful_count;
    }

    if (order === "desc") {
      return bValue > aValue ? 1 : -1;
    }
    return aValue > bValue ? 1 : -1;
  });

  return sortedReviews;
};

/**
 * Filter reviews by criteria
 * @param {Array} reviews - Array of reviews
 * @param {Object} filters - Filter criteria
 * @returns {Array} Filtered reviews
 */
export const filterReviews = (reviews, filters = {}) => {
  if (!Array.isArray(reviews)) return [];

  return reviews.filter((review) => {
    // Filter by rating range
    if (filters.minRating && review.rating < filters.minRating) return false;
    if (filters.maxRating && review.rating > filters.maxRating) return false;

    // Filter by verification status
    if (filters.verifiedOnly && !review.is_verified_purchase) return false;

    // Filter by date range
    if (filters.dateFrom) {
      const reviewDate = new Date(review.created_at);
      const fromDate = new Date(filters.dateFrom);
      if (reviewDate < fromDate) return false;
    }

    if (filters.dateTo) {
      const reviewDate = new Date(review.created_at);
      const toDate = new Date(filters.dateTo);
      if (reviewDate > toDate) return false;
    }

    // Filter by search term
    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      const titleMatch = review.title?.toLowerCase().includes(searchLower);
      const textMatch = review.review_text?.toLowerCase().includes(searchLower);
      if (!titleMatch && !textMatch) return false;
    }

    return true;
  });
};

/**
 * Calculate review helpfulness score
 * @param {Object} review - Review object
 * @returns {Object} Helpfulness metrics
 */
export const calculateHelpfulness = (review) => {
  if (!review) return { score: 0, total: 0, percentage: 0 };

  const helpful = review.helpful_count || 0;
  const notHelpful = review.not_helpful_count || 0;
  const total = helpful + notHelpful;

  return {
    score: helpful - notHelpful,
    total,
    percentage: total > 0 ? Math.round((helpful / total) * 100) : 0,
    helpful,
    notHelpful,
  };
};

/**
 * Generate review summary statistics
 * @param {Array} reviews - Array of reviews
 * @returns {Object} Summary statistics
 */
export const generateReviewSummary = (reviews) => {
  if (!Array.isArray(reviews)) return null;

  const approvedReviews = reviews.filter(
    (review) => review.review_status === REVIEW_STATUS.APPROVED
  );

  return {
    total: approvedReviews.length,
    averageRating: calculateAverageRating(approvedReviews),
    distribution: getRatingDistribution(approvedReviews),
    categories: {
      productQuality: calculateAverageRating(
        approvedReviews,
        "product_quality_rating"
      ),
      customerService: calculateAverageRating(
        approvedReviews,
        "customer_service_rating"
      ),
      shippingSpeed: calculateAverageRating(
        approvedReviews,
        "shipping_speed_rating"
      ),
      valueForMoney: calculateAverageRating(
        approvedReviews,
        "value_for_money_rating"
      ),
    },
    verifiedPurchases: approvedReviews.filter((r) => r.is_verified_purchase)
      .length,
    withImages: approvedReviews.filter((r) => r.review_images?.length > 0)
      .length,
    withResponses: approvedReviews.filter(
      (r) => r.shop_review_responses?.length > 0
    ).length,
  };
};

/**
 * Review Constants - Centralized constants for review system
 * Prevents hardcoding and ensures consistency across the application
 */

export const REVIEWS_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
  FLAGGED: "flagged",
  HIDDEN: "hidden",
};

export const REPORTS_REASONS = {
  SPAM: "spam",
  INAPPROPRIATE_LANGUAGE: "inappropriate_language",
  FAKE_REVIEW: "fake_review",
  PERSONAL_ATTACK: "personal_attack",
  OFF_TOPIC: "off_topic",
  COPYRIGHT_VIOLATION: "copyright_violation",
  OTHER: "other",
};

export const RATING_LIMITS = {
  MIN: 1,
  MAX: 5,
};

export const TEXT_LIMITS = {
  TITLE_MIN: 3,
  TITLE_MAX: 200,
  REVIEW_MIN: 10,
  REVIEW_MAX: 5000,
  RESPONSE_MIN: 10,
  RESPONSE_MAX: 2000,
  REPORT_DESCRIPTION_MAX: 1000,
};

export const SORT_OPTIONS = {
  NEWEST: "created_at",
  OLDEST: "created_at",
  HIGHEST_RATED: "rating",
  LOWEST_RATED: "rating",
  MOST_HELPFUL: "helpfulness",
};

export const SORT_ORDERS = {
  ASC: "asc",
  DESC: "desc",
};

export const PAGINATION_LIMITS = {
  DEFAULT: 10,
  MIN: 5,
  MAX: 50,
};

export const REVIEW_CATEGORIES = {
  PRODUCT_QUALITY: {
    key: "product_quality_rating",
    label: "Product Quality",
    icon: "📦",
    description: "Quality and condition of products",
  },
  CUSTOMER_SERVICE: {
    key: "customer_service_rating",
    label: "Customer Service",
    icon: "👥",
    description: "Responsiveness and helpfulness of support",
  },
  SHIPPING_SPEED: {
    key: "shipping_speed_rating",
    label: "Shipping Speed",
    icon: "🚚",
    description: "Speed and reliability of delivery",
  },
  VALUE_FOR_MONEY: {
    key: "value_for_money_rating",
    label: "Value for Money",
    icon: "💰",
    description: "Price compared to product value",
  },
};

export const REPORT_REASON_LABELS = {
  [REPORT_REASONS.SPAM]: "Spam or promotional content",
  [REPORT_REASONS.INAPPROPRIATE_LANGUAGE]: "Inappropriate language",
  [REPORT_REASONS.FAKE_REVIEW]: "Fake or fraudulent review",
  [REPORT_REASONS.PERSONAL_ATTACK]: "Personal attack or harassment",
  [REPORT_REASONS.OFF_TOPIC]: "Off-topic or irrelevant content",
  [REPORT_REASONS.COPYRIGHT_VIOLATION]: "Copyright violation",
  [REPORT_REASONS.OTHER]: "Other reason",
};

export const IMAGE_LIMITS = {
  MAX_FILES: 5,
  MAX_SIZE_MB: 10,
  ALLOWED_TYPES: ["image/jpeg", "image/png", "image/webp"],
};

export const FILTER_PRESETS = {
  ALL: { label: "All Reviews", filters: {} },
  VERIFIED: {
    label: "Verified Purchases",
    filters: { verifiedOnly: true },
  },
  RECENT: {
    label: "Recent (Last 30 Days)",
    filters: {
      dateFrom: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    },
  },
  HIGH_RATED: {
    label: "4+ Stars",
    filters: { minRating: 4 },
  },
  LOW_RATED: {
    label: "2 Stars or Less",
    filters: { maxRating: 2 },
  },
};
