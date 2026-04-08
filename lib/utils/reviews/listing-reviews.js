/**
 * Reviews Utility Functions
 * Location: lib/utils/reviews.js
 *
 * Helper functions following SHEconomy coding standards:
 * - Formatting, sanitizing, and preparing review data
 * - Analytics and insights generation
 * - Security-conscious data handling
 * - Performance-optimized operations
 * - Accessibility-friendly formatting
 */

// Simple console logger for client-side (winston is server-side only)
const logger = {
  info: (message, meta) => console.log(`[INFO] ${message}`, meta || ""),
  warn: (message, meta) => console.warn(`[WARN] ${message}`, meta || ""),
  error: (message, meta) => console.error(`[ERROR] ${message}`, meta || ""),
};

// ===================================
// CONSTANTS
// ===================================

export const REVIEW_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
  FLAGGED: "flagged",
  HIDDEN: "hidden",
  SPAM: "spam",
};

export const REVIEW_TYPE = {
  LISTING: "listing",
  VARIATION: "variation",
  SERVICE: "service",
};

export const SENTIMENT = {
  VERY_POSITIVE: "very_positive",
  POSITIVE: "positive",
  NEUTRAL: "neutral",
  NEGATIVE: "negative",
  VERY_NEGATIVE: "very_negative",
};

export const REPORT_REASONS = {
  SPAM: "spam",
  FAKE_REVIEW: "fake_review",
  INAPPROPRIATE_LANGUAGE: "inappropriate_language",
  PERSONAL_ATTACK: "personal_attack",
  OFF_TOPIC: "off_topic",
  COPYRIGHT_VIOLATION: "copyright_violation",
  HARASSMENT: "harassment",
  MISLEADING: "misleading",
  OTHER: "other",
};

export const SORT_OPTIONS = [
  { value: "created_at", label: "Newest First", order: "desc" },
  { value: "created_at", label: "Oldest First", order: "asc" },
  { value: "rating", label: "Highest Rated", order: "desc" },
  { value: "rating", label: "Lowest Rated", order: "asc" },
  { value: "helpfulness", label: "Most Helpful", order: "desc" },
  { value: "replies", label: "Most Discussed", order: "desc" },
];

export const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};

export const SENTIMENT_LABELS = {
  [SENTIMENT.VERY_POSITIVE]: "Very Positive",
  [SENTIMENT.POSITIVE]: "Positive",
  [SENTIMENT.NEUTRAL]: "Neutral",
  [SENTIMENT.NEGATIVE]: "Negative",
  [SENTIMENT.VERY_NEGATIVE]: "Very Negative",
};

export const STATUS_COLORS = {
  [REVIEW_STATUS.PENDING]: "yellow",
  [REVIEW_STATUS.APPROVED]: "green",
  [REVIEW_STATUS.REJECTED]: "red",
  [REVIEW_STATUS.FLAGGED]: "orange",
  [REVIEW_STATUS.HIDDEN]: "gray",
  [REVIEW_STATUS.SPAM]: "red",
};

// ===================================
// FORMATTING FUNCTIONS
// ===================================

/**
 * Format review rating with stars and accessibility
 * @param {number} rating - Rating value (1-5)
 * @param {boolean} showNumber - Whether to show numeric rating
 * @param {Object} options - Formatting options
 * @returns {Object} Formatted rating object with accessibility
 */
export function formatRating(rating, showNumber = true, options = {}) {
  try {
    if (!rating || rating < 1 || rating > 5) {
      return {
        stars: "☆☆☆☆☆",
        text: showNumber ? "Unrated" : "",
        ariaLabel: "No rating",
        value: 0,
      };
    }

    const cacheKey = `rating_${rating}_${showNumber}`;
    if (formatCache.has(cacheKey)) {
      return formatCache.get(cacheKey);
    }

    const fullStars = "★".repeat(Math.floor(rating));
    const halfStar = rating % 1 >= 0.5 ? "½" : "";
    const emptyStars = "☆".repeat(5 - Math.ceil(rating));

    const stars = fullStars + halfStar + emptyStars;
    const text = showNumber ? `${rating} out of 5 stars` : "";
    const ariaLabel = `${rating} out of 5 stars`;

    const result = {
      stars,
      text: showNumber ? `(${rating})` : "",
      ariaLabel,
      value: rating,
      fullText: text,
    };

    formatCache.set(cacheKey, result);
    clearCacheIfNeeded();

    return result;
  } catch (error) {
    logger.warn("Error formatting rating", { rating, error: error.message });
    return {
      stars: "☆☆☆☆☆",
      text: "Error",
      ariaLabel: "Rating unavailable",
      value: 0,
    };
  }
}

/**
 * Format rating for display with colors
 * @param {number} rating - Rating value
 * @returns {Object} Rating display object
 */
export function formatRatingDisplay(rating) {
  const colors = {
    1: "text-red-500",
    2: "text-orange-500",
    3: "text-yellow-500",
    4: "text-green-500",
    5: "text-green-600",
  };

  return {
    value: rating,
    label: RATING_LABELS[rating] || "Unrated",
    stars: formatRating(rating, false),
    color: colors[rating] || "text-gray-400",
  };
}

/**
 * Format review date for display
 * @param {string|Date} date - Review date
 * @returns {string} Formatted date string
 */
export function formatReviewDate(date) {
  if (!date) return "";

  const reviewDate = new Date(date);
  const now = new Date();
  const diffTime = Math.abs(now - reviewDate);
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
    if (diffHours === 0) {
      const diffMinutes = Math.floor(diffTime / (1000 * 60));
      return diffMinutes < 1 ? "Just now" : `${diffMinutes}m ago`;
    }
    return `${diffHours}h ago`;
  } else if (diffDays === 1) {
    return "Yesterday";
  } else if (diffDays < 7) {
    return `${diffDays} days ago`;
  } else if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks} week${weeks > 1 ? "s" : ""} ago`;
  } else if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return `${months} month${months > 1 ? "s" : ""} ago`;
  } else {
    return reviewDate.toLocaleDateString();
  }
}

/**
 * Format review status for display
 * @param {string} status - Review status
 * @returns {Object} Status display object
 */
export function formatReviewStatus(status) {
  const statusLabels = {
    [REVIEW_STATUS.PENDING]: "Pending Review",
    [REVIEW_STATUS.APPROVED]: "Approved",
    [REVIEW_STATUS.REJECTED]: "Rejected",
    [REVIEW_STATUS.FLAGGED]: "Flagged",
    [REVIEW_STATUS.HIDDEN]: "Hidden",
    [REVIEW_STATUS.SPAM]: "Spam",
  };

  return {
    value: status,
    label: statusLabels[status] || status,
    color: STATUS_COLORS[status] || "gray",
  };
}

/**
 * Format helpfulness ratio as percentage
 * @param {number} helpful - Helpful votes
 * @param {number} notHelpful - Not helpful votes
 * @returns {string} Formatted percentage
 */
export function formatHelpfulnessRatio(helpful = 0, notHelpful = 0) {
  const total = helpful + notHelpful;
  if (total === 0) return "0%";

  const percentage = Math.round((helpful / total) * 100);
  return `${percentage}%`;
}

/**
 * Format review text with truncation
 * @param {string} text - Review text
 * @param {number} maxLength - Maximum length
 * @param {boolean} preserveWords - Whether to preserve word boundaries
 * @returns {string} Formatted text
 */
export function formatReviewText(text, maxLength = 150, preserveWords = true) {
  if (!text || text.length <= maxLength) {
    return text;
  }

  if (preserveWords) {
    const truncated = text.substring(0, maxLength);
    const lastSpaceIndex = truncated.lastIndexOf(" ");
    return lastSpaceIndex > 0
      ? truncated.substring(0, lastSpaceIndex) + "..."
      : truncated + "...";
  }

  return text.substring(0, maxLength) + "...";
}

// ===================================
// VALIDATION FUNCTIONS
// ===================================

/**
 * Validate review data with comprehensive checks
 * @param {Object} reviewData - Review data to validate
 * @returns {Object} Validation result with detailed errors
 */
export function validateReviewData(reviewData) {
  const errors = {};
  const warnings = [];

  try {
    // Required fields validation
    if (!reviewData.listing_id) {
      errors.listing_id = "Listing ID is required";
    } else if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        reviewData.listing_id
      )
    ) {
      errors.listing_id = "Invalid listing ID format";
    }

    if (
      !reviewData.rating ||
      !Number.isInteger(reviewData.rating) ||
      reviewData.rating < 1 ||
      reviewData.rating > 5
    ) {
      errors.rating = "Rating must be a whole number between 1 and 5";
    }

    if (!reviewData.review_text || typeof reviewData.review_text !== "string") {
      errors.review_text = "Review text is required";
    } else {
      const trimmedText = reviewData.review_text.trim();
      if (trimmedText.length < 10) {
        errors.review_text = "Review text must be at least 10 characters";
      } else if (trimmedText.length > UTILS_CONFIG.MAX_TEXT_LENGTH) {
        errors.review_text = `Review text cannot exceed ${UTILS_CONFIG.MAX_TEXT_LENGTH} characters`;
      }

      // Content quality warnings
      if (trimmedText.length < 20) {
        warnings.push("Consider adding more detail to help other customers");
      }

      // Check for potential spam patterns
      const repeatedChars = /(.)\1{4,}/.test(trimmedText);
      const allCaps =
        trimmedText.length > 20 && trimmedText === trimmedText.toUpperCase();

      if (repeatedChars) {
        warnings.push("Review contains repeated characters");
      }

      if (allCaps) {
        warnings.push("Consider using normal capitalization");
      }
    }

    // Optional fields validation
    if (reviewData.title && typeof reviewData.title === "string") {
      const trimmedTitle = reviewData.title.trim();
      if (trimmedTitle.length > UTILS_CONFIG.MAX_TITLE_LENGTH) {
        errors.title = `Title cannot exceed ${UTILS_CONFIG.MAX_TITLE_LENGTH} characters`;
      } else if (trimmedTitle.length > 0 && trimmedTitle.length < 3) {
        errors.title = "Title must be at least 3 characters if provided";
      }
    }

    // Validate detailed ratings if provided
    const detailedRatings = [
      "quality_rating",
      "value_rating",
      "shipping_rating",
      "service_rating",
    ];
    detailedRatings.forEach((field) => {
      if (reviewData[field] !== undefined) {
        if (
          !Number.isInteger(reviewData[field]) ||
          reviewData[field] < 1 ||
          reviewData[field] > 5
        ) {
          errors[field] = "Rating must be a whole number between 1 and 5";
        }
      }
    });

    // Validate media attachments
    if (reviewData.review_images && Array.isArray(reviewData.review_images)) {
      if (reviewData.review_images.length > 5) {
        errors.review_images = "Maximum 5 images allowed";
      }

      reviewData.review_images.forEach((image, index) => {
        if (!image.url || typeof image.url !== "string") {
          errors[`review_images[${index}].url`] = "Image URL is required";
        } else if (!/^https?:\/\/.+/.test(image.url)) {
          errors[`review_images[${index}].url`] = "Invalid image URL format";
        }
      });
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
      warnings,
      summary: {
        errorCount: Object.keys(errors).length,
        warningCount: warnings.length,
        hasRequired: !!(
          reviewData.listing_id &&
          reviewData.rating &&
          reviewData.review_text
        ),
      },
    };
  } catch (error) {
    logger.error("Review validation error", {
      error: error.message,
      reviewData,
    });
    return {
      isValid: false,
      errors: { general: "Validation failed due to unexpected error" },
      warnings: [],
      summary: { errorCount: 1, warningCount: 0, hasRequired: false },
    };
  }
}

/**
 * Validate reply data
 * @param {Object} replyData - Reply data to validate
 * @returns {Object} Validation result
 */
export function validateReplyData(replyData) {
  const errors = {};

  if (!replyData.review_id) {
    errors.review_id = "Review ID is required";
  }

  if (!replyData.reply_text || replyData.reply_text.trim().length < 5) {
    errors.reply_text = "Reply must be at least 5 characters";
  }

  if (replyData.reply_text && replyData.reply_text.length > 1000) {
    errors.reply_text = "Reply cannot exceed 1000 characters";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

// ===================================
// ANALYTICS FUNCTIONS
// ===================================

/**
 * Calculate average rating from reviews with proper validation
 * @param {Array} reviews - Array of reviews
 * @returns {number} Average rating (0-5, rounded to 1 decimal)
 */
export function calculateAverageRating(reviews) {
  if (!reviews || !Array.isArray(reviews) || reviews.length === 0) {
    return 0;
  }

  const validRatings = reviews
    .map((review) => review?.rating)
    .filter(
      (rating) =>
        typeof rating === "number" &&
        rating >= 1 &&
        rating <= 5 &&
        !isNaN(rating)
    );

  if (validRatings.length === 0) {
    return 0;
  }

  const sum = validRatings.reduce((total, rating) => total + rating, 0);
  return Math.round((sum / validRatings.length) * 10) / 10; // Round to 1 decimal place
}

/**
 * Calculate rating distribution histogram with validation
 * @param {Array} reviews - Array of reviews
 * @returns {Object} Rating distribution (1-5 star counts)
 */
export function calculateRatingDistribution(reviews) {
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  if (!reviews || !Array.isArray(reviews) || reviews.length === 0) {
    return distribution;
  }

  reviews.forEach((review) => {
    const rating = review?.rating;
    if (typeof rating === "number" && rating >= 1 && rating <= 5) {
      const roundedRating = Math.round(rating);
      if (distribution.hasOwnProperty(roundedRating)) {
        distribution[roundedRating]++;
      }
    }
  });

  return distribution;
}

/**
 * Calculate review statistics with error handling and caching
 * @param {Array} reviews - Array of reviews
 * @param {Object} options - Calculation options
 * @returns {Object} Comprehensive review statistics
 */
export function calculateReviewStats(reviews, options = {}) {
  try {
    if (!reviews || !Array.isArray(reviews) || reviews.length === 0) {
      return {
        total: 0,
        averageRating: 0,
        distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        verifiedPercentage: 0,
        withImagesPercentage: 0,
        averageLength: 0,
        averageHelpfulness: 0,
        sentiment: {
          positive: 0,
          neutral: 0,
          negative: 0,
        },
        trends: {
          ratingTrend: 0,
          volumeTrend: 0,
        },
      };
    }

    const cacheKey = `stats_${reviews.length}_${reviews[0]?.id || "unknown"}`;
    if (formatCache.has(cacheKey) && !options.skipCache) {
      return formatCache.get(cacheKey);
    }

    const total = reviews.length;
    const validReviews = reviews.filter((r) => r && typeof r === "object");

    // Basic calculations
    const averageRating = calculateAverageRating(validReviews);
    const distribution = calculateRatingDistribution(validReviews);

    // Advanced metrics
    const verifiedCount = validReviews.filter(
      (r) => r.is_verified_purchase
    ).length;
    const withImagesCount = validReviews.filter(
      (r) =>
        r.review_images &&
        Array.isArray(r.review_images) &&
        r.review_images.length > 0
    ).length;

    const totalLength = validReviews.reduce(
      (sum, r) => sum + (r.review_text?.length || 0),
      0
    );
    const averageLength = total > 0 ? Math.round(totalLength / total) : 0;

    // Helpfulness calculation
    const totalHelpfulness = validReviews.reduce((sum, r) => {
      const helpfulVotes = r.helpful_count || 0;
      const totalVotes = helpfulVotes + (r.not_helpful_count || 0);
      return sum + (totalVotes > 0 ? helpfulVotes / totalVotes : 0);
    }, 0);
    const averageHelpfulness =
      total > 0 ? Math.round((totalHelpfulness / total) * 100) : 0;

    // Sentiment analysis
    const sentiment = calculateSentimentDistribution(validReviews);

    // Trends (simplified - could be enhanced with time series analysis)
    const trends = calculateTrends(validReviews);

    const stats = {
      total,
      averageRating,
      distribution,
      verifiedPercentage:
        total > 0 ? Math.round((verifiedCount / total) * 100) : 0,
      withImagesPercentage:
        total > 0 ? Math.round((withImagesCount / total) * 100) : 0,
      averageLength,
      averageHelpfulness,
      sentiment,
      trends,
      calculatedAt: Date.now(),
    };

    // Cache the result
    formatCache.set(cacheKey, stats);
    clearCacheIfNeeded();

    return stats;
  } catch (error) {
    logger.error("Error calculating review stats", {
      error: error.message,
      reviewCount: reviews?.length,
    });

    // Return safe defaults on error
    return {
      total: 0,
      averageRating: 0,
      distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      verifiedPercentage: 0,
      withImagesPercentage: 0,
      averageLength: 0,
      averageHelpfulness: 0,
      sentiment: { positive: 0, neutral: 0, negative: 0 },
      trends: { ratingTrend: 0, volumeTrend: 0 },
      error: "Calculation failed",
    };
  }
}

/**
 * Calculate sentiment distribution from reviews
 * @param {Array} reviews - Array of reviews
 * @returns {Object} Sentiment distribution
 */
function calculateSentimentDistribution(reviews) {
  const sentiment = { positive: 0, neutral: 0, negative: 0 };

  reviews.forEach((review) => {
    if (review.auto_sentiment) {
      switch (review.auto_sentiment) {
        case "very_positive":
        case "positive":
          sentiment.positive++;
          break;
        case "neutral":
          sentiment.neutral++;
          break;
        case "negative":
        case "very_negative":
          sentiment.negative++;
          break;
      }
    } else {
      // Fallback: use rating to infer sentiment
      const rating = review.rating || 0;
      if (rating >= 4) {
        sentiment.positive++;
      } else if (rating === 3) {
        sentiment.neutral++;
      } else if (rating > 0) {
        sentiment.negative++;
      }
    }
  });

  return sentiment;
}

/**
 * Calculate basic trends from review data
 * @param {Array} reviews - Array of reviews with dates
 * @returns {Object} Trend indicators
 */
function calculateTrends(reviews) {
  try {
    if (reviews.length < 2) {
      return { ratingTrend: 0, volumeTrend: 0 };
    }

    // Sort reviews by date
    const sortedReviews = reviews
      .filter((r) => r.created_at)
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

    if (sortedReviews.length < 2) {
      return { ratingTrend: 0, volumeTrend: 0 };
    }

    const midpoint = Math.floor(sortedReviews.length / 2);
    const firstHalf = sortedReviews.slice(0, midpoint);
    const secondHalf = sortedReviews.slice(midpoint);

    const firstHalfAvg = calculateAverageRating(firstHalf);
    const secondHalfAvg = calculateAverageRating(secondHalf);

    const ratingTrend = secondHalfAvg - firstHalfAvg;

    // Volume trend (simplified)
    const volumeTrend = secondHalf.length - firstHalf.length;

    return {
      ratingTrend: Math.round(ratingTrend * 100) / 100,
      volumeTrend,
    };
  } catch (error) {
    logger.warn("Error calculating trends", { error: error.message });
    return { ratingTrend: 0, volumeTrend: 0 };
  }
}

/**
 * Generate review insights from analytics data
 * @param {Object} analytics - Analytics data
 * @returns {Array} Array of insights
 */
export function generateReviewInsights(analytics) {
  const insights = [];

  if (!analytics || !analytics.total_reviews) {
    return insights;
  }

  const {
    total_reviews,
    average_rating,
    rating_distribution,
    verified_percentage,
    trends,
  } = analytics;

  // Rating insights
  if (average_rating >= 4.5) {
    insights.push({
      type: "positive",
      title: "Excellent Ratings",
      description: `Your average rating of ${average_rating} stars is excellent! Keep up the great work.`,
    });
  } else if (average_rating < 3.0) {
    insights.push({
      type: "warning",
      title: "Rating Concern",
      description: `Your average rating of ${average_rating} stars needs attention. Consider addressing common concerns in reviews.`,
    });
  }

  // Verification insights
  if (verified_percentage >= 80) {
    insights.push({
      type: "positive",
      title: "High Verification Rate",
      description: `${verified_percentage}% of your reviews are from verified purchases, which builds trust with customers.`,
    });
  } else if (verified_percentage < 50) {
    insights.push({
      type: "info",
      title: "Verification Opportunity",
      description: `Only ${verified_percentage}% of reviews are verified. Encourage customers who purchased to leave reviews.`,
    });
  }

  // Distribution insights
  const distribution = rating_distribution || {};
  const lowRatings = (distribution["1"] || 0) + (distribution["2"] || 0);
  const lowRatingPercentage =
    total_reviews > 0 ? Math.round((lowRatings / total_reviews) * 100) : 0;

  if (lowRatingPercentage > 20) {
    insights.push({
      type: "warning",
      title: "High Low-Rating Percentage",
      description: `${lowRatingPercentage}% of your reviews are 2 stars or below. Review common complaints to improve.`,
    });
  }

  // Trend insights
  if (trends && trends.review_velocity) {
    if (trends.review_velocity > 1) {
      insights.push({
        type: "positive",
        title: "Active Review Activity",
        description: `You're receiving ${trends.review_velocity} reviews per day on average. Great customer engagement!`,
      });
    } else if (trends.review_velocity < 0.1) {
      insights.push({
        type: "info",
        title: "Low Review Activity",
        description:
          "Consider following up with customers to encourage more reviews.",
      });
    }
  }

  return insights;
}

// ===================================
// FILTERING FUNCTIONS
// ===================================

/**
 * Build filter query string for URLs
 * @param {Object} filters - Filter object
 * @returns {string} Query string
 */
export function buildFilterQuery(filters) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== null && value !== "" && value !== false) {
      if (Array.isArray(value) && value.length > 0) {
        params.append(key, value.join(","));
      } else if (!Array.isArray(value)) {
        params.append(key, value.toString());
      }
    }
  });

  return params.toString();
}

/**
 * Parse filter query string
 * @param {string} queryString - Query string
 * @returns {Object} Parsed filters
 */
export function parseFilterQuery(queryString) {
  const params = new URLSearchParams(queryString);
  const filters = {};

  for (const [key, value] of params.entries()) {
    if (
      key.includes("rating") ||
      key.includes("status") ||
      key.includes("sentiment")
    ) {
      // Handle array values
      filters[key] = value.split(",");
    } else if (
      key === "verified_only" ||
      key === "has_images" ||
      key === "has_replies"
    ) {
      // Handle boolean values
      filters[key] = value === "true";
    } else if (
      key === "limit" ||
      key === "offset" ||
      key === "min_helpfulness"
    ) {
      // Handle numeric values
      filters[key] = parseInt(value, 10);
    } else {
      filters[key] = value;
    }
  }

  return filters;
}

/**
 * Get filter summary for display
 * @param {Object} filters - Active filters
 * @returns {Array} Filter summary array
 */
export function getFilterSummary(filters) {
  const summary = [];

  if (filters.rating && filters.rating.length > 0) {
    const ratings = filters.rating
      .map((r) => `${r} star${r > 1 ? "s" : ""}`)
      .join(", ");
    summary.push(`Rating: ${ratings}`);
  }

  if (filters.status && filters.status.length > 0) {
    const statuses = filters.status
      .map((s) => formatReviewStatus(s).label)
      .join(", ");
    summary.push(`Status: ${statuses}`);
  }

  if (filters.verified_only) {
    summary.push("Verified purchases only");
  }

  if (filters.has_images) {
    summary.push("With images");
  }

  if (filters.has_replies) {
    summary.push("With replies");
  }

  if (filters.search_term) {
    summary.push(`Search: "${filters.search_term}"`);
  }

  if (filters.date_from || filters.date_to) {
    const from = filters.date_from
      ? new Date(filters.date_from).toLocaleDateString()
      : "beginning";
    const to = filters.date_to
      ? new Date(filters.date_to).toLocaleDateString()
      : "now";
    summary.push(`Date: ${from} - ${to}`);
  }

  return summary;
}

// ===================================
// EXPORT UTILITIES
// ===================================

/**
 * Prepare review data for export
 * @param {Array} reviews - Array of reviews
 * @param {string} format - Export format ('csv', 'json')
 * @returns {string} Formatted export data
 */
export function prepareReviewExport(reviews, format = "csv") {
  if (!reviews || reviews.length === 0) {
    return format === "csv" ? "" : "[]";
  }

  const exportData = reviews.map((review) => ({
    id: review.id,
    listing_title: review.listing?.title || "",
    rating: review.rating,
    title: review.title || "",
    review_text: review.review_text,
    reviewer: review.reviewer?.username || "Anonymous",
    is_verified_purchase: review.is_verified_purchase,
    status: review.review_status,
    helpful_count: review.helpful_count,
    not_helpful_count: review.not_helpful_count,
    reply_count: review.reply_count,
    created_at: review.created_at,
    sentiment: review.auto_sentiment || "",
  }));

  if (format === "json") {
    return JSON.stringify(exportData, null, 2);
  }

  // CSV format
  const headers = Object.keys(exportData[0]);
  const csvContent = [
    headers.join(","),
    ...exportData.map((row) =>
      headers
        .map((header) => {
          const value = row[header];
          // Escape commas and quotes in CSV
          if (
            typeof value === "string" &&
            (value.includes(",") || value.includes('"'))
          ) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        })
        .join(",")
    ),
  ].join("\n");

  return csvContent;
}

// ===================================
// SENTIMENT ANALYSIS HELPERS
// ===================================

/**
 * Get sentiment color class
 * @param {string} sentiment - Sentiment value
 * @returns {string} CSS color class
 */
export function getSentimentColor(sentiment) {
  const colors = {
    [SENTIMENT.VERY_POSITIVE]: "text-green-600",
    [SENTIMENT.POSITIVE]: "text-green-500",
    [SENTIMENT.NEUTRAL]: "text-gray-500",
    [SENTIMENT.NEGATIVE]: "text-red-500",
    [SENTIMENT.VERY_NEGATIVE]: "text-red-600",
  };

  return colors[sentiment] || "text-gray-400";
}

/**
 * Get sentiment emoji
 * @param {string} sentiment - Sentiment value
 * @returns {string} Emoji representation
 */
export function getSentimentEmoji(sentiment) {
  const emojis = {
    [SENTIMENT.VERY_POSITIVE]: "😍",
    [SENTIMENT.POSITIVE]: "😊",
    [SENTIMENT.NEUTRAL]: "😐",
    [SENTIMENT.NEGATIVE]: "😞",
    [SENTIMENT.VERY_NEGATIVE]: "😡",
  };

  return emojis[sentiment] || "❓";
}

// Default export object with all utilities
export default {
  REVIEW_STATUS,
  REVIEW_TYPE,
  SENTIMENT,
  REPORT_REASONS,
  SORT_OPTIONS,
  RATING_LABELS,
  SENTIMENT_LABELS,
  STATUS_COLORS,
  formatRating,
  formatRatingDisplay,
  formatReviewDate,
  formatReviewStatus,
  formatHelpfulnessRatio,
  formatReviewText,
  validateReviewData,
  validateReplyData,
  calculateAverageRating,
  calculateRatingDistribution,
  calculateReviewStats,
  generateReviewInsights,
  buildFilterQuery,
  parseFilterQuery,
  getFilterSummary,
  prepareReviewExport,
  getSentimentColor,
  getSentimentEmoji,
};
