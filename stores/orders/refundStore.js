/**
 * Refund Store
 * Zustand store for refund management
 */

import { create } from 'zustand'
import { refundService } from '@/lib/services/shared/orders/refund-service.js'

const useRefundStore = create((set, get) => ({
  // State
  isProcessingRefund: false,
  isUpdatingRefundStatus: false,
  isLoadingRefunds: false,
  isLoadingUserRefunds: false,
  isLoadingVendorRefunds: false,
  isLoadingAnalytics: false,
  error: null,
  
  // Refund data
  currentRefund: null,
  orderItemRefunds: [],
  userRefunds: [],
  vendorRefunds: [],
  refundAnalytics: null,
  
  // Pagination
  userRefundsPagination: {
    page: 1,
    limit: 20,
    total: 0,
    total_pages: 0
  },
  vendorRefundsPagination: {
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
   * Process refund
   */
  processRefund: async (refundData) => {
    set({ isProcessingRefund: true, error: null })

    try {
      const result = await refundService.processRefund(refundData)

      if (result.success) {
        console.log('✅ RefundStore.processRefund - Refund processed successfully')
        set({ currentRefund: result.data })
        return result
      } else {
        console.error('❌ RefundStore.processRefund - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ RefundStore.processRefund - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while processing refund' })
      return { success: false, error: error.message }
    } finally {
      set({ isProcessingRefund: false })
    }
  },

  /**
   * Update refund status
   */
  updateRefundStatus: async (refundId, status, metadata = {}) => {
    set({ isUpdatingRefundStatus: true, error: null })

    try {
      const result = await refundService.updateRefundStatus(refundId, status, metadata)

      if (result.success) {
        console.log('✅ RefundStore.updateRefundStatus - Status updated successfully')
        
        // Update current refund if it matches
        const { currentRefund } = get()
        if (currentRefund && currentRefund.id === refundId) {
          set({ currentRefund: result.data })
        }

        // Update refund in lists
        const { orderItemRefunds, userRefunds, vendorRefunds } = get()
        
        const updateRefundInList = (refunds) => {
          return refunds.map(refund =>
            refund.id === refundId ? result.data : refund
          )
        }

        set({
          orderItemRefunds: updateRefundInList(orderItemRefunds),
          userRefunds: updateRefundInList(userRefunds),
          vendorRefunds: updateRefundInList(vendorRefunds)
        })

        return result
      } else {
        console.error('❌ RefundStore.updateRefundStatus - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ RefundStore.updateRefundStatus - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while updating refund status' })
      return { success: false, error: error.message }
    } finally {
      set({ isUpdatingRefundStatus: false })
    }
  },

  /**
   * Get order item refunds
   */
  getOrderItemRefunds: async (orderItemId) => {
    set({ isLoadingRefunds: true, error: null })

    try {
      const result = await refundService.getOrderItemRefunds(orderItemId)

      if (result.success) {
        console.log('✅ RefundStore.getOrderItemRefunds - Refunds fetched successfully')
        set({ orderItemRefunds: result.data })
        return result
      } else {
        console.error('❌ RefundStore.getOrderItemRefunds - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ RefundStore.getOrderItemRefunds - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while fetching refunds' })
      return { success: false, error: error.message }
    } finally {
      set({ isLoadingRefunds: false })
    }
  },

  /**
   * Get user refunds
   */
  getUserRefunds: async (userId, options = {}) => {
    set({ isLoadingUserRefunds: true, error: null })

    try {
      const result = await refundService.getUserRefunds(userId, options)

      if (result.success) {
        console.log('✅ RefundStore.getUserRefunds - Refunds fetched successfully')
        set({ 
          userRefunds: result.data.refunds,
          userRefundsPagination: result.data.pagination
        })
        return result
      } else {
        console.error('❌ RefundStore.getUserRefunds - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ RefundStore.getUserRefunds - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while fetching user refunds' })
      return { success: false, error: error.message }
    } finally {
      set({ isLoadingUserRefunds: false })
    }
  },

  /**
   * Get vendor refunds
   */
  getVendorRefunds: async (vendorId, options = {}) => {
    set({ isLoadingVendorRefunds: true, error: null })

    try {
      const result = await refundService.getVendorRefunds(vendorId, options)

      if (result.success) {
        console.log('✅ RefundStore.getVendorRefunds - Refunds fetched successfully')
        set({ 
          vendorRefunds: result.data.refunds,
          vendorRefundsPagination: result.data.pagination
        })
        return result
      } else {
        console.error('❌ RefundStore.getVendorRefunds - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ RefundStore.getVendorRefunds - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while fetching vendor refunds' })
      return { success: false, error: error.message }
    } finally {
      set({ isLoadingVendorRefunds: false })
    }
  },

  /**
   * Get refund analytics
   */
  getRefundAnalytics: async (filters = {}) => {
    set({ isLoadingAnalytics: true, error: null })

    try {
      const result = await refundService.getRefundAnalytics(filters)

      if (result.success) {
        console.log('✅ RefundStore.getRefundAnalytics - Analytics fetched successfully')
        set({ refundAnalytics: result.data })
        return result
      } else {
        console.error('❌ RefundStore.getRefundAnalytics - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ RefundStore.getRefundAnalytics - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while fetching refund analytics' })
      return { success: false, error: error.message }
    } finally {
      set({ isLoadingAnalytics: false })
    }
  },

  /**
   * Reset refund store
   */
  resetRefundStore: () => {
    set({
      currentRefund: null,
      orderItemRefunds: [],
      userRefunds: [],
      vendorRefunds: [],
      refundAnalytics: null,
      error: null,
      userRefundsPagination: {
        page: 1,
        limit: 20,
        total: 0,
        total_pages: 0
      },
      vendorRefundsPagination: {
        page: 1,
        limit: 20,
        total: 0,
        total_pages: 0
      }
    })
  }
}))

export default useRefundStore
