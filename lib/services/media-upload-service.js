"use client"

import { supabase } from '@/lib/supabase'

/**
 * Media Upload Service
 * Handles file uploads to Supabase storage buckets
 */

class MediaUploadService {
  constructor() {
    this.buckets = {
      postImages: 'post-media',
      postVideos: 'post-media',
      postMedia: 'post-media',
      userAvatars: 'user-avatars',
      profileAvatars: 'user-avatars',
      shopImages: 'shop-images',
      digitalProducts: 'post-media',
      listingImages: 'listing-images'
    }
    this.maxFileSize = 2 * 1024 * 1024 * 1024 // 2GB for videos
    this.maxImageSize = 10 * 1024 * 1024 // 10MB for images
    this.allowedImageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
    this.allowedVideoTypes = [
      'video/mp4', 
      'video/webm', 
      'video/quicktime',  // .mov files
      'video/x-msvideo',  // .avi files
      'video/x-matroska', // .mkv files
      'video/mpeg',       // .mpeg files
      'video/ogg'         // .ogv files
    ]
    this.maxRetries = 3
    this.retryDelay = 1000 // 1 second
  }

  /**
   * Retry wrapper for upload operations
   * @param {Function} operation - The operation to retry
   * @param {number} maxRetries - Maximum number of retries
   * @returns {Promise} Result of the operation
   */
  async withRetry(operation, maxRetries = this.maxRetries) {
    let lastError = null
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation()
      } catch (error) {
        lastError = error
        // Upload attempt failed - will retry if applicable
        
        // Don't retry on validation errors or auth errors
        if (error.message.includes('not authenticated') || 
            error.message.includes('File size exceeds') ||
            error.message.includes('File type') ||
            error.message.includes('No file provided')) {
          throw error
        }
        
        // If this is not the last attempt, wait before retrying
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, this.retryDelay * attempt))
        }
      }
    }
    
    // If all retries failed, throw the last error
    throw new Error(`Upload failed after ${maxRetries} attempts: ${lastError.message}`)
  }

  /**
   * Validate file before upload
   * @param {File} file - File to validate
   * @param {string} type - Expected file type ('image' or 'video')
   * @returns {Object} Validation result
   */
  validateFile(file, type = 'image') {
    if (!file) {
      return { isValid: false, error: 'No file provided' }
    }

    const sizeLimit = type === 'image' ? this.maxImageSize : this.maxFileSize
    if (file.size > sizeLimit) {
      return {
        isValid: false,
        error: `File size exceeds ${sizeLimit / (1024 * 1024)}MB limit`
      }
    }

    const allowedTypes = type === 'image' ? this.allowedImageTypes : this.allowedVideoTypes
    if (!allowedTypes.includes(file.type)) {
      return {
        isValid: false,
        error: `File type ${file.type} is not supported for ${type}`
      }
    }

    return { isValid: true, error: null }
  }

  /**
   * Generate a preview for the file
   * @param {File} file - File to generate preview for
   * @param {string} type - File type ('image' or 'video')
   * @returns {Promise<string>} Preview URL
   */
  async generatePreview(file, type = 'image') {
    return new Promise((resolve, reject) => {
      if (type === 'image') {
        const reader = new FileReader()
        reader.onload = (e) => resolve(e.target.result)
        reader.onerror = () => reject(new Error('Failed to generate image preview'))
        reader.readAsDataURL(file)
      } else if (type === 'video') {
        // For videos, we'll use the file URL for now
        // In a real app, you might generate a thumbnail
        const videoUrl = URL.createObjectURL(file)
        resolve(videoUrl)
      } else {
        reject(new Error('Unsupported file type for preview'))
      }
    })
  }

  /**
   * Upload a file to Supabase storage
   * @param {File} file - The file to upload
   * @param {string} type - The type of file (image, video, document, etc.)
   * @param {Function} onProgress - Progress callback
   * @param {string} folder - Optional folder name
   * @param {Object} user - User object (optional, will fetch if not provided)
   * @returns {Promise<Object>} Upload result with URL and metadata
   */
  async uploadFile(file, type = 'image', onProgress = null, folder = null, user = null) {
    // Validate input
    const validation = this.validateFile(file, type)
    if (!validation.isValid) {
      throw new Error(validation.error)
    }

    // Get current user if not provided
    let currentUser = user
    if (!currentUser) {
      const { data: authData, error: authError } = await supabase.auth.getUser()
      currentUser = authData?.user
      if (authError || !currentUser) {
        throw new Error('User not authenticated')
      }
    }

    // Wrap the actual upload in retry logic
    return await this.withRetry(async () => {
      return await this._performUpload(file, type, onProgress, folder, currentUser)
    })
  }  /**
   * Perform the actual upload operation
   * @private
   */
  async _performUpload(file, type, onProgress, folder, user) {

    console.log('Starting upload:', {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      hasProgressCallback: !!onProgress
    })

    // Generate unique filename
    const timestamp = Date.now()
    const randomId = Math.random().toString(36).substr(2, 9)
    const extension = file.name.split('.').pop()
    const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_')
    const filename = `${user.id}/${folder ? folder + '/' : ''}${timestamp}-${randomId}-${cleanFileName}`

    // Determine bucket based on type
    let bucket
    switch (type) {
      case 'image':
        bucket = this.buckets.postMedia // Use post-media for all image uploads
        break
      case 'video':
        bucket = this.buckets.postMedia // Use post-media for all video uploads
        break
      default:
        bucket = this.buckets.postMedia
    }

    try {
      let progressInterval
      let currentProgress = 0

      // Start progress simulation immediately
      if (onProgress) {
        const fileSize = file.size
        const isSmallFile = fileSize < 5 * 1024 * 1024 // <5MB (most images)
        const isMediumFile = fileSize < 100 * 1024 * 1024 // <100MB
        const isLargeFile = fileSize >= 100 * 1024 * 1024 // >=100MB
        
        // Adjust progress speed based on file size for better UX
        let progressIncrement, intervalTime
        
        if (isSmallFile) {
          // Fast progress for small images - but still visible
          progressIncrement = 3
          intervalTime = 150 // Update every 150ms
        } else if (isMediumFile) {
          // Medium speed for medium files
          progressIncrement = 2
          intervalTime = 250 // Update every 250ms
        } else {
          // Slower progress for large videos
          progressIncrement = 1
          intervalTime = 400 // Update every 400ms
        }
        
        // Set initial progress to 1%
        currentProgress = 1
        console.log('Setting initial progress to 1%')
        onProgress(1)
        
        // Start interval to continuously update progress
        progressInterval = setInterval(() => {
          if (currentProgress < 85) {
            currentProgress = Math.min(currentProgress + progressIncrement, 85)
            console.log('Progress update:', currentProgress)
            onProgress(currentProgress)
          }
        }, intervalTime)
      }

      // Create upload promise
      const uploadPromise = supabase.storage
        .from(bucket)
        .upload(filename, file, {
          cacheControl: '3600',
          upsert: false
        })

      // Add timeout to prevent hanging uploads (5 minutes for large videos)
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Upload timed out after 5 minutes')), 300000)
      })

      const { data, error } = await Promise.race([uploadPromise, timeoutPromise])

      // Clear progress interval
      if (progressInterval) {
        clearInterval(progressInterval)
      }

      if (error) {
        if (onProgress) onProgress(0)
        throw new Error(`Upload failed: ${error.message}`)
      }

      // Update to 90% after upload completes
      if (onProgress) {
        console.log('Progress update: 90')
        onProgress(90)
      }

      // Get public URL
      const publicUrlRes = supabase.storage
        .from(bucket)
        .getPublicUrl(filename)
      const publicUrl = publicUrlRes?.data?.publicUrl

      if (!publicUrl) {
        throw new Error('Failed to generate public URL for uploaded file')
      }

      // Update to 95%
      if (onProgress) {
        console.log('Progress update: 95')
        onProgress(95)
      }

      // Small delay to show 95% before completion
      await new Promise(resolve => setTimeout(resolve, 200))

      // Call progress callback with 100% if provided
      if (onProgress) {
        console.log('Progress update: 100')
        onProgress(100)
      }

      const uploadResult = {
        success: true,
        url: publicUrl,
        path: data.path,
        filename,
        originalName: file.name,
        size: file.size,
        type: file.type,
        bucket,
        uploadedAt: new Date().toISOString()
      }

      return uploadResult
    } catch (error) {
      // Upload error - handled by error response
      console.error('Upload error:', error)
      throw new Error(`Upload failed: ${error.message}`)
    }
  }

  /**
   * Upload avatar image
   * @param {File} file - Avatar image file
   * @param {string} avatarType - Type of avatar ('user' or 'profile')
   * @param {Function} onProgress - Progress callback
   * @returns {Promise<Object>} Upload result
   */
  async uploadAvatar(file, avatarType = 'profile', onProgress = null) {
    // Validate as image
    const validation = this.validateFile(file, 'image')
    if (!validation.isValid) {
      throw new Error(validation.error)
    }

    // Get current user
    const { data: authData, error: authError } = await supabase.auth.getUser()
    const user = authData?.user
    if (authError || !user) {
      throw new Error('User not authenticated')
    }

    // Process image to optimize for avatar use
    const processedFile = await this.processImage(file, {
      maxWidth: 400,
      maxHeight: 400,
      quality: 0.9,
      format: 'jpeg'
    })

    // Generate filename for avatar
    const timestamp = Date.now()
    const filename = `${user.id}/avatar-${timestamp}.jpg`

    // Determine bucket
    const bucket = avatarType === 'user' ? this.buckets.userAvatars : this.buckets.profileAvatars

    try {
      // Delete existing avatar if any
      await this.deleteExistingAvatar(user.id, bucket)

      // Upload new avatar
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(filename, processedFile, {
          cacheControl: '3600',
          upsert: true
        })

      if (error) {
        throw new Error(`Avatar upload failed: ${error.message}`)
      }

      // Get public URL
      const publicUrlRes = supabase.storage
        .from(bucket)
        .getPublicUrl(filename)
      const publicUrl = publicUrlRes?.data?.publicUrl

      if (!publicUrl) {
        throw new Error('Failed to generate public URL for uploaded file')
      }

      if (onProgress) {
        onProgress(100)
      }

      return {
        success: true,
        url: publicUrl,
        path: data.path,
        filename,
        bucket,
        uploadedAt: new Date().toISOString()
      }
    } catch (error) {
      throw new Error(`Avatar upload failed: ${error.message}`)
    }
  }

  /**
   * Delete existing avatar files for a user
   * @param {string} userId - User ID
   * @param {string} bucket - Storage bucket
   */
  async deleteExistingAvatar(userId, bucket) {
    try {
      // List files for the user
      const { data: files } = await supabase.storage
        .from(bucket)
        .list(userId, {
          limit: 100
        })

      if (files && files.length > 0) {
        // Delete avatar files
        const avatarFiles = files
          .filter(file => file.name.startsWith('avatar-'))
          .map(file => `${userId}/${file.name}`)

        if (avatarFiles.length > 0) {
          await supabase.storage
            .from(bucket)
            .remove(avatarFiles)
        }
      }
    } catch (error) {
    }
  }

  /**
   * Upload multiple files
   * @param {FileList|Array} files - Files to upload
   * @param {string} type - File type
   * @param {Function} onProgress - Progress callback
   * @param {string} folder - Optional folder path
   * @returns {Promise<Array>} Upload results
   */
  async uploadMultipleFiles(files, type = 'image', onProgress = null, folder = '') {
    const fileArray = Array.from(files)
    const results = []
    let completed = 0

    for (const file of fileArray) {
      try {
        const result = await this.uploadFile(file, type, (fileProgress) => {
          if (onProgress) {
            const totalProgress = ((completed + (fileProgress / 100)) / fileArray.length) * 100
            onProgress(Math.round(totalProgress))
          }
        }, folder)
        results.push({ ...result, error: null })
        completed++
      } catch (error) {
        results.push({
          success: false,
          error: error.message,
          filename: file.name
        })
        completed++
      }
    }

    return results
  }

  /**
   * Process image for optimization
   * @param {File} file - Image file to process
   * @param {Object} options - Processing options
   * @returns {Promise<File>} Processed file
   */
  async processImage(file, options = {}) {
    const {
      maxWidth = 1920,
      maxHeight = 1080,
      quality = 0.8,
      format = 'jpeg'
    } = options

    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      const img = new Image()

      img.onload = () => {
        // Calculate new dimensions
        let { width, height } = img
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height)
          width *= ratio
          height *= ratio
        }

        // Set canvas dimensions
        canvas.width = width
        canvas.height = height

        // Draw and compress image
        ctx.drawImage(img, 0, 0, width, height)
        
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const processedFile = new File([blob], file.name, {
                type: `image/${format}`,
                lastModified: Date.now()
              })
              resolve(processedFile)
            } else {
              reject(new Error('Failed to process image'))
            }
          },
          `image/${format}`,
          quality
        )
      }

      img.onerror = () => reject(new Error('Failed to load image'))
      img.src = URL.createObjectURL(file)
    })
  }

  /**
   * Get file metadata
   * @param {File} file - File to analyze
   * @returns {Promise<Object>} File metadata
   */
  async getFileMetadata(file) {
    const metadata = {
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: new Date(file.lastModified),
      sizeFormatted: this.formatFileSize(file.size)
    }

    if (file.type.startsWith('image/')) {
      try {
        const dimensions = await this.getImageDimensions(file)
        metadata.width = dimensions.width
        metadata.height = dimensions.height
        metadata.aspectRatio = dimensions.width / dimensions.height
      } catch (error) {
      }
    }

    if (file.type.startsWith('video/')) {
      try {
        const videoData = await this.getVideoMetadata(file)
        metadata.duration = videoData.duration
        metadata.width = videoData.width
        metadata.height = videoData.height
      } catch (error) {
      }
    }

    return metadata
  }

  /**
   * Get image dimensions
   * @param {File} file - Image file
   * @returns {Promise<Object>} Dimensions
   */
  async getImageDimensions(file) {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        resolve({
          width: img.naturalWidth,
          height: img.naturalHeight
        })
      }
      img.onerror = () => reject(new Error('Failed to load image'))
      img.src = URL.createObjectURL(file)
    })
  }

  /**
   * Get video metadata
   * @param {File} file - Video file
   * @returns {Promise<Object>} Video metadata
   */
  async getVideoMetadata(file) {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video')
      video.onloadedmetadata = () => {
        resolve({
          duration: video.duration,
          width: video.videoWidth,
          height: video.videoHeight
        })
      }
      video.onerror = () => reject(new Error('Failed to load video'))
      video.src = URL.createObjectURL(file)
    })
  }

  /**
   * Format file size in human-readable format
   * @param {number} bytes - File size in bytes
   * @returns {string} Formatted size
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 B'
    
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
  }

  /**
   * Delete file from Supabase storage
   * @param {string} path - File path in storage
   * @param {string} bucket - Storage bucket name
   * @returns {Promise<boolean>} Success status
   */
  async deleteFile(path, bucket) {
    try {
      const { error } = await supabase.storage
        .from(bucket)
        .remove([path])

      if (error) {
        return false
      }

      return true
    } catch (error) {
      return false
    }
  }

  /**
   * Delete multiple files from storage
   * @param {Array} filePaths - Array of file paths
   * @param {string} bucket - Storage bucket name
   * @returns {Promise<Object>} Delete results
   */
  async deleteMultipleFiles(filePaths, bucket) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .remove(filePaths)

      return {
        success: !error,
        data,
        error: error?.message || null
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error.message
      }
    }
  }

  /**
   * Get file info from storage
   * @param {string} path - File path
   * @param {string} bucket - Storage bucket
   * @returns {Promise<Object>} File info
   */
  async getFileInfo(path, bucket) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .list(path.split('/').slice(0, -1).join('/'), {
          search: path.split('/').pop()
        })

      if (error) throw error

      const file = data?.[0]
      if (!file) throw new Error('File not found')

      return {
        success: true,
        name: file.name,
        size: file.metadata?.size || 0,
        lastModified: file.updated_at,
        metadata: file.metadata
      }
    } catch (error) {
      return {
        success: false,
        error: error.message
      }
    }
  }

  /**
   * Clean up blob URLs to prevent memory leaks
   * @param {Array|string} urls - URLs to revoke
   */
  cleanup(urls) {
    const urlArray = Array.isArray(urls) ? urls : [urls]
    urlArray.forEach(url => {
      if (url && url.startsWith('blob:')) {
        URL.revokeObjectURL(url)
      }
    })
  }
}

// Create singleton instance
const mediaUploadService = new MediaUploadService()

export default mediaUploadService
