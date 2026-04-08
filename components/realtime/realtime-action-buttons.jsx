"use client"

import React, { useState } from 'react'
import { Heart, ShoppingCart, UserPlus, UserMinus, Clock, Check, X } from 'lucide-react'
import { useRealtimeStores } from '@/stores/realtime-store-provider'
import  useAuthStore  from '@/stores/authStore'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/hooks/use-toast'
import { formatProductTitle, formatButtonText, formatLabel, formatHeading, formatDescription, formatStatus, formatError, formatSuccess } from '@/lib/utils/case-converter';

/**
 * Realtime Action Buttons Component
 * Interactive buttons for add to cart, wishlist, and follow actions with real-time updates
 */
export default function RealtimeActionButtons({ 
  product, 
  user, 
  className = "",
  size = "default",
  variant = "default"
}) {
  const { isAuthenticated } = useAuthStore()
  
  // Safe realtime stores usage with error boundary
  let cart = { 
    isInCart: () => false, 
    items: [], 
    addItem: () => Promise.resolve({ success: false }), 
    removeItem: () => Promise.resolve({ success: false }) 
  }
  let wishlist = { 
    isInWishlist: () => false, 
    addItem: () => Promise.resolve({ success: false }), 
    removeItem: () => Promise.resolve({ success: false }) 
  }
  let follow = { 
    getStatus: () => ({ status: 'none' }), 
    sendRequest: () => Promise.resolve({ success: false }),
    unfollow: () => Promise.resolve({ success: false }),
    withdrawRequest: () => Promise.resolve({ success: false }),
    acceptRequest: () => Promise.resolve({ success: false })
  }
  
  try {
    const stores = useRealtimeStores()
    cart = stores?.cart || cart
    wishlist = stores?.wishlist || wishlist
    follow = stores?.follow || follow
  } catch (error) {
    console.warn('Failed to load realtime stores in RealtimeActionButtons, using fallback:', error)
  }
  
  const [loading, setLoading] = useState({
    cart: false,
    wishlist: false,
    follow: false
  })

  // Check current states
  const isInCart = product ? cart.isInCart(product.id) : false
  const isInWishlist = product ? wishlist.isInWishlist(product.id) : false
  const followStatus = user ? follow.getStatus(user.id) : { status: 'none' }

  /**
   * Handle add to cart action
   */
  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to add items to cart",
        variant: "destructive"
      })
      return
    }

    if (!product) return

    setLoading(prev => ({ ...prev, cart: true }))

    try {
      if (isInCart) {
        // Remove from cart
        const cartItem = cart.items.find(item => item.product_id === product.id)
        if (cartItem) {
          const result = await cart.removeItem(cartItem.id)
          if (result.success) {
            toast({
              title: "Removed from Cart",
              description: `${product.title} removed from your cart`,
            })
          }
        }
      } else {
        // Add to cart
        const result = await cart.addItem(product.id, 1)
        if (result.success) {
          toast({
            title: "Added to Cart",
            description: `${product.title} added to your cart`,
          })
        }
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to update cart",
        variant: "destructive"
      })
    } finally {
      setLoading(prev => ({ ...prev, cart: false }))
    }
  }

  /**
   * Handle wishlist action
   */
  const handleWishlistToggle = async () => {
    if (!isAuthenticated) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to manage your wishlist",
        variant: "destructive"
      })
      return
    }

    if (!product) return

    setLoading(prev => ({ ...prev, wishlist: true }))

    try {
      if (isInWishlist) {
        // Remove from wishlist
        const result = await wishlist.removeItem(product.id)
        if (result.success) {
          toast({
            title: "Removed from Wishlist",
            description: `${product.title} removed from your wishlist`,
          })
        }
      } else {
        // Add to wishlist
        const result = await wishlist.addItem(product.id)
        if (result.success) {
          toast({
            title: "Added to Wishlist",
            description: `${product.title} added to your wishlist`,
          })
        }
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to update wishlist",
        variant: "destructive"
      })
    } finally {
      setLoading(prev => ({ ...prev, wishlist: false }))
    }
  }

  /**
   * Handle follow action
   */
  const handleFollowToggle = async () => {
    if (!isAuthenticated) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to follow users",
        variant: "destructive"
      })
      return
    }

    if (!user) return

    setLoading(prev => ({ ...prev, follow: true }))

    try {
      switch (followStatus.status) {
        case 'none':
          // Send follow request
          const sendResult = await follow.sendRequest(user.id)
          if (sendResult.success) {
            toast({
              title: "Follow Request Sent",
              description: `Follow request sent to ${user.full_name || user.username}`,
            })
          }
          break

        case 'following':
          // Unfollow
          const unfollowResult = await follow.unfollow(user.id)
          if (unfollowResult.success) {
            toast({
              title: "Unfollowed",
              description: `You unfollowed ${user.full_name || user.username}`,
            })
          }
          break

        case 'pending_sent':
          // Withdraw request
          const withdrawResult = await follow.withdrawRequest(user.id)
          if (withdrawResult.success) {
            toast({
              title: "Request Withdrawn",
              description: `Follow request withdrawn`,
            })
          }
          break

        case 'pending_received':
          // Accept request
          const acceptResult = await follow.acceptRequest(user.id)
          if (acceptResult.success) {
            toast({
              title: "Request Accepted",
              description: `You're now following ${user.full_name || user.username}`,
            })
          }
          break
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to update follow status",
        variant: "destructive"
      })
    } finally {
      setLoading(prev => ({ ...prev, follow: false }))
    }
  }

  /**
   * Get follow button config
   */
  const getFollowButtonConfig = () => {
    switch (followStatus.status) {
      case 'following':
        return {
          icon: UserMinus,
          text: followStatus.isMutual ? 'Mutual' : 'Following',
          variant: 'secondary'
        }
      case 'pending_sent':
        return {
          icon: Clock,
          text: 'Pending',
          variant: 'outline'
        }
      case 'pending_received':
        return {
          icon: Check,
          text: 'Accept',
          variant: 'default'
        }
      default:
        return {
          icon: UserPlus,
          text: formatButtonText('Follow'),
          variant: 'outline'
        }
    }
  }

  const followConfig = getFollowButtonConfig()

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Add to Cart Button */}
      {product && (
        <Button
          onClick={handleAddToCart}
          disabled={loading.cart}
          size={size}
          variant={isInCart ? "default" : "outline"}
          className="relative"
        >
          <ShoppingCart className="w-4 h-4 mr-2" />
          {loading.cart ? 'Loading...' : isInCart ? 'In Cart' : formatButtonText('Add to Cart')}
          {isInCart && (
            <Badge variant="secondary" className="ml-2 text-xs">
              {cart.items.find(item => item.product_id === product.id)?.quantity || 0}
            </Badge>
          )}
        </Button>
      )}

      {/* Wishlist Button */}
      {product && (
        <Button
          onClick={handleWishlistToggle}
          disabled={loading.wishlist}
          size={size}
          variant="outline"
          className={`relative ${isInWishlist ? 'text-red-500 border-red-500' : ''}`}
        >
          <Heart 
            className={`w-4 h-4 ${isInWishlist ? 'fill-current' : ''}`} 
          />
          {size !== "icon" && (
            <span className="ml-2">
              {loading.wishlist ? 'Loading...' : isInWishlist ? 'Saved' : 'Save'}
            </span>
          )}
        </Button>
      )}

      {/* Follow Button */}
      {user && (
        <Button
          onClick={handleFollowToggle}
          disabled={loading.follow}
          size={size}
          variant={followConfig.variant}
          className="relative"
        >
          <followConfig.icon className="w-4 h-4 mr-2" />
          {loading.follow ? 'Loading...' : followConfig.text}
          {followStatus.isMutual && (
            <Badge variant="secondary" className="ml-2 text-xs">
              Mutual
            </Badge>
          )}
        </Button>
      )}
    </div>
  )
}

/**
 * Quick Action Component for compact spaces
 */
export function QuickActionButtons({ product, user, className = "" }) {
  return (
    <RealtimeActionButtons
      product={product}
      user={user}
      size="icon"
      className={`gap-1 ${className}`}
    />
  )
}

/**
 * Product Card Actions Component
 */
export function ProductCardActions({ product, className = "" }) {
  return (
    <RealtimeActionButtons
      product={product}
      size="sm"
      variant="outline"
      className={`w-full justify-center ${className}`}
    />
  )
}

/**
 * User Profile Actions Component
 */
export function UserProfileActions({ user, className = "" }) {
  return (
    <RealtimeActionButtons
      user={user}
      size="default"
      className={`gap-2 ${className}`}
    />
  )
}
