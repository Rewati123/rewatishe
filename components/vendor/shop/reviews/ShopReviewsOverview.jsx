/**
 * Shop Reviews Overview Component - Comprehensive analytics dashboard for shop reviews
 * Displays charts, trends, and key metrics for shop performance analysis
 */

"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

// Utils and Constants
import { 
  calculateAverageRating,
  getRatingDistribution,
  generateReviewSummary,
  formatTimeAgo,
  REVIEWS_STATUS
} from "@/lib/utils/reviews/shop-reviews";

// Icons
import { 
  Star, 
  TrendingUp, 
  TrendingDown, 
  BarChart3,
  PieChart,
  Users,
  Calendar,
  Eye,
  MessageSquare,
  Award,
  Target,
  Activity,
  Clock,
  Package,
  Headphones,
  Truck,
  DollarSign,
  CheckCircle,
  AlertCircle
} from "lucide-react";

export default function ShopReviewsOverview({ 
  reviews = [], 
  stats = null, 
  loading = false 
}) {
  const [activeChart, setActiveChart] = useState("distribution");
  const [timeframe, setTimeframe] = useState("all");

  // Helper functions defined before useMemo to avoid temporal dead zone
  const calculateRatingTrend = (reviewsData, days) => {
    const now = new Date();
    const periodStart = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    const previousPeriodStart = new Date(now.getTime() - 2 * days * 24 * 60 * 60 * 1000);

    const currentPeriodReviews = reviewsData.filter(r => 
      new Date(r.created_at) >= periodStart
    );
    const previousPeriodReviews = reviewsData.filter(r => 
      new Date(r.created_at) >= previousPeriodStart && new Date(r.created_at) < periodStart
    );

    const currentAvg = calculateAverageRating(currentPeriodReviews);
    const previousAvg = calculateAverageRating(previousPeriodReviews);
    
    return {
      current: currentAvg,
      previous: previousAvg,
      change: currentAvg - previousAvg,
      percentage: previousAvg > 0 ? ((currentAvg - previousAvg) / previousAvg) * 100 : 0,
      direction: currentAvg > previousAvg ? 'up' : currentAvg < previousAvg ? 'down' : 'stable',
    };
  };

  const calculateTopRatedAspects = (reviewsData) => {
    const aspects = [
      { 
        key: 'product_quality_rating', 
        label: 'Product Quality', 
        icon: Package 
      },
      { 
        key: 'customer_service_rating', 
        label: 'Customer Service', 
        icon: Headphones 
      },
      { 
        key: 'shipping_speed_rating', 
        label: 'Shipping Speed', 
        icon: Truck 
      },
      { 
        key: 'value_for_money_rating', 
        label: 'Value for Money', 
        icon: DollarSign 
      },
    ];

    return aspects
      .map(aspect => ({
        ...aspect,
        rating: calculateAverageRating(reviewsData, aspect.key),
        count: reviewsData.filter(r => r[aspect.key]).length,
      }))
      .filter(aspect => aspect.rating > 0)
      .sort((a, b) => b.rating - a.rating);
  };

  const calculateImprovementAreas = (reviewsData) => {
    const aspects = calculateTopRatedAspects(reviewsData);
    return aspects
      .filter(aspect => aspect.rating < 4.0 && aspect.count >= 3)
      .sort((a, b) => a.rating - b.rating)
      .slice(0, 3);
  };

  // Calculate comprehensive metrics using utils
  const metrics = useMemo(() => {
    if (!reviews.length) return null;

    const approvedReviews = reviews.filter(r => r.REVIEWS_STATUS === REVIEWS_STATUS.APPROVED);
    const summary = generateReviewSummary(reviews);
    const distribution = getRatingDistribution(reviews);

    // Time-based analysis
    const now = new Date();
    const periods = {
      week: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      month: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
      quarter: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000),
    };

    const timeBasedMetrics = Object.entries(periods).reduce((acc, [period, date]) => {
      const periodReviews = approvedReviews.filter(r => new Date(r.created_at) >= date);
      acc[period] = {
        count: periodReviews.length,
        averageRating: calculateAverageRating(periodReviews),
        distribution: getRatingDistribution(periodReviews),
      };
      return acc;
    }, {});

    // Response rate calculation
    const responsableReviews = approvedReviews.length;
    const respondedReviews = approvedReviews.filter(r => r.hasResponse).length;
    const responseRate = responsableReviews > 0 ? (respondedReviews / responsableReviews) * 100 : 0;

    // Recent activity
    const recentReviews = approvedReviews
      .filter(r => new Date(r.created_at) >= periods.week)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 5);

    // Rating trend analysis - now these functions are available
    const monthlyTrend = calculateRatingTrend(approvedReviews, 30);
    const weeklyTrend = calculateRatingTrend(approvedReviews, 7);

    return {
      summary,
      distribution,
      timeBasedMetrics,
      responseRate,
      recentReviews,
      trends: {
        monthly: monthlyTrend,
        weekly: weeklyTrend,
      },
      topRatedAspects: calculateTopRatedAspects(approvedReviews),
      improvementAreas: calculateImprovementAreas(approvedReviews),
    };
  }, [reviews]);

  // Filter reviews by timeframe
  const getFilteredMetrics = () => {
    if (timeframe === "all" || !metrics) return metrics;
    return {
      ...metrics,
      summary: metrics.timeBasedMetrics[timeframe] ? {
        ...metrics.summary,
        total: metrics.timeBasedMetrics[timeframe].count,
        averageRating: metrics.timeBasedMetrics[timeframe].averageRating,
        distribution: metrics.timeBasedMetrics[timeframe].distribution,
      } : metrics.summary
    };
  };

  const displayMetrics = getFilteredMetrics();

  // Rating progress bar component
  const RatingProgressBar = ({ rating, percentage, count, total }) => {
    const getColorClass = (rating) => {
      switch (rating) {
        case 5:
          return 'bg-green-500 data-[state=complete]:bg-green-500';
        case 4:
          return 'bg-lime-500 data-[state=complete]:bg-lime-500';
        case 3:
          return 'bg-yellow-500 data-[state=complete]:bg-yellow-500';
        case 2:
          return 'bg-orange-500 data-[state=complete]:bg-orange-500';
        case 1:
          return 'bg-red-500 data-[state=complete]:bg-red-500';
        default:
          return 'bg-gray-300';
      }
    };

    return (
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1 min-w-[60px] sm:min-w-[70px]">
          <span className="text-sm font-medium">{rating}</span>
          <Star className="h-3 w-3 text-yellow-500 fill-current" />
        </div>
        
        <div className="flex-1 space-y-1">
          <div className="relative">
            <Progress 
              value={percentage} 
              className={`h-4 bg-gray-100 ${getColorClass(rating)}`}
            />
          </div>
        </div>
        
        <div className="min-w-[80px] sm:min-w-[90px] text-right">
          <div className="flex flex-col">
            <span className="text-sm font-semibold">{count}</span>
            <span className="text-xs text-gray-500">
              ({percentage.toFixed(1)}%)
            </span>
          </div>
        </div>
      </div>
    );
  };

  // Loading state
  if (loading) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4 sm:p-6">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-6 sm:h-8 w-16 mb-2" />
                <Skeleton className="h-3 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-40 sm:h-48 w-full" />
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-40 sm:h-48 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Empty state
  if (!metrics || !displayMetrics.summary) {
    return (
      <Card>
        <CardContent className="p-8 sm:p-12 text-center">
          <BarChart3 className="h-12 w-12 sm:h-16 sm:w-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">No Review Data</h3>
          <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">
            Start collecting reviews to see comprehensive analytics and insights.
          </p>
          <div className="flex justify-center">
            <Badge variant="outline">Waiting for first review</Badge>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Timeframe Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Reviews Overview</h2>
          <p className="text-sm text-gray-600">
            Comprehensive analytics and performance insights
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'week', label: 'Last 7 days' },
            { key: 'month', label: 'Last 30 days' },
            { key: 'quarter', label: 'Last 90 days' },
            { key: 'all', label: 'All time' },
          ].map(period => (
            <Button
              key={period.key}
              variant={timeframe === period.key ? "default" : "outline"}
              size="sm"
              onClick={() => setTimeframe(period.key)}
              className="text-xs"
            >
              {period.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Average Rating */}
        <Card className="transition-all duration-200 hover:shadow-md">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-600 mb-1">Average Rating</p>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl sm:text-2xl font-bold">
                    {displayMetrics.summary.averageRating.toFixed(1)}
                  </span>
                  <div className="flex items-center">
                    <Star className="h-4 w-4 text-yellow-500 fill-current" />
                  </div>
                </div>
                {metrics.trends.monthly.direction !== 'stable' && (
                  <div className="flex items-center gap-1">
                    {metrics.trends.monthly.direction === 'up' ? (
                      <TrendingUp className="h-3 w-3 text-green-500" />
                    ) : (
                      <TrendingDown className="h-3 w-3 text-red-500" />
                    )}
                    <span className={`text-xs ${
                      metrics.trends.monthly.direction === 'up' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {Math.abs(metrics.trends.monthly.change).toFixed(1)} vs last month
                    </span>
                  </div>
                )}
              </div>
              <div className="p-2 sm:p-3 bg-yellow-100 rounded-full">
                <Star className="h-5 w-5 sm:h-6 sm:w-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Total Reviews */}
        <Card className="transition-all duration-200 hover:shadow-md">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-600 mb-1">Total Reviews</p>
                <span className="text-xl sm:text-2xl font-bold block mb-2">{displayMetrics.summary.total}</span>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">
                    {metrics.summary.verifiedPurchases} verified
                  </Badge>
                </div>
              </div>
              <div className="p-2 sm:p-3 bg-blue-100 rounded-full">
                <MessageSquare className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Response Rate */}
        <Card className="transition-all duration-200 hover:shadow-md">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-600 mb-1">Response Rate</p>
                <span className="text-xl sm:text-2xl font-bold block mb-2">{metrics.responseRate.toFixed(0)}%</span>
                <div className="space-y-1">
                  <Progress 
                    value={metrics.responseRate} 
                    className="h-2 bg-green-100 data-[state=complete]:bg-green-500" 
                  />
                </div>
              </div>
              <div className="p-2 sm:p-3 bg-green-100 rounded-full">
                <Users className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="transition-all duration-200 hover:shadow-md">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-600 mb-1">This Week</p>
                <span className="text-xl sm:text-2xl font-bold block mb-2">
                  {metrics.timeBasedMetrics.week.count}
                </span>
                <div className="flex items-center gap-1">
                  <Activity className="h-3 w-3 text-gray-500" />
                  <span className="text-xs text-gray-600">
                    Avg {metrics.timeBasedMetrics.week.averageRating.toFixed(1)} stars
                  </span>
                </div>
              </div>
              <div className="p-2 sm:p-3 bg-purple-100 rounded-full">
                <Calendar className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Rating Distribution Chart */}
        <Card className="transition-all duration-200 hover:shadow-md">
          <CardHeader className="pb-3 sm:pb-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500" />
                Rating Distribution
              </CardTitle>
              <Badge variant="outline" className="text-xs">
                {displayMetrics.summary.total} total
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 sm:space-y-5">
            {[5, 4, 3, 2, 1].map(rating => {
              const data = displayMetrics.summary.distribution[rating] || { count: 0, percentage: 0 };
              return (
                <RatingProgressBar
                  key={rating}
                  rating={rating}
                  percentage={data.percentage}
                  count={data.count}
                  total={displayMetrics.summary.total}
                />
              );
            })}
          </CardContent>
        </Card>

        {/* Category Performance */}
        <Card className="transition-all duration-200 hover:shadow-md">
          <CardHeader className="pb-3 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Target className="h-4 w-4 sm:h-5 sm:w-5 text-purple-500" />
              Category Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {metrics.topRatedAspects.slice(0, 4).map((aspect, index) => {
              const IconComponent = aspect.icon;
              return (
                <div key={aspect.key} className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="flex items-center justify-center w-8 h-8 bg-gray-100 rounded-full">
                      <IconComponent className="h-4 w-4 text-gray-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{aspect.label}</p>
                      <p className="text-xs text-gray-600">{aspect.count} reviews</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3 w-3 ${
                            i < Math.round(aspect.rating)
                              ? 'text-yellow-500 fill-current'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-sm font-semibold min-w-[32px] text-right">
                      {aspect.rating.toFixed(1)}
                    </span>
                    {index === 0 && (
                      <Badge variant="secondary" className="text-xs flex items-center gap-1">
                        <Award className="h-3 w-3" />
                        <span className="hidden sm:inline">Top</span>
                      </Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Recent Reviews and Improvement Areas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Recent Reviews */}
        <Card className="transition-all duration-200 hover:shadow-md">
          <CardHeader className="pb-3 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
              Recent Reviews
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 sm:space-y-4">
              {metrics.recentReviews.length > 0 ? (
                metrics.recentReviews.map((review) => (
                  <div key={review.id} className="p-3 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: review.rating }).map((_, i) => (
                          <Star key={i} className="h-3 w-3 text-yellow-500 fill-current" />
                        ))}
                      </div>
                      <span className="text-xs text-gray-500 flex-shrink-0">
                        {formatTimeAgo(review.created_at)}
                      </span>
                    </div>
                    
                    {review.title && (
                      <h4 className="font-medium text-sm mb-1 line-clamp-1">
                        {review.title}
                      </h4>
                    )}
                    
                    {review.review_text && (
                      <p className="text-sm text-gray-700 line-clamp-2 mb-2">
                        {review.review_text}
                      </p>
                    )}
                    
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs text-gray-600">
                        by {review.profiles?.display_name || 'Anonymous'}
                      </span>
                      {review.is_verified_purchase && (
                        <Badge variant="secondary" className="text-xs flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" />
                          Verified
                        </Badge>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 sm:py-8">
                  <MessageSquare className="h-6 w-6 sm:h-8 sm:w-8 mx-auto text-gray-400 mb-2" />
                  <p className="text-sm text-gray-600">No recent reviews</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Improvement Areas */}
        <Card className="transition-all duration-200 hover:shadow-md">
          <CardHeader className="pb-3 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-orange-500" />
              Improvement Areas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 sm:space-y-4">
              {metrics.improvementAreas.length > 0 ? (
                metrics.improvementAreas.map((area) => {
                  const IconComponent = area.icon;
                  return (
                    <div key={area.key} className="p-3 border border-orange-200 bg-orange-50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <IconComponent className="h-4 w-4 text-orange-600 flex-shrink-0" />
                          <span className="font-medium text-sm truncate">{area.label}</span>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3 w-3 ${
                                i < Math.round(area.rating)
                                  ? 'text-yellow-500 fill-current'
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                          <span className="text-sm font-semibold ml-1">
                            {area.rating.toFixed(1)}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 mb-2">
                        <AlertCircle className="h-3 w-3 text-orange-600" />
                        <p className="text-xs text-orange-700">
                          Based on {area.count} reviews • Below 4.0 rating
                        </p>
                      </div>
                      
                      <div className="space-y-1">
                        <Progress 
                          value={(area.rating / 5) * 100} 
                          className="h-2 bg-orange-100 data-[state=complete]:bg-orange-500"
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-6 sm:py-8">
                  <Award className="h-6 w-6 sm:h-8 sm:w-8 mx-auto text-green-500 mb-2" />
                  <div className="space-y-1">
                    <p className="text-sm text-green-600 font-medium flex items-center justify-center gap-1">
                      <CheckCircle className="h-4 w-4" />
                      Great Performance!
                    </p>
                    <p className="text-xs text-gray-600">
                      All categories are performing well
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
