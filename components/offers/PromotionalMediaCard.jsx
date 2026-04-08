/**
 * PromotionalMediaCard Component
 * Display individual promotional media item with product details
 */

"use client"

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { 
  Play, 
  Eye, 
  EyeOff,
  MousePointerClick, 
  TrendingUp, 
  Edit, 
  Trash2, 
  Star, 
  StarOff,
  Store,
  Package,
  Loader2,
  Calendar,
  IndianRupee,
  Box
} from 'lucide-react'
import { useListingsStore } from '@/stores/listingsStore'
import useShopStore from '@/stores/shopStore'
import { getCurrentShopUtils } from '@/lib/utils/currentShopUtils'

export default function PromotionalMediaCard({ 
  media, 
  onEdit, 
  onDelete, 
  onView,
  onToggleActive,
  onToggleFeatured 
}) {
  const { fetchListingDetails } = useListingsStore()
  const { currentShop } = useShopStore()
  const shopUtils = getCurrentShopUtils(currentShop)
  const currency = shopUtils.currencySymbol
  
  const [productListing, setProductListing] = useState(null)
  const [loadingProduct, setLoadingProduct] = useState(false)

  // Fetch product listing details if listing_id exists
  useEffect(() => {
    const fetchProduct = async () => {
      if (media.listing_id && media.media_type === 'product_video') {
        setLoadingProduct(true)
        try {
          await fetchListingDetails(media.listing_id)
          const listing = useListingsStore.getState().currentListing
          setProductListing(listing)
        } catch (error) {
          console.error('Failed to fetch product listing:', error)
        } finally {
          setLoadingProduct(false)
        }
      }
    }

    fetchProduct()
  }, [media.listing_id, media.media_type, fetchListingDetails])
  // Format duration
  const formatDuration = (seconds) => {
    if (!seconds) return null
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  // Get video platform
  const getPlatform = (media) => {
    if (media.video_source === 'file') return 'Uploaded'
    if (media.video_url?.includes('youtube.com') || media.video_url?.includes('youtu.be')) return 'YouTube'
    if (media.video_url?.includes('vimeo.com')) return 'Vimeo'
    return 'External'
  }

  // Format file size
  const formatFileSize = (mb) => {
    if (!mb) return null
    return mb < 1 ? `${(mb * 1024).toFixed(0)} KB` : `${mb.toFixed(1)} MB`
  }

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-all duration-300">
      {/* Video Thumbnail with Overlay */}
      <div className="relative aspect-video bg-gray-900 group">
        {/* Thumbnail Image */}
        {media.thumbnail_url ? (
          <img 
            src={media.thumbnail_url} 
            alt={media.video_title || 'Video thumbnail'}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900">
            <Play className="h-16 w-16 text-gray-600" />
          </div>
        )}

        {/* Play Overlay on Hover */}
        <div
          className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
          onClick={() => onView(media)}
        >
          <div className="bg-white/90 rounded-full p-4 transform group-hover:scale-110 transition-transform">
            <Play className="h-8 w-8 text-gray-900 fill-gray-900" />
          </div>
        </div>

        {/* Top Left Badges */}
        <div className="absolute top-2 left-2 flex gap-2">
          <TooltipProvider>
            {media.media_type === 'product_video' && media.listing_id ? (
              <Tooltip delayDuration={200}>
                <TooltipTrigger asChild>
                  <Badge 
                    variant="secondary" 
                    className="bg-blue-500/90 text-white hover:bg-blue-600/90 cursor-pointer backdrop-blur-sm"
                  >
                    <Package className="h-3 w-3 mr-1" />
                    Product
                  </Badge>
                </TooltipTrigger>
                <TooltipContent 
               
                  className="max-w-xs p-3 shadow-lg"
                >
                  {loadingProduct ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="text-sm">Loading product...</span>
                    </div>
                  ) : productListing ? (
                    <div className="space-y-2">
                      <p className="font-semibold text-sm line-clamp-2">
                        {productListing.title}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <span className="font-medium text-green-600">
                            {currency}{productListing.price?.toLocaleString()}
                          </span>
                        </div>
                        {productListing.stock_quantity !== null && (
                          <>
                            <span>•</span>
                            <div className="flex items-center gap-1">
                              <Box className="h-3 w-3" />
                              <span>{productListing.stock_quantity} in stock</span>
                            </div>
                          </>
                        )}
                      </div>
                      {productListing.category && (
                        <Badge variant="outline" className="text-xs">
                          {productListing.category}
                        </Badge>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Product information unavailable
                    </p>
                  )}
                </TooltipContent>
              </Tooltip>
            ) : (
              <Badge variant="default" className="bg-purple-500/90 text-white backdrop-blur-sm">
                <Store className="h-3 w-3 mr-1" />
                Shop
              </Badge>
            )}
          </TooltipProvider>

          {media.is_featured && (
            <Badge variant="default" className="bg-yellow-500/90 text-white backdrop-blur-sm">
              <Star className="h-3 w-3 mr-1 fill-white" />
              Featured
            </Badge>
          )}
        </div>

        {/* Top Right - Active Status */}
        <div className="absolute top-2 right-2">
          <Badge 
            variant={media.is_active ? 'default' : 'destructive'}
            className={`${media.is_active ? 'bg-green-500/90' : 'bg-red-500/90'} text-white backdrop-blur-sm`}
          >
            {media.is_active ? (
              <Eye className="h-3 w-3" />
            ) : (
              <EyeOff className="h-3 w-3" />
            )}
          </Badge>
        </div>

        {/* Bottom Right - Duration */}
        {media.duration_seconds && (
          <div className="absolute bottom-2 right-2">
            <Badge 
              variant="outline" 
              className="bg-black/70 text-white border-white/20 backdrop-blur-sm font-mono"
            >
              {formatDuration(media.duration_seconds)}
            </Badge>
          </div>
        )}

        {/* Bottom Left - Platform */}
        <div className="absolute bottom-2 left-2">
          <Badge 
            variant="outline" 
            className="bg-black/70 text-white border-white/20 backdrop-blur-sm text-xs"
          >
            {getPlatform(media)}
          </Badge>
        </div>
      </div>

      {/* Card Content */}
      <CardContent className="p-4 space-y-3">
        {/* Title & Description */}
        <div>
          <h3 className="font-semibold text-sm line-clamp-1 mb-1">
            {media.video_title || 'Untitled Video'}
          </h3>
          {media.video_description && (
            <p className="text-xs text-muted-foreground line-clamp-2">
              {media.video_description}
            </p>
          )}
        </div>

        {/* Video Metadata */}
        <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
          {media.resolution && (
            <span className="font-medium">{media.resolution}</span>
          )}
          {media.file_size_mb && (
            <>
              <span>•</span>
              <span>{formatFileSize(media.file_size_mb)}</span>
            </>
          )}
          {media.video_format && (
            <>
              <span>•</span>
              <span className="uppercase">{media.video_format}</span>
            </>
          )}
        </div>

        {/* Analytics Stats */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2 border-t">
          <TooltipProvider>
            <Tooltip delayDuration={200}>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-1 cursor-help">
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span className="font-medium">{media.view_count?.toLocaleString() || 0}</span>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Total Views</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip delayDuration={200}>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-1 cursor-help">
                  <MousePointerClick className="h-3.5 w-3.5" />
                  <span className="font-medium">{media.click_count?.toLocaleString() || 0}</span>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Total Clicks</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip delayDuration={200}>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-1 cursor-help">
                  <Package className="h-3.5 w-3.5" />
                  <span className="font-medium">{media.conversion_count?.toLocaleString() || 0}</span>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Conversions</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        {/* Upload Date */}
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Calendar className="h-3 w-3" />
          <span>{new Date(media.created_at).toLocaleDateString('en-IN', { 
            day: 'numeric', 
            month: 'short', 
            year: 'numeric' 
          })}</span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-2 border-t">
          <TooltipProvider>
            <Tooltip delayDuration={200}>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onView(media)}
                  className="flex-1"
                >
                  <Play className="h-4 w-4 mr-1" />
                  View
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Preview video</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip delayDuration={200}>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onEdit(media)}
                >
                  <Edit className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Edit details</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip delayDuration={200}>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onToggleActive(media)}
                  className={media.is_active ? 'text-green-600' : 'text-gray-400'}
                >
                  {media.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">{media.is_active ? 'Deactivate' : 'Activate'} video</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip delayDuration={200}>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onToggleFeatured(media)}
                  className={media.is_featured ? 'text-yellow-500' : ''}
                >
                  {media.is_featured ? (
                    <Star className="h-4 w-4 fill-yellow-500" />
                  ) : (
                    <StarOff className="h-4 w-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">{media.is_featured ? 'Remove from featured' : 'Mark as featured'}</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip delayDuration={200}>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onDelete(media)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Delete video</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </CardContent>
    </Card>
  )
}
