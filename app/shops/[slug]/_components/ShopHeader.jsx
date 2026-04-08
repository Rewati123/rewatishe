"use client";

import { memo, useState } from "react";
import { Star, MapPin, Calendar, Users, Heart, Award, Store } from "lucide-react";
import { MessageButton } from "@/components/shop/ShopInfoComponents";
import { formatButtonText } from "@/lib/utils/case-converter";

/**
 * Shop Header Component - Displays shop banner, logo, info, and action buttons
 */
const ShopHeader = memo(({
  shop,
  reviewStats,
  followerCount,
  isFollowing,
  followLoading,
  onFollow,
  user,
}) => {
  if (!shop) return null;

  return (
    <div className="bg-white">
      {/* Shop Cover/Banner Area */}
      <div className="h-32 bg-gradient-to-r from-pink-100 to-purple-100 relative">
        <div className="absolute inset-0 bg-black bg-opacity-10"></div>
      </div>

      <div className="w-full px-4 lg:px-8 -mt-24 relative">
        <div className="flex flex-col md:flex-row gap-6 items-start">
          {/* Shop Avatar */}
          <ShopAvatar shop={shop} />

          {/* Shop Info */}
          <div className="flex-1 pt-4">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h1 className="text-3xl font-bold text-gray-900">
                    {shop.shop_name}
                  </h1>
                  {shop.verified && (
                    <Award
                      className="w-6 h-6 text-blue-500"
                      title="Verified Shop"
                    />
                  )}
                </div>

                {shop.tagline && (
                  <p className="text-lg text-gray-600 mb-4">{shop.tagline}</p>
                )}

                <ShopMetaInfo
                  shop={shop}
                  reviewStats={reviewStats}
                  followerCount={followerCount}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <FollowButton
                  isFollowing={isFollowing}
                  followLoading={followLoading}
                  onFollow={onFollow}
                  user={user}
                />
                <MessageButton shop={shop} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

ShopHeader.displayName = "ShopHeader";

/**
 * Shop Avatar Component - Displays shop logo or fallback Store icon
 */
const ShopAvatar = memo(({ shop }) => {
  const [imageError, setImageError] = useState(false);

  if (imageError || !shop.logo_url) {
    return (
      <div className="flex-shrink-0">
        <div className="w-32 h-32 rounded-full border-4 border-white shadow-lg bg-gradient-to-br from-pink-100 to-purple-100 flex items-center justify-center">
          <Store className="w-16 h-16 text-gray-600" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex-shrink-0">
      <img
        src={shop.logo_url}
        alt={shop.shop_name}
        className="w-32 h-32 rounded-full object-cover border-4 border-white shadow-lg bg-white"
        onError={() => setImageError(true)}
      />
    </div>
  );
});

ShopAvatar.displayName = "ShopAvatar";

/**
 * Shop Meta Info - Location, date, followers, rating
 */
const ShopMetaInfo = memo(({ shop, reviewStats, followerCount }) => (
  <div className="flex flex-wrap items-center gap-6 text-sm text-gray-600">
    {shop.location && (
      <div className="flex items-center gap-1">
        <MapPin className="w-4 h-4" />
        <span>{shop.location}</span>
      </div>
    )}
    <div className="flex items-center gap-1">
      <Calendar className="w-4 h-4" />
      <span>
        On SHEconomy since {new Date(shop.created_at).getFullYear()}
      </span>
    </div>
    <div className="flex items-center gap-1">
      <Users className="w-4 h-4" />
      <span>{followerCount} followers</span>
    </div>
    {reviewStats && reviewStats.total_reviews > 0 && (
      <div className="flex items-center gap-1">
        <div className="flex">
          {[...Array(5)].map((_, i) => (
            <Star
              key={i}
              className={`w-4 h-4 ${
                i < Math.floor(reviewStats.average_rating)
                  ? "text-yellow-400 fill-current"
                  : "text-gray-300"
              }`}
            />
          ))}
        </div>
        <span className="font-medium text-sm">
          {reviewStats.average_rating}
        </span>
        <span className="text-gray-500 text-sm">
          ({reviewStats.total_reviews})
        </span>
      </div>
    )}
  </div>
));

ShopMetaInfo.displayName = "ShopMetaInfo";

/**
 * Follow Button Component
 */
const FollowButton = memo(({ isFollowing, followLoading, onFollow, user }) => (
  <button
    onClick={onFollow}
    disabled={followLoading}
    className={`px-6 py-2 rounded-full font-medium transition-all border flex items-center gap-2 ${
      user && isFollowing
        ? "bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200"
        : "bg-black text-white border-black hover:bg-gray-800"
    } ${followLoading ? "opacity-50 cursor-not-allowed" : ""}`}
  >
    {followLoading ? (
      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
    ) : (
      <Heart
        className={`w-4 h-4 ${user && isFollowing ? "fill-current" : ""}`}
      />
    )}
    {user
      ? isFollowing
        ? "Following"
        : formatButtonText("Follow")
      : formatButtonText("Follow")}
  </button>
));

FollowButton.displayName = "FollowButton";

export default ShopHeader;
