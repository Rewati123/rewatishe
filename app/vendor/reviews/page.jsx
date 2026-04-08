/**
 * Vendor Reviews Page - Main component for managing shop and listing reviews
 * Handles multiple review types and provides comprehensive review management
 */

"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import useShopStore from "@/stores/shopStore";
import useShopReviewStore from "@/stores/reviews/shop/shopReviewsStore";
import { useToast } from "@/hooks/use-toast";

// UI Components
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

// Shop Review Components
import ShopReviewsOverview from "@/components/vendor/shop/reviews/ShopReviewsOverview";
import ReviewsList from "@/components/vendor/shop/reviews/ShopReviewsList";
import ReviewsStats from "@/components/vendor/shop/reviews/ShopReviewsStats";
import ReviewResponseModal from "@/components/vendor/shop/reviews/ShopReviewResponseModal";
import ReviewsExport from "@/components/vendor/shop/reviews/ShopReviewsExport";
import { REVIEWS_STATUS } from "@/lib/utils/reviews/shop-reviews";

// Listing Review Components
import ListingReviewsOverview from "@/components/vendor/listing/reviews/ListingReviewsOverview";
import ListingReviewsList from "@/components/vendor/listing/reviews/ListingReviewsList";
import ListingReviewsStats from "@/components/vendor/listing/reviews/ListingReviewsStats";
import ListingReviewReplyModal from "@/components/vendor/listing/reviews/ListingReviewReplyModal";
import ListingReviewsExport from "@/components/vendor/listing/reviews/ListingReviewsExport";
import useListingReviewsStore from "@/stores/reviews/listing/listingReviewsStore";
import { REVIEW_STATUS as LISTING_REVIEW_STATUS } from "@/lib/utils/reviews/listing-reviews";

// Icons
import {
  Star,
  MessageSquare,
  TrendingUp,
  RefreshCw,
  AlertCircle,
  FileText,
  BarChart3,
  Store,
  Package,
  Users
} from "lucide-react";

export default function VendorReviews() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  // Store hooks — shop
  const { currentShop, getMyShop } = useShopStore();
  const {
    shopOwnerReviews,
    reviewStats,
    isLoading,
    error,
    filters,
    pagination,
    loadShopOwnerReviews,
    loadShopReviewStats,
    createResponse,
    setFilters,
    clearError,
    clearReviews,
    canUserRespondToReview,
  } = useShopReviewStore();

  // Store hooks — listing
  const {
    reviews: listingReviews,
    pagination: listingPagination,
    loading: listingLoading,
    errors: listingErrors,
    filters: listingFilters,
    fetchReviews: fetchListingReviews,
    loadMoreReviews: loadMoreListingReviews,
    updateFilters: updateListingFilters,
    addReply,
  } = useListingReviewsStore();

  // Local state
  const [reviewType, setReviewType] = useState("shop"); // "shop" or "listing"
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedReviewForResponse, setSelectedReviewForResponse] = useState(null);
  const [responseModalOpen, setResponseModalOpen] = useState(false);
  const [selectedReviewForReply, setSelectedReviewForReply] = useState(null);
  const [replyModalOpen, setReplyModalOpen] = useState(false);
  const [showContent, setShowContent] = useState(false);

  // Add 100ms delay before showing content
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowContent(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  // Initialize shop data
  useEffect(() => {
    if (!currentShop && user?.id) {
      getMyShop();
    }
  }, [user?.id, currentShop, getMyShop]);

  // Load reviews when shop is available
  useEffect(() => {
    if (!currentShop?.id) return;

    if (reviewType === "shop") {
      loadShopOwnerReviews({ shopId: currentShop.id });
      loadShopReviewStats(currentShop.id);
    } else if (reviewType === "listing") {
      updateListingFilters({ shop_id: currentShop.id });
      fetchListingReviews(true); // reset offset
    }

    return () => {
      if (reviewType === "shop") {
        clearReviews();
        clearError();
      }
    };
  }, [currentShop?.id, reviewType, loadShopOwnerReviews, loadShopReviewStats, clearReviews, clearError, fetchListingReviews, updateListingFilters]);

  // Handle refresh
  const handleRefresh = () => {
    if (reviewType === "shop" && currentShop?.id) {
      loadShopOwnerReviews({ shopId: currentShop.id });
      loadShopReviewStats(currentShop.id);
    } else if (reviewType === "listing") {
      fetchListingReviews(true);
    }
    toast({
      title: "Reviews refreshed",
      description: "Latest review data has been loaded.",
    });
  };

  // Handle response creation
  const handleCreateResponse = async (reviewId, responseText) => {
    if (!canUserRespondToReview(reviewId, user?.id)) {
      toast({
        variant: "destructive",
        title: "Cannot respond",
        description: "You don't have permission to respond to this review.",
      });
      return;
    }

    try {
      const result = await createResponse(reviewId, responseText);
      
      if (result.success) {
        toast({
          title: "Response posted",
          description: "Your response has been posted successfully.",
        });
        setResponseModalOpen(false);
        setSelectedReviewForResponse(null);
      } else {
        toast({
          variant: "destructive",
          title: "Failed to post response",
          description: result.error,
        });
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "An unexpected error occurred.",
      });
    }
  };

  // Handle response modal open
  const handleOpenResponseModal = (review) => {
    setSelectedReviewForResponse(review);
    setResponseModalOpen(true);
  };

  // Handle listing reply open
  const handleOpenReplyModal = (review) => {
    setSelectedReviewForReply(review);
    setReplyModalOpen(true);
  };

  // Handle listing reply submit
  const handleCreateReply = async (reviewId, replyText) => {
    const result = await addReply({
      review_id: reviewId,
      reply_text: replyText,
    });
    if (!result.success) {
      toast({
        variant: "destructive",
        title: "Failed to post reply",
        description: result.error?.message || "Please try again.",
      });
    } else {
      toast({
        title: "Reply posted",
        description: "Your reply has been posted successfully.",
      });
      setReplyModalOpen(false);
      setSelectedReviewForReply(null);
    }
  };

  // Handle review type change
  const handleReviewTypeChange = (type) => {
    setReviewType(type);
    setActiveTab("overview"); // Reset to overview when switching types
  };

  // Show loading state while waiting for content
  if (!showContent) {
    return (
      <div className="space-y-6 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64 sm:w-96" />
          </div>
          <Skeleton className="h-10 w-full sm:w-32" />
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  // Show error if no shop
  if (!currentShop) {
    return (
      <div className="mx-auto p-4 sm:p-6 max-w-2xl">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No shop found. Please create a shop first to manage reviews.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Calculate review statistics
  const getReviewStats = () => {
    if (reviewType === "listing") {
      const totalReviews = listingReviews.length;
      const avgRatings = listingReviews
        .map((r) => r.rating)
        .filter((r) => typeof r === "number" && r >= 1);
      const averageRating =
        avgRatings.length > 0
          ? Math.round(
              (avgRatings.reduce((s, r) => s + r, 0) / avgRatings.length) * 10
            ) / 10
          : 0;
      const pendingReviews = listingReviews.filter(
        (r) => r.review_status === LISTING_REVIEW_STATUS.PENDING
      ).length;
      const needsReply = listingReviews.filter(
        (r) =>
          r.review_status === LISTING_REVIEW_STATUS.APPROVED &&
          !r.reply_count &&
          !(Array.isArray(r.replies) && r.replies.length > 0)
      ).length;
      return { totalReviews, averageRating, pendingReviews, needsResponse: needsReply };
    }

    const totalReviews = shopOwnerReviews.length;
    const averageRating = reviewStats?.averageRating || 0;
    const pendingReviews = shopOwnerReviews.filter(r => (r.review_status || r.REVIEWS_STATUS) === REVIEWS_STATUS.PENDING).length;
    const needsResponse = shopOwnerReviews.filter(r => 
      (r.review_status || r.REVIEWS_STATUS) === REVIEWS_STATUS.APPROVED && !r.hasResponse
    ).length;

    return { totalReviews, averageRating, pendingReviews, needsResponse };
  };

  const stats = getReviewStats();
  const activeLoading = reviewType === "listing" ? listingLoading.reviews : isLoading;


  return (
    <div className="mx-auto p-4 sm:p-6 space-y-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-3">
          <p className="text-sm sm:text-base text-gray-600">
            {reviewType === "shop" 
              ? `Manage and respond to reviews for ${currentShop.shop_name}`
              : "Manage and respond to listing reviews"
            }
          </p>
           
          {/* Review Type Selector */}
          <div className="flex items-center">
            <Tabs value={reviewType} onValueChange={handleReviewTypeChange} className="w-fit">
              <TabsList className="grid w-fit grid-cols-2">
                <TabsTrigger value="shop" className="flex items-center gap-2">
                  <Store className="h-4 w-4" />
                  Shop Reviews
                </TabsTrigger>
                <TabsTrigger value="listing" className="flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  Listing Reviews
                </TabsTrigger>
              </TabsList>              
            </Tabs>            
          </div>          
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={activeLoading}
            className="flex items-center justify-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${activeLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          {reviewType === "shop" && (
            <ReviewsExport shopId={currentShop.id} />
          )}
          {reviewType === "listing" && (
            <ListingReviewsExport
              shopId={currentShop.id}
              reviews={listingReviews}
              filters={listingFilters}
              disabled={listingLoading.reviews}
            />
          )}
        </div>
      </div>

      {/* Stats Cards */}
      {(
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          <Card>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-gray-600">Total Reviews</p>
                  <p className="text-xl sm:text-2xl font-bold">{stats.totalReviews}</p>
                </div>
                <MessageSquare className="h-6 w-6 sm:h-8 sm:w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-gray-600">Average Rating</p>
                  <div className="flex items-center gap-1">
                    <p className="text-xl sm:text-2xl font-bold">{stats.averageRating.toFixed(1)}</p>
                    <Star className="h-4 w-4 text-yellow-500 fill-current" />
                  </div>
                </div>
                <TrendingUp className="h-6 w-6 sm:h-8 sm:w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-gray-600">Pending</p>
                  <p className="text-xl sm:text-2xl font-bold">{stats.pendingReviews}</p>
                </div>
                <Badge variant="secondary" className="h-6 w-6 sm:h-8 sm:w-8 p-0 flex items-center justify-center">
                  <AlertCircle className="h-4 w-4" />
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-gray-600">
                    {reviewType === "listing" ? "Need Reply" : "Need Response"}
                  </p>
                  <p className="text-xl sm:text-2xl font-bold">{stats.needsResponse}</p>
                </div>
                <Users className="h-6 w-6 sm:h-8 sm:w-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Error Alert */}
      {error && reviewType === "shop" && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Error Alert — listing */}
      {reviewType === "listing" && listingErrors.reviews && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{listingErrors.reviews}</AlertDescription>
        </Alert>
      )}

      {/* Render content based on review type */}
      {reviewType === "listing" ? (
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4">
            <TabsTrigger value="overview" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
              <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Overview</span>
              <span className="sm:hidden">Stats</span>
            </TabsTrigger>
            <TabsTrigger value="reviews" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
              <FileText className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">All Reviews</span>
              <span className="sm:hidden">Reviews</span>
              <Badge variant="secondary" className="ml-1 text-xs">
                {stats.totalReviews}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="pending" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
              <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4" />
              Pending
              {stats.pendingReviews > 0 && (
                <Badge variant="destructive" className="ml-1 text-xs">
                  {stats.pendingReviews}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="responses" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
              <MessageSquare className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Need Reply</span>
              <span className="sm:hidden">Reply</span>
              {stats.needsResponse > 0 && (
                <Badge variant="orange" className="ml-1 text-xs">
                  {stats.needsResponse}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview" className="space-y-6">
            <div className="xl:col-span-2">
              <ListingReviewsOverview
                reviews={listingReviews}
                analytics={null}
                loading={listingLoading.reviews}
              />
            </div>
            <div className="space-y-6">
              <ListingReviewsStats
                reviews={listingReviews}
                loading={listingLoading.reviews}
              />
            </div>
          </TabsContent>

          {/* All Reviews */}
          <TabsContent value="reviews" className="space-y-6">
            <ListingReviewsList
              reviews={listingReviews}
              loading={listingLoading.reviews}
              pagination={listingPagination}
              onReply={handleOpenReplyModal}
              onLoadMore={loadMoreListingReviews}
              showAllStatuses={true}
            />
          </TabsContent>

          {/* Pending Reviews */}
          <TabsContent value="pending" className="space-y-6">
            <ListingReviewsList
              reviews={listingReviews.filter(
                (r) => r.review_status === LISTING_REVIEW_STATUS.PENDING
              )}
              loading={listingLoading.reviews}
              onReply={null}
              showAllStatuses={false}
              emptyMessage="No pending listing reviews."
            />
          </TabsContent>

          {/* Need Reply */}
          <TabsContent value="responses" className="space-y-6">
            <ListingReviewsList
              reviews={listingReviews.filter(
                (r) =>
                  r.review_status === LISTING_REVIEW_STATUS.APPROVED &&
                  !r.reply_count &&
                  !(Array.isArray(r.replies) && r.replies.length > 0)
              )}
              loading={listingLoading.reviews}
              onReply={handleOpenReplyModal}
              showAllStatuses={false}
              emptyMessage="All approved reviews have been replied to!"
              highlightNeedReply={true}
            />
          </TabsContent>
        </Tabs>
      ) : (
        <>
          {/* Main Content Tabs for Shop Reviews */}
          <Tabs 
            value={activeTab} 
            onValueChange={setActiveTab}
            className="space-y-6"
          >
            <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4">
              <TabsTrigger value="overview" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
                <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Overview</span>
                <span className="sm:hidden">Stats</span>
              </TabsTrigger>
              
              <TabsTrigger value="reviews" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
                <FileText className="h-3 w-3 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">All Reviews</span>
                <span className="sm:hidden">Reviews</span>
                <Badge variant="secondary" className="ml-1 text-xs">
                  {stats.totalReviews}
                </Badge>
              </TabsTrigger>
              
              <TabsTrigger value="pending" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
                <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Pending</span>
                <span className="sm:hidden">Pending</span>
                {stats.pendingReviews > 0 && (
                  <Badge variant="destructive" className="ml-1 text-xs">
                    {stats.pendingReviews}
                  </Badge>
                )}
              </TabsTrigger>
              
              <TabsTrigger value="responses" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
                <MessageSquare className="h-3 w-3 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Responses</span>
                <span className="sm:hidden">Respond</span>
                {stats.needsResponse > 0 && (
                  <Badge variant="orange" className="ml-1 text-xs">
                    {stats.needsResponse}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
                <div className="xl:col-span-2">
                  <ShopReviewsOverview
                    reviews={shopOwnerReviews}
                    stats={reviewStats}
                    loading={isLoading}
                  />
                </div>
                
               <div className="space-y-6">
                  <ReviewsStats
                    reviews={shopOwnerReviews}
                    loading={isLoading}
                  />
                </div>
            </TabsContent>

            {/* All Reviews Tab */}
                <TabsContent value="reviews" className="space-y-6">
              <ReviewsList
                reviews={shopOwnerReviews}
                loading={isLoading}
                pagination={pagination}
                onRespond={handleOpenResponseModal}
                showAllStatuses={true}
              />
            </TabsContent>

            {/* Pending Reviews Tab */}
            <TabsContent value="pending" className="space-y-6">
              <ReviewsList
                reviews={shopOwnerReviews.filter(r => (r.review_status || r.REVIEWS_STATUS) === REVIEWS_STATUS.PENDING)}
                loading={isLoading}
                onRespond={handleOpenResponseModal}
                emptyMessage="No pending reviews to moderate."
                showAllStatuses={false}
              />
            </TabsContent>

            {/* Need Response Tab */}
            <TabsContent value="responses" className="space-y-6">
              <ReviewsList
                reviews={shopOwnerReviews.filter(r => 
                  (r.review_status || r.REVIEWS_STATUS) === REVIEWS_STATUS.APPROVED && !r.hasResponse
                )}
                loading={isLoading}
                onRespond={handleOpenResponseModal}
                emptyMessage="All approved reviews have been responded to!"
                showAllStatuses={false}
                highlightNeedResponse={true}
              />
            </TabsContent>
          </Tabs>

          {/* Response Modal */}
          <ReviewResponseModal
            open={responseModalOpen}
            onOpenChange={setResponseModalOpen}
            review={selectedReviewForResponse}
            onSubmit={handleCreateResponse}
            loading={isLoading}
          />
        </>
      )}

      {/* Listing Reply Modal */}
      <ListingReviewReplyModal
        open={replyModalOpen}
        onOpenChange={setReplyModalOpen}
        review={selectedReviewForReply}
        onSubmit={handleCreateReply}
        loading={listingLoading.submission}
      />
    </div>
  );
}