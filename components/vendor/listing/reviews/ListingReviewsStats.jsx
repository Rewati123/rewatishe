"use client";

/**
 * ListingReviewsStats
 * Detailed statistics panel for listing reviews.
 * Mirrors ShopReviewsStats but uses listing category fields
 * (quality_rating, value_rating, shipping_rating, service_rating).
 */

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Star,
  TrendingUp,
  TrendingDown,
  Minus,
  Package,
  DollarSign,
  Truck,
  HeadphonesIcon,
  CheckCircle,
  Image as ImageIcon,
  MessageSquare,
} from "lucide-react";
import {
  calculateAverageRating,
  calculateReviewStats,
  formatHelpfulnessRatio,
  REVIEW_STATUS,
} from "@/lib/utils/reviews/listing-reviews";

// ─── Category config ──────────────────────────────────────────────────────────
const CATEGORY_META = [
  {
    key: "quality_rating",
    label: "Quality",
    icon: Package,
    color: "text-blue-500",
    bg: "bg-blue-50",
  },
  {
    key: "value_rating",
    label: "Value for Money",
    icon: DollarSign,
    color: "text-green-500",
    bg: "bg-green-50",
  },
  {
    key: "shipping_rating",
    label: "Shipping",
    icon: Truck,
    color: "text-orange-500",
    bg: "bg-orange-50",
  },
  {
    key: "service_rating",
    label: "Customer Service",
    icon: HeadphonesIcon,
    color: "text-purple-500",
    bg: "bg-purple-50",
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function calcCategoryAvg(reviews, key) {
  const rated = reviews.filter(
    (r) => r[key] && typeof r[key] === "number" && r[key] >= 1 && r[key] <= 5
  );
  if (rated.length === 0) return null;
  return (
    Math.round((rated.reduce((s, r) => s + r[key], 0) / rated.length) * 10) /
    10
  );
}

function StarRow({ rating }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={`h-3.5 w-3.5 ${
            s <= Math.round(rating)
              ? "text-yellow-400 fill-yellow-400"
              : "text-gray-300"
          }`}
        />
      ))}
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-2 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-36" />
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
/**
 * @param {{ reviews: Array, loading: boolean }} props
 */
export default function ListingReviewsStats({ reviews = [], loading = false }) {
  const stats = useMemo(() => calculateReviewStats(reviews), [reviews]);
  const avgRating = useMemo(() => calculateAverageRating(reviews), [reviews]);

  const categoryRatings = useMemo(() =>
    CATEGORY_META.map((meta) => ({
      ...meta,
      avg: calcCategoryAvg(reviews, meta.key),
    })), [reviews]);

  // Quick stats
  const total = reviews.length;
  const verifiedCount = reviews.filter((r) => r.is_verified_purchase).length;
  const withImagesCount = reviews.filter(
    (r) =>
      Array.isArray(r.review_images) && r.review_images.length > 0
  ).length;
  const withRepliesCount = reviews.filter(
    (r) => r.reply_count > 0 || (Array.isArray(r.replies) && r.replies.length > 0)
  ).length;
  const pendingCount = reviews.filter(
    (r) => r.review_status === REVIEW_STATUS.PENDING
  ).length;

  const trend = stats.trends?.ratingTrend ?? 0;
  const TrendIcon =
    trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : Minus;
  const trendColor =
    trend > 0 ? "text-green-600" : trend < 0 ? "text-red-500" : "text-gray-400";

  if (loading) return <StatsSkeleton />;

  return (
    <div className="space-y-5">
      {/* Category Ratings */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">
            Category Ratings
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {categoryRatings.map(({ key, label, icon: Icon, color, bg, avg }) => (
            <div
              key={key}
              className={`flex items-center gap-3 p-3 rounded-lg ${bg}`}
            >
              <div className={`p-2 rounded-md bg-white/70 ${color}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-gray-700 truncate">
                  {label}
                </p>
                {avg !== null ? (
                  <div className="flex items-center gap-2 mt-0.5">
                    <StarRow rating={avg} />
                    <span className="text-xs font-semibold text-gray-800">
                      {avg}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 mt-0.5">No data</p>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Overall Summary */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            Overall Summary
            {trend !== 0 && (
              <span className={`flex items-center gap-0.5 text-xs ${trendColor}`}>
                <TrendIcon className="h-3.5 w-3.5" />
                {trend > 0 ? `+${trend}` : trend}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3 mb-4">
            <span className="text-4xl font-bold text-gray-900">
              {avgRating > 0 ? avgRating.toFixed(1) : "—"}
            </span>
            <div>
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`h-5 w-5 ${
                      s <= Math.round(avgRating)
                        ? "text-yellow-400 fill-yellow-400"
                        : "text-gray-300"
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Based on {total} review{total !== 1 ? "s" : ""}
              </p>
            </div>
          </div>

          {/* Distribution mini bars */}
          <div className="space-y-1.5">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = stats.distribution?.[star] || 0;
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 w-6 text-right">
                    {star}★
                  </span>
                  <Progress value={pct} className="h-1.5 flex-1" />
                  <span className="text-xs text-gray-400 w-5">{count}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-3 text-center">
            <CheckCircle className="h-5 w-5 mx-auto mb-1 text-green-500" />
            <p className="text-lg font-bold">
              {total > 0 ? Math.round((verifiedCount / total) * 100) : 0}%
            </p>
            <p className="text-xs text-gray-500">Verified</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3 text-center">
            <ImageIcon className="h-5 w-5 mx-auto mb-1 text-blue-500" />
            <p className="text-lg font-bold">
              {total > 0 ? Math.round((withImagesCount / total) * 100) : 0}%
            </p>
            <p className="text-xs text-gray-500">With Photos</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3 text-center">
            <MessageSquare className="h-5 w-5 mx-auto mb-1 text-purple-500" />
            <p className="text-lg font-bold">
              {total > 0 ? Math.round((withRepliesCount / total) * 100) : 0}%
            </p>
            <p className="text-xs text-gray-500">Replied</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3 text-center">
            <Star className="h-5 w-5 mx-auto mb-1 text-yellow-500" />
            <p className="text-lg font-bold">{pendingCount}</p>
            <p className="text-xs text-gray-500">Pending</p>
          </CardContent>
        </Card>
      </div>

      {/* Sentiment */}
      {stats.sentiment && total > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">
              Sentiment Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {[
                {
                  key: "positive",
                  label: "Positive",
                  color: "bg-green-500",
                  textColor: "text-green-700",
                },
                {
                  key: "neutral",
                  label: "Neutral",
                  color: "bg-gray-400",
                  textColor: "text-gray-600",
                },
                {
                  key: "negative",
                  label: "Negative",
                  color: "bg-red-500",
                  textColor: "text-red-700",
                },
              ].map(({ key, label, color, textColor }) => {
                const count = stats.sentiment[key] || 0;
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                return (
                  <div key={key} className="flex-1 text-center">
                    <div className={`h-2 rounded-full ${color} mb-1`} style={{ opacity: pct > 0 ? 1 : 0.2 }} />
                    <p className={`text-sm font-semibold ${textColor}`}>{pct}%</p>
                    <p className="text-xs text-gray-500">{label}</p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
