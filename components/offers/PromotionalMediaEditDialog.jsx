/**
 * PromotionalMediaEditDialog Component
 * Edit promotional media details with shop currency display
 */

"use client"

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { 
  Loader2, 
  Save, 
  Package, 
  Store,
  ChevronDown, 
  ChevronUp,
  Eye, 
  MousePointerClick,
  TrendingUp,
  Clock,
  FileVideo,
  HardDrive,
  Monitor,
  Calendar 
} from 'lucide-react'
import { useListingsStore } from '@/stores/listingsStore'
import useShopStore from '@/stores/shopStore'

export default function PromotionalMediaEditDialog({ 
  open, 
  onOpenChange, 
  media, 
  onSave,
  saving = false
}) {
  const { fetchListingDetails } = useListingsStore()
  const { currentShop } = useShopStore()
  
  const [formData, setFormData] = useState({
    video_title: '',
    video_description: '',
    is_featured: false,
    display_order: 0,
  })
  const [productListing, setProductListing] = useState(null)
  const [loadingProduct, setLoadingProduct] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)

  // Shop currency symbol (fallback to ₹ for India)
  const currencySymbol = currentShop?.currency_symbol || '₹'

  // Initialize form data when media changes
  useEffect(() => {
    if (media) {
      setFormData({
        video_title: media.video_title || '',
        video_description: media.video_description || '',
        is_featured: media.is_featured || false,
        display_order: media.display_order || 0,
      })

      // Fetch product listing if exists
      if (media.listing_id && media.media_type === 'product_video') {
        fetchProduct(media.listing_id)
      }
    }
  }, [media])

  const fetchProduct = async (listingId) => {
    setLoadingProduct(true)
    try {
      await fetchListingDetails(listingId)
      const listing = useListingsStore.getState().currentListing
      setProductListing(listing)
    } catch (error) {
      console.error('Failed to fetch product listing:', error)
    } finally {
      setLoadingProduct(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave(formData)
  }

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const formatDuration = (seconds) => {
    if (!seconds) return 'N/A'
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const formatFileSize = (mb) => {
    if (!mb) return 'N/A'
    return mb < 1 ? `${(mb * 1024).toFixed(0)} KB` : `${mb.toFixed(1)} MB`
  }

  if (!media) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b bg-gradient-to-r from-pink-50/50 to-rose-50/50">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-gradient-to-br from-pink-600 to-rose-600 rounded-xl">
              <FileVideo className="h-6 w-6 text-white" />
            </div>
            <div>
              <DialogTitle>Edit Promotional Video</DialogTitle>
              <DialogDescription>
                Update video title, description, and settings
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <form onSubmit={handleSubmit} id="edit-media-form" className="space-y-6">
            {/* Media Type & Status Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge 
                variant={media.media_type === 'shop_video' ? 'default' : 'secondary'}
                className={media.media_type === 'shop_video' ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white border-none shadow-sm' : ''}
              >
                {media.media_type === 'shop_video' ? (
                  <>
                    <Store className="h-3 w-3 mr-1" />
                    Shop Video
                  </>
                ) : (
                  <>
                    <Package className="h-3 w-3 mr-1" />
                    Product Video
                  </>
                )}
              </Badge>
              
              {media.video_source && (
                <Badge variant="outline" className="border-gray-200">
                  {media.video_source === 'file' ? 'Uploaded' : 'External URL'}
                </Badge>
              )}
              
              <Badge variant="outline" className="text-xs">
                {media.is_active ? 'Active' : 'Inactive'}
              </Badge>
            </div>

            {/* Product Info for Product Videos */}
            {media.media_type === 'product_video' && media.listing_id && (
              <div className="bg-gradient-to-r from-pink-50/80 to-rose-50/80 backdrop-blur-sm rounded-xl p-4 border border-pink-100 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-pink-500/10 rounded-lg">
                    <Package className="h-5 w-5 text-pink-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 text-sm">Linked Product</h4>
                    <p className="text-xs text-muted-foreground">Product promotional video</p>
                  </div>
                </div>
                
                {loadingProduct ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground p-3 bg-white/50 rounded-lg">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Loading product details...</span>
                  </div>
                ) : productListing ? (
                  <div className="space-y-2">
                    <div className="flex items-start gap-3 p-3 bg-white rounded-lg shadow-sm">
                      <div className="flex-shrink-0">
                        <div className="w-12 h-12 bg-gradient-to-br from-pink-600 to-rose-600 rounded-lg flex items-center justify-center">
                          <Package className="h-6 w-6 text-white" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm line-clamp-1 text-gray-900">
                          {productListing.listing_title || productListing.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-lg font-bold text-green-600">
                            {currencySymbol}{productListing.price?.toLocaleString('en-IN') || 'N/A'}
                          </span>
                          {productListing.stock_quantity !== null && (
                            <Badge variant="outline" className="text-xs">
                              {productListing.stock_quantity} in stock
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    Product information unavailable
                  </div>
                )}
              </div>
            )}

            {/* Video Title */}
            <div className="space-y-2">
              <Label htmlFor="edit-title" className="text-sm font-medium">
                Video Title <span className="text-red-500">*</span>
              </Label>
              <Input
                id="edit-title"
                value={formData.video_title}
                onChange={(e) => handleChange('video_title', e.target.value)}
                placeholder="Enter a compelling video title"
                required
                disabled={saving}
                className="text-lg font-medium"
              />
            </div>

            {/* Video Description */}
            <div className="space-y-2">
              <Label htmlFor="edit-description" className="text-sm font-medium">
                Description <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="edit-description"
                value={formData.video_description}
                onChange={(e) => handleChange('video_description', e.target.value)}
                placeholder="Describe what this video shows, benefits, and call-to-action..."
                rows={4}
                required
                disabled={saving}
                className="resize-y min-h-[120px]"
              />
            </div>

            {/* Basic Settings */}
            <div className="space-y-4 p-4 bg-gray-50/50 rounded-xl">
              <Label className="text-base font-semibold text-gray-900">
                Display Settings
              </Label>
              
              {/* Display Order */}
              <div className="space-y-2">
                <Label htmlFor="edit-order" className="text-sm font-medium">
                  Display Order
                </Label>
                <Input
                  id="edit-order"
                  type="number"
                  value={formData.display_order}
                  onChange={(e) => handleChange('display_order', parseInt(e.target.value) || 0)}
                  min="0"
                  max="999"
                  disabled={saving}
                  className="w-24 font-mono text-lg"
                />
                <p className="text-xs text-muted-foreground">
                  Lower numbers appear first in the video carousel
                </p>
              </div>

              {/* Featured Toggle */}
              <div className="flex items-center justify-between p-4 bg-white rounded-lg shadow-sm border">
                <div className="space-y-1">
                  <Label htmlFor="edit-featured" className="text-base font-semibold">
                    Featured Video
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Show this video prominently on the homepage
                  </p>
                </div>
                <Switch
                  id="edit-featured"
                  checked={formData.is_featured}
                  onCheckedChange={(checked) => handleChange('is_featured', checked)}
                  disabled={saving}
                />
              </div>
            </div>

            {/* Advanced Settings Toggle */}
            <div className="pt-4 border-t">
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="flex items-center justify-between w-full p-4 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-xl transition-all group"
                disabled={saving}
              >
                <span className="flex items-center gap-2">
                  Advanced Settings
                  <div className="w-2 h-2 bg-pink-600 rounded-full group-hover:animate-ping" />
                </span>
                {showAdvanced ? (
                  <ChevronUp className="h-4 w-4 transition-transform" />
                ) : (
                  <ChevronDown className="h-4 w-4 transition-transform" />
                )}
              </button>

              {/* Advanced Settings Content */}
              {showAdvanced && (
                <div className="mt-4 space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                  {/* Video Statistics */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-6 bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl border border-emerald-100">
                    <div className="text-center">
                      <div className="flex items-center justify-center w-12 h-12 mx-auto mb-2 bg-emerald-100 rounded-xl">
                        <Eye className="h-6 w-6 text-emerald-600" />
                      </div>
                      <p className="text-2xl font-bold text-emerald-700">
                        {media.view_count?.toLocaleString() || 0}
                      </p>
                      <p className="text-xs text-emerald-700 font-medium uppercase tracking-wide">Views</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center w-12 h-12 mx-auto mb-2 bg-blue-100 rounded-xl">
                        <MousePointerClick className="h-6 w-6 text-blue-600" />
                      </div>
                      <p className="text-2xl font-bold text-blue-700">
                        {media.click_count?.toLocaleString() || 0}
                      </p>
                      <p className="text-xs text-blue-700 font-medium uppercase tracking-wide">Clicks</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center w-12 h-12 mx-auto mb-2 bg-purple-100 rounded-xl">
                        <TrendingUp className="h-6 w-6 text-purple-600" />
                      </div>
                      <p className="text-2xl font-bold text-purple-700">
                        {media.conversion_count?.toLocaleString() || 0}
                      </p>
                      <p className="text-xs text-purple-700 font-medium uppercase tracking-wide">Conversions</p>
                    </div>
                  </div>

                  {/* Video Metadata */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6 bg-white/50 backdrop-blur-sm rounded-xl shadow-sm border">
                    <div>
                      <Label className="text-base font-semibold mb-4 block">Video Technical Info</Label>
                      <div className="space-y-3">
                        {media.duration_seconds && (
                          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                            <Clock className="h-5 w-5 text-gray-500 flex-shrink-0" />
                            <div>
                              <p className="text-sm font-medium text-gray-900">Duration</p>
                              <p className="text-lg font-mono font-bold text-gray-700">
                                {formatDuration(media.duration_seconds)}
                              </p>
                            </div>
                          </div>
                        )}
                        {media.resolution && (
                          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                            <Monitor className="h-5 w-5 text-gray-500 flex-shrink-0" />
                            <div>
                              <p className="text-sm font-medium text-gray-900">Resolution</p>
                              <p className="text-lg font-mono font-bold text-gray-700">{media.resolution}</p>
                            </div>
                          </div>
                        )}
                        {media.file_size_mb && (
                          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                            <HardDrive className="h-5 w-5 text-gray-500 flex-shrink-0" />
                            <div>
                              <p className="text-sm font-medium text-gray-900">File Size</p>
                              <p className="text-lg font-mono font-bold text-gray-700">
                                {formatFileSize(media.file_size_mb)}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    <div>
                      <Label className="text-base font-semibold mb-4 block">Timeline</Label>
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                          <Calendar className="h-5 w-5 text-gray-500 flex-shrink-0" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">Created</p>
                            <p className="text-sm text-gray-700 font-medium">
                              {new Date(media.created_at).toLocaleDateString('en-IN', {
                                weekday: 'short',
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric'
                              })}
                            </p>
                          </div>
                        </div>
                        {media.updated_at && (
                          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border-l-4 border-pink-500">
                            <Calendar className="h-5 w-5 text-pink-500 flex-shrink-0" />
                            <div>
                              <p className="text-sm font-medium text-gray-900">Last Updated</p>
                              <p className="text-sm text-gray-700 font-medium">
                                {new Date(media.updated_at).toLocaleDateString('en-IN', {
                                  weekday: 'short',
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric'
                                })}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </form>
        </div>

        {/* Fixed Footer */}
        <DialogFooter className="px-6 py-4 border-t bg-gradient-to-r from-gray-50/80 to-white/80 backdrop-blur-sm">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
            className="flex-1 sm:flex-none px-8"
          >
            Cancel
          </Button>
          <Button 
            type="submit" 
            form="edit-media-form" 
            disabled={saving || !formData.video_title.trim() || !formData.video_description.trim()}
            className="flex-1 sm:flex-none px-8 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 shadow-lg"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
