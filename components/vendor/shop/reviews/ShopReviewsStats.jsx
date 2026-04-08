/**
 * Reviews Stats Component - Display comprehensive review statistics
 * Shows rating distribution, trends, and key metrics
 */

"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

// Utils
import { 
  calculateAverageRating,
  getRatingDistribution,
  generateReviewSummary,
  REVIEWS_STATUS
} from "@/lib/utils/reviews/shop-reviews";

// Icons
import { 
  Star, 
  TrendingUp, 
  TrendingDown, 
  Users, 
  CheckCircle,
  Image,
  MessageSquare,
  Calendar,
  Package,
  Headphones,
  Truck,
  DollarSign,
  BarChart3,
  Activity
} from "lucide-react";

export default function ReviewsStats({ 
  reviews = [], 
  loading = false 
}) {
  // Generate comprehensive stats using utils
  const stats = useMemo(() => {
    if (!reviews.length) return null;
    return generateReviewSummary(reviews);
  }, [reviews]);

  // Calculate additional metrics
  const additionalMetrics = useMemo(() => {
    if (!reviews.length) return null;

    const recentReviews = reviews.filter(review => {
      const reviewDate = new Date(review.created_at);
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      return reviewDate > thirtyDaysAgo;
    });

    const previousMonthReviews = reviews.filter(review => {
      const reviewDate = new Date(review.created_at);
      const sixtyDaysAgo = new Date();
      const thirtyDaysAgo = new Date();
      sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      return reviewDate > sixtyDaysAgo && reviewDate <= thirtyDaysAgo;
    });

    const currentAvg = calculateAverageRating(recentReviews);
    const previousAvg = calculateAverageRating(previousMonthReviews);
    const trend = currentAvg - previousAvg;

    return {
      recentCount: recentReviews.length,
      previousCount: previousMonthReviews.length,
      currentAvg,
      previousAvg,
      trend,
      growth: recentReviews.length - previousMonthReviews.length,
    };
  }, [reviews]);

  // Loading state
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {Array.from({ length: 2 }).map((_, index) => (
          <Card key={index}>
            <CardHeader className="pb-3 sm:pb-6">
              <Skeleton className="h-4 sm:h-5 w-24 sm:w-32" />
            </CardHeader>
            <CardContent className="space-y-2 sm:space-y-3">
              <Skeleton className="h-3 sm:h-4 w-full" />
              <Skeleton className="h-3 sm:h-4 w-3/4" />
              <Skeleton className="h-3 sm:h-4 w-1/2" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  // Empty state
  if (!stats) {
    return (
      <Card>
        <CardContent className="p-6 sm:p-8 text-center">
          <BarChart3 className="h-10 w-10 sm:h-12 sm:w-12 mx-auto text-gray-400 mb-3 sm:mb-4" />
          <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No Data Yet</h3>
          <p className="text-sm sm:text-base text-gray-600">Statistics will appear once you receive reviews.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
      {/* Category Ratings */}
      {stats.categories && Object.values(stats.categories).some(rating => rating > 0) && (
        <Card>
          <CardHeader className="pb-3 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Activity className="h-4 w-4 sm:h-5 sm:w-5 text-purple-500" />
              Category Ratings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 sm:space-y-4">
            {Object.entries(stats.categories).map(([key, rating]) => {
              if (rating === 0) return null;
              
              const categoryLabels = {
                productQuality: { label: 'Product Quality', icon: Package },
                customerService: { label: 'Customer Service', icon: Headphones },
                shippingSpeed: { label: 'Shipping Speed', icon: Truck },
                valueForMoney: { label: 'Value for Money', icon: DollarSign },
              };

              const category = categoryLabels[key];
              if (!category) return null;

              const IconComponent = category.icon;

              return (
                <div key={key} className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-2 sm:gap-3 flex-1">
                    <div className="flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 bg-gray-100 rounded-full">
                      <IconComponent className="h-3 w-3 sm:h-4 sm:w-4 text-gray-600" />
                    </div>
                    <span className="text-xs sm:text-sm font-medium truncate">{category.label}</span>
                  </div>
                  <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                    <div className="flex items-center">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3 w-3 sm:h-4 sm:w-4 ${
                            i < Math.round(rating)
                              ? 'text-yellow-500 fill-current'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs sm:text-sm font-semibold min-w-[28px] sm:min-w-[32px] text-right">
                      {rating.toFixed(1)}
                    </span>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Quick Stats */}
      <Card>
        <CardHeader className="pb-3 sm:pb-4">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
            Quick Stats
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {/* Verified Reviews */}
            <div className="text-center p-2 sm:p-3 bg-green-50 rounded-lg">
              <div className="flex items-center justify-center gap-1 mb-1 sm:mb-2">
                <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 text-green-600" />
                <span className="text-xs sm:text-sm text-green-600 font-medium">Verified</span>
              </div>
              <span className="text-lg sm:text-2xl font-bold text-green-700 block">
                {stats.verifiedPurchases}
              </span>
            </div>

            {/* With Photos */}
            <div className="text-center p-2 sm:p-3 bg-blue-50 rounded-lg">
              <div className="flex items-center justify-center gap-1 mb-1 sm:mb-2">
                <Image className="h-3 w-3 sm:h-4 sm:w-4 text-blue-600" />
                <span className="text-xs sm:text-sm text-blue-600 font-medium">With Photos</span>
              </div>
              <span className="text-lg sm:text-2xl font-bold text-blue-700 block">
                {stats.withImages}
              </span>
            </div>

            {/* Responded */}
            <div className="text-center p-2 sm:p-3 bg-purple-50 rounded-lg">
              <div className="flex items-center justify-center gap-1 mb-1 sm:mb-2">
                <MessageSquare className="h-3 w-3 sm:h-4 sm:w-4 text-purple-600" />
                <span className="text-xs sm:text-sm text-purple-600 font-medium">Responded</span>
              </div>
              <span className="text-lg sm:text-2xl font-bold text-purple-700 block">
                {stats.withResponses}
              </span>
            </div>

            {/* This Month */}
            <div className="text-center p-2 sm:p-3 bg-orange-50 rounded-lg">
              <div className="flex items-center justify-center gap-1 mb-1 sm:mb-2">
                <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-orange-600" />
                <span className="text-xs sm:text-sm text-orange-600 font-medium">This Month</span>
              </div>
              <span className="text-lg sm:text-2xl font-bold text-orange-700 block">
                {additionalMetrics?.recentCount || 0}
              </span>
            </div>
          </div>

          {/* Growth Indicator */}
          {additionalMetrics && additionalMetrics.growth !== 0 && (
            <div className="mt-3 sm:mt-4 p-2 sm:p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-center gap-2 text-center">
                <Users className="h-3 w-3 sm:h-4 sm:w-4 text-gray-600 flex-shrink-0" />
                <span className="text-xs sm:text-sm text-gray-600">
                  {additionalMetrics.growth > 0 ? '+' : ''}{additionalMetrics.growth} reviews 
                  compared to last month
                </span>
                {additionalMetrics.growth > 0 && (
                  <Badge variant="secondary" className="text-xs flex-shrink-0">
                    Growing
                  </Badge>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}