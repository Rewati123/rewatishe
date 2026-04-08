"use client"

import { useState, useEffect } from "react"
import Link from 'next/link'
import Image from 'next/image'
import { Sparkles, Star, ShoppingCart, Heart, Plus, Minus } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import LoadingSpinner from "@/components/ui/loading-spinner"
import UnifiedAIService from "@/lib/services/unified-ai-service"
import useAuthStore from "@/stores/authStore"
import { useCartStore } from '@/stores/orders/cartStore';
import useWishlistStore from "@/stores/wishlistStore"
import { ShopCurrency } from '@/components/shop/ShopInfoComponents'
import { formatProductTitle, formatButtonText } from '@/lib/utils/case-converter'

export default function AIProductRecommendations({ 
  category = null,
  limit = 8,
  title = "Recommended For You",
  showPersonalized = true 
}) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const { profile } = useAuthStore()
  const { cartItems, addToCart, updateItemQuantity, removeItem } = useCartStore();
  const { addItem: addToWishlist, removeItem: removeFromWishlist, isInWishlist } = useWishlistStore()

  const getItemQuantity = (productId) => {
    const item = cartItems.find(item => item.listing_id === productId);
    return item ? item.quantity : 0;
  };

  const getCartItemId = (productId) => {
    const item = cartItems.find(item => item.listing_id === productId);
    return item?.id;
  };

  useEffect(() => {
    const fetchRecommendations = async () => {
      setLoading(true)
      try {
        console.log("🔄 Starting to fetch AI recommendations...")
        const recommendations = await UnifiedAIService.getProductRecommendations(
          profile?.id,
          {
            category,
            limit,
            priceRange: { min: 0, max: 10000 }
          }
        )
        console.log("✅ Successfully fetched recommendations:", recommendations)
        setProducts(recommendations || [])
      } catch (error) {
        console.error("❌ Error fetching AI recommendations:", error)
      } finally {
        setLoading(false)
      }
    }

    if (showPersonalized && profile?.id) {
      fetchRecommendations()
    }
  }, [profile?.id, category, limit, showPersonalized])

  const transformProductData = (product) => {
    return {
      ...product,
      shops: {
        shop_currency: 'INR',
        shop_name: 'AI Recommended'
      },
      price: parseFloat(product.price) || 0,
      // ✅ Use the slug directly from the API - it's now included
      slug: product.slug,
    }
  }
  console.log("Transformed products with shop data:", products.map(transformProductData))

  // ✅ Use the slug from API directly - no fallback logic needed
  const getProductLink = (product) => {
    if (!product.slug) {
      console.warn(`[AIProductRecommendations] Missing slug for product ${product.id} — "${product.title}"`)
    }
    return `/product/${product.slug || product.id}`
  }

  const handleAddToCart = async (product, e) => {
    e.preventDefault()
    e.stopPropagation()
    await addToCart(
      product.id,
      null,
      1,
      {
        price: parseFloat(product.price) || 0,
        title: product.title,
        image_url: product.image,
        shop_name: 'AI Recommended',
      }
    );
  }

  const handleIncrement = async (productId, e) => {
    e.preventDefault()
    e.stopPropagation()
    const cartItemId = getCartItemId(productId);
    if (cartItemId) {
      await updateItemQuantity(cartItemId, getItemQuantity(productId) + 1);
    }
  }

  const handleDecrement = async (productId, e) => {
    e.preventDefault()
    e.stopPropagation()
    const cartItemId = getCartItemId(productId);
    if (cartItemId) {
      const currentQuantity = getItemQuantity(productId);
      if (currentQuantity <= 1) {
        await removeItem(cartItemId);
      } else {
        await updateItemQuantity(cartItemId, currentQuantity - 1);
      }
    }
  }

  const handleWishlistToggle = (product, e) => {
    e.preventDefault()
    e.stopPropagation()
    const productWithShop = transformProductData(product)
    if (isInWishlist(product.id)) {
      removeFromWishlist(product.id)
    } else {
      addToWishlist(productWithShop)
    }
  }

  const handleImageError = (e) => {
    e.target.src = '/images/placeholder-product.jpg'
  }

  const truncateDescription = (description, maxLength = 80) => {
    if (!description) return ''
    const text = description.replace(/<[^>]*>/g, '')
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text
  }

  if (loading) {
    return (
      <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-pink-600" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center py-8">
            <LoadingSpinner />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!products || products.length === 0) {
    return null
  }

  return (
    <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-pink-600" />
          {title}
        </CardTitle>
        <p className="text-xs text-gray-600 mt-2">
          Personalized picks based on your interests
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => {
            const quantity = getItemQuantity(product.id)
            const isWishlisted = isInWishlist(product.id)
            const productWithShop = transformProductData(product)
            
            return (
              <div key={product.id} className="relative group">
                {/* AI Pick Badge */}
                <div className="absolute top-2 right-2 bg-pink-600 text-white px-2 py-1 rounded-full text-xs z-20">
                  <Sparkles className="w-3 h-3 inline mr-1" />
                  AI Pick
                </div>

                <Link href={getProductLink(product)}>
                  <div className="bg-white rounded-lg border hover:shadow-lg transition-all duration-300 group cursor-pointer h-full flex flex-col">
                    <div className="relative aspect-square overflow-hidden rounded-t-lg flex-shrink-0">
                      <Image
                        src={product.image || '/images/placeholder-product.jpg'}
                        alt={product.title}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={handleImageError}
                      />
                      
                      <button
                        onClick={(e) => handleWishlistToggle(product, e)}
                        className="absolute top-2 left-2 w-8 h-8 bg-white/80 hover:bg-white rounded-full flex items-center justify-center transition-colors z-10"
                      >
                        <Heart className={`w-4 h-4 transition-colors ${
                          isWishlisted
                            ? 'text-red-500 fill-current'
                            : 'text-gray-600 group-hover:text-red-500'
                        }`} />
                      </button>

                      {product.rating && (
                        <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                          <Star className="w-3 h-3 text-yellow-400 fill-current" />
                          <span>{product.rating.toFixed(1)}</span>
                          {product.reviews && (
                            <span>({product.reviews})</span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="p-4 flex flex-col flex-1">
                      <h3 className="font-medium text-sm line-clamp-2 mb-2 hover:text-pink-600 transition-colors min-h-[2.5rem] flex items-start">
                        {formatProductTitle(product.title || '')}
                      </h3>

                      {product.description && (
                        <p className="text-xs text-gray-600 mb-3 line-clamp-2 flex-1 min-h-[2.5rem]">
                          {truncateDescription(product.description)}
                        </p>
                      )}

                      <div className="mb-3 flex-shrink-0">
                        <div className="flex items-center gap-2">
                          <ShopCurrency
                            currency={productWithShop.shops?.shop_currency || 'INR'}
                            price={productWithShop.price}
                            className="font-bold text-pink-600 text-lg"
                          />
                        </div>
                      </div>

                      <div className="mt-auto flex-shrink-0">
                        {quantity > 0 ? (
                          <div className="w-full flex items-center bg-gradient-to-r from-pink-600 to-pink-700 rounded-lg overflow-hidden shadow-md">
                            <button 
                              onClick={(e) => handleDecrement(product.id, e)}
                              className="flex-1 text-white py-2 px-2 hover:bg-pink-800 transition-colors flex items-center justify-center"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <div className="bg-white text-pink-600 py-2 px-3 font-semibold text-xs min-w-[40px] text-center">
                              {quantity}
                            </div>
                            <button 
                              onClick={(e) => handleIncrement(product.id, e)}
                              className="flex-1 text-white py-2 px-2 hover:bg-pink-800 transition-colors flex items-center justify-center"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <Button
                            onClick={(e) => handleAddToCart(product, e)}
                            className="w-full text-white transition-colors py-2 text-sm font-semibold"
                          >
                            <ShoppingCart className="w-4 h-4 mr-1" />
                            {formatButtonText('Add to Cart')}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}