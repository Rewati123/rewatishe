"use client";

import { use, useState, useEffect, memo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

// Components
import {
  ShopHeader,
  ShopStatsBar,
  ShopNavigation,
  ShopItemsTab,
  ShopReviewsTab,
  ShopAboutTab,
} from "./_components";

// Custom hook for optimized data fetching
import { useShopData } from "./_hooks/useShopData";

// Stores
import useShopFollowStore from "@/stores/shop-follow-store";
import useAuthStore from "@/stores/authStore";

/**
 * Optimized Shop Page Component
 * Uses batch API for data fetching and modular components
 */
function ShopPage({ params }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { user } = useAuthStore();
  const {
    followShop,
    unfollowShop,
    isFollowingShop,
    isLoading: followLoading,
  } = useShopFollowStore();

  // Active tab state
  const [activeTab, setActiveTab] = useState("items");

  // Use custom hook for all shop data (batch API with caching)
  const {
    shop,
    products,
    reviews,
    reviewStats,
    followerCount,
    yearsSinceCreation,
    seoRedirectUrl,
    loading,
    productsLoading,
    reviewsLoading,
    error,
    sortBy,
    setSortBy,
    listingType,
    setListingType,
    getListingTypeCount,
  } = useShopData(resolvedParams.slug);

  // Redirect to SEO URL if UUID was used
  useEffect(() => {
    if (seoRedirectUrl) {
      router.push(seoRedirectUrl);
    }
  }, [seoRedirectUrl, router]);

  // Handle follow/unfollow
  const handleFollow = async () => {
    if (!user) {
      useAuthStore.getState().setShowLoginModal(true);
      return;
    }

    if (!shop) return;

    if (isFollowingShop(shop.id)) {
      await unfollowShop(shop.id, user.id);
    } else {
      await followShop(shop.id, user.id);
    }
  };

  // Loading state
  if (loading) {
    return <LoadingState />;
  }

  // Error/Not found state
  if (error || !shop) {
    return <NotFoundState />;
  }

  // Check if following
  const isFollowing = user ? isFollowingShop(shop.id) : false;

  return (
    <div className="min-h-screen bg-white">
      {/* Shop Header Section */}
      <ShopHeader
        shop={shop}
        followerCount={followerCount}
        reviewStats={reviewStats}
        isFollowing={isFollowing}
        followLoading={followLoading}
        onFollow={handleFollow}
        user={user}
      />

      {/* Stats Bar */}
      <div className="w-full px-4 lg:px-8">
        <ShopStatsBar
          totalItems={products.length}
          featuredCount={products.filter((p) => p.is_featured).length}
          totalReviews={reviewStats.total_reviews}
          averageRating={reviewStats.average_rating}
          yearsSinceCreation={yearsSinceCreation}
        />
      </div>

      {/* Navigation Tabs */}
      <ShopNavigation
        activeTab={activeTab}
        onTabChange={setActiveTab}
        itemsCount={products.length}
        reviewsCount={reviewStats.total_reviews}
      />

      {/* Tab Content */}
      <div className="w-full px-4 lg:px-8 py-8">
        {activeTab === "items" && (
          <ShopItemsTab
            products={products}
            productsLoading={productsLoading}
            sortBy={sortBy}
            setSortBy={setSortBy}
            listingType={listingType}
            setListingType={setListingType}
            getListingTypeCount={getListingTypeCount}
          />
        )}

        {activeTab === "reviews" && (
          <ShopReviewsTab
            reviews={reviews}
            reviewStats={reviewStats}
            reviewsLoading={reviewsLoading}
            shopName={shop.shop_name}
          />
        )}

        {activeTab === "about" && (
          <ShopAboutTab shop={shop} products={products} />
        )}
      </div>
    </div>
  );
}

/**
 * Loading State Component
 */
const LoadingState = memo(() => (
  <div className="min-h-screen flex flex-col w-screen pb-16 xl:pb-0 bg-background text-foreground transition-colors duration-300">
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand mx-auto mb-4"></div>
        <p className="text-gray-600">Loading shop...</p>
      </div>
    </div>
  </div>
));

LoadingState.displayName = "LoadingState";

/**
 * Not Found State Component
 */
const NotFoundState = memo(() => (
  <div className="min-h-screen flex flex-col w-screen pb-16 xl:pb-0 bg-background text-foreground transition-colors duration-300">
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          Shop Not Found
        </h1>
        <p className="text-gray-600 mb-6">
          The shop you're looking for doesn't exist.
        </p>
        <Link
          href="/"
          className="bg-brand text-white px-6 py-2 rounded-lg hover:bg-brand-600"
        >
          Go Back Home
        </Link>
      </div>
    </div>
  </div>
));

NotFoundState.displayName = "NotFoundState";

export default ShopPage;
