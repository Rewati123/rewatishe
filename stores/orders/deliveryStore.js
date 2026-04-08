/**
 * Delivery Store
 * Zustand store for delivery management
 */

import { create } from 'zustand'
import { deliveryService } from '@/lib/services/shared/orders/delivery-service.js'

const useDeliveryStore = create((set, get) => ({
  // State
  isCreatingDelivery: false,
  isUpdatingDeliveryStatus: false,
  isLoadingDeliveries: false,
  isLoadingVendorDeliveries: false,
  isTrackingDelivery: false,
  isCalculatingShipping: false,
  isLoadingAnalytics: false,
  error: null,
  
  // Delivery data
  currentDelivery: null,
  orderDeliveries: [],
  vendorDeliveries: [],
  trackingInfo: null,
  shippingCost: null,
  deliveryAnalytics: null,
  
  // Pagination
  vendorDeliveriesPagination: {
    page: 1,
    limit: 20,
    total: 0,
    total_pages: 0
  },

  // Actions
  setError: (error) => {
    set({ error })
  },

  clearError: () => {
    set({ error: null })
  },

  /**
   * Create delivery
   */
  createDelivery: async (deliveryData) => {
    set({ isCreatingDelivery: true, error: null })

    try {
      const result = await deliveryService.createDelivery(deliveryData)

      if (result.success) {
        console.log('✅ DeliveryStore.createDelivery - Delivery created successfully')
        set({ currentDelivery: result.data })
        return result
      } else {
        console.error('❌ DeliveryStore.createDelivery - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ DeliveryStore.createDelivery - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while creating delivery' })
      return { success: false, error: error.message }
    } finally {
      set({ isCreatingDelivery: false })
    }
  },

  /**
   * Update delivery status
   */
  updateDeliveryStatus: async (deliveryId, status, metadata = {}) => {
    set({ isUpdatingDeliveryStatus: true, error: null })

    try {
      const result = await deliveryService.updateDeliveryStatus(deliveryId, status, metadata)

      if (result.success) {
        console.log('✅ DeliveryStore.updateDeliveryStatus - Status updated successfully')
        
        // Update current delivery if it matches
        const { currentDelivery } = get()
        if (currentDelivery && currentDelivery.id === deliveryId) {
          set({ currentDelivery: result.data })
        }

        // Update delivery in lists
        const { orderDeliveries, vendorDeliveries } = get()
        
        const updateDeliveryInList = (deliveries) => {
          return deliveries.map(delivery =>
            delivery.id === deliveryId ? result.data : delivery
          )
        }

        set({
          orderDeliveries: updateDeliveryInList(orderDeliveries),
          vendorDeliveries: updateDeliveryInList(vendorDeliveries)
        })

        return result
      } else {
        console.error('❌ DeliveryStore.updateDeliveryStatus - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ DeliveryStore.updateDeliveryStatus - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while updating delivery status' })
      return { success: false, error: error.message }
    } finally {
      set({ isUpdatingDeliveryStatus: false })
    }
  },

  /**
   * Get order deliveries
   */
  getOrderDeliveries: async (orderId) => {
    set({ isLoadingDeliveries: true, error: null })

    try {
      const result = await deliveryService.getOrderDeliveries(orderId)

      if (result.success) {
        console.log('✅ DeliveryStore.getOrderDeliveries - Deliveries fetched successfully')
        set({ orderDeliveries: result.data })
        return result
      } else {
        console.error('❌ DeliveryStore.getOrderDeliveries - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ DeliveryStore.getOrderDeliveries - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while fetching deliveries' })
      return { success: false, error: error.message }
    } finally {
      set({ isLoadingDeliveries: false })
    }
  },

  /**
   * Track delivery
   */
  trackDelivery: async (trackingNumber) => {
    set({ isTrackingDelivery: true, error: null })

    try {
      const result = await deliveryService.trackDelivery(trackingNumber)

      if (result.success) {
        console.log('✅ DeliveryStore.trackDelivery - Delivery tracked successfully')
        set({ trackingInfo: result.data })
        return result
      } else {
        console.error('❌ DeliveryStore.trackDelivery - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ DeliveryStore.trackDelivery - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while tracking delivery' })
      return { success: false, error: error.message }
    } finally {
      set({ isTrackingDelivery: false })
    }
  },

  /**
   * Get vendor deliveries
   */
  getVendorDeliveries: async (vendorId, options = {}) => {
    set({ isLoadingVendorDeliveries: true, error: null })

    try {
      const result = await deliveryService.getVendorDeliveries(vendorId, options)

      if (result.success) {
        console.log('✅ DeliveryStore.getVendorDeliveries - Deliveries fetched successfully')
        set({ 
          vendorDeliveries: result.data.deliveries,
          vendorDeliveriesPagination: result.data.pagination
        })
        return result
      } else {
        console.error('❌ DeliveryStore.getVendorDeliveries - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ DeliveryStore.getVendorDeliveries - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while fetching vendor deliveries' })
      return { success: false, error: error.message }
    } finally {
      set({ isLoadingVendorDeliveries: false })
    }
  },

  /**
   * Calculate shipping cost
   */
  calculateShippingCost: async (orderId, shippingAddressId) => {
    set({ isCalculatingShipping: true, error: null })

    try {
      const result = await deliveryService.calculateShippingCost(orderId, shippingAddressId)

      if (result.success) {
        console.log('✅ DeliveryStore.calculateShippingCost - Cost calculated successfully')
        set({ shippingCost: result.data.shipping_cost })
        return result
      } else {
        console.error('❌ DeliveryStore.calculateShippingCost - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ DeliveryStore.calculateShippingCost - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while calculating shipping cost' })
      return { success: false, error: error.message }
    } finally {
      set({ isCalculatingShipping: false })
    }
  },

  /**
   * Get delivery analytics
   */
  getDeliveryAnalytics: async (filters = {}) => {
    set({ isLoadingAnalytics: true, error: null })

    try {
      const result = await deliveryService.getDeliveryAnalytics(filters)

      if (result.success) {
        console.log('✅ DeliveryStore.getDeliveryAnalytics - Analytics fetched successfully')
        set({ deliveryAnalytics: result.data })
        return result
      } else {
        console.error('❌ DeliveryStore.getDeliveryAnalytics - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ DeliveryStore.getDeliveryAnalytics - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while fetching delivery analytics' })
      return { success: false, error: error.message }
    } finally {
      set({ isLoadingAnalytics: false })
    }
  },

  /**
   * Reset delivery store
   */
  resetDeliveryStore: () => {
    set({
      currentDelivery: null,
      orderDeliveries: [],
      vendorDeliveries: [],
      trackingInfo: null,
      shippingCost: null,
      deliveryAnalytics: null,
      error: null,
      vendorDeliveriesPagination: {
        page: 1,
        limit: 20,
        total: 0,
        total_pages: 0
      }
    })
  }
}))

export default useDeliveryStore
