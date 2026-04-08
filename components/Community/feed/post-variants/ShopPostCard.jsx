"use client"

import { useState } from 'react'
import { 
  Store,
  Star,
  Eye,
  Heart,
  Share2,
  MapPin,
  Clock,
  Users,
  Award,
  CheckCircle,
  ShoppingCart,
  Package,
  Truck,
  Shield,
  Zap,
  TrendingUp,
  ExternalLink,
  Bookmark,
  Phone,
  MessageCircle,
  Crown,
  Verified,
  Calendar,
  Gift,
  Percent,
  Tag,
  ThumbsUp,
  Sparkles
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { formatTimeAgo } from "@/lib/utils/community/feed-utils"
import { useRouter } from "next/navigation"

// Shop types configuration
const SHOP_TYPES = {
  boutique: { label: 'Boutique', icon: Store, color: 'pink' },
  marketplace: { label: 'Marketplace', icon: ShoppingCart, color: 'blue' },
  artisan: { label: 'Artisan', icon: Award, color: 'purple' },
  wellness: { label: 'Wellness', icon: Heart, color: 'green' },
  tech: { label: 'Tech', icon: Zap, color: 'indigo' },
  food: { label: 'Food & Beverage', icon: Gift, color: 'orange' },
  fashion: { label: 'Fashion', icon: Crown, color: 'rose' },
  beauty: { label: 'Beauty', icon: Sparkles, color: 'amber' },
  home: { label: 'Home & Living', icon: Package, color: 'emerald' },
  services: { label: 'Services', icon: Users, color: 'teal' }
}

// Shop status types
const SHOP_STATUS = {
  featured: { label: 'Featured', color: 'yellow', icon: Crown },
  verified: { label: 'Verified', color: 'blue', icon: Verified },
  new: { label: 'New', color: 'green', icon: Zap },
  trending: { label: 'Trending', color: 'red', icon: TrendingUp },
  premium: { label: 'Premium', color: 'purple', icon: Award }
}

export default function ShopPostCard({ 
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
  const [isFollowing, setIsFollowing] = useState(false)
  const router = useRouter()
  
  // Extract shop data
  const shop = post?.shop || post?.shops || {}
  const shopName = shop?.shop_name || shop?.name || post?.shop_name
  const shopType = shop?.shop_type || shop?.type || post?.shop_type || 'boutique'
  const rating = shop?.average_rating || post?.rating || 0
  const reviewCount = shop?.review_count || post?.review_count || 0
  const productCount = shop?.product_count || shop?.listings_count || 0
  const followerCount = shop?.follower_count || shop?.followers_count || 0
  const location = shop?.location || shop?.address || author?.location
  const isVerified = shop?.is_verified || post?.is_verified || false
  const isFeatured = shop?.is_featured || post?.is_featured || false
  const isNew = shop?.created_at && new Date(shop.created_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const totalSales = shop?.total_sales || post?.total_sales || 0
  const responseTime = shop?.response_time || post?.response_time || '24 hours'
  const shopHours = shop?.business_hours || post?.business_hours
  const specialOffers = shop?.special_offers || post?.special_offers || []
  const categories = shop?.categories || post?.categories || []
  
  // Get shop image
  const shopImage = shop?.banner_image || shop?.logo || shop?.image || post?.shop_image
  
  // Get shop type config
  const shopConfig = SHOP_TYPES[shopType] || SHOP_TYPES.boutique
  const ShopIcon = shopConfig.icon
  
  // Determine shop status
  const getShopStatus = () => {
    if (isFeatured) return SHOP_STATUS.featured
    if (isVerified) return SHOP_STATUS.verified
    if (isNew) return SHOP_STATUS.new
    if (totalSales > 100) return SHOP_STATUS.trending
    return null
  }
  
  const shopStatus = getShopStatus()
  
  const getTimeAgo = () => {
    if (!post?.created_at) return ''
    try {
      return formatTimeAgo(post.created_at)
    } catch {
      return ''
    }
  }

  const handleShopClick = () => {
    if (shop?.id) {
      const shopUrl = shop.slug ? `/shop/${shop.slug}` : `/shop/${shop.id}`
      router.push(shopUrl)
    }
  }

  const handleFollowShop = (e) => {
    e.stopPropagation()
    setIsFollowing(!isFollowing)
    console.log('Follow shop:', shopName)
  }

  const handleContact = (e) => {
    e.stopPropagation()
    console.log('Contact shop:', shopName)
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
        {/* Shop Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white p-3 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShopIcon className="w-5 h-5" />
              <span className="font-medium text-sm">{shopConfig.label} Shop</span>
              {shopStatus && (
                <Badge className="bg-yellow-500 text-white text-xs px-2 py-0.5">
                  <shopStatus.icon className="w-3 h-3 mr-1" />
                  {shopStatus.label}
                </Badge>
              )}
            </div>
            
            {specialOffers.length > 0 && (
              <Badge className="bg-red-500 text-white text-xs px-2 py-0.5">
                <Percent className="w-3 h-3 mr-1" />
                Special Offers
              </Badge>
            )}
          </div>
        </div>

        {/* Shop Owner Section */}
        <div className="p-3 pb-2 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar 
                className="w-10 h-10 cursor-pointer" 
                onClick={onProfileClick}
              >
                <AvatarImage src={author?.avatar} alt={author?.name} />
                <AvatarFallback className="bg-indigo-500 text-white font-medium">
                  {author?.name?.charAt(0)?.toUpperCase() || 'S'}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-2">
                  <h4 
                    className="font-medium text-gray-900 hover:text-indigo-600 cursor-pointer text-sm"
                    onClick={onProfileClick}
                  >
                    {author?.name || 'Shop Owner'}
                  </h4>
                  <span className="text-xs text-gray-500">• {getTimeAgo()}</span>
                </div>
                {author?.business_title && (
                  <p className="text-xs text-gray-600">{author.business_title}</p>
                )}
              </div>
            </div>
            {children?.header}
          </div>
        </div>

        {/* Shop Showcase */}
        <div className="cursor-pointer" onClick={handleShopClick}>
          {/* Shop Banner/Image */}
          {shopImage && (
            <div className="relative aspect-[16/9] sm:aspect-[21/9] bg-gray-100 overflow-hidden">
              <img 
                src={shopImage} 
                alt={shopName}
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
              />
              
              {/* Overlay Actions */}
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

          {/* Shop Info */}
          <div className="p-4">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex-1">
                <h3 className="font-semibold text-xl text-gray-900 mb-1 line-clamp-2 hover:text-indigo-600 transition-colors">
                  {shopName}
                </h3>
                
                {/* Shop Stats */}
                <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                  {rating > 0 && (
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      <span>{rating.toFixed(1)} ({reviewCount})</span>
                    </div>
                  )}
                  
                  {productCount > 0 && (
                    <div className="flex items-center gap-1">
                      <Package className="w-4 h-4" />
                      <span>{productCount} products</span>
                    </div>
                  )}
                  
                  {followerCount > 0 && (
                    <div className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      <span>{followerCount} followers</span>
                    </div>
                  )}
                </div>
                
                {/* Location & Hours */}
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  {location && (
                    <div className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      <span>{location}</span>
                    </div>
                  )}
                  
                  {responseTime && (
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      <span>Responds in {responseTime}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Categories */}
            {categories.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {categories.slice(0, 4).map((category, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    <Tag className="w-3 h-3 mr-1" />
                    {category}
                  </Badge>
                ))}
                {categories.length > 4 && (
                  <Badge variant="outline" className="text-xs text-gray-500">
                    +{categories.length - 4} more
                  </Badge>
                )}
              </div>
            )}

            {/* Description */}
            {displayContent && (
              <div className="mb-4">
                <p className="text-gray-700 text-sm leading-relaxed">
                  {shouldTruncate && !isExpanded 
                    ? `${displayContent.slice(0, 150)}...` 
                    : displayContent
                  }
                </p>
                {shouldTruncate && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onExpandToggle()
                    }}
                    className="text-indigo-600 hover:text-indigo-700 text-sm font-medium mt-1"
                  >
                    {isExpanded ? 'Show less' : 'Read more'}
                  </button>
                )}
              </div>
            )}

            {/* Shop Features */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <div className="text-center p-2 bg-gray-50 rounded-lg">
                <div className="text-lg font-semibold text-gray-900">{productCount || 0}</div>
                <div className="text-xs text-gray-600">Products</div>
              </div>
              <div className="text-center p-2 bg-gray-50 rounded-lg">
                <div className="text-lg font-semibold text-gray-900">{totalSales || 0}</div>
                <div className="text-xs text-gray-600">Sales</div>
              </div>
              <div className="text-center p-2 bg-gray-50 rounded-lg">
                <div className="text-lg font-semibold text-gray-900">{rating.toFixed(1) || '0.0'}</div>
                <div className="text-xs text-gray-600">Rating</div>
              </div>
              <div className="text-center p-2 bg-gray-50 rounded-lg">
                <div className="text-lg font-semibold text-gray-900">{followerCount || 0}</div>
                <div className="text-xs text-gray-600">Followers</div>
              </div>
            </div>

            {/* Special Offers */}
            {specialOffers.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <Gift className="w-4 h-4 text-red-600" />
                  <span className="font-medium text-red-800 text-sm">Special Offers</span>
                </div>
                <div className="text-sm text-red-700">
                  {specialOffers[0]} {specialOffers.length > 1 && `+${specialOffers.length - 1} more`}
                </div>
              </div>
            )}

            {/* Shop Badges */}
            <div className="flex flex-wrap gap-2 mb-4">
              {isVerified && (
                <Badge variant="outline" className="text-xs text-blue-600 border-blue-200">
                  <Verified className="w-3 h-3 mr-1" />
                  Verified Shop
                </Badge>
              )}
              
              <Badge variant="outline" className="text-xs text-green-600 border-green-200">
                <Truck className="w-3 h-3 mr-1" />
                Fast Shipping
              </Badge>
              
              <Badge variant="outline" className="text-xs text-purple-600 border-purple-200">
                <Shield className="w-3 h-3 mr-1" />
                Secure Payment
              </Badge>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="px-4 pb-4">
          <Separator className="mb-4" />
          <div className="flex items-center gap-3">
            <Button 
              className="bg-indigo-600 hover:bg-indigo-700 text-white flex-1"
              onClick={handleShopClick}
            >
              <Store className="w-4 h-4 mr-2" />
              Visit Shop
            </Button>
            
            <Button 
              variant={isFollowing ? "secondary" : "outline"}
              onClick={handleFollowShop}
            >
              <Users className="w-4 h-4 mr-2" />
              {isFollowing ? 'Following' : 'Follow'}
            </Button>
            
            <Button variant="outline" onClick={handleContact}>
              <MessageCircle className="w-4 h-4 mr-2" />
              Contact
            </Button>
          </div>
        </div>

        {/* Shop Stats */}
        <div className="px-4 py-3 bg-indigo-50 border-t border-gray-100">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <Heart className="w-4 h-4" />
                <span>{post?.likes_count || 0} likes</span>
              </div>
              <div className="flex items-center gap-1">
                <Eye className="w-4 h-4" />
                <span>{post?.views_count || 0} views</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              <span>Popular {shopConfig.label}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        {children?.actions}
      </CardContent>
    </Card>
  )
}