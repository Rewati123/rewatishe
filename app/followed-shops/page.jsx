"use client";

import { useState, useEffect } from 'react';
import { Heart, Store, Star, Users, Package, TrendingUp, Filter } from 'lucide-react';
import Link from 'next/link';
import useAuthStore from '@/stores/authStore';
import useShopFollowStore from '@/stores/shop-follow-store';
import { ShopFollowButton } from '@/components/shop/ShopFollowButton';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { createShopUrl } from '@/lib/utils/seo-urls';

export default function FollowedShopsPage() {
  const { user } = useAuthStore();
  const { 
    followedShops, 
    fetchFollowedShops, 
    getShopFollowerCount,
    isLoading 
  } = useShopFollowStore();

  const [sortBy, setSortBy] = useState('recent'); // recent, alphabetical, rating
  const [viewMode, setViewMode] = useState('grid'); // grid, list

  useEffect(() => {
    if (user) {
      fetchFollowedShops(user.id);
    }
  }, [user, fetchFollowedShops]);

  const sortedShops = [...followedShops].sort((a, b) => {
    switch (sortBy) {
      case 'alphabetical':
        return a.shop_name.localeCompare(b.shop_name);
      case 'rating':
        return (b.average_rating || 0) - (a.average_rating || 0);
      case 'recent':
      default:
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    }
  });

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Sign in to see your followed shops</h1>
          <p className="text-gray-600 mb-6">
            Follow your favorite shops to get updates on new items and sales.
          </p>
          <Button asChild>
            <Link href="/auth/signin">Sign In</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your followed shops...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Heart className="w-8 h-8 text-brand" />
            <h1 className="text-3xl font-bold text-gray-900">Followed Shops</h1>
          </div>
          <p className="text-gray-600">
            {followedShops.length} shops you're following
          </p>
        </div>

        {followedShops.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            {/* Controls */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-gray-500" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
                  >
                    <option value="recent">Recently Followed</option>
                    <option value="alphabetical">Alphabetical</option>
                    <option value="rating">Highest Rated</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                >
                  Grid
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                >
                  List
                </Button>
              </div>
            </div>

            {/* Shops Grid/List */}
            <div className={viewMode === 'grid' 
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
              : 'space-y-4'
            }>
              {sortedShops.map((shop) => (
                <ShopCard 
                  key={shop.id} 
                  shop={shop} 
                  viewMode={viewMode}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ShopCard({ shop, viewMode }) {
  const followerCount = useShopFollowStore(state => state.getShopFollowerCount(shop.id));

  if (viewMode === 'list') {
    return (
      <Card className="p-4 hover:shadow-md transition-shadow">
        <div className="flex items-center gap-4">
          {/* Shop Logo */}
          <Link href={createShopUrl(shop)} className="flex-shrink-0">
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
          </Link>

          {/* Shop Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Link href={createShopUrl(shop)} className="hover:text-brand">
                <h3 className="font-semibold text-gray-900 truncate">{shop.shop_name}</h3>
              </Link>
              {shop.verified && (
                <div className="text-blue-600 text-xs bg-blue-50 px-2 py-0.5 rounded-full">
                  Verified
                </div>
              )}
            </div>

            {shop.average_rating > 0 && (
              <div className="flex items-center gap-1 mb-2">
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star 
                      key={i} 
                      className={`w-3 h-3 ${
                        i < Math.floor(shop.average_rating) 
                          ? 'text-yellow-400 fill-current' 
                          : 'text-gray-300'
                      }`} 
                    />
                  ))}
                </div>
                <span className="text-sm text-gray-600">
                  {shop.average_rating.toFixed(1)} ({shop.total_reviews || 0} reviews)
                </span>
              </div>
            )}

            <p className="text-sm text-gray-600 line-clamp-2 mb-2">
              {shop.shop_description}
            </p>

            <div className="flex items-center gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" />
                {followerCount.toLocaleString()} followers
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex-shrink-0 flex flex-col gap-2">
            <ShopFollowButton 
              shop={shop}
              size="sm"
              variant="outline"
            />
            <Button variant="outline" size="sm" asChild>
              <Link href={`/shops/${shop.id}`}>
                <Store className="w-3 h-3 mr-1" />
                Visit
              </Link>
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      {/* Shop Logo */}
      <div className="aspect-square bg-gray-100 relative group">
        <Link href={`/shops/${shop.id}`}>
          {shop.logo_url ? (
            <img
              src={shop.logo_url}
              alt={shop.shop_name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
            />
          ) : (
            <div className="w-full h-full bg-brand-100 flex items-center justify-center group-hover:bg-brand-200 transition-colors">
              <span className="text-brand font-bold text-4xl">
                {shop.shop_name?.[0]?.toUpperCase()}
              </span>
            </div>
          )}
        </Link>
        
        {/* Follow Button Overlay */}
        <div className="absolute top-3 right-3">
          <ShopFollowButton 
            shop={shop}
            size="sm"
            variant="outline"
            className="bg-white bg-opacity-90 backdrop-blur-sm"
          />
        </div>
      </div>

      {/* Shop Details */}
      <div className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <Link href={`/shops/${shop.id}`} className="hover:text-brand">
            <h3 className="font-semibold text-gray-900 truncate">{shop.shop_name}</h3>
          </Link>
          {shop.verified && (
            <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
              <span className="text-white text-xs">✓</span>
            </div>
          )}
        </div>

        {shop.average_rating > 0 && (
          <div className="flex items-center gap-1 mb-2">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <Star 
                  key={i} 
                  className={`w-3 h-3 ${
                    i < Math.floor(shop.average_rating) 
                      ? 'text-yellow-400 fill-current' 
                      : 'text-gray-300'
                  }`} 
                />
              ))}
            </div>
            <span className="text-xs text-gray-600">
              ({shop.total_reviews || 0})
            </span>
          </div>
        )}

        <p className="text-sm text-gray-600 line-clamp-2 mb-3">
          {shop.shop_description}
        </p>

        <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
          <span className="flex items-center gap-1">
            <Users className="w-3 h-3" />
            {followerCount.toLocaleString()}
          </span>
        </div>

        <Button variant="outline" size="sm" className="w-full" asChild>
          <Link href={`/shops/${shop.id}`}>
            <Store className="w-3 h-3 mr-1" />
            Visit Shop
          </Link>
        </Button>
      </div>
    </Card>
  );
}

function EmptyState() {
  return (
    <div className="text-center max-w-md mx-auto py-16">
      <Heart className="w-20 h-20 text-gray-300 mx-auto mb-6" />
      <h2 className="text-2xl font-bold text-gray-900 mb-4">No followed shops yet</h2>
      <p className="text-gray-600 mb-6">
        Start following shops to keep track of your favorites and get updates on new items.
      </p>
      <Button asChild>
        <Link href="/commerce">
          <Store className="w-4 h-4 mr-2" />
          Discover Shops
        </Link>
      </Button>
    </div>
  );
}
