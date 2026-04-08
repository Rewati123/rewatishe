import Link from "next/link";
import Image from "next/image";
import { useState, useMemo } from "react";
import { Star, Heart, MessageSquare, Gift } from "lucide-react";
import { ShopBadge, ShopCurrency } from "@/components/shop/ShopInfoComponents";
import useWishlistStore from "@/stores/wishlistStore";
import { Badge } from "@/components/ui/badge";
import ReviewsPreview, {
  ReviewsModal,
} from "@/components/reviews/ReviewsPreview";
import { formatProductTitle, formatLabel } from "@/lib/utils/case-converter";
import { getImageUrl, handleImageError } from "@/lib/utils/image-url-utils";
import CartButton from "@/components/cart/CartButton";

// Variants Display Component
function VariantSwatches({
  variants,
  selectedVariant,
  onVariantSelect,
  maxDisplay = 3,
}) {
  if (!variants || variants.length === 0) return null;

  // Group variants by type for better display
  const variantGroups = variants.reduce((acc, variant) => {
    if (!acc[variant.variation_name]) {
      acc[variant.variation_name] = [];
    }
    acc[variant.variation_name].push(variant);
    return acc;
  }, {});

  return (
    <div className="space-y-1">
      {Object.entries(variantGroups).map(([variantType, variantOptions]) => {
        const displayOptions = variantOptions.slice(0, maxDisplay);
        const hasMore = variantOptions.length > maxDisplay;

        return (
          <div key={variantType} className="flex items-center gap-1">
            <span className="text-xs text-gray-500 capitalize">
              {variantType}:
            </span>
            <div className="flex items-center gap-1">
              {displayOptions.map((variant) => (
                <button
                  key={variant.id}
                  onClick={() => onVariantSelect?.(variant)}
                  className={`px-2 py-1 text-xs rounded border transition-colors ${
                    selectedVariant?.id === variant.id
                      ? "border-brand bg-brand text-white"
                      : "border-gray-200 bg-gray-50 text-gray-700 hover:border-brand hover:bg-brand hover:text-white"
                  }`}
                  title={`${variant.variation_name}: ${
                    variant.variation_value
                  }${
                    variant.price_adjustment
                      ? ` (+${variant.price_adjustment})`
                      : ""
                  }`}
                >
                  {variant.variation_value}
                </button>
              ))}
              {hasMore && (
                <Badge variant="outline" className="text-xs px-1 py-0">
                  +{variantOptions.length - maxDisplay}
                </Badge>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Enhanced rating display component
function RatingDisplay({ rating, totalReviews, size = "sm" }) {
  if (!rating && !totalReviews) return null;

  const sizeClasses = {
    xs: "text-xs",
    sm: "text-sm",
    md: "text-base",
  };

  const iconSizes = {
    xs: "w-3 h-3",
    sm: "w-4 h-4",
    md: "w-5 h-5",
  };

  return (
    <div className={`flex items-center gap-1 ${sizeClasses[size]}`}>
      <div className="flex items-center">
        <Star className={`${iconSizes[size]} text-yellow-400 fill-current`} />
        <span className="ml-1 font-medium">
          {rating ? rating.toFixed(1) : "New"}
        </span>
      </div>
      {totalReviews > 0 && (
        <span className="text-gray-500">
          ({totalReviews} {totalReviews === 1 ? "review" : "reviews"})
        </span>
      )}
    </div>
  );
}

export default function ProductCard({ product, showDiscount = false }) {
  const {
    addItem: addToWishlist,
    removeItem: removeFromWishlist,
    isInWishlist,
  } = useWishlistStore();

  const [selectedVariant, setSelectedVariant] = useState(null);
  const isWishlisted = isInWishlist(product.id);

  const primaryImage =
    product.listing_images?.find((img) => img.is_primary) ||
    product.listing_images?.[0];

  // Calculate current price with variant adjustment
  const currentPrice = useMemo(() => {
    let basePrice = parseFloat(product.price);
    if (selectedVariant?.price_adjustment) {
      basePrice += parseFloat(selectedVariant.price_adjustment);
    }
    return basePrice;
  }, [product.price, selectedVariant]);

  // Calculate discount information from discount_profiles - find the best discount
  const discountData = useMemo(() => {
    const activeDiscounts =
      product.listing_discounts?.filter((ld) => {
        const dp = ld.discount_profiles;
        return (
          dp &&
          dp.is_active &&
          (!dp.valid_until || new Date(dp.valid_until) > new Date()) &&
          (!dp.valid_from || new Date(dp.valid_from) <= new Date())
        );
      }) || [];

    let discountedPrice = currentPrice;
    let discountPercentage = 0;
    let bestDiscount = null;
    let hasBogo = false;

    // Find the best discount (highest savings)
    if (activeDiscounts.length > 0) {
      let maxSavings = 0;

      activeDiscounts.forEach((ld) => {
        const dp = ld.discount_profiles;

        if (dp.discount_type === "bogo") {
          hasBogo = true;
          bestDiscount = dp;
          return;
        }

        let savings = 0;

        if (dp.discount_type === "percentage") {
          savings = currentPrice * (parseFloat(dp.discount_value) / 100);
        } else if (dp.discount_type === "fixed") {
          savings = Math.min(parseFloat(dp.discount_value), currentPrice);
        }

        if (savings > maxSavings) {
          maxSavings = savings;
          bestDiscount = dp;
        }
      });

      if (bestDiscount && !hasBogo) {
        if (bestDiscount.discount_type === "percentage") {
          discountPercentage = parseFloat(bestDiscount.discount_value);
          discountedPrice = currentPrice * (1 - discountPercentage / 100);
        } else if (bestDiscount.discount_type === "fixed") {
          const discountAmount = Math.min(
            parseFloat(bestDiscount.discount_value),
            currentPrice,
          );
          discountedPrice = currentPrice - discountAmount;
          discountPercentage = Math.round(
            (discountAmount / currentPrice) * 100,
          );
        }
      }
    }

    return {
      hasDiscount: bestDiscount !== null,
      hasBogo,
      discountedPrice,
      discountPercentage,
      bestDiscount,
      originalPrice: currentPrice,
    };
  }, [currentPrice, product.listing_discounts]);

  const {
    hasDiscount,
    hasBogo,
    discountedPrice,
    discountPercentage,
    originalPrice,
  } = discountData;

  const handleVariantSelect = (variant) => {
    console.log("🔵 ProductCard: Variant selected", {
      productId: product.id,
      variantId: variant.id,
      variantName: variant.variation_name,
      variantValue: variant.variation_value,
      priceAdjustment: variant.price_adjustment,
    });
    setSelectedVariant(variant);
  };

  const handleWishlistToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    console.log("Wishlist toggle clicked", {
      productId: product.id,
      isWishlisted,
    });
    if (isWishlisted) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
  };

  return (
    <div className="bg-white rounded-lg border hover:shadow-lg transition-all duration-300 group">
      <Link href={`/product/${product.slug || product.id}`}>
        <div className="relative aspect-square overflow-hidden rounded-t-lg cursor-pointer">
          <Image
            src={getImageUrl(primaryImage?.image_url)}
            alt={product.title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => handleImageError(e, primaryImage?.image_url)}
          />
          {hasBogo && (
            <div className="absolute top-2 left-2 bg-purple-600 text-white px-2 py-1 rounded-md text-xs font-bold shadow-md flex items-center gap-1">
              <Gift className="w-3 h-3" />
              BOGO
            </div>
          )}
          {!hasBogo && hasDiscount && discountPercentage > 0 && (
            <div className="absolute top-2 left-2 bg-gradient-to-r from-red-500 to-red-600 text-white px-2 py-1 rounded-md text-xs font-bold shadow-md">
              -{Math.round(discountPercentage)}% OFF
            </div>
          )}
          {product.listing_type === "digital" && (
            <div className="absolute top-2 right-2 bg-brand text-white px-2 py-1 rounded text-xs capitalize">
              {product.listing_type}
            </div>
          )}
          <button
            onClick={handleWishlistToggle}
            className={`absolute top-2 w-8 h-8 bg-white/80 hover:bg-white rounded-full flex items-center justify-center transition-colors group z-10 ${
              hasDiscount || hasBogo ? "left-20" : "left-2"
            }`}
          >
            <Heart
              className={`w-4 h-4 transition-colors ${
                isWishlisted
                  ? "text-red-500 fill-current"
                  : "text-gray-600 group-hover:text-red-500 group-hover:fill-current"
              }`}
            />
          </button>
        </div>
      </Link>

      <div className="p-3 flex flex-col min-h-48">
        {product.shops && (
          <div className="mb-2">
            <ShopBadge shop={product.shops} size="xs" showRating={true} />
          </div>
        )}

        <Link href={`/product/${product.slug || product.id}`}>
          <h3 className="font-medium text-sm line-clamp-2 mb-2 hover:text-brand transition-colors cursor-pointer flex-shrink-0 h-10">
            {formatProductTitle(product.title || "")}
          </h3>
        </Link>

        {/* Variants Display */}
        {product.listing_variations &&
          product.listing_variations.length > 0 && (
            <div className="mb-2">
              <VariantSwatches
                variants={product.listing_variations}
                selectedVariant={selectedVariant}
                onVariantSelect={handleVariantSelect}
                maxDisplay={2}
              />
            </div>
          )}

        {/* Price and Rating Row */}
        <div className="flex items-start justify-between mb-2 gap-2">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <ShopCurrency
                currency={product.shops?.shop_currency || "INR"}
                price={hasDiscount ? discountedPrice : originalPrice}
                className="font-bold text-brand text-sm"
              />
              {hasDiscount && (
                <ShopCurrency
                  currency={product.shops?.shop_currency || "INR"}
                  price={originalPrice}
                  className="text-xs text-gray-500 line-through"
                />
              )}
            </div>
            {selectedVariant?.price_adjustment && (
              <div className="text-xs text-gray-600 mt-1">
                Base price + {selectedVariant.price_adjustment > 0 ? "+" : ""}
                <ShopCurrency
                  currency={product.shops?.shop_currency || "INR"}
                  price={selectedVariant.price_adjustment}
                  className="text-xs"
                />
              </div>
            )}
          </div>

          {/* Rating */}
          <div className="flex-shrink-0">
            <RatingDisplay
              rating={product.average_rating}
              totalReviews={product.total_reviews}
              size="xs"
            />
          </div>
        </div>

        <div className="flex gap-1 mt-auto">
          <CartButton
            product={product}
            selectedVariant={selectedVariant}
            currentPrice={hasDiscount ? discountedPrice : originalPrice}
            primaryImage={primaryImage}
            size="md"
          />
        </div>

        {/* Reviews Section */}
        {product.listing_reviews && product.listing_reviews.length > 0 && (
          <div className="border-t pt-2 mt-2">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-medium text-gray-700 flex items-center gap-1">
                <MessageSquare className="w-3 h-3" />
                {formatLabel("Recent Reviews")}
              </h4>
              <ReviewsModal
                reviews={product.listing_reviews}
                totalReviews={product.total_reviews}
                averageRating={product.average_rating}
                productTitle={product.title}
              />
            </div>
            <ReviewsPreview
              reviews={product.listing_reviews}
              totalReviews={product.total_reviews}
              averageRating={product.average_rating}
              mode="compact"
            />
          </div>
        )}
      </div>
    </div>
  );
}
