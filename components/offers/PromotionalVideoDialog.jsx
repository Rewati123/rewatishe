/**
 * PromotionalVideoDialog Component
 * Two-step dialog for uploading shop and product promotional videos
 * Shows on vendor dashboard visit to /vendor/marketing-and-promotional
 * Fully responsive with mobile-first design
 */

import { useState, useEffect } from 'react'
import { Upload, Video, X, Check, ChevronRight, ChevronLeft, Store, Package, AlertCircle, FileVideo, Image } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { toast } from 'sonner'
import usePromotionalMediaStore from '@/stores/promotionalMediaStore'
import { validateVideoFile, isValidVideoUrl, extractVideoMetadata } from '@/lib/utils/videoUtils'
import { shopVideoSchema, productVideoSchema } from '@/lib/schemas/promotional-video-schema'
import ProductSelector from '@/components/offers/ProductSelector'

const DIALOG_STORAGE_KEY = 'promotional_video_dialog_shown'
const DIALOG_EXPIRY_DAYS = 30

export default function PromotionalVideoDialog({ shopId, onComplete, open: controlledOpen, onOpenChange }) {
  const [internalOpen, setInternalOpen] = useState(false)
  const [currentStep, setCurrentStep] = useState(1)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isMobile, setIsMobile] = useState(false)
  const [isVerySmall, setIsVerySmall] = useState(false)
  
  // Validation errors
  const [shopVideoErrors, setShopVideoErrors] = useState({})
  const [productVideoErrors, setProductVideoErrors] = useState({})

  // Get store methods
  const { uploadShopVideo, uploadProductVideo } = usePromotionalMediaStore()
  
  // Use controlled state if provided, otherwise use internal state
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = onOpenChange || setInternalOpen

  // Check screen size
  useEffect(() => {
    const checkScreenSize = () => {
      const width = window.innerWidth
      setIsMobile(width < 640)
      setIsVerySmall(width < 380)
    }
    checkScreenSize()
    window.addEventListener('resize', checkScreenSize)
    return () => window.removeEventListener('resize', checkScreenSize)
  }, [])

  // Step 1: Shop Video
  const [shopVideo, setShopVideo] = useState({
    file: null,
    url: '',
    title: '',
    description: '',
    thumbnail: null
  })

  // Step 2: Product Video
  const [productVideo, setProductVideo] = useState({
    file: null,
    url: '',
    title: '',
    description: '',
    thumbnail: null,
    listingId: '' // Product selection
  })

  // Check if dialog should be shown (only if not controlled)
  useEffect(() => {
    // Skip auto-show if dialog is controlled from parent
    if (controlledOpen !== undefined) {
      return
    }

    const checkDialogStatus = () => {
      const dialogData = localStorage.getItem(DIALOG_STORAGE_KEY)
      
      if (!dialogData) {
        // Never shown before
        setInternalOpen(true)
        return
      }

      try {
        const { timestamp } = JSON.parse(dialogData)
        const daysSince = (Date.now() - timestamp) / (1000 * 60 * 60 * 24)
        
        if (daysSince >= DIALOG_EXPIRY_DAYS) {
          // Show again after expiry
          setInternalOpen(true)
        }
      } catch (error) {
        console.error('Error parsing dialog data:', error)
        setInternalOpen(true)
      }
    }

    if (shopId) {
      // Delay to allow page to load first
      const timer = setTimeout(checkDialogStatus, 1000)
      return () => clearTimeout(timer)
    }
  }, [shopId, controlledOpen])

  // Mark dialog as shown
  const markDialogShown = () => {
    localStorage.setItem(DIALOG_STORAGE_KEY, JSON.stringify({
      timestamp: Date.now(),
      shopId
    }))
  }

  // Handle close/skip
  const handleClose = () => {
    markDialogShown()
    setOpen(false)
    onComplete?.()
  }

  // Handle shop video file selection
  const handleShopVideoFile = (e) => {
    const file = e.target.files[0]
    if (file && file.type.startsWith('video/')) {
      setShopVideo(prev => ({ ...prev, file }))
    }
  }

  // Handle shop thumbnail selection
  const handleShopThumbnailFile = (e) => {
    const file = e.target.files[0]
    if (file && (file.type.startsWith('image/') || file.type === 'application/pdf')) {
      setShopVideo(prev => ({ ...prev, thumbnail: file }))
    } else {
      toast.error('Please select a valid image file (JPG, PNG, WebP)')
    }
  }

  // Handle product video file selection
  const handleProductVideoFile = (e) => {
    const file = e.target.files[0]
    if (file && file.type.startsWith('video/')) {
      setProductVideo(prev => ({ ...prev, file }))
    }
  }

  // Handle product thumbnail selection
  const handleProductThumbnailFile = (e) => {
    const file = e.target.files[0]
    if (file && (file.type.startsWith('image/') || file.type === 'application/pdf')) {
      setProductVideo(prev => ({ ...prev, thumbnail: file }))
    } else {
      toast.error('Please select a valid image file (JPG, PNG, WebP)')
    }
  }

  // Upload shop video (Step 1)
  const handleUploadShopVideo = async () => {
    // Clear previous errors
    setShopVideoErrors({})

    // Validate using Zod schema
    const validationResult = shopVideoSchema.safeParse(shopVideo)
    
    if (!validationResult.success) {
      const errors = {}
      validationResult.error.errors.forEach(err => {
        errors[err.path[0]] = err.message
      })
      setShopVideoErrors(errors)
      toast.error('Please fix validation errors')
      return
    }

    if (shopVideo.file) {
      const validation = validateVideoFile(shopVideo.file)
      if (!validation.valid) {
        setShopVideoErrors({ file: validation.error })
        toast.error(validation.error)
        return
      }
    }

    if (shopVideo.url && !isValidVideoUrl(shopVideo.url)) {
      setShopVideoErrors({ url: 'Please provide a valid video URL (YouTube, Vimeo, or direct video link)' })
      toast.error('Please provide a valid video URL')
      return
    }

    setUploading(true)
    setUploadProgress(0)

    try {
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 300)

      const uploadData = {
        shopId,
        file: shopVideo.file,
        url: shopVideo.url,
        title: shopVideo.title,
        description: shopVideo.description,
        thumbnail: shopVideo.thumbnail,
      }

      // Extract metadata for file uploads
      if (shopVideo.file) {
        try {
          const meta = await extractVideoMetadata(shopVideo.file)
          uploadData.duration_seconds = meta.duration
          uploadData.file_size_mb = parseFloat(meta.sizeMB)
          uploadData.video_format = meta.format
          uploadData.resolution = meta.resolution
        } catch (err) {
          console.warn('Failed to extract shop video metadata', err)
        }
      }

      await uploadShopVideo(uploadData)

      clearInterval(progressInterval)
      setUploadProgress(100)

      setTimeout(() => {
        setCurrentStep(2)
        setUploading(false)
        setUploadProgress(0)
      }, 500)
    } catch (error) {
      console.error('Error uploading shop video:', error)
      toast.error('Failed to upload shop video. Please try again.')
      setUploading(false)
      setUploadProgress(0)
    }
  }

  // Upload product video (Step 2)
  const handleUploadProductVideo = async () => {
    // Clear previous errors
    setProductVideoErrors({})

    // Validate using Zod schema
    const validationResult = productVideoSchema.safeParse(productVideo)
    
    if (!validationResult.success) {
      const errors = {}
      validationResult.error.errors.forEach(err => {
        errors[err.path[0]] = err.message
      })
      setProductVideoErrors(errors)
      toast.error('Please fix validation errors')
      return
    }

    if (productVideo.file) {
      const validation = validateVideoFile(productVideo.file)
      if (!validation.valid) {
        setProductVideoErrors({ file: validation.error })
        toast.error(validation.error)
        return
      }
    }

    if (productVideo.url && !isValidVideoUrl(productVideo.url)) {
      setProductVideoErrors({ url: 'Please provide a valid video URL (YouTube, Vimeo, or direct video link)' })
      toast.error('Please provide a valid video URL')
      return
    }

    setUploading(true)
    setUploadProgress(0)

    try {
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 300)

      const uploadData = {
        shopId,
        file: productVideo.file,
        url: productVideo.url,
        title: productVideo.title,
        description: productVideo.description,
        listingId: productVideo.listingId || null,
        thumbnail: productVideo.thumbnail,
      }

      if (productVideo.file) {
        try {
          const meta = await extractVideoMetadata(productVideo.file)
          uploadData.duration_seconds = meta.duration
          uploadData.file_size_mb = parseFloat(meta.sizeMB)
          uploadData.video_format = meta.format
          uploadData.resolution = meta.resolution
        } catch (err) {
          console.warn('Failed to extract product video metadata', err)
        }
      }

      await uploadProductVideo(uploadData)

      clearInterval(progressInterval)
      setUploadProgress(100)

      setTimeout(() => {
        handleClose()
      }, 500)
    } catch (error) {
      console.error('Error uploading product video:', error)
      toast.error('Failed to upload product video. Please try again.')
      setUploading(false)
      setUploadProgress(0)
    }
  }

  // Go back to previous step
  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl w-[95vw] sm:w-full max-h-[95vh] flex flex-col p-0 gap-0">
        {/* Fixed Header Section - Responsive */}
        <DialogHeader className="px-3 xs:px-4 sm:px-6 pt-3 xs:pt-4 sm:pt-6 pb-2 shrink-0">
          <div className="flex items-start justify-between gap-2">
            <DialogTitle className="text-base xs:text-lg sm:text-xl font-bold truncate pr-2">
              {currentStep === 1 
                ? (isVerySmall ? 'Shop Video' : 'Upload Shop Promotional Video')
                : (isVerySmall ? 'Product Video' : 'Upload Product Promotional Video')
              }
            </DialogTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="h-6 w-6 xs:h-7 xs:w-7 sm:h-8 sm:w-8 rounded-full flex-shrink-0"
            >
              <X className="h-3 w-3 xs:h-3.5 xs:w-3.5 sm:h-4 sm:w-4" />
            </Button>
          </div>
          
          {/* Step Badge and Info - Responsive */}
          <div className="flex flex-col xs:flex-row xs:items-center gap-1 xs:gap-2 mt-1 xs:mt-2">
            <Badge variant={currentStep === 1 ? "default" : "secondary"} className="w-fit text-[10px] xs:text-xs">
              Step {currentStep} of 2
            </Badge>
            {!isVerySmall && (
              <span className="flex items-center gap-1 text-[10px] xs:text-xs text-muted-foreground">
                {currentStep === 1 ? (
                  <>
                    <Store className="h-3 w-3 xs:h-3.5 xs:w-3.5" />
                    <span className="truncate">Shop video helps customers know your business</span>
                  </>
                ) : (
                  <>
                    <Package className="h-3 w-3 xs:h-3.5 xs:w-3.5" />
                    <span className="truncate">Product video showcases your offerings</span>
                  </>
                )}
              </span>
            )}
          </div>
          
          {/* Step Progress */}
          <div className="flex items-center gap-1 xs:gap-2 mt-2 xs:mt-3 sm:mt-4">
            <div className={`flex-1 h-1 xs:h-1.5 sm:h-2 rounded-full ${currentStep >= 1 ? 'bg-primary' : 'bg-gray-200'}`} />
            <div className={`flex-1 h-1 xs:h-1.5 sm:h-2 rounded-full ${currentStep >= 2 ? 'bg-primary' : 'bg-gray-200'}`} />
          </div>
        </DialogHeader>

        {/* Scrollable Content Area - Responsive */}
        <div className="overflow-y-auto flex-1 px-3 xs:px-4 sm:px-6 py-2 xs:py-3 sm:py-4 space-y-2 xs:space-y-3 sm:space-y-4">
          {/* Info Alert - Responsive */}
          <Alert className="p-2 xs:p-3">
            <AlertCircle className="h-3 w-3 xs:h-3.5 xs:w-3.5 sm:h-4 sm:w-4 flex-shrink-0" />
            <AlertDescription className="text-[10px] xs:text-xs sm:text-sm ml-1 xs:ml-2">
              {currentStep === 1 
                ? (isVerySmall 
                    ? 'Upload shop video to build customer trust'
                    : 'Upload a promotional video showcasing your shop, brand story, or overall offerings. This helps build trust with potential customers.'
                  )
                : (isVerySmall
                    ? 'Upload video highlighting specific products'
                    : 'Upload a video highlighting specific products. Show features, usage, or benefits to increase conversions.'
                  )
              }
            </AlertDescription>
          </Alert>

          {/* Step 1: Shop Video Form */}
          {currentStep === 1 && (
            <Card className="border-2 border-dashed">
              <CardContent className="p-3 xs:p-4 sm:p-6 space-y-3 xs:space-y-4">
                {/* Video Upload */}
                <div className="space-y-1.5 xs:space-y-2">
                  <Label htmlFor="shop-video-file" className="flex items-center gap-1 xs:gap-2 text-xs xs:text-sm">
                    <Video className="h-3 w-3 xs:h-3.5 xs:w-3.5 sm:h-4 sm:w-4" />
                    Upload Video File
                  </Label>
                  <div className="flex flex-col xs:flex-row xs:items-center gap-1 xs:gap-2">
                    <Input
                      id="shop-video-file"
                      type="file"
                      accept="video/*"
                      onChange={handleShopVideoFile}
                      disabled={uploading}
                      className={`text-xs ${shopVideoErrors.file ? 'border-red-500' : ''} ${isVerySmall ? 'h-8' : 'h-9 sm:h-10'}`}
                    />
                    {shopVideo.file && (
                      <Badge variant="secondary" className="flex items-center gap-1 w-fit text-[10px] xs:text-xs">
                        <FileVideo className="h-2.5 w-2.5 xs:h-3 xs:w-3" />
                        {(shopVideo.file.size / (1024 * 1024)).toFixed(2)} MB
                      </Badge>
                    )}
                  </div>
                  {shopVideoErrors.file && (
                    <p className="text-[8px] xs:text-[10px] sm:text-xs text-red-500">{shopVideoErrors.file}</p>
                  )}
                  <p className="text-[8px] xs:text-[10px] text-muted-foreground">
                    MP4, WebM, MOV • Max: 100MB
                  </p>
                </div>

                {/* OR divider */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-[8px] xs:text-[10px] uppercase">
                    <span className="bg-background px-2 text-muted-foreground">Or</span>
                  </div>
                </div>

                {/* Video URL */}
                <div className="space-y-1.5 xs:space-y-2">
                  <Label htmlFor="shop-video-url" className="text-xs xs:text-sm">Video URL (YouTube, Vimeo, etc.)</Label>
                  <Input
                    id="shop-video-url"
                    type="url"
                    placeholder="https://youtube.com/watch?v=..."
                    value={shopVideo.url}
                    onChange={(e) => setShopVideo(prev => ({ ...prev, url: e.target.value }))}
                    disabled={uploading}
                    className={`text-xs ${shopVideoErrors.url ? 'border-red-500' : ''} ${isVerySmall ? 'h-8' : 'h-9 sm:h-10'}`}
                  />
                  {shopVideoErrors.url && (
                    <p className="text-[8px] xs:text-[10px] sm:text-xs text-red-500">{shopVideoErrors.url}</p>
                  )}
                </div>

                {/* Thumbnail Upload */}
                <div className="space-y-1.5 xs:space-y-2">
                  <Label htmlFor="shop-video-thumbnail" className="flex items-center gap-1 xs:gap-2 text-xs xs:text-sm">
                    <Image className="h-3 w-3 xs:h-3.5 xs:w-3.5 sm:h-4 sm:w-4" />
                    Custom Thumbnail (Optional)
                  </Label>
                  <div className="flex flex-col xs:flex-row xs:items-center gap-1 xs:gap-2">
                    <Input
                      id="shop-video-thumbnail"
                      type="file"
                      accept="image/*,.pdf"
                      onChange={handleShopThumbnailFile}
                      disabled={uploading}
                      className={`text-xs ${shopVideoErrors.thumbnail ? 'border-red-500' : ''} ${isVerySmall ? 'h-8' : 'h-9 sm:h-10'}`}
                    />
                    {shopVideo.thumbnail && (
                      <Badge variant="secondary" className="flex items-center gap-1 w-fit text-[10px] xs:text-xs">
                        <Image className="h-2.5 w-2.5 xs:h-3 xs:w-3" />
                        {(shopVideo.thumbnail.size / (1024 * 1024)).toFixed(2)} MB
                      </Badge>
                    )}
                  </div>
                  {shopVideoErrors.thumbnail && (
                    <p className="text-[8px] xs:text-[10px] sm:text-xs text-red-500">{shopVideoErrors.thumbnail}</p>
                  )}
                  <p className="text-[8px] xs:text-[10px] text-muted-foreground">
                    JPG, PNG, WebP • Max: 5MB • 1280x720
                  </p>
                </div>

                {/* Title */}
                <div className="space-y-1.5 xs:space-y-2">
                  <Label htmlFor="shop-video-title" className="text-xs xs:text-sm">Video Title *</Label>
                  <Input
                    id="shop-video-title"
                    placeholder="e.g., Welcome to Our Shop"
                    value={shopVideo.title}
                    onChange={(e) => setShopVideo(prev => ({ ...prev, title: e.target.value }))}
                    disabled={uploading}
                    className={`text-xs ${shopVideoErrors.title ? 'border-red-500' : ''} ${isVerySmall ? 'h-8' : 'h-9 sm:h-10'}`}
                  />
                  {shopVideoErrors.title && (
                    <p className="text-[8px] xs:text-[10px] sm:text-xs text-red-500">{shopVideoErrors.title}</p>
                  )}
                </div>

                {/* Description */}
                <div className="space-y-1.5 xs:space-y-2">
                  <Label htmlFor="shop-video-description" className="text-xs xs:text-sm">Description *</Label>
                  <Textarea
                    id="shop-video-description"
                    placeholder="Brief description of what the video shows... (min. 10 characters)"
                    value={shopVideo.description}
                    onChange={(e) => setShopVideo(prev => ({ ...prev, description: e.target.value }))}
                    rows={isVerySmall ? 2 : 3}
                    disabled={uploading}
                    className={`text-xs ${shopVideoErrors.description ? 'border-red-500' : ''}`}
                  />
                  {shopVideoErrors.description && (
                    <p className="text-[8px] xs:text-[10px] sm:text-xs text-red-500">{shopVideoErrors.description}</p>
                  )}
                </div>

                {/* Upload Progress */}
                {uploading && (
                  <div className="space-y-1 xs:space-y-2">
                    <div className="flex items-center justify-between text-[10px] xs:text-xs">
                      <span className="text-muted-foreground">Uploading...</span>
                      <span className="font-medium">{uploadProgress}%</span>
                    </div>
                    <Progress value={uploadProgress} className="h-1 xs:h-1.5 sm:h-2" />
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Step 2: Product Video Form */}
          {currentStep === 2 && (
            <Card className="border-2 border-dashed">
              <CardContent className="p-3 xs:p-4 sm:p-6 space-y-3 xs:space-y-4">
                {/* Success message from step 1 */}
                {shopVideo.file || shopVideo.url ? (
                  <Alert className="bg-green-50 border-green-200 p-2 xs:p-3">
                    <Check className="h-3 w-3 xs:h-3.5 xs:w-3.5 text-green-600 flex-shrink-0" />
                    <AlertDescription className="text-[10px] xs:text-xs text-green-800 ml-1 xs:ml-2">
                      Shop video uploaded successfully!
                    </AlertDescription>
                  </Alert>
                ) : null}

                {/* Video Upload */}
                <div className="space-y-1.5 xs:space-y-2">
                  <Label htmlFor="product-video-file" className="flex items-center gap-1 xs:gap-2 text-xs xs:text-sm">
                    <Video className="h-3 w-3 xs:h-3.5 xs:w-3.5 sm:h-4 sm:w-4" />
                    Upload Video File *
                  </Label>
                  <div className="flex flex-col xs:flex-row xs:items-center gap-1 xs:gap-2">
                    <Input
                      id="product-video-file"
                      type="file"
                      accept="video/*"
                      onChange={handleProductVideoFile}
                      disabled={uploading}
                      className={`text-xs ${productVideoErrors.file ? 'border-red-500' : ''} ${isVerySmall ? 'h-8' : 'h-9 sm:h-10'}`}
                    />
                    {productVideo.file && (
                      <Badge variant="secondary" className="flex items-center gap-1 w-fit text-[10px] xs:text-xs">
                        <FileVideo className="h-2.5 w-2.5 xs:h-3 xs:w-3" />
                        {(productVideo.file.size / (1024 * 1024)).toFixed(2)} MB
                      </Badge>
                    )}
                  </div>
                  {productVideoErrors.file && (
                    <p className="text-[8px] xs:text-[10px] sm:text-xs text-red-500">{productVideoErrors.file}</p>
                  )}
                </div>

                {/* OR divider */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-[8px] xs:text-[10px] uppercase">
                    <span className="bg-background px-2 text-muted-foreground">Or</span>
                  </div>
                </div>

                {/* Video URL */}
                <div className="space-y-1.5 xs:space-y-2">
                  <Label htmlFor="product-video-url" className="text-xs xs:text-sm">Video URL *</Label>
                  <Input
                    id="product-video-url"
                    type="url"
                    placeholder="https://youtube.com/watch?v=..."
                    value={productVideo.url}
                    onChange={(e) => setProductVideo(prev => ({ ...prev, url: e.target.value }))}
                    disabled={uploading}
                    className={`text-xs ${productVideoErrors.url ? 'border-red-500' : ''} ${isVerySmall ? 'h-8' : 'h-9 sm:h-10'}`}
                  />
                  {productVideoErrors.url && (
                    <p className="text-[8px] xs:text-[10px] sm:text-xs text-red-500">{productVideoErrors.url}</p>
                  )}
                </div>

                {/* Thumbnail Upload */}
                <div className="space-y-1.5 xs:space-y-2">
                  <Label htmlFor="product-video-thumbnail" className="flex items-center gap-1 xs:gap-2 text-xs xs:text-sm">
                    <Image className="h-3 w-3 xs:h-3.5 xs:w-3.5 sm:h-4 sm:w-4" />
                    Custom Thumbnail (Optional)
                  </Label>
                  <div className="flex flex-col xs:flex-row xs:items-center gap-1 xs:gap-2">
                    <Input
                      id="product-video-thumbnail"
                      type="file"
                      accept="image/*,.pdf"
                      onChange={handleProductThumbnailFile}
                      disabled={uploading}
                      className={`text-xs ${productVideoErrors.thumbnail ? 'border-red-500' : ''} ${isVerySmall ? 'h-8' : 'h-9 sm:h-10'}`}
                    />
                    {productVideo.thumbnail && (
                      <Badge variant="secondary" className="flex items-center gap-1 w-fit text-[10px] xs:text-xs">
                        <Image className="h-2.5 w-2.5 xs:h-3 xs:w-3" />
                        {(productVideo.thumbnail.size / (1024 * 1024)).toFixed(2)} MB
                      </Badge>
                    )}
                  </div>
                  {productVideoErrors.thumbnail && (
                    <p className="text-[8px] xs:text-[10px] sm:text-xs text-red-500">{productVideoErrors.thumbnail}</p>
                  )}
                  <p className="text-[8px] xs:text-[10px] text-muted-foreground">
                    JPG, PNG, WebP • Max: 5MB • 1280x720
                  </p>
                </div>

                {/* Product Selection */}
                <div className="space-y-1.5 xs:space-y-2">
                  <Label htmlFor="product-listing-id" className="text-xs xs:text-sm">Select Product *</Label>
                  <ProductSelector
                    shopId={shopId}
                    selectedListingIds={productVideo.listingId ? [productVideo.listingId] : []}
                    onSelectionChange={(ids) => {
                      setProductVideo(prev => ({ ...prev, listingId: ids[0] || '' }));
                      if (ids.length > 0) {
                        setProductVideoErrors(prev => ({ ...prev, listingId: undefined }));
                      }
                    }}
                    isCompact={isVerySmall}
                  />
                  {productVideoErrors.listingId && (
                    <p className="text-[8px] xs:text-[10px] sm:text-xs text-red-500">{productVideoErrors.listingId}</p>
                  )}
                  {!isVerySmall && (
                    <p className="text-[8px] xs:text-[10px] text-muted-foreground">
                      Search and select the product to link with this video
                    </p>
                  )}
                </div>

                {/* Title */}
                <div className="space-y-1.5 xs:space-y-2">
                  <Label htmlFor="product-video-title" className="text-xs xs:text-sm">Video Title *</Label>
                  <Input
                    id="product-video-title"
                    placeholder="e.g., Product Features Demo"
                    value={productVideo.title}
                    onChange={(e) => setProductVideo(prev => ({ ...prev, title: e.target.value }))}
                    disabled={uploading}
                    className={`text-xs ${productVideoErrors.title ? 'border-red-500' : ''} ${isVerySmall ? 'h-8' : 'h-9 sm:h-10'}`}
                  />
                  {productVideoErrors.title && (
                    <p className="text-[8px] xs:text-[10px] sm:text-xs text-red-500">{productVideoErrors.title}</p>
                  )}
                </div>

                {/* Description */}
                <div className="space-y-1.5 xs:space-y-2">
                  <Label htmlFor="product-video-description" className="text-xs xs:text-sm">Description *</Label>
                  <Textarea
                    id="product-video-description"
                    placeholder="What makes this product special... (min. 10 characters)"
                    value={productVideo.description}
                    onChange={(e) => setProductVideo(prev => ({ ...prev, description: e.target.value }))}
                    rows={isVerySmall ? 2 : 3}
                    disabled={uploading}
                    className={`text-xs ${productVideoErrors.description ? 'border-red-500' : ''}`}
                  />
                  {productVideoErrors.description && (
                    <p className="text-[8px] xs:text-[10px] sm:text-xs text-red-500">{productVideoErrors.description}</p>
                  )}
                </div>

                {/* Upload Progress */}
                {uploading && (
                  <div className="space-y-1 xs:space-y-2">
                    <div className="flex items-center justify-between text-[10px] xs:text-xs">
                      <span className="text-muted-foreground">Uploading...</span>
                      <span className="font-medium">{uploadProgress}%</span>
                    </div>
                    <Progress value={uploadProgress} className="h-1 xs:h-1.5 sm:h-2" />
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Fixed Footer Section - Responsive */}
        <DialogFooter className="px-3 xs:px-4 sm:px-6 pb-3 xs:pb-4 sm:pb-6 pt-2 xs:pt-3 sm:pt-4 border-t shrink-0 flex-col sm:flex-row gap-1 xs:gap-2">
          <div className="flex flex-col-reverse xs:flex-row xs:items-center gap-1 xs:gap-2 w-full">
            {/* Back button (Step 2 only) */}
            {currentStep === 2 && (
              <Button
                variant="outline"
                onClick={handleBack}
                disabled={uploading}
                className="w-full xs:w-auto text-xs xs:text-sm h-8 xs:h-9 sm:h-10"
              >
                <ChevronLeft className="h-3 w-3 xs:h-3.5 xs:w-3.5 mr-1" />
                Back
              </Button>
            )}

            {/* Skip button */}
            <Button
              variant="ghost"
              onClick={currentStep === 1 ? () => setCurrentStep(2) : handleClose}
              disabled={uploading}
              className="w-full xs:w-auto text-xs xs:text-sm h-8 xs:h-9 sm:h-10"
            >
              Skip {currentStep === 1 ? (isVerySmall ? 'to Product' : 'to Product Video') : (isVerySmall ? '& Close' : 'Skip & Close')}
            </Button>

            {/* Action button */}
            <Button
              onClick={currentStep === 1 ? handleUploadShopVideo : handleUploadProductVideo}
              disabled={uploading || (currentStep === 1 ? !shopVideo.file && !shopVideo.url : !productVideo.file && !productVideo.url)}
              className="w-full xs:w-auto text-xs xs:text-sm h-8 xs:h-9 sm:h-10"
            >
              {uploading ? (
                <>
                  <Upload className="h-3 w-3 xs:h-3.5 xs:w-3.5 mr-1 animate-bounce" />
                  {isVerySmall ? '...' : 'Uploading...'}
                </>
              ) : currentStep === 1 ? (
                <>
                  Next
                  <ChevronRight className="h-3 w-3 xs:h-3.5 xs:w-3.5 ml-1" />
                </>
              ) : (
                <>
                  <Check className="h-3 w-3 xs:h-3.5 xs:w-3.5 mr-1" />
                  {isVerySmall ? 'Done' : 'Complete'}
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}