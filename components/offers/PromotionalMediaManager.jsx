/**
 * PromotionalMediaManager Component
 * Manage all shop and product promotional videos with full CRUD operations
 */

"use client"

import { useState, useEffect } from 'react'
import { Plus, Loader2, RefreshCw, Video as VideoIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { getVideoEmbedUrl, detectVideoPlatform } from '@/lib/utils/videoUtils'
import { Card, CardContent} from '@/components/ui/card'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription 
} from '@/components/ui/dialog'
import usePromotionalMediaStore from '@/stores/promotionalMediaStore'
import useShopStore from '@/stores/shopStore'
import PromotionalVideoDialog from '@/components/offers/PromotionalVideoDialog'
import PromotionalMediaCard from '@/components/offers/PromotionalMediaCard'
import PromotionalMediaFilters from '@/components/offers/PromotionalMediaFilters'
import PromotionalMediaEditDialog from '@/components/offers/PromotionalMediaEditDialog'

export default function PromotionalMediaManager({ shopId }) {
  const { currentShop } = useShopStore()
  const {
    promotionalMedia,
    loading,
    fetchShopMedia,
    deleteMedia,
    toggleActive,
    toggleFeatured,
    updateMedia,
  } = usePromotionalMediaStore()

  const [filter, setFilter] = useState('all')
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [viewModalOpen, setViewModalOpen] = useState(false)
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [selectedMedia, setSelectedMedia] = useState(null)
  const [updating, setUpdating] = useState(false)

  // Fetch promotional media on mount
  useEffect(() => {
    if (shopId) {
      fetchShopMedia(shopId)
    }
  }, [shopId, fetchShopMedia])

  // Filter media based on type
  const filteredMedia = promotionalMedia.filter((media) => {
    if (filter === 'all') return true
    return media.media_type === filter
  })

  // Handle refresh
  const handleRefresh = () => {
    toast.info('Refreshing promotional media...')
    fetchShopMedia(shopId)
  }

  // Handle upload button click
  const handleUploadClick = () => {
    setUploadDialogOpen(true)
  }

  // Handle upload dialog complete
  const handleUploadComplete = () => {
    setUploadDialogOpen(false)
    // Refresh the list after upload
    fetchShopMedia(shopId)
  }

  // Handle edit click
  const handleEditClick = (media) => {
    setSelectedMedia(media)
    setEditModalOpen(true)
  }

  // Handle update submit
  const handleUpdateSubmit = async (formData) => {
    if (!selectedMedia) return

    setUpdating(true)
    try {
      await updateMedia(selectedMedia.id, formData)
      setEditModalOpen(false)
      setSelectedMedia(null)
    } catch (error) {
      // Error handled by store
    } finally {
      setUpdating(false)
    }
  }

  // Handle delete click
  const handleDeleteClick = (media) => {
    setSelectedMedia(media)
    setDeleteDialogOpen(true)
  }

  // Handle delete confirm
  const handleDeleteConfirm = async () => {
    if (!selectedMedia) return

    try {
      await deleteMedia(selectedMedia.id)
      setDeleteDialogOpen(false)
      setSelectedMedia(null)
    } catch (error) {
      // Error handled by store
    }
  }

  // Handle view click
  const handleViewClick = (media) => {
    setSelectedMedia(media)
    setViewModalOpen(true)
  }

  // Handle toggle active
  const handleToggleActive = async (media) => {
    try {
      await toggleActive(media.id, !media.is_active)
    } catch (error) {
      // Error handled by store
    }
  }

  // Handle toggle featured
  const handleToggleFeatured = async (media) => {
    try {
      await toggleFeatured(media.id, !media.is_featured)
    } catch (error) {
      // Error handled by store
    }
  }

  // Get video embed URL
  const getEmbedUrl = (media) => {
    if (media.video_url) {
      return getVideoEmbedUrl(media.video_url)
    }
    return null
  }

  // Get video platform
  const getPlatform = (media) => {
    if (media.video_url) {
      return detectVideoPlatform(media.video_url)
    }
    return 'unknown'
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-lg sm:text-2xl font-semibold text-gray-900">
            <VideoIcon className="h-5 w-5 text-gray-700" />
            Promotional Videos
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Manage your shop and product promotional videos.
          </p>
        </div>

        <div className="flex gap-2">
          <Button onClick={handleUploadClick} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Upload Video
          </Button>

          <Button onClick={handleRefresh} variant="outline" size="sm" disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filters */}
      <PromotionalMediaFilters filter={filter} onFilterChange={setFilter} />

      {/* Videos Grid */}
      {loading ? (
        <Card>
          <CardContent className="py-12">
            <div className="flex flex-col items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="mt-4 text-sm text-muted-foreground">Loading promotional videos...</p>
            </div>
          </CardContent>
        </Card>
      ) : filteredMedia.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <VideoIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No promotional videos yet</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Upload your first promotional video to get started
              </p>
              <Button onClick={handleUploadClick}>
                <Plus className="h-4 w-4 mr-2" />
                Upload Video
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMedia.map((media) => (
            <PromotionalMediaCard
              key={media.id}
              media={media}
              onEdit={handleEditClick}
              onDelete={handleDeleteClick}
              onView={handleViewClick}
              onToggleActive={handleToggleActive}
              onToggleFeatured={handleToggleFeatured}
            />
          ))}
        </div>
      )}

      {/* Edit Dialog */}
      <PromotionalMediaEditDialog
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        media={selectedMedia}
        onSave={handleUpdateSubmit}
        saving={updating}
      />

      {/* View Modal */}
<Dialog open={viewModalOpen} onOpenChange={setViewModalOpen}>
  <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
    {/* Fixed Header */}
    <DialogHeader className="px-6 pt-6 pb-4 border-b">
      <DialogTitle className="line-clamp-2">
        {selectedMedia?.video_title || 'Video Preview'}
      </DialogTitle>
      <div className="flex items-center gap-2 mt-1">
        <Badge variant={selectedMedia?.media_type === 'shop_video' ? 'default' : 'secondary'}>
          {selectedMedia?.media_type === 'shop_video' ? 'Shop Video' : 'Product Video'}
        </Badge>
        {selectedMedia?.created_at && (
          <span className="text-xs text-gray-500">
            Added on {new Date(selectedMedia.created_at).toLocaleDateString()}
          </span>
        )}
      </div>
    </DialogHeader>

    {/* Scrollable Content Area */}
    <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
      {/* Video Player */}
      <div className="aspect-video bg-gray-900 rounded-lg overflow-hidden">
        {selectedMedia?.video_url ? (
          <iframe
            src={selectedMedia.video_url}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title={selectedMedia.video_title || 'Video player'}
          />
        ) : selectedMedia?.thumbnail_url ? (
          <img 
            src={selectedMedia.thumbnail_url} 
            alt={selectedMedia.video_title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6">
            <div className="text-3xl mb-3">📺</div>
            <p className="text-sm font-medium text-gray-400">No preview available</p>
            <p className="text-xs text-gray-500 mt-1">This video cannot be displayed</p>
          </div>
        )}
      </div>

      {/* Description */}
      {selectedMedia?.video_description && (
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-line">
            {selectedMedia.video_description}
          </p>
        </div>
      )}

      {/* Video Metadata */}
      {(selectedMedia?.duration_seconds || selectedMedia?.resolution || selectedMedia?.file_size_mb) && (
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Video Details</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {selectedMedia?.duration_seconds && (
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Duration</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {Math.floor(selectedMedia.duration_seconds / 60)}:
                  {(selectedMedia.duration_seconds % 60).toString().padStart(2, '0')}
                </p>
              </div>
            )}
            {selectedMedia?.resolution && (
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Resolution</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {selectedMedia.resolution}
                </p>
              </div>
            )}
            {selectedMedia?.file_size_mb && (
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">File Size</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {selectedMedia.file_size_mb.toFixed(1)} MB
                </p>
              </div>
            )}
            {selectedMedia?.video_format && (
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Format</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100 uppercase">
                  {selectedMedia.video_format}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Stats Grid */}
      {selectedMedia && (
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Performance</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-gray-900 p-3 rounded-lg">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Type</p>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                {selectedMedia.media_type === 'shop_video' ? 'Shop Video' : 'Product Video'}
              </p>
            </div>
            <div className="bg-white dark:bg-gray-900 p-3 rounded-lg">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Views</p>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                {selectedMedia.view_count?.toLocaleString() || 0}
              </p>
            </div>
            <div className="bg-white dark:bg-gray-900 p-3 rounded-lg">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Clicks</p>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                {selectedMedia.click_count?.toLocaleString() || 0}
              </p>
            </div>
            <div className="bg-white dark:bg-gray-900 p-3 rounded-lg">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Conversions</p>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                {selectedMedia.conversion_count?.toLocaleString() || 0}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Video URL (if available) */}
      {selectedMedia?.video_url && (
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Video URL</h3>
          <div className="flex items-center gap-2">
            <div className="flex-1 overflow-hidden">
              <p className="text-xs font-mono text-gray-600 dark:text-gray-400 truncate bg-white dark:bg-gray-900 p-2 rounded">
                {selectedMedia.video_url}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText(selectedMedia.video_url);
                toast.success('URL copied to clipboard');
              }}
            >
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>

    {/* Fixed Footer */}
    <div className="px-6 py-4 border-t bg-gray-50/50 dark:bg-gray-800/50">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {selectedMedia?.is_featured && (
            <Badge variant="warning" className="flex items-center gap-1">
              <Star className="h-3 w-3" />
              Featured
            </Badge>
          )}
          <Badge variant={selectedMedia?.is_active ? 'success' : 'destructive'}>
            {selectedMedia?.is_active ? 'Active' : 'Inactive'}
          </Badge>
        </div>
        <Button variant="outline" size="sm" onClick={() => setViewModalOpen(false)}>
          Close
        </Button>
      </div>
    </div>
  </DialogContent>
</Dialog>
      {/* Delete Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Promotional Video?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{selectedMedia?.video_title || 'this video'}".
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Upload Dialog - Manually triggered */}
      {uploadDialogOpen && (
        <PromotionalVideoDialog
          shopId={shopId}
          onComplete={handleUploadComplete}
          open={uploadDialogOpen}
          onOpenChange={setUploadDialogOpen}
        />
      )}
    </div>
  )
}
