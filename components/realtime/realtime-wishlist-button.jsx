"use client"

import { useState } from 'react'
import { Heart, Plus, Check } from 'lucide-react'
import { useRealtimeStores } from '@/stores/realtime-store-provider'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export default function RealtimeWishlistButton({ 
  productId, 
  notes = null,
  variant = "default", // default, icon, mini
  className = "",
  showText = true
}) {
  const { wishlist, cart } = useRealtimeStores()
  const [isLoading, setIsLoading] = useState(false)
  
  const isInWishlist = wishlist.isInWishlist(productId)
  const isInCart = cart.isInCart(productId)

  const handleWishlistToggle = async () => {
    setIsLoading(true)
    try {
      if (isInWishlist) {
        await wishlist.removeItem(productId)
      } else {
        await wishlist.addItem(productId, notes)
      }
    } catch (error) {
    } finally {
      setIsLoading(false)
    }
  }

  const handleMoveToCart = async () => {
    setIsLoading(true)
    try {
      await wishlist.moveToCart(productId, 1)
    } catch (error) {
    } finally {
      setIsLoading(false)
    }
  }

  if (variant === "icon") {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={handleWishlistToggle}
        disabled={isLoading}
        className={cn(
          "relative p-2",
          isInWishlist && "text-red-500",
          className
        )}
      >
        <Heart 
          className={cn(
            "w-4 h-4 transition-all",
            isInWishlist && "fill-current"
          )} 
        />
      </Button>
    )
  }

  if (variant === "mini") {
    return (
      <div className={cn("flex items-center space-x-1", className)}>
        <Button
          variant={isInWishlist ? "default" : "outline"}
          size="sm"
          onClick={handleWishlistToggle}
          disabled={isLoading}
          className="h-7 px-2"
        >
          <Heart className={cn(
            "w-3 h-3",
            isInWishlist && "fill-current"
          )} />
        </Button>
        
        {isInWishlist && !isInCart && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleMoveToCart}
            disabled={isLoading}
            className="h-7 px-2"
          >
            <Plus className="w-3 h-3" />
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className={cn("flex items-center space-x-2", className)}>
      <Button
        variant={isInWishlist ? "secondary" : "outline"}
        onClick={handleWishlistToggle}
        disabled={isLoading}
        className="flex items-center space-x-2"
      >
        <Heart 
          className={cn(
            "w-4 h-4 transition-all",
            isInWishlist && "fill-current text-red-500"
          )} 
        />
        {showText && (
          <span>
            {isInWishlist ? 'In Wishlist' : 'Add to Wishlist'}
          </span>
        )}
      </Button>
      
      {isInWishlist && !isInCart && (
        <Button
          variant="outline"
          onClick={handleMoveToCart}
          disabled={isLoading}
          className="flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          {showText && <span>Move to Cart</span>}
        </Button>
      )}
      
      {isInCart && (
        <div className="flex items-center space-x-1 text-green-600 text-sm">
          <Check className="w-4 h-4" />
          {showText && <span>In Cart</span>}
        </div>
      )}
    </div>
  )
}
