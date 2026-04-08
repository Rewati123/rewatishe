import { supabase } from '@/lib/supabase'

/**
 * Supabase Storage Service
 * Service for handling image uploads and retrieval from Supabase storage buckets
 */

export class SupabaseStorageService {
  // Storage bucket names
  static BUCKETS = {
    AVATARS: 'user-avatars',
    PRODUCTS: 'listing-images',
    POSTS: 'post-media',
    GENERAL: 'post-media'
  }

  /**
   * Get public URL for a file in storage
   */
  static getPublicUrl(bucket, filePath) {
    if (!filePath) return '/placeholder.svg'
    
    try {
      const { data } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath)
      
      return data?.publicUrl || '/placeholder.svg'
    } catch (error) {
      console.error('Error getting public URL:', error)
      return '/placeholder.svg'
    }
  }

  /**
   * Get avatar URL with fallback
   */
  static getAvatarUrl(avatarPath) {
    return this.getPublicUrl(this.BUCKETS.AVATARS, avatarPath)
  }

  /**
   * Get product image URL with fallback
   */
  static getProductImageUrl(imagePath) {
    return this.getPublicUrl(this.BUCKETS.PRODUCTS, imagePath)
  }

  /**
   * Get post image URL with fallback
   */
  static getPostImageUrl(imagePath) {
    return this.getPublicUrl(this.BUCKETS.POSTS, imagePath)
  }

  /**
   * Upload file to storage bucket
   */
  static async uploadFile(bucket, filePath, file, options = {}) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: options.upsert || false,
          ...options
        })

      if (error) throw error

      return {
        success: true,
        data: {
          path: data.path,
          fullPath: data.fullPath,
          publicUrl: this.getPublicUrl(bucket, data.path)
        }
      }
    } catch (error) {
      console.error('Error uploading file:', error)
      return {
        success: false,
        error: error.message
      }
    }
  }

  /**
   * Upload avatar image
   */
  static async uploadAvatar(userId, file) {
    const fileExt = file.name.split('.').pop()
    const fileName = `${userId}.${fileExt}`
    const filePath = `${userId}/${fileName}`

    return this.uploadFile(this.BUCKETS.AVATARS, filePath, file, { upsert: true })
  }

  /**
   * Upload product image
   */
  static async uploadProductImage(productId, file, imageIndex = 0) {
    const fileExt = file.name.split('.').pop()
    const fileName = `${productId}_${imageIndex}.${fileExt}`
    const filePath = `${productId}/${fileName}`

    return this.uploadFile(this.BUCKETS.PRODUCTS, filePath, file, { upsert: true })
  }

  /**
   * Delete file from storage
   */
  static async deleteFile(bucket, filePath) {
    try {
      const { error } = await supabase.storage
        .from(bucket)
        .remove([filePath])

      if (error) throw error

      return { success: true }
    } catch (error) {
      console.error('Error deleting file:', error)
      return {
        success: false,
        error: error.message
      }
    }
  }

  /**
   * List files in a bucket folder
   */
  static async listFiles(bucket, folder = '', options = {}) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .list(folder, {
          limit: options.limit || 100,
          offset: options.offset || 0,
          sortBy: options.sortBy || { column: 'name', order: 'asc' }
        })

      if (error) throw error

      return {
        success: true,
        data: data || []
      }
    } catch (error) {
      console.error('Error listing files:', error)
      return {
        success: false,
        error: error.message,
        data: []
      }
    }
  }

  /**
   * Get file info
   */
  static async getFileInfo(bucket, filePath) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .list('', {
          search: filePath
        })

      if (error) throw error

      const file = data?.find(f => f.name === filePath.split('/').pop())
      
      return {
        success: true,
        data: file || null
      }
    } catch (error) {
      console.error('Error getting file info:', error)
      return {
        success: false,
        error: error.message,
        data: null
      }
    }
  }

  /**
   * Generate signed URL for private files
   */
  static async createSignedUrl(bucket, filePath, expiresIn = 3600) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .createSignedUrl(filePath, expiresIn)

      if (error) throw error

      return {
        success: true,
        data: {
          signedUrl: data.signedUrl,
          expiresAt: new Date(Date.now() + expiresIn * 1000)
        }
      }
    } catch (error) {
      console.error('Error creating signed URL:', error)
      return {
        success: false,
        error: error.message
      }
    }
  }

  /**
   * Check if file exists in storage
   */
  static async fileExists(bucket, filePath) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .list(filePath.split('/').slice(0, -1).join('/'))

      if (error) return false

      const fileName = filePath.split('/').pop()
      return data?.some(file => file.name === fileName) || false
    } catch (error) {
      console.error('Error checking file existence:', error)
      return false
    }
  }

  /**
   * Get optimized image URL with transformations
   */
  static getOptimizedImageUrl(bucket, filePath, options = {}) {
    const baseUrl = this.getPublicUrl(bucket, filePath)
    
    if (!options.width && !options.height && !options.quality) {
      return baseUrl
    }

    // Add transformation parameters if Supabase supports them
    const params = new URLSearchParams()
    if (options.width) params.append('width', options.width)
    if (options.height) params.append('height', options.height)
    if (options.quality) params.append('quality', options.quality)
    
    return `${baseUrl}?${params.toString()}`
  }
}

export default SupabaseStorageService
