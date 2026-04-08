"use client";

import { Star, Award, Shield, Store, ExternalLink, Heart, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatCurrency } from '@/lib/utils/price-utils';
import { ShopFollowButton, CompactShopFollowButton } from './ShopFollowButton';
import { createShopUrl } from '@/lib/utils/seo-urls';
import useAuthStore from '@/stores/authStore';
import useChatStore from '@/stores/chat-store';
import { useState, useEffect } from 'react';
import { formatProductTitle, formatButtonText, formatLabel, formatHeading, formatDescription, formatStatus, formatError, formatSuccess } from '@/lib/utils/case-converter';
// Currency conversion imports
import { getCurrencyConverter } from '@/lib/utils/currency-converter';
import { getLocationDetector } from '@/lib/utils/location-detector';
// Shadcn Tooltip imports
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";


/**
 * Shop Badge Component - Small shop indicator for cards
 */
export function ShopBadge({ shop, size = 'sm', showRating = true, clickable = true, onClick }) {
  if (!shop) return null;

  const sizeClasses = {
    xs: 'text-xs',
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  };

  const handleClick = (e) => {
    if (onClick) {
      e.preventDefault();
      e.stopPropagation();
      onClick(shop);
    }
  };

  const content = (
    <div
      className={`flex items-center gap-1 ${sizeClasses[size]} text-gray-600 hover:text-brand transition-colors ${clickable ? 'cursor-pointer' : ''}`}
      onClick={onClick ? handleClick : undefined}
    >
      {shop.logo_url ? (
        <img
          src={shop.logo_url}
          alt={shop.shop_name}
          className="w-4 h-4 rounded-full object-cover"
        />
      ) : (
        <div className="w-4 h-4 bg-brand-100 rounded-full flex items-center justify-center">
          <span className="text-brand font-bold text-xs">
            {shop.shop_name?.[0]?.toUpperCase()}
          </span>
        </div>
      )}

      <span className="font-medium truncate">{shop.shop_name}</span>

      {shop.verified && (
        <Shield className="w-3 h-3 text-blue-500 flex-shrink-0" />
      )}

      {showRating && shop.average_rating > 0 && (
        <div className="flex items-center gap-0.5 ml-1">
          <Star className="w-3 h-3 text-yellow-400 fill-current" />
          <span className="font-medium">{shop.average_rating.toFixed(1)}</span>
        </div>
      )}
    </div>
  );

  // If onClick handler is provided, use that instead of Link
  if (onClick) {
    return content;
  }

  // If clickable and has shop ID, use Link with shop name slug
  if (clickable && shop.id) {
    const shopSlug = shop.shop_name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim('-');
    return (
      <Link href={`/shops/${shopSlug}`}>
        {content}
      </Link>
    );
  }

  return content;
}

/**
 * Shop Rating Component - Displays rating with stars
 */
export function ShopRating({ rating, reviewCount, size = 'sm', shop, clickable = false }) {
  if (!rating) return null;

  const sizeClasses = {
    xs: 'w-3 h-3 text-xs',
    sm: 'w-3 h-3 text-xs',
    md: 'w-4 h-4 text-sm',
    lg: 'w-5 h-5 text-base'
  };

  const createSlug = (name) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim('-');
  };

  const content = (
    <div className={`flex items-center gap-1 ${sizeClasses[size]} ${clickable ? 'cursor-pointer hover:text-brand' : ''}`}>
      <div className="flex items-center">
        {[...Array(5)].map((_, i) => (
          <Star 
            key={i} 
            className={`${sizeClasses[size].split(' ')[0]} ${sizeClasses[size].split(' ')[1]} ${
              i < Math.floor(rating) ? 'text-yellow-400 fill-current' : 'text-gray-300'
            }`} 
          />
        ))}
      </div>
      <span className={`font-medium ${sizeClasses[size].split(' ')[2]}`}>
        {rating.toFixed(1)}
      </span>
      {reviewCount && (
        <span className={`text-gray-500 ${sizeClasses[size].split(' ')[2]}`}>
          ({reviewCount.toLocaleString()})
        </span>
      )}
    </div>
  );

  if (clickable && shop) {
    const shopSlug = createSlug(shop.shop_name);
    return (
      <Link href={`/shops/${shopSlug}#reviews`}>
        {content}
      </Link>
    );
  }

  return content;
}

/**
 * Shop Currency Badge - Shows currency with proper symbol and automatic conversion
 */
export function ShopCurrency({ 
  currency, 
  price, 
  className = "",
  convertToUserCurrency = true,
  showBoth = false,
  showTooltip = true,
  minimumFractionDigits = 0,
  maximumFractionDigits = 2,
  size = 'base'
}) {
  const [convertedPrice, setConvertedPrice] = useState(null);
  const [isConverting, setIsConverting] = useState(false);
  const [userCurrency, setUserCurrency] = useState(null);

  if (!convertToUserCurrency || !currency || price === undefined || price === null) {
    return (
      <span className={`font-bold ${className}`}>
        {formatCurrency(price, currency, { minimumFractionDigits, maximumFractionDigits })}
      </span>
    );
  }

  useEffect(() => {
    const convertAndDisplay = async () => {
      setIsConverting(true);
      
      try {
        const detector = getLocationDetector();
        const location = await detector.detectLocation();
        setUserCurrency(location.currency);

        if (location.currency === currency) {
          setConvertedPrice({
            amount: price,
            currency: currency,
            needsConversion: false,
            originalFormatted: formatCurrency(price, currency, { minimumFractionDigits, maximumFractionDigits })
          });
          setIsConverting(false);
          return;
        }

        const converter = getCurrencyConverter();
        const result = await converter.convertAndFormat(
          price,
          currency,
          location.currency,
          { 
            showOriginal: true,
            minimumFractionDigits,
            maximumFractionDigits
          }
        );

        setConvertedPrice({
          ...result,
          needsConversion: true
        });
      } catch (error) {
        console.error('Error converting price in ShopCurrency:', error);
        setConvertedPrice({
          amount: price,
          currency: currency,
          needsConversion: false,
          formatted: formatCurrency(price, currency, { minimumFractionDigits, maximumFractionDigits })
        });
      } finally {
        setIsConverting(false);
      }
    };

    convertAndDisplay();
  }, [price, currency, minimumFractionDigits, maximumFractionDigits]);

  const sizeClasses = {
    xs: 'text-xs',
    sm: 'text-sm',
    base: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl',
    '2xl': 'text-2xl'
  };

  if (isConverting || !convertedPrice) {
    return (
      <span className={`font-bold ${sizeClasses[size]} ${className}`}>
        {formatCurrency(price, currency, { minimumFractionDigits, maximumFractionDigits })}
      </span>
    );
  }

  if (!convertedPrice.needsConversion) {
    return (
      <span className={`font-bold ${sizeClasses[size]} ${className}`}>
        {convertedPrice.formatted || formatCurrency(price, currency, { minimumFractionDigits, maximumFractionDigits })}
      </span>
    );
  }

  if (showBoth) {
    return (
      <span className={`${className}`}>
        <span className={`font-bold ${sizeClasses[size]}`}>
          {convertedPrice.formatted}
        </span>
        <span className={`text-gray-500 ml-2 ${sizeClasses[size === 'xs' ? 'xs' : 'sm']}`}>
          (≈ {convertedPrice.originalFormatted})
        </span>
      </span>
    );
  }

  if (showTooltip) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className={`font-bold ${sizeClasses[size]} ${className} cursor-help`}>
              {convertedPrice.formatted}
            </span>
          </TooltipTrigger>
          <TooltipContent>
            <p>Original price: {convertedPrice.originalFormatted}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <span className={`font-bold ${sizeClasses[size]} ${className}`}>
      {convertedPrice.formatted}
    </span>
  );
}

/**
 * ShopInfoCard component - Now uses ShopFollowButton
 */
export function ShopInfoCard({ shop, showStats = true, className = "" }) {
  if (!shop) return null;

  const ratingStats = shop.ratingStats || {
    averageRating: shop.average_rating || 0,
    totalReviews: shop.total_reviews || 0
  };

  const averageRating = ratingStats.averageRating;
  const totalReviews = ratingStats.totalReviews;

  return (
    <div className={`bg-white border rounded-lg p-4 ${className}`}>
      <div className="flex items-start gap-3">
        {/* Shop Logo/Avatar */}
        <div className="flex-shrink-0">
          {shop.logo_url ? (
            <img 
              src={shop.logo_url} 
              alt={shop.shop_name}
              className="w-12 h-12 rounded-full object-cover border-2 border-gray-100"
            />
          ) : (
            <div className="w-12 h-12 bg-brand-100 rounded-full flex items-center justify-center border-2 border-gray-100">
              <span className="text-brand font-bold text-lg">
                {shop.shop_name?.[0]?.toUpperCase()}
              </span>
            </div>
          )}
        </div>

        {/* Shop Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-gray-900 truncate">{shop.shop_name}</h3>
            {shop.verified && (
              <div className="flex items-center gap-1 text-blue-600">
                <Shield className="w-4 h-4" />
                <span className="text-xs font-medium">Verified</span>
              </div>
            )}
          </div>

          {/* Description */}
          {shop.shop_description && (
            <p className="text-sm text-gray-600 mt-2 line-clamp-2">
              {shop.shop_description}
            </p>
          )}

          {/* Categories */}
          {shop.shop_categories && shop.shop_categories.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {shop.shop_categories.slice(0, 3).map((category, index) => (
                <span 
                  key={index}
                  className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs"
                >
                  {category}
                </span>
              ))}
              {shop.shop_categories.length > 3 && (
                <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs">
                  +{shop.shop_categories.length - 3} more
                </span>
              )}
            </div>
          )}

          {/* Stats */}
          {showStats && shop.stats && (shop.stats.activeListings > 0 || shop.stats.totalOrders > 0) && (
            <div className="flex items-center gap-4 mt-3 text-sm text-gray-600">
              {shop.stats.activeListings > 0 && <span>{shop.stats.activeListings} listings</span>}
              {shop.stats.totalOrders > 0 && <span>{shop.stats.totalOrders} orders</span>}
            </div>
          )}

          {/* Rating */}
          {averageRating > 0 && (
            <div className="flex items-center gap-2 mb-2">
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <Star 
                    key={i}
                    className={`w-4 h-4 ${
                      i < Math.floor(averageRating)
                        ? "text-yellow-400 fill-current"
                        : "text-gray-300"
                    }`}
                  />
                ))}
              </div>
              <span className="font-medium text-gray-900">
                {averageRating.toFixed(1)}
              </span>
              <span className="text-gray-500 text-sm">
                ({totalReviews} {totalReviews === 1 ? 'review' : 'reviews'})
              </span>
            </div>
          )}

          {/* Rating Distribution */}
          {ratingStats.ratingDistribution && (
            <div className="mb-2">
              {Object.entries(ratingStats.ratingDistribution)
                .sort((a, b) => b[0] - a[0])
                .map(([rating, count]) => (
                  <div key={rating} className="flex items-center gap-2 text-xs">
                    <span className="w-8 text-gray-600">{rating}★</span>
                    <div className="flex-1 bg-gray-200 rounded-full h-1.5">
                      <div 
                        className="bg-yellow-400 h-1.5 rounded-full"
                        style={{ 
                          width: `${(count / totalReviews) * 100}%` 
                        }}
                      />
                    </div>
                    <span className="w-8 text-gray-600 text-right">{count}</span>
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Action Buttons - Using ShopFollowButton */}
        <div className="flex-shrink-0 flex flex-col gap-2">
          <ShopFollowButton 
            shop={shop} 
            size="sm"
            showFollowerCount={false}
          />
          {shop?.shop_name && (
            <Link
              href={createShopUrl(shop)}
              className="inline-flex items-center justify-center gap-1 px-3 py-2 text-sm font-medium text-gray-600 hover:text-brand border border-gray-300 hover:border-brand rounded-lg transition-colors"
            >
              <Store className="w-3 h-3" />
              Visit
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Shop Header - For shop pages
 */
export function ShopHeader({ shop, className = "" }) {
  if (!shop) return null;

  return (
    <div className={`bg-white border-b ${className}`}>
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-start gap-6">
          {/* Shop Logo */}
          <div className="flex-shrink-0">
            {shop.logo_url ? (
              <img 
                src={shop.logo_url} 
                alt={shop.shop_name}
                className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-md"
              />
            ) : (
              <div className="w-20 h-20 bg-brand-100 rounded-full flex items-center justify-center border-4 border-white shadow-md">
                <span className="text-brand font-bold text-2xl">
                  {shop.shop_name?.[0]?.toUpperCase()}
                </span>
              </div>
            )}
          </div>

          {/* Shop Info */}
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-gray-900">{shop.shop_name}</h1>
              {shop.verified && (
                <div className="flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                  <Shield className="w-4 h-4" />
                  <span className="text-sm font-medium">Verified Seller</span>
                </div>
              )}
            </div>

            {/* Rating and Stats */}
            <div className="flex items-center gap-6 mb-3">
              {shop.average_rating > 0 && (
                <ShopRating
                  rating={shop.average_rating}
                  reviewCount={shop.total_reviews}
                  size="md"
                  shop={shop}
                  clickable={true}
                />
              )}
              
              {shop.stats && (shop.stats.activeListings > 0 || shop.stats.totalOrders > 0) && (
                <>
                  {shop.stats.activeListings > 0 && (
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">{shop.stats.activeListings}</span> active listings
                    </div>
                  )}
                  {shop.stats.totalOrders > 0 && (
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">{shop.stats.totalOrders}</span> sales
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Description */}
            {shop.shop_description && (
              <p className="text-gray-600 max-w-2xl">
                {shop.shop_description}
              </p>
            )}

            {/* Categories */}
            {shop.shop_categories && shop.shop_categories.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {shop.shop_categories.map((category, index) => (
                  <span 
                    key={index}
                    className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm font-medium"
                  >
                    {category}
                  </span>
                ))}
              </div>
            )}

            {/* Social Links */}
            {shop.social_links && Object.keys(shop.social_links).length > 0 && (
              <div className="flex items-center gap-3 mt-4">
                {Object.entries(shop.social_links).map(([platform, url]) => {
                  if (!url) return null;
                  return (
                    <a
                      key={platform}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-400 hover:text-brand transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Action Buttons - Using ShopFollowButton */}
          <div className="flex-shrink-0 flex flex-col gap-3">
            <ShopFollowButton 
              shop={shop} 
              size="default"
              showFollowerCount={true}
            />
            <MessageButton shop={shop} size="sm" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Shop Mini Card - For listings in shop cards
 */
export function ShopMiniCard({ shop, className = "", clickable = true }) {
  if (!shop) return null;

  const content = (
    <div className={`flex items-center gap-2 p-2 bg-gray-50 rounded-lg ${clickable ? 'hover:bg-gray-100 cursor-pointer' : ''} transition-colors ${className}`}>
      {shop.logo_url ? (
        <img
          src={shop.logo_url}
          alt={shop.shop_name}
          className="w-8 h-8 rounded-full object-cover"
        />
      ) : (
        <div className="w-8 h-8 bg-brand-100 rounded-full flex items-center justify-center">
          <span className="text-brand font-bold text-sm">
            {shop.shop_name?.[0]?.toUpperCase()}
          </span>
        </div>
      )}

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1">
          <span className="text-sm font-medium text-gray-900 truncate">
            {shop.shop_name}
          </span>
          {shop.verified && (
            <Shield className="w-3 h-3 text-blue-500 flex-shrink-0" />
          )}
        </div>

        {shop.average_rating > 0 && (
          <ShopRating
            rating={shop.average_rating}
            reviewCount={shop.total_reviews}
            size="xs"
            shop={shop}
            clickable={true}
          />
        )}
      </div>
    </div>
  );

  if (clickable && shop.id) {
    const shopSlug = shop.shop_name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim('-');
    return (
      <Link href={`/shops/${shopSlug}`}>
        {content}
      </Link>
    );
  }

  return content;
}

/**
 * Message Button Component - Start chat with shop owner
 */
export function MessageButton({ shop, size = 'sm', className = '' }) {
  const { user, setShowLoginModal } = useAuthStore();
  const { startChatWithUser } = useChatStore();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const sizeClasses = {
    xs: 'px-3 py-1.5 text-xs',
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-2 text-base'
  };

  const handleMessage = async () => {
    if (!user) {
      setShowLoginModal(true);
      return;
    }

    if (!shop?.user_id) return;

    setIsLoading(true);
    try {
      await startChatWithUser(user.id, shop.user_id, shop.shop_name);
      router.push('/chat');
    } catch (error) {
      console.error('Failed to start chat:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={handleMessage}
            disabled={isLoading}
            className={`inline-flex items-center justify-center gap-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors ${
              sizeClasses[size]
            } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <MessageCircle className="w-4 h-4" />
            )}
            Message
          </button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Send a message to this shop</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export default {
  ShopBadge,
  ShopRating,
  ShopCurrency,
  ShopInfoCard,
  ShopHeader,
  ShopMiniCard,
  MessageButton
};
