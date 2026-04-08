/**
 * Order Analytics Store
 * Zustand store for order analytics and reporting
 */

import { create } from 'zustand'
import { orderAnalyticsService } from '@/lib/services/shared/orders/order-analytics-service.js'

const useOrderAnalyticsStore = create((set, get) => ({
  // State
  isLoadingAnalytics: false,
  isLoadingVendorAnalytics: false,
  isLoadingCustomerAnalytics: false,
  isLoadingStatusDistribution: false,
  isLoadingRevenueTrends: false,
  error: null,

  // Analytics data
  orderAnalytics: null,
  vendorAnalytics: [],
  customerAnalytics: [],
  statusDistribution: null,
  revenueTrends: [],

  // Filters
  analyticsFilters: {
    start_date: null,
    end_date: null,
    status: null,
    group_by: 'day'
  },

  vendorAnalyticsFilters: {
    vendor_id: null,
    limit: 20,
    sort_by: 'total_revenue',
    sort_order: 'desc'
  },

  // Actions
  setError: (error) => {
    set({ error })
  },

  clearError: () => {
    set({ error: null })
  },

  setAnalyticsFilters: (filters) => {
    set({ 
      analyticsFilters: { 
        ...get().analyticsFilters, 
        ...filters 
      } 
    })
  },

  setVendorAnalyticsFilters: (filters) => {
    set({ 
      vendorAnalyticsFilters: { 
        ...get().vendorAnalyticsFilters, 
        ...filters 
      } 
    })
  },

  // Fetch order analytics
  fetchOrderAnalytics: async (options = {}) => {
    const { analyticsFilters } = get()
    const queryOptions = { ...analyticsFilters, ...options }

    set({ isLoadingAnalytics: true, error: null })

    try {
      const result = await orderAnalyticsService.getOrderAnalytics(queryOptions)

      if (result.success) {
        set({ 
          orderAnalytics: result.data,
          isLoadingAnalytics: false 
        })
      } else {
        set({ 
          error: result.error,
          isLoadingAnalytics: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ OrderAnalyticsStore.fetchOrderAnalytics - Error:', error)
      set({ 
        error: 'Failed to fetch order analytics',
        isLoadingAnalytics: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Fetch vendor sales analytics
  fetchVendorAnalytics: async (vendorId = null, options = {}) => {
    const { vendorAnalyticsFilters } = get()
    const queryOptions = { ...vendorAnalyticsFilters, ...options }

    set({ isLoadingVendorAnalytics: true, error: null })

    try {
      const result = await orderAnalyticsService.getVendorSalesAnalytics(vendorId, queryOptions)

      if (result.success) {
        set({ 
          vendorAnalytics: result.data,
          isLoadingVendorAnalytics: false 
        })
      } else {
        set({ 
          error: result.error,
          isLoadingVendorAnalytics: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ OrderAnalyticsStore.fetchVendorAnalytics - Error:', error)
      set({ 
        error: 'Failed to fetch vendor analytics',
        isLoadingVendorAnalytics: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Fetch customer order history
  fetchCustomerAnalytics: async (customerId = null, options = {}) => {
    set({ isLoadingCustomerAnalytics: true, error: null })

    try {
      const result = await orderAnalyticsService.getCustomerOrderHistory(customerId, options)

      if (result.success) {
        set({ 
          customerAnalytics: result.data,
          isLoadingCustomerAnalytics: false 
        })
      } else {
        set({ 
          error: result.error,
          isLoadingCustomerAnalytics: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ OrderAnalyticsStore.fetchCustomerAnalytics - Error:', error)
      set({ 
        error: 'Failed to fetch customer analytics',
        isLoadingCustomerAnalytics: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Fetch order status distribution
  fetchStatusDistribution: async (options = {}) => {
    set({ isLoadingStatusDistribution: true, error: null })

    try {
      const result = await orderAnalyticsService.getOrderStatusDistribution(options)

      if (result.success) {
        set({ 
          statusDistribution: result.data,
          isLoadingStatusDistribution: false 
        })
      } else {
        set({ 
          error: result.error,
          isLoadingStatusDistribution: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ OrderAnalyticsStore.fetchStatusDistribution - Error:', error)
      set({ 
        error: 'Failed to fetch status distribution',
        isLoadingStatusDistribution: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Fetch revenue trends
  fetchRevenueTrends: async (options = {}) => {
    const { analyticsFilters } = get()
    const queryOptions = { ...analyticsFilters, ...options }

    set({ isLoadingRevenueTrends: true, error: null })

    try {
      const result = await orderAnalyticsService.getRevenueTrends(queryOptions)

      if (result.success) {
        set({ 
          revenueTrends: result.data,
          isLoadingRevenueTrends: false 
        })
      } else {
        set({ 
          error: result.error,
          isLoadingRevenueTrends: false 
        })
      }

      return result

    } catch (error) {
      console.error('❌ OrderAnalyticsStore.fetchRevenueTrends - Error:', error)
      set({ 
        error: 'Failed to fetch revenue trends',
        isLoadingRevenueTrends: false 
      })
      return { success: false, error: error.message }
    }
  },

  // Reset analytics data
  resetAnalytics: () => {
    set({
      orderAnalytics: null,
      vendorAnalytics: [],
      customerAnalytics: [],
      statusDistribution: null,
      revenueTrends: [],
      error: null
    })
  },

  // Get computed values
  getAnalyticsSummary: () => {
    const { orderAnalytics } = get()
    if (!orderAnalytics?.summary) return null

    return {
      ...orderAnalytics.summary,
      growth_rate: 0, // Calculate based on previous period
      conversion_rate: 0, // Calculate based on orders vs visits
      top_performing_status: orderAnalytics.analytics.reduce((max, current) => 
        current.total_revenue > (max?.total_revenue || 0) ? current : max, null
      )?.order_status
    }
  },

  getTopVendors: (limit = 5) => {
    const { vendorAnalytics } = get()
    return vendorAnalytics.slice(0, limit)
  },

  getTopCustomers: (limit = 5) => {
    const { customerAnalytics } = get()
    return customerAnalytics.slice(0, limit)
  }
}))

export default useOrderAnalyticsStore
