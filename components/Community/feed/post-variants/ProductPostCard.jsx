"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Clock, Star, ShoppingCart, Eye, ExternalLink, Tag, MapPin } from "lucide-react"
import { formatTimeAgo } from "@/lib/utils/community/feed-utils"
import { formatListingPrice } from "@/lib/utils/listing-utils"
import { useRouter } from "next/navigation"
import SafeContentRenderer from "../SafeContentRenderer"


/**
 * ProductPostCard Component
 * Enhanced post card layout for product posts with prominent product display
 */
export default function ProductPostCard({ 
  post, 
  author, 
  isExpanded,
  shouldTruncate,
  displayContent,
  onExpandToggle,
  onProfileClick,
  getVisibilityIcon,
  children // For action buttons, comments, etc.
}) {
  const router = useRouter()
  const listing = post.listing

  const handleProductClick = () => {
    if (listing) {
      const productUrl = listing.slug ? `/product/${listing.slug}` : `/product/${listing.id}`
      router.push(productUrl)
    }
  }

  const getListingTypeDisplay = (type) => {
    switch (type) {
      case 'physical': return 'Product'
      case 'digital': return 'Digital'
      case 'service': return 'Service'
      case 'booking': return 'Booking'
      default: return 'Item'
    }
  }

  const primaryImage = listing?.listing_images?.find(img => img.is_primary) || listing?.listing_images?.[0]

  return (
    <Card className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 mb-4">
      <CardContent className="p-0">
        {/* Header */}
        <div className="p-4 pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3">
              <div 
                className="cursor-pointer"
                onClick={onProfileClick}
              >
                <Avatar className="w-12 h-12 ring-2 ring-gray-100">
                  <AvatarImage src={author.avatar || "/placeholder.svg"} alt={author.name} />
                  <AvatarFallback className="bg-gray-200 text-gray-700 font-medium">
                    {(author.name || "U").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <h3
                    className="font-semibold text-gray-900 hover:text-blue-600 cursor-pointer hover:underline text-sm"
                    onClick={onProfileClick}
                  >
                    {author.name || "Anonymous User"}
                  </h3>

                  {author.isVerified && (
                    <Badge variant="secondary" className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5">
                      ✓
                    </Badge>
                  )}

                  {typeof children?.isCurrentUserPost === 'boolean' && !children.isCurrentUserPost && typeof children?.followUI !== 'undefined' && (
                    <div className="ml-1">{children.followUI}</div>
                  )}

                  {/* Product Post Badge */}
                  <Badge className="bg-green-100 text-green-800 text-xs px-2 py-0.5">
                    <Tag className="w-3 h-3 mr-1" />
                    Product
                  </Badge>
                </div>

                <p 
                  className="text-xs text-gray-600 mt-0.5 line-clamp-1 cursor-pointer"
                  onClick={onProfileClick}
                >
                  {author.headline || "Professional"}
                </p>

                <div className="flex items-center space-x-2 mt-1">
                  <div className="flex items-center space-x-1 text-xs text-gray-500">
                    <Clock className="w-3 h-3" />
                    <span>{formatTimeAgo(post.created_at)}</span>
                  </div>
                  <span className="text-gray-300">•</span>
                  <div className="flex items-center space-x-1 text-xs text-gray-500">
                    {getVisibilityIcon()}
                  </div>
                </div>
              </div>
            </div>

            {/* Post actions menu placeholder */}
            <div className="flex items-center space-x-2">
              {children?.header}
            </div>
          </div>
        </div>

        {/* Content */}
        {displayContent && (
          <div className="px-4 pb-3">
            <div className={`${shouldTruncate && !isExpanded ? "line-clamp-3" : ""}`}>
              <SafeContentRenderer
                content={displayContent}
                className="text-gray-900 whitespace-pre-wrap leading-relaxed text-sm"
              />
            </div>
            {shouldTruncate && (
              <button
                onClick={onExpandToggle}
                className="text-blue-600 hover:text-blue-700 font-medium text-sm mt-1 hover:underline"
              >
                {isExpanded ? "See less" : "See more"}
              </button>
            )}
          </div>
        )}

        {/* Enhanced Product Display */}
        {listing && (
          <div className="mx-4 mb-4">
            <Card className="border-2 border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer" onClick={handleProductClick}>
              <CardContent className="p-0">
                {/* Product Image - Full Width */}
                {primaryImage?.image_url && (
                  <div className="w-full h-48 sm:h-56 md:h-64 relative">
                    <img
                      src={primaryImage.image_url}
                      alt={listing.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2">
                      <Badge className="bg-white/90 text-gray-800 text-xs">
                        {getListingTypeDisplay(listing.listing_type)}
                      </Badge>
                    </div>
                    <div className="absolute top-2 right-2">
                      <ExternalLink className="w-5 h-5 text-white drop-shadow-lg" />
                    </div>
                  </div>
                )}

                {/* Product Info */}
                <div className="p-4">
                  <h3 className="font-bold text-lg text-gray-900 mb-2 line-clamp-2">
                    {listing.title}
                  </h3>

                  {/* Shop Info */}
                  {listing.shops && (
                    <div className="flex items-center text-sm text-gray-600 mb-2">
                      <MapPin className="w-4 h-4 mr-1" />
                      <span>{listing.shops.shop_name}</span>
                      {listing.shops.verified && (
                        <Badge variant="outline" className="ml-2 text-xs px-1 py-0">
                          ✓ Verified
                        </Badge>
                      )}
                    </div>
                  )}

                  {/* Price */}
                  <div className="text-xl font-bold text-green-600 mb-2">
                    {formatListingPrice(listing.price)}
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
                    <p className="text-sm text-gray-600 line-clamp-2 mb-3">
                      {listing.description}
                    </p>
                  )}

                  {/* Action Button */}
                  <Button
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700 text-white w-full"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleProductClick()
                    }}
                  >
                    {listing.listing_type === 'service' || listing.listing_type === 'booking' ? (
                      <>
                        <Eye className="w-4 h-4 mr-2" />
                        View Service
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="w-4 h-4 mr-2" />
                        View Product
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Additional Media (if any) */}
        {(post.image_urls || post.video_urls || post.link_preview_data) && (
          <div className="px-4 pb-3">
            {/* Image Gallery */}
            {post.image_urls && post.image_urls.length > 0 && (
              <div className="rounded-lg overflow-hidden border mb-3">
                {post.image_urls.length === 1 ? (
                  <img
                    src={post.image_urls[0]}
                    alt="Post content"
                    className="w-full h-auto max-h-96 object-cover"
                  />
                ) : (
                  <div className="grid grid-cols-2 gap-1">
                    {post.image_urls.slice(0, 4).map((url, index) => (
                      <div key={index} className="relative">
                        <img
                          src={url}
                          alt={`Post content ${index + 1}`}
                          className="w-full h-48 object-cover"
                        />
                        {index === 3 && post.image_urls.length > 4 && (
                          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                            <span className="text-white font-semibold">
                              +{post.image_urls.length - 4} more
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Video Content */}
            {post.video_urls && post.video_urls.length > 0 && (
              <div className="rounded-lg overflow-hidden border mb-3">
                <video
                  src={post.video_urls[0]}
                  controls
                  className="w-full h-auto max-h-96"
                  poster={post.image_urls?.[0]}
                >
                  Your browser does not support the video tag.
                </video>
              </div>
            )}
          </div>
        )}

        {/* Actions, Comments, etc. */}
        {children?.actions}
      </CardContent>
    </Card>
  )
}
