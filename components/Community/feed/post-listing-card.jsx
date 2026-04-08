"use client"

import { useState } from "react"
import { Star, ShoppingCart, Eye, ExternalLink, Heart, MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { formatListingPrice } from "@/lib/utils/listing-utils"
import Link from "next/link"
import { useRouter } from "next/navigation"

/**
 * PostListingCard Component
 * Displays product/service information within a post when listing_id is present
 */
export default function PostListingCard({ listing }) {
  const router = useRouter()
  const [imageError, setImageError] = useState(false)

  if (!listing) return null

  // Get primary image or fallback
  const primaryImage = listing.listing_images?.find(img => img.is_primary) || listing.listing_images?.[0]
  const imageUrl = primaryImage?.image_url

  // Format price
  const formattedPrice = formatListingPrice(listing.price)

  // Get listing type display text
  const getListingTypeDisplay = (type) => {
    switch (type) {
      case 'physical': return 'Product'
      case 'digital': return 'Digital'
      case 'service': return 'Service'
      case 'booking': return 'Booking'
      default: return 'Item'
    }
  }

  // Generate listing URL
  const getListingUrl = () => {
    return listing.slug ? `/product/${listing.slug}` : `/product/${listing.id}`
  }

  const handleCardClick = () => {
    router.push(getListingUrl())
  }

  const handleCtaClick = (e) => {
    e.stopPropagation() // Prevent triggering card click
    router.push(getListingUrl())
  }

  return (
    <Card 
      className="mt-3 border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow duration-200 cursor-pointer"
      onClick={handleCardClick}
    >
      <CardContent className="p-0">
        <div className="flex">
          {/* Image Section */}
          {imageUrl && !imageError && (
            <div className="w-24 h-24 sm:w-32 sm:h-32 flex-shrink-0">
              <img
                src={imageUrl}
                alt={listing.title}
                className="w-full h-full object-cover"
                onError={() => setImageError(true)}
              />
            </div>
          )}

          {/* Content Section */}
          <div className="flex-1 p-3 min-w-0">
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1 min-w-0">
                {/* Listing Type Badge */}
                <Badge 
                  variant="secondary" 
                  className="text-xs mb-1 bg-blue-50 text-blue-700 border border-blue-200"
                >
                  {getListingTypeDisplay(listing.listing_type)}
                </Badge>

                {/* Title */}
                <h3 className="font-semibold text-gray-900 text-sm sm:text-base leading-tight mb-1 line-clamp-2">
                  {listing.title}
                </h3>

                {/* Shop Information */}
                {listing.shops && (
                  <div className="flex items-center text-xs text-gray-600 mb-1">
                    <MapPin className="w-3 h-3 mr-1" />
                    <span>{listing.shops.shop_name}</span>
                    {listing.shops.verified && (
                      <Badge variant="outline" className="ml-1 text-xs px-1 py-0">
                        ✓ Verified
                      </Badge>
                    )}
                  </div>
                )}

                {/* Price */}
                <div className="text-lg font-bold text-gray-900">
                  {formattedPrice}
                </div>

                {/* Rating */}
                {listing.average_rating && listing.total_reviews > 0 && (
                  <div className="flex items-center text-xs text-gray-600 mt-1">
                    <Star className="w-3 h-3 fill-yellow-400 text-yellow-400 mr-1" />
                    <span>{listing.average_rating.toFixed(1)}</span>
                    <span className="ml-1">({listing.total_reviews} reviews)</span>
                  </div>
                )}
              </div>

              {/* External Link Icon */}
              <div className="ml-2 flex-shrink-0">
                <ExternalLink className="w-4 h-4 text-gray-400" />
              </div>
            </div>

            {/* Description */}
            {listing.description && (
              <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                {listing.description}
              </p>
            )}

            {/* CTA Button */}
            <div className="flex items-center justify-between">
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1.5"
                onClick={handleCtaClick}
              >
                {listing.listing_type === 'service' || listing.listing_type === 'booking' ? (
                  <>
                    <Eye className="w-3 h-3 mr-1" />
                    View Service
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-3 h-3 mr-1" />
                    View Product
                  </>
                )}
              </Button>

              {/* Add to Wishlist (optional) */}
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-500 hover:text-red-500 p-1"
                onClick={(e) => {
                  e.stopPropagation()
                  // TODO: Implement wishlist functionality
                }}
              >
                <Heart className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
