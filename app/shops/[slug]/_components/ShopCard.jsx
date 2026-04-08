import Link from "next/link";
import { Store, MapPin } from "lucide-react";
// import { ShopStats } from "@/components/shop/ShopStats";
import { ShopFollowButton } from "./ShopFollowButton";
import ShopReviewStats from "@/components/shop/ShopReviewStats";
import { createShopUrl } from "@/lib/utils/seo-urls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function ShopCard({ shop }) {
  if (!shop) return null;
  return (
    <div className="group bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden h-full flex flex-col">
      {/* Shop Header */}
      <div className="p-6 pb-4 flex-1">
        {/* Logo and Basic Info */}
        <div className="flex items-start gap-4 mb-4">
          {/* Shop Logo */}
          <ShopLogo shop={shop} />

          {/* Shop Name and Verification */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-bold text-gray-900 text-lg truncate max-w-[145px]">
  {shop.shop_name}
</h3>

              {shop.verified && (
                <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                  Verified
                </Badge>
              )}
            </div>

            {/* Rating with Reviews */}
            <div className="mb-2">
              <ShopReviewStats
                shopId={shop.id}
                size="sm"
                showCount={true}
                showRating={true}
              />
            </div>

            {/* Location */}
            {shop.location && (
              <div className="flex items-center gap-1 text-gray-500 text-sm mb-2">
                <MapPin className="w-3 h-3" />
                <span>{shop.location}</span>
              </div>
            )}
          </div>
        </div>

        {/* Shop Description */}
        {shop.shop_description && (
          <div className="mb-4">
            <h4 className="font-medium text-gray-900 mb-2">About</h4>
            <p className="text-gray-600 text-sm leading-relaxed line-clamp-3">
              {shop.shop_description}
            </p>
          </div>
        )}

        {/* Categories */}
        {shop.shop_categories && shop.shop_categories.length > 0 && (
          <div className="mb-4">
            <h4 className="font-medium text-gray-900 mb-2">Categories</h4>
            <ShopCategories categories={shop.shop_categories} />
          </div>
        )}

        {/* Stats */}
        <ShopStats shop={shop} />
      </div>

      {/* Action Buttons */}
      <ShopCardActions shop={shop} />
    </div>
  );
}

// Sub-components for better organization
function ShopLogo({ shop }) {
  return (
    <div className="flex-shrink-0">
      {shop.logo_url ? (
        <img
          src={shop.logo_url}
          alt={shop.shop_name}
          className="w-16 h-16 rounded-full object-cover border-2 border-gray-100"
        />
      ) : (
        <div className="w-16 h-16 bg-brand-100 rounded-full flex items-center justify-center border-2 border-gray-100">
          <span className="text-brand font-bold text-xl">
            {shop.shop_name?.[0]?.toUpperCase()}
          </span>
        </div>
      )}
    </div>
  );
}

function ShopCategories({ categories }) {
  return (
    <div className="flex flex-wrap gap-2">
      {categories.slice(0, 3).map((category, index) => (
        <Badge key={index} variant="secondary">
          {category}
        </Badge>
      ))}
      {categories.length > 3 && (
        <Badge variant="secondary">
          +{categories.length - 3} more
        </Badge>
      )}
    </div>
  );
}

function ShopStats({ shop }) {
  return (
    <div className="mt-4 pt-4 border-t border-gray-100">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-6">
          {/* Active Listings */}
          <div className="text-center">
            <div className="font-bold text-gray-900 text-lg">
              {shop.total_active_listings || 0}
            </div>
            <div className="text-gray-500 text-xs">Listings</div>
          </div>

          {/* Featured Listings */}
          {(shop.featured_count ?? 0) > 0 && (
            <div className="text-center">
              <div className="font-bold text-yellow-600 text-lg">
                {shop.featured_count}
              </div>
              <div className="text-gray-500 text-xs">Featured</div>
            </div>
          )}

          {/* Orders */}
          {(shop.stats?.totalOrders ?? 0) > 0 && (
            <div className="text-center">
              <div className="font-bold text-green-600 text-lg">
                {shop.stats.totalOrders}
              </div>
              <div className="text-gray-500 text-xs">Orders</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ShopCardActions({ shop }) {
  return (
    <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
      <div className="flex items-center justify-between gap-3">
        <ShopFollowButton shop={shop} size="sm" className="px-4" />

        {/* Visit Shop Button */}
        <Button asChild className="flex-1">
          <Link href={createShopUrl(shop)} className="flex items-center gap-2">
            <Store className="w-4 h-4" />
            Visit Shop
          </Link>
        </Button>
      </div>
    </div>
  );
}