/**
 * Product Service - Updated to use listings table with correct schema
 * Service for fetching products from Supabase listings table
 */

import { SupabaseStorageService } from './supabase-storage-service'
import { supabase } from '@/lib/supabase'

export class ProductService {
  /**
   * Get featured products/listings
   */
  static async getFeaturedProducts(limit = 12) {
    try {
      const { data: products, error } = await supabase
        .from('listings')
        .select(`
          id,
          shop_id,
          title,
          description,
          listing_type,
          price,
          quantity,
          is_featured,
          is_active,
          listing_status,
          category,
          tags,
          is_online,
          created_at,
          updated_at,
          shops (
            id,
            shop_name,
            user_id,
            shop_description,
            shop_categories
          ),
          listing_images (
            id,
            image_url,
            alt_text,
            display_order,
            is_primary
          )
        `)
        .eq('is_active', true)
        .eq('is_featured', true)
        .eq('listing_status', 'active')
        .order('created_at', { ascending: false })
        .limit(limit)

      if (error) throw error

      return {
        success: true,
        data: ProductService.processProductImages(products)
      }
    } catch (error) {
      console.error('Error fetching featured products:', error?.message || error)
      return {
        success: false,
        error: error?.message || String(error),
        data: []
      }
    }
  }

  /**
   * Get latest products/listings
   */
  static async getLatestProducts(limit = 12) {
    try {
      const { data: products, error } = await supabase
        .from('listings')
        .select(`
          id,
          shop_id,
          title,
          description,
          listing_type,
          price,
          quantity,
          is_featured,
          is_active,
          listing_status,
          category,
          tags,
          is_online,
          created_at,
          updated_at,
          shops (
            id,
            shop_name,
            user_id,
            shop_description,
            shop_categories
          ),
          listing_images (
            id,
            image_url,
            alt_text,
            display_order,
            is_primary
          )
        `)
        .eq('is_active', true)
        .eq('listing_status', 'active')
        .order('created_at', { ascending: false })
        .limit(limit)

      if (error) throw error

      return {
        success: true,
        data: ProductService.processProductImages(products)
      }
    } catch (error) {
      console.error('Error fetching latest products:', error)
      return {
        success: false,
        error: error.message,
        data: []
      }
    }
  }

  /**
   * Get products by category
   */
  static async getProductsByCategory(category, limit = 12) {
    try {
      const { data: products, error } = await supabase
        .from('listings')
        .select(`
          id,
          shop_id,
          title,
          description,
          listing_type,
          price,
          quantity,
          is_featured,
          is_active,
          listing_status,
          category,
          tags,
          is_online,
          created_at,
          updated_at,
          shops (
            id,
            shop_name,
            user_id,
            shop_description,
            shop_categories
          ),
          listing_images (
            id,
            image_url,
            alt_text,
            display_order,
            is_primary
          )
        `)
        .eq('is_active', true)
        .eq('listing_status', 'active')
        .eq('category', category)
        .order('created_at', { ascending: false })
        .limit(limit)

      if (error) throw error

      return {
        success: true,
        data: ProductService.processProductImages(products)
      }
    } catch (error) {
      console.error('Error fetching products by category:', error)
      return {
        success: false,
        error: error.message,
        data: []
      }
    }
  }

  /**
   * Search products
   */
  static async searchProducts(query, filters = {}, limit = 20) {
    try {
      let queryBuilder = supabase
        .from('listings')
        .select(`
          id,
          shop_id,
          title,
          description,
          listing_type,
          price,
          quantity,
          is_featured,
          is_active,
          listing_status,
          category,
          tags,
          is_online,
          created_at,
          updated_at,
          shops (
            id,
            shop_name,
            user_id,
            shop_description,
            shop_categories
          ),
          listing_images (
            id,
            image_url,
            alt_text,
            display_order,
            is_primary
          )
        `)
        .eq('is_active', true)
        .eq('listing_status', 'active')

      // Apply search query
      if (query && query.trim()) {
        const searchTerm = `%${query.trim()}%`
        queryBuilder = queryBuilder.or(`title.ilike.${searchTerm},description.ilike.${searchTerm},category.ilike.${searchTerm}`)
      }

      // Apply filters
      if (filters.category) {
        queryBuilder = queryBuilder.eq('category', filters.category)
      }

      if (filters.listing_type) {
        queryBuilder = queryBuilder.eq('listing_type', filters.listing_type)
      }

      if (filters.minPrice) {
        queryBuilder = queryBuilder.gte('price', filters.minPrice)
      }

      if (filters.maxPrice) {
        queryBuilder = queryBuilder.lte('price', filters.maxPrice)
      }

      if (filters.inStock) {
        queryBuilder = queryBuilder.gt('quantity', 0)
      }

      // Apply sorting
      if (filters.sortBy) {
        switch (filters.sortBy) {
          case 'price_low':
            queryBuilder = queryBuilder.order('price', { ascending: true })
            break
          case 'price_high':
            queryBuilder = queryBuilder.order('price', { ascending: false })
            break
          case 'newest':
          default:
            queryBuilder = queryBuilder.order('created_at', { ascending: false })
            break
        }
      } else {
        queryBuilder = queryBuilder.order('created_at', { ascending: false })
      }

      const { data: products, error } = await queryBuilder.limit(limit)

      if (error) throw error

      return {
        success: true,
        data: ProductService.processProductImages(products)
      }
    } catch (error) {
      console.error('Error searching products:', error)
      return {
        success: false,
        error: error.message,
        data: []
      }
    }
  }

  /**
   * Get trending products (most recent featured items as fallback)
   */
  static async getTrendingProducts(limit = 12) {
    try {
      const { data: products, error } = await supabase
        .from('listings')
        .select(`
          id,
          shop_id,
          title,
          description,
          listing_type,
          price,
          quantity,
          is_featured,
          is_active,
          listing_status,
          category,
          tags,
          is_online,
          created_at,
          updated_at,
          shops (
            id,
            shop_name,
            user_id,
            shop_description,
            shop_categories
          ),
          listing_images (
            id,
            image_url,
            alt_text,
            display_order,
            is_primary
          )
        `)
        .eq('is_active', true)
        .eq('listing_status', 'active')
        .order('created_at', { ascending: false })
        .limit(limit)

      if (error) throw error

      return {
        success: true,
        data: ProductService.processProductImages(products)
      }
    } catch (error) {
      console.error('Error fetching trending products:', error)
      return {
        success: false,
        error: error.message,
        data: []
      }
    }
  }

  /**
   * Get all products/listings with category names
   */
  static async getAllProducts(limit = 50) {
    try {
      // Fetch products and categories separately
      const [productsResult, categoriesResult] = await Promise.all([
        supabase
          .from('listings')
          .select(`
            id,
            shop_id,
            title,
            description,
            listing_type,
            price,
            quantity,
            is_featured,
            is_active,
            listing_status,
            category,
            tags,
            is_online,
            created_at,
            updated_at,
            shops (
              id,
              shop_name,
              user_id,
              shop_description,
              shop_categories
            ),
            listing_images (
              id,
              image_url,
              alt_text,
              display_order,
              is_primary
            )
          `)
          .eq('is_active', true)
          .eq('listing_status', 'active')
          .order('created_at', { ascending: false })
          .limit(limit),
        supabase
          .from('categories')
          .select('category_id, category')
          .eq('status', 'A')
      ])

      if (productsResult.error) throw productsResult.error
      if (categoriesResult.error) throw categoriesResult.error

      // Create category map
      const categoryMap = {}
      categoriesResult.data?.forEach(cat => {
        categoryMap[cat.category_id] = cat.category
      })

      // Map category names to products
      const productsWithCategories = productsResult.data?.map(product => ({
        ...product,
        category_name: categoryMap[product.category] || product.category,
        category_title: categoryMap[product.category] || product.category
      }))

      return {
        success: true,
        data: ProductService.processProductImages(productsWithCategories)
      }
    } catch (error) {
      console.error('Error fetching all products:', error)
      return {
        success: false,
        error: error.message,
        data: []
      }
    }
  }

  /**
   * Process product images to use Supabase storage URLs
   */
  static processProductImages(products) {
    return products?.map(product => {
      // Get primary image from listing_images or use placeholder
      const primaryImage = product.listing_images?.find(img => img.is_primary) || product.listing_images?.[0]
      const imageUrl = primaryImage?.image_url
        ? SupabaseStorageService.getProductImageUrl(primaryImage.image_url)
        : SupabaseStorageService.getProductImageUrl(null)

      // Process all images
      const allImages = product.listing_images?.map(img => ({
        id: img.id,
        url: SupabaseStorageService.getProductImageUrl(img.image_url),
        alt: img.alt_text || product.title,
        order: img.display_order,
        isPrimary: img.is_primary
      })) || []

      return {
        ...product,
        image_url: imageUrl,
        image_path: primaryImage?.image_url || null,
        // Map fields to match expected format for components
        status: product.is_active ? 'active' : 'inactive',
        featured: product.is_featured,
        stock_quantity: product.quantity,
        user_id: product.shops?.user_id,
        vendor_id: product.shops?.user_id,
        shop_name: product.shops?.shop_name,
        shop_description: product.shops?.shop_description,
        shop_category: product.shops?.shop_categories,
        category_name: product.category_name || product.category,
        category_title: product.category_title || product.category,
        subcategory: null, // Not in schema
        sale_price: null, // Not in schema
        rating: 0, // Would need separate ratings table
        review_count: 0, // Would need separate reviews table
        average_rating: 0,
        images: allImages
      }
    }) || []
  }

  /**
   * Get product by ID
   */
  static async getProductById(productId) {
    try {
      const { data: product, error } = await supabase
        .from('listings')
        .select(`
          id,
          shop_id,
          title,
          description,
          listing_type,
          price,
          quantity,
          is_featured,
          is_active,
          listing_status,
          category,
          tags,
          is_online,
          created_at,
          updated_at,
          shops (
            id,
            shop_name,
            user_id,
            shop_description,
            shop_categories
          ),
          listing_images (
            id,
            image_url,
            alt_text,
            display_order,
            is_primary
          )
        `)
        .eq('id', productId)
        .single()

      if (error) throw error

      return {
        success: true,
        data: ProductService.processProductImages([product])[0]
      }
    } catch (error) {
      console.error('Error fetching product:', error)
      return {
        success: false,
        error: error.message,
        data: null
      }
    }
  }

  /**
   * Get product images from listing_images table
   */
  static async getProductImages(listingId) {
    try {
      const { data: images, error } = await supabase
        .from('listing_images')
        .select(`
          id,
          listing_id,
          image_url,
          alt_text,
          display_order,
          is_primary
        `)
        .eq('listing_id', listingId)
        .order('display_order', { ascending: true })

      if (error) throw error

      return {
        success: true,
        data: images || []
      }
    } catch (error) {
      console.error('Error fetching product images:', error)
      return {
        success: false,
        error: error.message,
        data: []
      }
    }
  }
}

export default ProductService
