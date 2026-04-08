/**
 * Payment Store
 * Zustand store for payment management
 */

import { create } from 'zustand'
import { paymentService } from '@/lib/services/shared/orders/payment-service.js'

const usePaymentStore = create((set, get) => ({
  // State
  isProcessingPayment: false,
  isUpdatingPaymentStatus: false,
  isLoadingPayments: false,
  isCollectingCOD: false,
  isLoadingAnalytics: false,
  error: null,
  
  // Payment data
  currentPayment: null,
  orderPayments: [],
  paymentAnalytics: null,

  // Actions
  setError: (error) => {
    set({ error })
  },

  clearError: () => {
    set({ error: null })
  },

  /**
   * Process payment
   */
  processPayment: async (paymentData) => {
    set({ isProcessingPayment: true, error: null })

    try {
      const result = await paymentService.processPayment(paymentData)

      if (result.success) {
        console.log('✅ PaymentStore.processPayment - Payment processed successfully')
        set({ currentPayment: result.data })
        return result
      } else {
        console.error('❌ PaymentStore.processPayment - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ PaymentStore.processPayment - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while processing payment' })
      return { success: false, error: error.message }
    } finally {
      set({ isProcessingPayment: false })
    }
  },

  /**
   * Update payment status
   */
  updatePaymentStatus: async (paymentId, status, metadata = {}) => {
    set({ isUpdatingPaymentStatus: true, error: null })

    try {
      const result = await paymentService.updatePaymentStatus(paymentId, status, metadata)

      if (result.success) {
        console.log('✅ PaymentStore.updatePaymentStatus - Status updated successfully')
        
        // Update current payment if it matches
        const { currentPayment } = get()
        if (currentPayment && currentPayment.id === paymentId) {
          set({ currentPayment: result.data })
        }

        // Update payment in list
        const { orderPayments } = get()
        const updatedPayments = orderPayments.map(payment =>
          payment.id === paymentId ? result.data : payment
        )
        set({ orderPayments: updatedPayments })

        return result
      } else {
        console.error('❌ PaymentStore.updatePaymentStatus - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ PaymentStore.updatePaymentStatus - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while updating payment status' })
      return { success: false, error: error.message }
    } finally {
      set({ isUpdatingPaymentStatus: false })
    }
  },

  /**
   * Get order payments
   */
  getOrderPayments: async (orderId) => {
    set({ isLoadingPayments: true, error: null })

    try {
      const result = await paymentService.getOrderPayments(orderId)

      if (result.success) {
        console.log('✅ PaymentStore.getOrderPayments - Payments fetched successfully')
        set({ orderPayments: result.data })
        return result
      } else {
        console.error('❌ PaymentStore.getOrderPayments - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ PaymentStore.getOrderPayments - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while fetching payments' })
      return { success: false, error: error.message }
    } finally {
      set({ isLoadingPayments: false })
    }
  },

  /**
   * Collect COD payment
   */
  collectCODPayment: async (orderId, collectionData) => {
    set({ isCollectingCOD: true, error: null })

    try {
      const result = await paymentService.collectCODPayment(orderId, collectionData)

      if (result.success) {
        console.log('✅ PaymentStore.collectCODPayment - COD payment collected successfully')
        
        // Update payment in list
        const { orderPayments } = get()
        const updatedPayments = orderPayments.map(payment =>
          payment.order_id === orderId && payment.payment_mode === 'cod'
            ? result.data 
            : payment
        )
        set({ orderPayments: updatedPayments })

        return result
      } else {
        console.error('❌ PaymentStore.collectCODPayment - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ PaymentStore.collectCODPayment - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while collecting COD payment' })
      return { success: false, error: error.message }
    } finally {
      set({ isCollectingCOD: false })
    }
  },

  /**
   * Get payment analytics
   */
  getPaymentAnalytics: async (filters = {}) => {
    set({ isLoadingAnalytics: true, error: null })

    try {
      const result = await paymentService.getPaymentAnalytics(filters)

      if (result.success) {
        console.log('✅ PaymentStore.getPaymentAnalytics - Analytics fetched successfully')
        set({ paymentAnalytics: result.data })
        return result
      } else {
        console.error('❌ PaymentStore.getPaymentAnalytics - Failed:', result.error)
        set({ error: result.error })
        return result
      }
    } catch (error) {
      console.error('❌ PaymentStore.getPaymentAnalytics - Unexpected error:', error)
      set({ error: 'An unexpected error occurred while fetching payment analytics' })
      return { success: false, error: error.message }
    } finally {
      set({ isLoadingAnalytics: false })
    }
  },

  /**
   * Reset payment store
   */
  resetPaymentStore: () => {
    set({
      currentPayment: null,
      orderPayments: [],
      paymentAnalytics: null,
      error: null
    })
  }
}))

export default usePaymentStore
