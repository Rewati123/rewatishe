'use client'

import { useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Star, MapPin, Heart, Clock, User } from 'lucide-react'
import { InteractionTracker } from '@/lib/utils/interaction-tracker'
import { useAuth } from '@/hooks/useAuth'
import Link from 'next/link'

export default function SmartProductCard({ 
  product, 
  showLocationBadge = false,
  showAIBadge = false,
  index = null 
}) {
  const { user } = useAuth()

  useEffect(() => {
    if (product?.id) {
      InteractionTracker.trackView(product.id, user?.id, {
        card_position: index,
        product_category: product.category,
        product_price: product.price
      })
    }
  }, [product?.id, user?.id, index])

  const handleProductClick = () => {
    if (product?.id) {
      InteractionTracker.trackClick(product.id, user?.id, {
        click_source: 'product_card',
        card_position: index
      })
    }
  }

  const handleAddToCart = (e) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (product?.id) {
      InteractionTracker.trackAddToCart(product.id, user?.id, {
        source: 'product_card',
        card_position: index
      })
    }
    
    console.log('Add to cart:', product.id)
  }

  const handleWishlist = (e) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (product?.id) {
      InteractionTracker.trackWishlist(product.id, user?.id, {
        source: 'product_card'
      })
    }
    
    console.log('Add to wishlist:', product.id)
  }

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(price)
  }

  // Calculate discount information
  const hasDiscount = product.sale_price && parseFloat(product.sale_price) < parseFloat(product.price)
  const displayPrice = hasDiscount ? product.sale_price : product.price
  const originalPrice = hasDiscount ? product.price : null
  const discountPercentage = hasDiscount ? Math.round(((parseFloat(originalPrice) - parseFloat(displayPrice)) / parseFloat(originalPrice)) * 100) : 0

  if (!product) return null

  // Service card (UrbanCompany style)
  if (product.listing_type === 'service') {
    return (
      <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-0 shadow-sm">
        <Link href={`/product/${product.id}`} onClick={handleProductClick}>
          <div className="relative">
            <div className="relative aspect-square overflow-hidden rounded-t-lg">
              <img
                src={product.image_url || '/placeholder.jpg'}
                alt={product.title}
                className="w-full h-full object-cover"
              />
            </div>
            
            <div className="absolute top-3 left-3">
              <Badge className="bg-purple-600 text-white">
                Service
              </Badge>
            </div>

            <button
              onClick={handleWishlist}
              className="absolute top-3 right-3 p-2 bg-white/90 rounded-full hover:bg-white transition-colors shadow-sm"
            >
              <Heart className="w-4 h-4 text-gray-600 hover:text-red-500" />
            </button>
          </div>
        </Link>

        <CardContent className="p-4 flex flex-col h-48">
          <Link href={`/product/${product.id}`} onClick={handleProductClick}>
            <h3 className="font-bold text-lg mb-2 line-clamp-2 hover:text-purple-600 transition-colors flex-shrink-0 h-12">
              {require('@/lib/utils/text-case').toTitleCaseStrict(product.title || '')}
            </h3>
          </Link>
          
          <div className="flex items-center gap-2 mb-3">
            <User className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-600">{product.shop_name}</span>
          </div>

          {(product.average_rating > 0 || product.total_reviews > 0) && (
            <div className="flex items-center gap-2 mb-3">
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                <span className="text-sm font-medium">
                  {product.average_rating ? product.average_rating.toFixed(1) : 'New'}
                </span>
                {product.total_reviews > 0 && (
                  <span className="text-xs text-gray-500">
                    ({product.total_reviews})
                  </span>
                )}
              </div>
              {product.listing_type === 'service' && (
                <>
                  <span className="text-xs text-gray-400">•</span>
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-gray-500" />
                    <span className="text-xs text-gray-500">
                      {product.booking_duration_minutes ? `${product.booking_duration_minutes} min` : '60 min'}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}

          <div className="flex items-center justify-between mt-auto">
            <div>
              <div className="flex flex-col">
                <span className="text-xl font-bold text-gray-900">
                  {formatPrice(displayPrice)}
                </span>
                {originalPrice && (
                  <span className="text-sm text-gray-500 line-through">
                    {formatPrice(originalPrice)}
                  </span>
                )}
              </div>
              <span className="text-sm text-gray-500 ml-1">onwards</span>
            </div>
            <Button
              size="sm"
              className="bg-purple-600 hover:bg-purple-700 text-white"
              onClick={handleAddToCart}
            >
              Book Now
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Product card (Etsy style) for physical and digital
  return (
    <Card className="group hover:shadow-md transition-all duration-300 cursor-pointer border-0 shadow-sm bg-white">
      <Link href={`/product/${product.id}`} onClick={handleProductClick}>
        <div className="relative">
          <img
            src={product.image_url || '/placeholder.jpg'}
            alt={product.title}
            className="w-full aspect-square object-cover rounded-t-lg"
          />
          
          {product.is_featured && (
            <div className="absolute top-2 left-2">
              <Badge className="bg-orange-500 text-white text-xs">
                Bestseller
              </Badge>
            </div>
          )}

          {/* Discount Badge */}
          {hasDiscount && (
            <div className="absolute top-2 right-2">
              <Badge className="bg-red-500 text-white text-xs font-bold">
                -{discountPercentage}% OFF
              </Badge>
            </div>
          )}

          {!hasDiscount && product.listing_type && (
            <div className="absolute top-2 right-2">
              <Badge variant="outline" className="bg-white/95 text-xs capitalize border-gray-200">
                {product.listing_type === 'digital' ? 'Digital' : 'Physical'}
              </Badge>
            </div>
          )}

          <button
            onClick={handleWishlist}
            className="absolute bottom-2 right-2 p-1.5 bg-white/90 rounded-full hover:bg-white transition-colors shadow-sm opacity-0 group-hover:opacity-100"
          >
            <Heart className="w-4 h-4 text-gray-600 hover:text-red-500" />
          </button>
        </div>
      </Link>

      <CardContent className="p-3 flex flex-col h-40">
        <Link href={`/product/${product.id}`} onClick={handleProductClick}>
          <h3 className="font-medium text-sm mb-1 line-clamp-2 hover:text-orange-600 transition-colors leading-tight flex-shrink-0 h-10">
            {require('@/lib/utils/text-case').toTitleCaseStrict(product.title || '')}
          </h3>
        </Link>
        
        <p className="text-xs text-gray-500 mb-2">
          {product.shop_name}
        </p>

        <div className="flex items-center gap-1 mb-2">
          <div className="flex items-center">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" />
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between mt-auto">
          <div className="flex flex-col">
            <span className="text-lg font-bold text-gray-900">
              {formatPrice(displayPrice)}
            </span>
            {originalPrice && (
              <span className="text-sm text-gray-500 line-through">
                {formatPrice(originalPrice)}
              </span>
            )}
          </div>
          {product.listing_type === 'digital' && (
            <span className="text-xs text-green-600 font-medium">Instant Download</span>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
