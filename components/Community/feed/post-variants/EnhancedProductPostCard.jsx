"use client"

import { useState } from 'react'
import { 
  ShoppingCart,
  Star,
  Eye,
  Bookmark,
  MapPin,
  DollarSign,
  Package,
  Truck,
  Shield,
  Tag,
  Zap,
  Award,
  TrendingUp,
  Users,
  Clock,
  CheckCircle,
  Share2,
  Heart,
  ExternalLink,
  Percent,
  Gift
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { formatTimeAgo } from "@/lib/utils/community/feed-utils"
import { formatListingPrice } from "@/lib/utils/listing-utils"
import { useRouter } from "next/navigation"

export default function ProductPostCard({ 
  post, 
  author, 
  isExpanded, 
  shouldTruncate, 
  displayContent,
  onExpandToggle, 
  onProfileClick,
  onArticleClick, 
  getVisibilityIcon,
  children 
}) {
  const [isLiked, setIsLiked] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const router = useRouter()
  
  // Extract product data
  const listing = post?.listing || {}
  const productName = listing?.title || post?.product_name || post?.title
  const price = listing?.price || post?.price
  const originalPrice = listing?.original_price || post?.original_price
  const discount = originalPrice && price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0
  const rating = listing?.average_rating || post?.rating || 0
  const reviewCount = listing?.review_count || post?.review_count || 0
  const category = listing?.category || post?.category
  const isOnSale = discount > 0
  const isFeatured = listing?.is_featured || post?.is_featured
  const stockCount = listing?.stock_quantity || post?.stock_quantity
  const isInStock = stockCount > 0
  const shipping = listing?.shipping_info || post?.shipping
  const location = listing?.location || author?.location
  
  // Get primary image
  const primaryImage = listing?.listing_images?.find(img => img.is_primary) || 
                      listing?.listing_images?.[0] || 
                      post?.images?.[0]
  
  const getTimeAgo = () => {
    if (!post?.created_at) return ''
    try {
      return formatTimeAgo(post.created_at)
    } catch {
      return ''
    }
  }

  const handleProductClick = () => {
    if (listing?.id) {
      const productUrl = listing.slug ? `/product/${listing.slug}` : `/product/${listing.id}`
      router.push(productUrl)
    }
  }

  const handleAddToCart = (e) => {
    e.stopPropagation()
    // Handle add to cart logic
    console.log('Add to cart:', productName)
  }

  const handleLike = (e) => {
    e.stopPropagation()
    setIsLiked(!isLiked)
  }

  const handleSave = (e) => {
    e.stopPropagation()
    setIsSaved(!isSaved)
  }

  return (
    <Card className="w-full bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-lg transition-all duration-200 mb-4 overflow-hidden">
      <CardContent className="p-0">
        {/* Product Header */}
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white p-3 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5" />
              <span className="font-medium text-sm">Product</span>
              {isFeatured && (
                <Badge className="bg-yellow-500 text-white text-xs px-2 py-0.5">
                  <Award className="w-3 h-3 mr-1" />
                  Featured
                </Badge>
              )}
            </div>
            
            {isOnSale && (
              <Badge className="bg-red-500 text-white text-xs px-2 py-0.5">
                <Percent className="w-3 h-3 mr-1" />
                {discount}% OFF
              </Badge>
            )}
          </div>
        </div>

        {/* Author Section */}
        <div className="p-3 pb-2 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar 
                className="w-10 h-10 cursor-pointer" 
                onClick={onProfileClick}
              >
                <AvatarImage src={author?.avatar} alt={author?.name} />
                <AvatarFallback className="bg-green-500 text-white font-medium">
                  {author?.name?.charAt(0)?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-2">
                  <h4 
                    className="font-medium text-gray-900 hover:text-green-600 cursor-pointer text-sm"
                    onClick={onProfileClick}
                  >
                    {author?.name || 'Anonymous User'}
                  </h4>
                  <span className="text-xs text-gray-500">• {getTimeAgo()}</span>
                </div>
                {author?.headline && (
                  <p className="text-xs text-gray-600">{author.headline}</p>
                )}
              </div>
            </div>
            {children?.header}
          </div>
        </div>

        {/* Product Showcase */}
        <div className="cursor-pointer" onClick={handleProductClick}>
          {/* Product Image */}
          {primaryImage && (
            <div className="relative aspect-square sm:aspect-video bg-gray-100 overflow-hidden">
              <img 
                src={primaryImage.image_url || primaryImage.url} 
                alt={productName}
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
              />
              
              {/* Overlay Badges */}
              <div className="absolute top-3 left-3 flex flex-col gap-2">
                {!isInStock && (
                  <Badge className="bg-red-500 text-white text-xs">
                    Out of Stock
                  </Badge>
                )}
                {category && (
                  <Badge variant="secondary" className="text-xs">
                    <Tag className="w-3 h-3 mr-1" />
                    {category}
                  </Badge>
                )}
              </div>

              {/* Quick Actions Overlay */}
              <div className="absolute top-3 right-3 flex flex-col gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-8 h-8 p-0 bg-white bg-opacity-90 hover:bg-opacity-100"
                  onClick={handleLike}
                >
                  <Heart className={`w-4 h-4 ${isLiked ? 'fill-red-500 text-red-500' : 'text-gray-600'}`} />
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-8 h-8 p-0 bg-white bg-opacity-90 hover:bg-opacity-100"
                  onClick={handleSave}
                >
                  <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-blue-500 text-blue-500' : 'text-gray-600'}`} />
                </Button>
              </div>
            </div>
          )}

          {/* Product Info */}
          <div className="p-4">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex-1">
                <h3 className="font-semibold text-lg text-gray-900 mb-1 line-clamp-2 hover:text-green-600 transition-colors">
                  {productName}
                </h3>
                
                {/* Rating */}
                {rating > 0 && (
                  <div className="flex items-center gap-2 mb-2">
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star 
                          key={i} 
                          className={`w-4 h-4 ${i < Math.floor(rating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} 
                        />
                      ))}
                    </div>
                    <span className="text-sm text-gray-600">
                      {rating.toFixed(1)} ({reviewCount} reviews)
                    </span>
                  </div>
                )}
              </div>
              
              {/* Price */}
              <div className="text-right">
                <div className="flex items-center gap-2">
                  {originalPrice && originalPrice > price && (
                    <span className="text-sm text-gray-500 line-through">
                      ${originalPrice}
                    </span>
                  )}
                  <span className="text-xl font-bold text-green-600">
                    ${price}
                  </span>
                </div>
                {isOnSale && (
                  <div className="text-xs text-red-600 font-medium">
                    Save ${originalPrice - price}
                  </div>
                )}
              </div>
            </div>

            {/* Product Details */}
            <div className="flex items-center justify-between text-sm text-gray-600 mb-3">
              <div className="flex items-center gap-4">
                {location && (
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    <span>{location}</span>
                  </div>
                )}
                
                {stockCount && (
                  <div className="flex items-center gap-1">
                    <Package className="w-4 h-4" />
                    <span>{stockCount} in stock</span>
                  </div>
                )}
              </div>
              
              <div className="flex items-center gap-1">
                <Eye className="w-4 h-4" />
                <span>{post?.views_count || 0} views</span>
              </div>
            </div>

            {/* Shipping & Features */}
            <div className="flex flex-wrap gap-2 mb-4">
              {shipping?.free_shipping && (
                <Badge variant="outline" className="text-xs text-green-600 border-green-200">
                  <Truck className="w-3 h-3 mr-1" />
                  Free Shipping
                </Badge>
              )}
              
              {listing?.warranty && (
                <Badge variant="outline" className="text-xs text-blue-600 border-blue-200">
                  <Shield className="w-3 h-3 mr-1" />
                  Warranty
                </Badge>
              )}
              
              {shipping?.fast_delivery && (
                <Badge variant="outline" className="text-xs text-purple-600 border-purple-200">
                  <Zap className="w-3 h-3 mr-1" />
                  Fast Delivery
                </Badge>
              )}
            </div>

            {/* Description */}
            {displayContent && (
              <div className="mb-4">
                <div 
                  className="cursor-pointer hover:bg-green-50 p-2 -m-2 rounded transition-colors"
                  onClick={(e) => {
                    e.stopPropagation()
                    onArticleClick()
                  }}
                >
                  <p className="text-gray-700 text-sm leading-relaxed">
                    {shouldTruncate && !isExpanded 
                      ? `${displayContent.slice(0, 150)}...` 
                      : displayContent
                    }
                  </p>
                </div>
                {shouldTruncate && (
                  <div className="flex gap-2 mt-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onExpandToggle()
                      }}
                      className="text-green-600 hover:text-green-700 text-sm font-medium"
                    >
                      {isExpanded ? 'Show less' : 'Read more'}
                    </button>
                    <span className="text-gray-400">•</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onArticleClick()
                      }}
                      className="text-green-600 hover:text-green-700 text-sm font-medium"
                    >
                      View product details
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="px-4 pb-4">
          <Separator className="mb-4" />
          <div className="flex items-center gap-3">
            <Button 
              className="bg-green-600 hover:bg-green-700 text-white flex-1"
              onClick={handleAddToCart}
              disabled={!isInStock}
            >
              <ShoppingCart className="w-4 h-4 mr-2" />
              {isInStock ? 'Add to Cart' : 'Out of Stock'}
            </Button>
            
            <Button variant="outline" onClick={handleProductClick}>
              <ExternalLink className="w-4 h-4 mr-2" />
              View Details
            </Button>
          </div>
        </div>

        {/* Product Stats */}
        <div className="px-4 py-3 bg-green-50 border-t border-gray-100">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <Heart className="w-4 h-4" />
                <span>{post?.likes_count || 0} likes</span>
              </div>
              <div className="flex items-center gap-1">
                <ShoppingCart className="w-4 h-4" />
                <span>{listing?.sales_count || 0} sold</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              <span>Trending in {category || 'Products'}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        {children?.actions}
      </CardContent>
    </Card>
  )
}