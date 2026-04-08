/**
 * Shop Sections Service
 * Service for managing business shop sections and organization
 */

import { supabase } from '@/lib/supabase'

export const shopSectionsService = {
  /**
   * Create a new shop section
   * @param {string} businessId - Business ID
   * @param {Object} sectionData - Section information
   * @returns {Object} Result with success/error status
   */
  async createSection(businessId, sectionData) {
    // console.log('🏪 ShopSectionsService.createSection - Creating section for business:', businessId)

    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        return { 
          success: false, 
          error: 'User not authenticated',
          error_code: 'NOT_AUTHENTICATED'
        }
      }

      // Verify user owns the business
      const { data: business, error: businessError } = await supabase
        .from('shops')
        .select('id, user_id, business_name')
        .eq('id', businessId)
        .eq('user_id', user.id)
        .single()

      if (businessError || !business) {
        return {
          success: false,
          error: 'Business not found or access denied',
          error_code: 'BUSINESS_ACCESS_DENIED'
        }
      }

      const {
        section_name,
        description = null,
        display_order = 0,
        is_active = true,
        section_metadata = {}
      } = sectionData

      if (!section_name || section_name.trim().length < 2) {
        return {
          success: false,
          error: 'Section name is required and must be at least 2 characters',
          error_code: 'INVALID_SECTION_NAME'
        }
      }

      // Generate slug from section name
      const slug = section_name.toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, '-')
        .substring(0, 50)      
        const sectionPayload = {
        shop_id: businessId, // Corrected field name to match database schema
        section_name: section_name.trim(),
        description: description?.trim() || null,
        display_order: parseInt(display_order),
        is_active,
        slug,
        section_metadata
      }

      //console.log('🏪 ShopSectionsService.createSection - Inserting section:', sectionPayload)

      const { data: section, error: insertError } = await supabase
        .from('shop_sections')
        .insert(sectionPayload)
        .select()
        .single()

      if (insertError) {
        //console.error('🏪 ShopSectionsService.createSection - Insert error:', insertError)
        return {
          success: false,
          error: insertError.message,
          error_code: 'DATABASE_ERROR'
        }
      }

      //console.log('🏪 ShopSectionsService.createSection - Section created successfully:', section.id)

      return {
        success: true,
        section: section,
        message: 'Shop section created successfully'
      }

    } catch (error) {
      console.error('🏪 ShopSectionsService.createSection - Unexpected error:', error)
      return {
        success: false,
        error: error.message,
        error_code: 'UNEXPECTED_ERROR'
      }
    }
  },

  /**
   * Get sections for a business
   * @param {string} businessId - Business ID
   * @param {boolean} activeOnly - Only return active sections
   * @returns {Object} Result with sections array
   */
  async getBusinessSections(businessId, activeOnly = true) {
    // console.log('📋 ShopSectionsService.getBusinessSections - Fetching sections for business:', businessId)

    try {
      let query = supabase
        .from('shop_sections')
        .select(`
          *,
          listing_count:listing_sections(count)
        `)
        .eq('business_id', businessId)
        .order('display_order', { ascending: true })
        .order('section_name', { ascending: true })

      if (activeOnly) {
        query = query.eq('is_active', true)
      }

      const { data: sections, error: queryError } = await query

      if (queryError) {
        console.error('📋 ShopSectionsService.getBusinessSections - Query error:', queryError)
        return {
          success: false,
          error: queryError.message,
          error_code: 'DATABASE_ERROR'
        }
      }

      // console.log(`📋 ShopSectionsService.getBusinessSections - Found ${sections.length} sections`)

      return {
        success: true,
        sections: sections || []
      }

    } catch (error) {
      console.error('📋 ShopSectionsService.getBusinessSections - Unexpected error:', error)
      return {
        success: false,
        error: error.message,
        error_code: 'UNEXPECTED_ERROR'
      }
    }
  },

  /**
   * Update shop section
   * @param {string} sectionId - Section ID
   * @param {Object} updateData - Fields to update
   * @returns {Object} Result with updated section
   */
  async updateSection(sectionId, updateData) {
    // console.log('✏️ ShopSectionsService.updateSection - Updating section:', sectionId)

    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        return { 
          success: false, 
          error: 'User not authenticated',
          error_code: 'NOT_AUTHENTICATED'
        }
      }

      // Verify user owns the section through business
      const { data: section, error: sectionError } = await supabase
        .from('shop_sections')
        .select(`
          id,
          business_id,
          shops!inner(user_id)
        `)
        .eq('id', sectionId)
        .eq('shops.user_id', user.id)
        .single()

      if (sectionError || !section) {
        return {
          success: false,
          error: 'Section not found or access denied',
          error_code: 'SECTION_ACCESS_DENIED'
        }
      }

      // Clean update data and regenerate slug if section_name is being updated
      const cleanUpdateData = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      )

      if (cleanUpdateData.section_name) {
        cleanUpdateData.slug = cleanUpdateData.section_name.toLowerCase()
          .trim()
          .replace(/[^a-z0-9\s]/g, '')
          .replace(/\s+/g, '-')
          .substring(0, 50)
      }

      // console.log('✏️ ShopSectionsService.updateSection - Update payload:', cleanUpdateData)

      const { data: updatedSection, error: updateError } = await supabase
        .from('shop_sections')
        .update(cleanUpdateData)
        .eq('id', sectionId)
        .select()
        .single()

      if (updateError) {
        console.error('✏️ ShopSectionsService.updateSection - Update error:', updateError)
        return {
          success: false,
          error: updateError.message,
          error_code: 'DATABASE_ERROR'
        }
      }

      // console.log('✏️ ShopSectionsService.updateSection - Section updated successfully')

      return {
        success: true,
        section: updatedSection,
        message: 'Shop section updated successfully'
      }

    } catch (error) {
      console.error('✏️ ShopSectionsService.updateSection - Unexpected error:', error)
      return {
        success: false,
        error: error.message,
        error_code: 'UNEXPECTED_ERROR'
      }
    }
  },

  /**
   * Delete shop section
   * @param {string} sectionId - Section ID
   * @returns {Object} Result with success/error status
   */
  async deleteSection(sectionId) {
    // console.log('🗑️ ShopSectionsService.deleteSection - Deleting section:', sectionId)

    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        return { 
          success: false, 
          error: 'User not authenticated',
          error_code: 'NOT_AUTHENTICATED'
        }
      }

      // Verify user owns the section and check for linked listings
      const { data: section, error: sectionError } = await supabase
        .from('shop_sections')
        .select(`
          id,
          section_name,
          business_id,
          shops!inner(user_id),
          listing_sections(listing_id)
        `)
        .eq('id', sectionId)
        .eq('shops.user_id', user.id)
        .single()

      if (sectionError || !section) {
        return {
          success: false,
          error: 'Section not found or access denied',
          error_code: 'SECTION_ACCESS_DENIED'
        }
      }

      // Check if section has listings
      if (section.listing_sections && section.listing_sections.length > 0) {
        return {
          success: false,
          error: `Cannot delete section "${section.section_name}" as it contains ${section.listing_sections.length} listing(s). Please move or remove the listings first.`,
          error_code: 'SECTION_HAS_LISTINGS'
        }
      }

      const { error: deleteError } = await supabase
        .from('shop_sections')
        .delete()
        .eq('id', sectionId)

      if (deleteError) {
        console.error('🗑️ ShopSectionsService.deleteSection - Delete error:', deleteError)
        return {
          success: false,
          error: deleteError.message,
          error_code: 'DATABASE_ERROR'
        }
      }

      // console.log('🗑️ ShopSectionsService.deleteSection - Section deleted successfully')

      return {
        success: true,
        message: `Shop section "${section.section_name}" deleted successfully`
      }

    } catch (error) {
      console.error('🗑️ ShopSectionsService.deleteSection - Unexpected error:', error)
      return {
        success: false,
        error: error.message,
        error_code: 'UNEXPECTED_ERROR'
      }
    }
  },

  /**
   * Reorder shop sections
   * @param {string} businessId - Business ID
   * @param {Array} sectionOrder - Array of section IDs in desired order
   * @returns {Object} Result with success/error status
   */
  async reorderSections(businessId, sectionOrder) {
    // console.log('🔄 ShopSectionsService.reorderSections - Reordering sections for business:', businessId)

    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        return { 
          success: false, 
          error: 'User not authenticated',
          error_code: 'NOT_AUTHENTICATED'
        }
      }

      // Verify user owns the business
      const { data: business, error: businessError } = await supabase
        .from('shops')
        .select('id, user_id')
        .eq('id', businessId)
        .eq('user_id', user.id)
        .single()

      if (businessError || !business) {
        return {
          success: false,
          error: 'Business not found or access denied',
          error_code: 'BUSINESS_ACCESS_DENIED'
        }
      }

      // Update display order for each section
      const updatePromises = sectionOrder.map((sectionId, index) => 
        supabase
          .from('shop_sections')
          .update({ display_order: index })
          .eq('id', sectionId)
          .eq('business_id', businessId)
      )

      const results = await Promise.all(updatePromises)
      
      const hasErrors = results.some(result => result.error)
      if (hasErrors) {
        console.error('🔄 ShopSectionsService.reorderSections - Some updates failed')
        return {
          success: false,
          error: 'Failed to reorder some sections',
          error_code: 'REORDER_PARTIAL_FAILURE'
        }
      }

      // console.log('🔄 ShopSectionsService.reorderSections - Sections reordered successfully')

      return {
        success: true,
        message: 'Shop sections reordered successfully'
      }

    } catch (error) {
      console.error('🔄 ShopSectionsService.reorderSections - Unexpected error:', error)
      return {
        success: false,
        error: error.message,
        error_code: 'UNEXPECTED_ERROR'
      }
    }
  },

  /**
   * Add listings to section
   * @param {string} sectionId - Section ID
   * @param {Array} listingIds - Array of listing IDs to add
   * @returns {Object} Result with success/error status
   */
  async addListingsToSection(sectionId, listingIds) {
    // console.log('➕ ShopSectionsService.addListingsToSection - Adding listings to section:', sectionId)

    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        return { 
          success: false, 
          error: 'User not authenticated',
          error_code: 'NOT_AUTHENTICATED'
        }
      }

      // Verify user owns the section
      const { data: section, error: sectionError } = await supabase
        .from('shop_sections')
        .select(`
          id,
          business_id,
          shops!inner(user_id)
        `)
        .eq('id', sectionId)
        .eq('shops.user_id', user.id)
        .single()

      if (sectionError || !section) {
        return {
          success: false,
          error: 'Section not found or access denied',
          error_code: 'SECTION_ACCESS_DENIED'
        }
      }

      // Verify all listings belong to the same business
      const { data: listings, error: listingsError } = await supabase
        .from('listings')
        .select('id, business_id')
        .in('id', listingIds)
        .eq('business_id', section.business_id)

      if (listingsError) {
        return {
          success: false,
          error: 'Error verifying listings',
          error_code: 'DATABASE_ERROR'
        }
      }

      if (listings.length !== listingIds.length) {
        return {
          success: false,
          error: 'Some listings not found or do not belong to this business',
          error_code: 'INVALID_LISTINGS'
        }
      }

      // Prepare section-listing mappings
      const sectionListings = listingIds.map(listingId => ({
        section_id: sectionId,
        listing_id: listingId
      }))

      // Insert mappings (use upsert to handle duplicates)
      const { error: insertError } = await supabase
        .from('listing_sections')
        .upsert(sectionListings, { onConflict: 'section_id,listing_id' })

      if (insertError) {
        console.error('➕ ShopSectionsService.addListingsToSection - Insert error:', insertError)
        return {
          success: false,
          error: insertError.message,
          error_code: 'DATABASE_ERROR'
        }
      }

      // console.log('➕ ShopSectionsService.addListingsToSection - Listings added to section successfully')

      return {
        success: true,
        message: `${listingIds.length} listing(s) added to section successfully`
      }

    } catch (error) {
      console.error('➕ ShopSectionsService.addListingsToSection - Unexpected error:', error)
      return {
        success: false,
        error: error.message,
        error_code: 'UNEXPECTED_ERROR'
      }
    }
  },

  /**
   * Remove listings from section
   * @param {string} sectionId - Section ID
   * @param {Array} listingIds - Array of listing IDs to remove
   * @returns {Object} Result with success/error status
   */
  async removeListingsFromSection(sectionId, listingIds) {
    // console.log('➖ ShopSectionsService.removeListingsFromSection - Removing listings from section:', sectionId)

    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        return { 
          success: false, 
          error: 'User not authenticated',
          error_code: 'NOT_AUTHENTICATED'
        }
      }

      // Verify user owns the section
      const { data: section, error: sectionError } = await supabase
        .from('shop_sections')
        .select(`
          id,
          business_id,
          shops!inner(user_id)
        `)
        .eq('id', sectionId)
        .eq('shops.user_id', user.id)
        .single()

      if (sectionError || !section) {
        return {
          success: false,
          error: 'Section not found or access denied',
          error_code: 'SECTION_ACCESS_DENIED'
        }
      }

      const { error: deleteError } = await supabase
        .from('listing_sections')
        .delete()
        .eq('section_id', sectionId)
        .in('listing_id', listingIds)

      if (deleteError) {
        console.error('➖ ShopSectionsService.removeListingsFromSection - Delete error:', deleteError)
        return {
          success: false,
          error: deleteError.message,
          error_code: 'DATABASE_ERROR'
        }
      }

      // console.log('➖ ShopSectionsService.removeListingsFromSection - Listings removed from section successfully')

      return {
        success: true,
        message: `${listingIds.length} listing(s) removed from section successfully`
      }

    } catch (error) {
      console.error('➖ ShopSectionsService.removeListingsFromSection - Unexpected error:', error)
      return {
        success: false,
        error: error.message,
        error_code: 'UNEXPECTED_ERROR'
      }
    }
  }
}
