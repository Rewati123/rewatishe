"use client";

/**
 * ListingReviewsOverview
 * Vendor-side overview panel for listing reviews.
 * Mirrors ShopReviewsOverview but uses listing-specific utils.
 */

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import {
  Star,
  TrendingUp,
  TrendingDown,
  Minus,
  ThumbsUp,
  Zap,
  Award,
  AlertTriangle,
} from "lucide-react";
import {
  calculateAverageRating,
  calculateRatingDistribution,
  calculateReviewStats,
  generateReviewInsights,
  formatReviewDate,
  REVIEW_STATUS,
  SENTIMENT,
  getSentimentColor,
  getSentimentEmoji,
} from "@/lib/utils/reviews/listing-reviews";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Detect rating trend by comparing first half vs second half of reviews
 */
function calculateRatingTrend(reviews) {
  if (!reviews || reviews.length < 4) return 0;
  const sorted = [...reviews].sort(
    (a, b) => new Date(a.created_at) - new Date(b.created_at)
  );
  const mid = Math.floor(sorted.length / 2);
  const firstAvg = calculateAverageRating(sorted.slice(0, mid));
  const secondAvg = calculateAverageRating(sorted.slice(mid));
  return Math.round((secondAvg - firstAvg) * 10) / 10;
}

/**
 * Return top 2 rated listing aspects
 * Fields: quality_rating, value_rating, shipping_rating, service_rating
 */
function calculateTopRatedAspects(reviews) {
  if (!reviews || reviews.length === 0) return [];

  const aspects = [
    { key: "quality_rating", label: "Quality" },
    { key: "value_rating", label: "Value" },
    { key: "shipping_rating", label: "Shipping" },
    { key: "service_rating", label: "Service" },
  ];

  return aspects
    .map(({ key, label }) => {
      const rated = reviews.filter(
        (r) => r[key] && typeof r[key] === "number"
      );
      const avg =
        rated.length > 0
          ? Math.round(
              (rated.reduce((s, r) => s + r[key], 0) / rated.length) * 10
            ) / 10
          : 0;
      return { label, rating: avg };
    })
    .filter((a) => a.rating > 0)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 2);
}

/**
 * Return aspects with the lowest average rating (improvement areas)
 */
function calculateImprovementAreas(reviews) {
  if (!reviews || reviews.length === 0) return [];

  const aspects = [
    { key: "quality_rating", label: "Quality" },
    { key: "value_rating", label: "Value" },
    { key: "shipping_rating", label: "Shipping" },
    { key: "service_rating", label: "Service" },
  ];

  return aspects
    .map(({ key, label }) => {
      const rated = reviews.filter(
        (r) => r[key] && typeof r[key] === "number"
      );
      const avg =
        rated.length > 0
          ? Math.round(
              (rated.reduce((s, r) => s + r[key], 0) / rated.length) * 10
            ) / 10
          : 0;
      return { label, rating: avg };
    })
    .filter((a) => a.rating > 0 && a.rating < 4)
    .sort((a, b) => a.rating - b.rating)
    .slice(0, 2);
}

// ─── Star Row ─────────────────────────────────────────────────────────────────
function StarRating({ rating, size = "sm" }) {
  const sizeClass = size === "lg" ? "h-5 w-5" : "h-4 w-4";
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={`${sizeClass} ${
            s <= Math.round(rating)
              ? "text-yellow-400 fill-yellow-400"
              : "text-gray-300"
          }`}
        />
      ))}
    </div>
  );
}

// ─── Loading Skeleton ─────────────────────────────────────────────────────────
function OverviewSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
      <Skeleton className="h-48" />
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
/**
 * @param {{ reviews: Array, analytics: Object|null, loading: boolean }} props
 */
export default function ListingReviewsOverview({ reviews = [], analytics, loading }) {
  const stats = useMemo(() => calculateReviewStats(reviews), [reviews]);
  const distribution = useMemo(() => calculateRatingDistribution(reviews), [reviews]);
  const avgRating = useMemo(() => calculateAverageRating(reviews), [reviews]);
  const trend = useMemo(() => calculateRatingTrend(reviews), [reviews]);
  const topAspects = useMemo(() => calculateTopRatedAspects(reviews), [reviews]);
  const improvements = useMemo(() => calculateImprovementAreas(reviews), [reviews]);

  const insights = useMemo(() => {
    if (!analytics) return [];
    return generateReviewInsights(analytics);
  }, [analytics]);

  if (loading) return <OverviewSkeleton />;

  const total = reviews.length;
  const approvedCount = reviews.filter(
    (r) => r.review_status === REVIEW_STATUS.APPROVED
  ).length;
  const pendingCount = reviews.filter(
    (r) => r.review_status === REVIEW_STATUS.PENDING
  ).length;
  const withRepliesCount = reviews.filter(
    (r) => r.reply_count > 0 || (Array.isArray(r.replies) && r.replies.length > 0)
  ).length;

  const TrendIcon =
    trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : Minus;
  const trendColor =
    trend > 0 ? "text-green-600" : trend < 0 ? "text-red-500" : "text-gray-400";

  return (
    <div className="space-y-6">
      {/* Summary Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Average Rating */}
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-gray-500 mb-1">Avg Rating</p>
            <div className="flex items-end gap-2">
              <span className="text-2xl font-bold">
                {avgRating > 0 ? avgRating.toFixed(1) : "—"}
              </span>
              <Star className="h-5 w-5 text-yellow-400 fill-yellow-400 mb-0.5" />
            </div>
            <div className="flex items-center gap-1 mt-1">
              <TrendIcon className={`h-3.5 w-3.5 ${trendColor}`} />
              <span className={`text-xs ${trendColor}`}>
                {trend > 0 ? `+${trend}` : trend !== 0 ? trend : "Stable"}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Total Reviews */}
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-gray-500 mb-1">Total Reviews</p>
            <p className="text-2xl font-bold">{total}</p>
            <p className="text-xs text-gray-500 mt-1">
              {approvedCount} approved
            </p>
          </CardContent>
        </Card>

        {/* Pending */}
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-gray-500 mb-1">Pending</p>
            <p className="text-2xl font-bold">{pendingCount}</p>
            <p className="text-xs text-gray-500 mt-1">awaiting review</p>
          </CardContent>
        </Card>

        {/* Replied */}
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-gray-500 mb-1">Replied</p>
            <p className="text-2xl font-bold">{withRepliesCount}</p>
            <p className="text-xs text-gray-500 mt-1">
              {total > 0
                ? `${Math.round((withRepliesCount / total) * 100)}% replied`
                : "no data"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Rating Distribution + Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Distribution */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">
              Rating Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = distribution[star] || 0;
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-3">
                  <div className="flex items-center gap-1 w-10 shrink-0">
                    <span className="text-xs text-gray-600">{star}</span>
                    <Star className="h-3 w-3 text-yellow-400 fill-yellow-400" />
                  </div>
                  <Progress value={pct} className="h-2 flex-1" />
                  <span className="text-xs text-gray-500 w-8 text-right">
                    {count}
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Highlights */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Highlights</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Top Aspects */}
            {topAspects.length > 0 && (
              <div>
                <p className="text-xs font-medium text-gray-500 mb-2 flex items-center gap-1">
                  <Award className="h-3.5 w-3.5 text-yellow-500" />
                  Top Rated Aspects
                </p>
                <div className="space-y-1">
                  {topAspects.map((aspect) => (
                    <div
                      key={aspect.label}
                      className="flex items-center justify-between"
                    >
                      <span className="text-sm text-gray-700">
                        {aspect.label}
                      </span>
                      <div className="flex items-center gap-1">
                        <StarRating rating={aspect.rating} />
                        <span className="text-xs text-gray-500">
                          {aspect.rating}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Improvement Areas */}
            {improvements.length > 0 && (
              <div>
                <p className="text-xs font-medium text-gray-500 mb-2 flex items-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5 text-orange-500" />
                  Needs Improvement
                </p>
                <div className="space-y-1">
                  {improvements.map((aspect) => (
                    <div
                      key={aspect.label}
                      className="flex items-center justify-between"
                    >
                      <span className="text-sm text-gray-700">
                        {aspect.label}
                      </span>
                      <div className="flex items-center gap-1">
                        <StarRating rating={aspect.rating} />
                        <span className="text-xs text-gray-500">
                          {aspect.rating}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Helpfulness */}
            {stats.averageHelpfulness > 0 && (
              <div className="flex items-center gap-2 pt-1 border-t">
                <ThumbsUp className="h-4 w-4 text-blue-500" />
                <span className="text-sm text-gray-700">
                  {stats.averageHelpfulness}% find reviews helpful
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Insights */}
      {insights.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Zap className="h-4 w-4 text-purple-500" />
              Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {insights.map((insight, idx) => (
              <div key={idx} className="flex gap-3 p-3 rounded-lg bg-gray-50">
                <span className="text-lg leading-none">
                  {getSentimentEmoji(
                    insight.type === "positive"
                      ? SENTIMENT.POSITIVE
                      : insight.type === "negative"
                      ? SENTIMENT.NEGATIVE
                      : SENTIMENT.NEUTRAL
                  )}
                </span>
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    {insight.title}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {insight.description}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Empty state */}
      {total === 0 && !loading && (
        <Card>
          <CardContent className="py-12 text-center">
            <Star className="h-10 w-10 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 text-sm">No listing reviews yet.</p>
            <p className="text-gray-400 text-xs mt-1">
              Reviews will appear here once customers submit them.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
