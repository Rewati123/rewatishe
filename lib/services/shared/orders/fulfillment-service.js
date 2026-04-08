/**
 * Fulfillment Service
 * Advanced fulfillment and logistics management
 */

import { supabase } from '@/lib/supabase.js'
import { validateFulfillmentData } from '@/lib/utils/orders/validators.js'
import { FULFILLMENT_STATUS, FULFILLMENT_EVENT_TYPE, MESSAGES } from '@/lib/utils/orders/constants.js'

export const fulfillmentService = {
  /**
   * Create fulfillment record
   * @param {Object} fulfillmentData - Fulfillment creation data
   * @returns {Object} Result with success/error status
   */
  async createFulfillment(fulfillmentData) {
    console.log('📦 FulfillmentService.createFulfillment - Creating fulfillment:', fulfillmentData)

    try {
      // Validate fulfillment data
      const validation = validateFulfillmentData(fulfillmentData)
      if (!validation.isValid) {
        return {
          success: false,
          data: null,
          error: validation.errors.join(', ')
        }
      }

      const { data, error } = await supabase
        .from('order_fulfillments')
        .insert({
          order_item_id: fulfillmentData.order_item_id,
          fulfilled_by: fulfillmentData.fulfilled_by,
          fulfillment_status: FULFILLMENT_STATUS.PENDING,
          quantity_to_fulfill: fulfillmentData.quantity_to_fulfill,
          priority_level: fulfillmentData.priority_level || 'normal',
          fulfillment_center_id: fulfillmentData.fulfillment_center_id,
          third_party_logistics_provider: fulfillmentData.third_party_logistics_provider,
          carrier_code: fulfillmentData.carrier_code,
          service_code: fulfillmentData.service_code,
          estimated_ship_date: fulfillmentData.estimated_ship_date,
          estimated_delivery_date: fulfillmentData.estimated_delivery_date,
          delivery_instructions: fulfillmentData.delivery_instructions,
          internal_notes: fulfillmentData.internal_notes
        })
        .select()

      if (error) {
        console.error('❌ FulfillmentService.createFulfillment - Database error:', error)
        return {
          success: false,
          data: null,
          error: error.message || 'Failed to create fulfillment record'
        }
      }

      // Create initial fulfillment event
      await this.createFulfillmentEvent(data[0].id, {
        event_type: FULFILLMENT_EVENT_TYPE.STATUS_CHANGE,
        previous_status: null,
        new_status: FULFILLMENT_STATUS.PENDING,
        event_description: 'Fulfillment created',
        triggered_by: fulfillmentData.fulfilled_by,
        source_system: 'internal'
      })

      console.log('✅ FulfillmentService.createFulfillment - Fulfillment created successfully')
      return {
        success: true,
        data: data[0],
        error: null
      }

    } catch (error) {
      console.error('❌ FulfillmentService.createFulfillment - Unexpected error:', error)
      return {
        success: false,
        data: null,
        error: 'An unexpected error occurred while creating fulfillment record'
      }
    }
  },

  /**
   * Update fulfillment status
   * @param {string} fulfillmentId - Fulfillment ID
   * @param {string} status - New fulfillment status
   * @param {Object} metadata - Additional metadata
   * @returns {Object} Result with success/error status
   */
  async updateFulfillmentStatus(fulfillmentId, status, metadata = {}) {
    console.log('🔄 FulfillmentService.updateFulfillmentStatus - Updating status:', { fulfillmentId, status })

    try {
      if (!fulfillmentId || !status) {
        return {
          success: false,
          data: null,
          error: 'Fulfillment ID and status are required'
        }
      }

      if (!Object.values(FULFILLMENT_STATUS).includes(status)) {
        return {
          success: false,
          data: null,
          error: 'Invalid fulfillment status'
        }
      }

      // Get current fulfillment to track status change
      const { data: currentFulfillment } = await supabase
        .from('order_fulfillments')
        .select('fulfillment_status')
        .eq('id', fulfillmentId)
        .single()

      const updateData = {
        fulfillment_status: status,
        updated_at: new Date().toISOString()
      }

      // Add status-specific fields
      switch (status) {
        case FULFILLMENT_STATUS.PICKING:
          updateData.picking_started_at = new Date().toISOString()
          break
        case FULFILLMENT_STATUS.PICKED:
          updateData.picked_at = new Date().toISOString()
          updateData.quantity_fulfilled = metadata.quantity_fulfilled
          break
        case FULFILLMENT_STATUS.PACKING:
          updateData.packing_started_at = new Date().toISOString()
          break
        case FULFILLMENT_STATUS.PACKED:
          updateData.packed_at = new Date().toISOString()
          updateData.package_weight = metadata.package_weight
          updateData.package_dimensions = metadata.package_dimensions
          break
        case FULFILLMENT_STATUS.READY_TO_SHIP:
          updateData.ready_to_ship_at = new Date().toISOString()
          updateData.shipping_label_url = metadata.shipping_label_url
          break
        case FULFILLMENT_STATUS.SHIPPED:
          updateData.shipped_at = new Date().toISOString()
          updateData.tracking_number = metadata.tracking_number
          updateData.tracking_url = metadata.tracking_url
          updateData.quantity_shipped = metadata.quantity_shipped
          updateData.shipping_cost = metadata.shipping_cost
          updateData.insurance_cost = metadata.insurance_cost
          break
        case FULFILLMENT_STATUS.DELIVERED:
          updateData.delivered_at = new Date().toISOString()
          updateData.quantity_delivered = metadata.quantity_delivered
          break
        case FULFILLMENT_STATUS.EXCEPTION:
          updateData.exception_reason = metadata.exception_reason
          updateData.next_retry_at = metadata.next_retry_at
          break
        case FULFILLMENT_STATUS.CANCELLED:
          updateData.cancelled_at = new Date().toISOString()
          updateData.cancellation_reason = metadata.cancellation_reason
          break
      }

      const { data, error } = await supabase
        .from('order_fulfillments')
        .update(updateData)
        .eq('id', fulfillmentId)
        .select()

      if (error) {
        console.error('❌ FulfillmentService.updateFulfillmentStatus - Database error:', error)
        return {
          success: false,
          data: null,
          error: error.message || 'Failed to update fulfillment status'
        }
      }

      // Create status change event
      await this.createFulfillmentEvent(fulfillmentId, {
        event_type: FULFILLMENT_EVENT_TYPE.STATUS_CHANGE,
        previous_status: currentFulfillment?.fulfillment_status,
        new_status: status,
        event_description: `Status updated to ${status}`,
        triggered_by: metadata.updated_by,
        source_system: metadata.source_system || 'internal',
        event_data: metadata
      })

      console.log('✅ FulfillmentService.updateFulfillmentStatus - Status updated successfully')
      return {
        success: true,
        data: data[0],
        error: null
      }

    } catch (error) {
      console.error('❌ FulfillmentService.updateFulfillmentStatus - Unexpected error:', error)
      return {
        success: false,
        data: null,
        error: 'An unexpected error occurred while updating fulfillment status'
      }
    }
  },

  /**
   * Create fulfillment event
   * @param {string} fulfillmentId - Fulfillment ID
   * @param {Object} eventData - Event data
   * @returns {Object} Result with success/error status
   */
  async createFulfillmentEvent(fulfillmentId, eventData) {
    console.log('📝 FulfillmentService.createFulfillmentEvent - Creating event:', { fulfillmentId, eventData })

    try {
      const { data, error } = await supabase
        .from('fulfillment_events')
        .insert({
          fulfillment_id: fulfillmentId,
          event_type: eventData.event_type,
          event_timestamp: eventData.event_timestamp || new Date().toISOString(),
          event_description: eventData.event_description,
          event_code: eventData.event_code,
          event_location: eventData.event_location,
          previous_status: eventData.previous_status,
          new_status: eventData.new_status,
          source_system: eventData.source_system || 'internal',
          triggered_by: eventData.triggered_by,
          event_data: eventData.event_data || {}
        })
        .select()

      if (error) {
        console.error('❌ FulfillmentService.createFulfillmentEvent - Database error:', error)
        return {
          success: false,
          data: null,
          error: error.message || 'Failed to create fulfillment event'
        }
      }

      return {
        success: true,
        data: data[0],
        error: null
      }

    } catch (error) {
      console.error('❌ FulfillmentService.createFulfillmentEvent - Unexpected error:', error)
      return {
        success: false,
        data: null,
        error: 'An unexpected error occurred while creating fulfillment event'
      }
    }
  },

  /**
   * Get fulfillment details
   * @param {string} fulfillmentId - Fulfillment ID
   * @returns {Object} Result with fulfillment data
   */
  async getFulfillmentDetails(fulfillmentId) {
    console.log('🔍 FulfillmentService.getFulfillmentDetails - Fetching fulfillment:', fulfillmentId)

    try {
      if (!fulfillmentId) {
        return {
          success: false,
          data: null,
          error: 'Fulfillment ID is required'
        }
      }

      const { data, error } = await supabase
        .from('order_fulfillments')
        .select(`
          *,
          order_items (
            id,
            product_title,
            quantity,
            order_id,
            orders (
              order_number,
              user_id
            )
          ),
          fulfillment_events (
            id,
            event_type,
            event_timestamp,
            event_description,
            event_code,
            event_location,
            previous_status,
            new_status,
            source_system
          )
        `)
        .eq('id', fulfillmentId)
        .single()

      if (error) {
        console.error('❌ FulfillmentService.getFulfillmentDetails - Database error:', error)
        return {
          success: false,
          data: null,
          error: error.message || 'Failed to fetch fulfillment details'
        }
      }

      console.log('✅ FulfillmentService.getFulfillmentDetails - Fulfillment fetched successfully')
      return {
        success: true,
        data: data,
        error: null
      }

    } catch (error) {
      console.error('❌ FulfillmentService.getFulfillmentDetails - Unexpected error:', error)
      return {
        success: false,
        data: null,
        error: 'An unexpected error occurred while fetching fulfillment details'
      }
    }
  },

  /**
   * Get vendor fulfillments
   * @param {string} vendorId - Vendor shop ID
   * @param {Object} options - Query options
   * @returns {Object} Result with fulfillments data
   */
  async getVendorFulfillments(vendorId, options = {}) {
    console.log('🏪 FulfillmentService.getVendorFulfillments - Fetching vendor fulfillments:', vendorId)

    try {
      if (!vendorId) {
        return {
          success: false,
          data: null,
          error: 'Vendor ID is required'
        }
      }

      const {
        page = 1,
        limit = 20,
        status = null,
        sort_by = 'created_at',
        sort_order = 'desc'
      } = options

      const offset = (page - 1) * limit

      let query = supabase
        .from('order_fulfillments')
        .select(`
          *,
          order_items!inner (
            id,
            product_title,
            vendor_id,
            orders (
              order_number,
              user_id,
              profiles (
                full_name,
                email
              )
            )
          )
        `)
        .eq('order_items.vendor_id', vendorId)
        .order(sort_by, { ascending: sort_order === 'asc' })
        .range(offset, offset + limit - 1)

      // Apply status filter if provided
      if (status) {
        query = query.eq('fulfillment_status', status)
      }

      const { data, error, count } = await query

      if (error) {
        console.error('❌ FulfillmentService.getVendorFulfillments - Database error:', error)
        return {
          success: false,
          data: null,
          error: error.message || 'Failed to fetch vendor fulfillments'
        }
      }

      console.log('✅ FulfillmentService.getVendorFulfillments - Fulfillments fetched successfully')
      return {
        success: true,
        data: {
          fulfillments: data || [],
          pagination: {
            page: page,
            limit: limit,
            total: count,
            total_pages: count ? Math.ceil(count / limit) : 0
          }
        },
        error: null
      }

    } catch (error) {
      console.error('❌ FulfillmentService.getVendorFulfillments - Unexpected error:', error)
      return {
        success: false,
        data: null,
        error: 'An unexpected error occurred while fetching vendor fulfillments'
      }
    }
  },

  /**
   * Get carrier services
   * @param {Object} filters - Filter options
   * @returns {Object} Result with carrier services data
   */
  async getCarrierServices(filters = {}) {
    console.log('🚚 FulfillmentService.getCarrierServices - Fetching carrier services')

    try {
      const { is_active = true, is_international = null } = filters

      let query = supabase
        .from('carrier_services')
        .select('*')
        .eq('is_active', is_active)
        .order('carrier_code', { ascending: true })

      if (is_international !== null) {
        query = query.eq('is_international', is_international)
      }

      const { data, error } = await query

      if (error) {
        console.error('❌ FulfillmentService.getCarrierServices - Database error:', error)
        return {
          success: false,
          data: null,
          error: error.message || 'Failed to fetch carrier services'
        }
      }

      console.log('✅ FulfillmentService.getCarrierServices - Carrier services fetched successfully')
      return {
        success: true,
        data: data || [],
        error: null
      }

    } catch (error) {
      console.error('❌ FulfillmentService.getCarrierServices - Unexpected error:', error)
      return {
        success: false,
        data: null,
        error: 'An unexpected error occurred while fetching carrier services'
      }
    }
  },

  /**
   * Track fulfillment by tracking number
   * @param {string} trackingNumber - Tracking number
   * @returns {Object} Result with tracking data
   */
  async trackFulfillment(trackingNumber) {
    console.log('🔍 FulfillmentService.trackFulfillment - Tracking fulfillment:', trackingNumber)

    try {
      if (!trackingNumber) {
        return {
          success: false,
          data: null,
          error: 'Tracking number is required'
        }
      }

      const { data, error } = await supabase
        .from('order_fulfillments')
        .select(`
          *,
          order_items (
            id,
            product_title,
            orders (
              order_number,
              user_id
            )
          ),
          fulfillment_events (
            id,
            event_type,
            event_timestamp,
            event_description,
            event_location,
            event_code
          )
        `)
        .eq('tracking_number', trackingNumber)
        .single()

      if (error) {
        console.error('❌ FulfillmentService.trackFulfillment - Database error:', error)
        return {
          success: false,
          data: null,
          error: error.message || 'Tracking number not found'
        }
      }

      console.log('✅ FulfillmentService.trackFulfillment - Fulfillment tracked successfully')
      return {
        success: true,
        data: data,
        error: null
      }

    } catch (error) {
      console.error('❌ FulfillmentService.trackFulfillment - Unexpected error:', error)
      return {
        success: false,
        data: null,
        error: 'An unexpected error occurred while tracking fulfillment'
      }
    }
  },

  /**
   * Get fulfillment analytics
   * @param {Object} filters - Analytics filters
   * @returns {Object} Result with analytics data
   */
  async getFulfillmentAnalytics(filters = {}) {
    console.log('📊 FulfillmentService.getFulfillmentAnalytics - Fetching fulfillment analytics')

    try {
      const { date_from, date_to, vendor_id, fulfillment_center_id } = filters

      let query = supabase
        .from('order_fulfillments')
        .select(`
          fulfillment_status,
          carrier_code,
          created_at,
          shipped_at,
          delivered_at,
          estimated_ship_date,
          estimated_delivery_date,
          order_items (
            vendor_id
          )
        `)

      // Apply filters
      if (date_from) {
        query = query.gte('created_at', date_from)
      }
      if (date_to) {
        query = query.lte('created_at', date_to)
      }
      if (vendor_id) {
        query = query.eq('order_items.vendor_id', vendor_id)
      }
      if (fulfillment_center_id) {
        query = query.eq('fulfillment_center_id', fulfillment_center_id)
      }

      const { data, error } = await query

      if (error) {
        console.error('❌ FulfillmentService.getFulfillmentAnalytics - Database error:', error)
        return {
          success: false,
          data: null,
          error: error.message || 'Failed to fetch fulfillment analytics'
        }
      }

      // Process analytics data
      const analytics = {
        total_fulfillments: data.length,
        by_status: {},
        by_carrier: {},
        on_time_shipment_rate: 0,
        on_time_delivery_rate: 0,
        average_fulfillment_time: 0
      }

      let onTimeShipments = 0
      let onTimeDeliveries = 0
      let totalFulfillmentTime = 0
      let completedFulfillments = 0

      data.forEach(fulfillment => {
        // Group by fulfillment status
        analytics.by_status[fulfillment.fulfillment_status] = 
          (analytics.by_status[fulfillment.fulfillment_status] || 0) + 1

        // Group by carrier
        if (fulfillment.carrier_code) {
          analytics.by_carrier[fulfillment.carrier_code] = 
            (analytics.by_carrier[fulfillment.carrier_code] || 0) + 1
        }

        // Calculate on-time metrics
        if (fulfillment.shipped_at && fulfillment.estimated_ship_date) {
          const shippedDate = new Date(fulfillment.shipped_at)
          const estimatedShipDate = new Date(fulfillment.estimated_ship_date)
          
          if (shippedDate <= estimatedShipDate) {
            onTimeShipments++
          }
        }

        if (fulfillment.delivered_at && fulfillment.estimated_delivery_date) {
          const deliveredDate = new Date(fulfillment.delivered_at)
          const estimatedDeliveryDate = new Date(fulfillment.estimated_delivery_date)
          
          if (deliveredDate <= estimatedDeliveryDate) {
            onTimeDeliveries++
          }
          
          // Calculate fulfillment time
          const createdDate = new Date(fulfillment.created_at)
          const fulfillmentTime = (deliveredDate - createdDate) / (1000 * 60 * 60 * 24) // days
          totalFulfillmentTime += fulfillmentTime
          completedFulfillments++
        }
      })

      // Calculate rates
      const shippedCount = analytics.by_status[FULFILLMENT_STATUS.SHIPPED] || 0
      const deliveredCount = analytics.by_status[FULFILLMENT_STATUS.DELIVERED] || 0
      
      analytics.on_time_shipment_rate = shippedCount > 0 ? (onTimeShipments / shippedCount) * 100 : 0
      analytics.on_time_delivery_rate = deliveredCount > 0 ? (onTimeDeliveries / deliveredCount) * 100 : 0
      analytics.average_fulfillment_time = completedFulfillments > 0 ? totalFulfillmentTime / completedFulfillments : 0

      console.log('✅ FulfillmentService.getFulfillmentAnalytics - Analytics calculated successfully')
      return {
        success: true,
        data: analytics,
        error: null
      }

    } catch (error) {
      console.error('❌ FulfillmentService.getFulfillmentAnalytics - Unexpected error:', error)
      return {
        success: false,
        data: null,
        error: 'An unexpected error occurred while calculating fulfillment analytics'
      }
    }
  }
}
