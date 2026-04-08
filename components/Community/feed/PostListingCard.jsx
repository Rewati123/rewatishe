"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { 
  Star, 
  ShoppingCart, 
  Eye, 
  ExternalLink, 
  Tag, 
  MapPin,
  Calendar,
  Clock,
  CheckCircle,
  Heart,
  Share2
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useToast } from "@/hooks/use-toast"
import { buildUrl } from "@/lib/utils/url-utils"

/**
 * PostListingCard Component
 * Displays product/service listing information within posts
 */
export default function PostListingCard({ listing }) {
  const router = useRouter()
  const { toast } = useToast()
  const [isWishlisted, setIsWishlisted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  if (!listing) return null

  const handleProductClick = () => {
    if (listing.slug) {
      router.push(`/product/${listing.slug}`)
    } else {
      router.push(`/product/${listing.id}`)
    }
  }

  const handleShopClick = (e) => {
    e.stopPropagation()
    if (listing.shops?.id) {
      router.push(`/shop/${listing.shops.id}`)
    }
  }

  const handleWishlist = async (e) => {
    e.stopPropagation()
    setIsLoading(true)
    
    try {
      // TODO: Implement wishlist functionality
      setIsWishlisted(!isWishlisted)
      toast({
        title: isWishlisted ? "Removed from wishlist" : "Added to wishlist",
        description: isWishlisted 
          ? `${listing.title} removed from your wishlist` 
          : `${listing.title} added to your wishlist`
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update wishlist",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleShare = async (e) => {
    e.stopPropagation()
    
    try {
      const shareUrl = buildUrl(`/product/${listing.slug || listing.id}`)
      await navigator.share({
        title: listing.title,
        text: listing.description,
        url: shareUrl,
      })
    } catch (error) {
      // Fallback to clipboard
      const shareUrl = buildUrl(`/product/${listing.slug || listing.id}`)
      await navigator.clipboard.writeText(shareUrl)
      toast({
        title: "Link copied",
        description: "Product link copied to clipboard"
      })
    }
  }

  const getListingTypeDisplay = (type) => {
    switch (type) {
      case 'physical': return { label: 'Product', color: 'bg-blue-100 text-blue-800' }
      case 'digital': return { label: 'Digital', color: 'bg-purple-100 text-purple-800' }
      case 'service': return { label: 'Service', color: 'bg-green-100 text-green-800' }
      case 'booking': return { label: 'Booking', color: 'bg-orange-100 text-orange-800' }
      default: return { label: 'Item', color: 'bg-gray-100 text-gray-800' }
    }
  }

  const getListingStatusBadge = () => {
    if (listing.listing_status === 'active') {
      return (
        <Badge className="bg-green-100 text-green-800 text-xs">
          <CheckCircle className="w-3 h-3 mr-1" />
          Available
        </Badge>
      )
    }
    return null
  }

  const formatPrice = (price) => {
    if (!price) return 'Contact for price'
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price)
  }

  const primaryImage = listing.listing_images?.find(img => img.is_primary) || listing.listing_images?.[0]
  const typeInfo = getListingTypeDisplay(listing.listing_type)

  return (
    <Card className="border-2 border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer group">
      <CardContent className="p-0">
        <div 
          className="flex flex-col sm:flex-row"
          onClick={handleProductClick}
        >
          {/* Product Image */}
          {primaryImage?.image_url && (
            <div className="w-full sm:w-48 h-48 sm:h-40 flex-shrink-0 relative overflow-hidden">
              <img
                src={primaryImage.image_url}
                alt={listing.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute top-2 left-2">
                <Badge className={`${typeInfo.color} text-xs`}>
                  <Tag className="w-3 h-3 mr-1" />
                  {typeInfo.label}
                </Badge>
              </div>
              <div className="absolute top-2 right-2">
                {getListingStatusBadge()}
              </div>
            </div>
          )}

          {/* Product Info */}
          <div className="flex-1 p-4 min-w-0 flex flex-col justify-between">
            <div>
              {/* Header with Shop Info */}
              {listing.shops && (
                <div 
                  className="flex items-center text-sm text-gray-600 mb-2 hover:text-blue-600 transition-colors cursor-pointer"
                  onClick={handleShopClick}
                >
                  <MapPin className="w-4 h-4 mr-1" />
                  <span className="font-medium">{listing.shops.shop_name}</span>
                  {listing.shops.verified && (
                    <Badge variant="outline" className="ml-2 text-xs px-1 py-0">
                      ✓ Verified
                    </Badge>
                  )}
                </div>
              )}

              {/* Title */}
              <h3 className="font-bold text-lg text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
                {listing.title}
              </h3>

              {/* Price */}
              <div className="text-2xl font-bold text-green-600 mb-2">
                {formatPrice(listing.price)}
              </div>

              {/* Rating */}
              {listing.average_rating && listing.total_reviews > 0 && (
                <div className="flex items-center text-sm text-gray-600 mb-2">
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400 mr-1" />
                  <span className="font-medium">{listing.average_rating.toFixed(1)}</span>
                  <span className="ml-1">({listing.total_reviews} reviews)</span>
                </div>
              )}

              {/* Description */}
              {listing.description && (
                <div className="text-sm text-gray-600 line-clamp-2 mb-3">
                  {listing.description}
                </div>
              )}

              {/* Additional Info for Services/Bookings */}
              {(listing.listing_type === 'service' || listing.listing_type === 'booking') && (
                <div className="flex items-center text-sm text-gray-500 mb-2">
                  {listing.booking_duration_minutes && (
                    <div className="flex items-center mr-4">
                      <Clock className="w-4 h-4 mr-1" />
                      <span>{listing.booking_duration_minutes} min</span>
                    </div>
                  )}
                  {listing.is_online && (
                    <div className="flex items-center">
                      <Eye className="w-4 h-4 mr-1" />
                      <span>Online</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 mt-3">
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white flex-1"
                onClick={(e) => {
                  e.stopPropagation()
                  handleProductClick()
                }}
              >
                {listing.listing_type === 'service' || listing.listing_type === 'booking' ? (
                  <>
                    <Calendar className="w-4 h-4 mr-2" />
                    Book Now
                  </>
                ) : listing.listing_type === 'digital' ? (
                  <>
                    <Eye className="w-4 h-4 mr-2" />
                    View Details
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    View Product
                  </>
                )}
              </Button>

              {/* Secondary Actions */}
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="p-2"
                  onClick={handleWishlist}
                  disabled={isLoading}
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-red-500 text-red-500' : 'text-gray-500'}`} />
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  className="p-2"
                  onClick={handleShare}
                >
                  <Share2 className="w-4 h-4 text-gray-500" />
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  className="p-2"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleProductClick()
                  }}
                >
                  <ExternalLink className="w-4 h-4 text-gray-500" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
