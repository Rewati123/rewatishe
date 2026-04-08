"use client"
import React, { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Upload, X, Edit2, Check, AlertCircle, Image as ImageIcon } from 'lucide-react'
import useDiscountStore from '@/stores/orders/discountStore'
import { 
  ALLOWED_POSTER_DIMENSIONS, 
  validatePosterFile, 
  validatePosterMetadata,
  validateImageDimensions as validateImageDimensionsSchema
} from '@/lib/schemas/discounts-schema'
import { validateImageDimensions } from '@/lib/utils/orders/discountUtils'

/**
 * PosterUpload Component
 * Allows vendors to upload, manage, and delete discount posters
 * Validates dimensions and handles SEO-friendly naming
 */
export default function PosterUpload({ discountId, existingPosters = [] }) {
  const [selectedFile, setSelectedFile] = useState(null)
  const [posterName, setPosterName] = useState('')
  const [previewUrl, setPreviewUrl] = useState(null)
  const [error, setError] = useState(null)
  const [editingPosterId, setEditingPosterId] = useState(null)
  const [editingName, setEditingName] = useState('')
  const fileInputRef = useRef(null)

  const {
    uploadDiscountPoster,
    deleteDiscountPoster,
    updatePosterMetadata,
    isUploadingPoster,
    isDeletingPoster,
    isUpdatingPosterMeta,
  } = useDiscountStore()

  // Try to read posters from store if available (keeps UI in sync after upload)
  const store = useDiscountStore()
  const postersFromStore =
    (store.currentDiscount && store.currentDiscount.id === discountId
      ? store.currentDiscount.discount_poster
      : store.discounts?.find((d) => d.id === discountId)?.discount_poster) || []

  const posters = (existingPosters && existingPosters.length > 0) ? existingPosters : postersFromStore

  // Handle file selection
  const handleFileSelect = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Validate file using schema
    const fileValidation = validatePosterFile(file)
    if (!fileValidation.isValid) {
      setError(fileValidation.errors.join(', '))
      return
    }

    // Validate dimensions
    const dimensionsValidation = await validateImageDimensions(file, ALLOWED_POSTER_DIMENSIONS)
    if (!dimensionsValidation.isValid) {
      setError(dimensionsValidation.message)
      return
    }

    // Create preview
    const reader = new FileReader()
    reader.onloadend = () => {
      setPreviewUrl(reader.result)
    }
    reader.readAsDataURL(file)

    setSelectedFile(file)
    setError(null)

    // Auto-generate name from filename
    if (!posterName) {
      const nameWithoutExt = file.name.replace(/\.[^/.]+$/, '')
      setPosterName(nameWithoutExt)
    }
  }

  // Handle upload
  const handleUpload = async () => {
    if (!selectedFile || !posterName.trim()) {
      setError('Please select a file and provide a name')
      return
    }

    if (!discountId) {
      setError('Discount must be created first before uploading posters')
      return
    }

    setError(null)
    const result = await uploadDiscountPoster(discountId, selectedFile, posterName.trim())

    if (result.success) {
      // Reset form
      setSelectedFile(null)
      setPosterName('')
      setPreviewUrl(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } else {
      setError(result.error || 'Failed to upload poster')
    }
  }

  // Handle delete
  const handleDelete = async (posterId) => {
    if (!confirm('Are you sure you want to delete this poster?')) return

    const result = await deleteDiscountPoster(discountId, posterId)
    if (!result.success) {
      setError(result.error || 'Failed to delete poster')
    }
  }

  // Handle edit name
  const handleStartEdit = (poster) => {
    setEditingPosterId(poster.id)
    setEditingName(poster.name)
  }

  const handleSaveEdit = async (posterId) => {
    if (!editingName.trim()) {
      setError('Poster name cannot be empty')
      return
    }

    // Validate poster name using schema
    const nameValidation = validatePosterMetadata(editingName.trim(), { width: 100, height: 100 })
    if (!nameValidation.isValid) {
      setError(nameValidation.errors.join(', '))
      return
    }

    const result = await updatePosterMetadata(discountId, posterId, editingName.trim())
    if (result.success) {
      setEditingPosterId(null)
      setEditingName('')
      setError(null)
    } else {
      setError(result.error || 'Failed to update poster name')
    }
  }

  const handleCancelEdit = () => {
    setEditingPosterId(null)
    setEditingName('')
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Discount Posters</CardTitle>
          <CardDescription>
            Upload promotional images for this discount. Allowed dimensions:
            <ul className="mt-2 space-y-1 text-sm">
              {ALLOWED_POSTER_DIMENSIONS.map((dim) => (
                <li key={dim.label} className="flex items-center gap-2">
                  <ImageIcon className="w-3 h-3" />
                  <span>{dim.label} pixels</span>
                </li>
              ))}
            </ul>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Upload Form */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="poster-file">Select Image</Label>
              <Input
                id="poster-file"
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                disabled={isUploadingPoster || !discountId}
              />
              {!discountId && (
                <p className="text-xs text-muted-foreground mt-1">
                  Save the discount first before uploading posters
                </p>
              )}
            </div>

            {previewUrl && (
              <div className="border rounded-lg p-4 bg-muted/50">
                <Label className="mb-2 block">Preview</Label>
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="max-h-48 rounded border"
                />
              </div>
            )}

            {selectedFile && (
              <div>
                <Label htmlFor="poster-name">Poster Name (for SEO)</Label>
                <Input
                  id="poster-name"
                  value={posterName}
                  onChange={(e) => setPosterName(e.target.value)}
                  placeholder="e.g., summer-sale-banner"
                  disabled={isUploadingPoster}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Use a descriptive name for better SEO
                </p>
              </div>
            )}

            {selectedFile && (
              <Button
                onClick={handleUpload}
                disabled={isUploadingPoster || !posterName.trim()}
                className="w-full"
              >
                {isUploadingPoster ? (
                  <>Uploading...</>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Poster
                  </>
                )}
              </Button>
            )}
          </div>

          {/* Existing Posters */}
          {posters && posters.length > 0 && (
            <div className="space-y-3 mt-6 pt-6 border-t">
              <Label>Uploaded Posters ({posters.length})</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {posters.map((poster) => (
                  <Card key={poster.id} className="overflow-hidden">
                    <div className="relative">
                      <img
                        src={poster.url}
                        alt={poster.name}
                        className="w-full h-32 object-cover"
                      />
                      <div className="absolute top-2 right-2 flex gap-1">
                        <Button
                          size="icon"
                          variant="destructive"
                          className="h-7 w-7"
                          onClick={() => handleDelete(poster.id)}
                          disabled={isDeletingPoster}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between gap-2">
                        {editingPosterId === poster.id ? (
                          <>
                            <Input
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              className="h-8 text-sm"
                              disabled={isUpdatingPosterMeta}
                            />
                            <div className="flex gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                onClick={() => handleSaveEdit(poster.id)}
                                disabled={isUpdatingPosterMeta}
                              >
                                <Check className="w-4 h-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                onClick={handleCancelEdit}
                                disabled={isUpdatingPosterMeta}
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{poster.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {poster.width} × {poster.height}
                              </p>
                            </div>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 shrink-0"
                              onClick={() => handleStartEdit(poster)}
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
