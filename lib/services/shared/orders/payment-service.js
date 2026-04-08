/**
 * Payment Service
 * Payment processing and management operations
 */

import { supabase } from '@/lib/supabase.js'
import { validatePaymentData } from '@/lib/utils/orders/validators.js'
import { PAYMENT_STATUS, PAYMENT_MODE, MESSAGES } from '@/lib/utils/orders/constants.js'

export const paymentService = {
  /**
   * Process payment for order
   * @param {Object} paymentData - Payment processing data
   * @returns {Object} Result with success/error status
   */
  async processPayment(paymentData) {
    console.log('💳 PaymentService.processPayment - Processing payment:', paymentData)

    try {
      // Validate payment data
      const validation = validatePaymentData(paymentData)
      if (!validation.isValid) {
        return {
          success: false,
          data: null,
          error: validation.errors.join(', ')
        }
      }

      // Update payment record
      const { data, error } = await supabase
        .from('order_payments')
        .update({
          payment_status: PAYMENT_STATUS.PROCESSING,
          transaction_id: paymentData.transaction_id,
          payment_gateway: paymentData.payment_gateway,
          gateway_response: paymentData.gateway_response,
          processed_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('order_id', paymentData.order_id)
        .eq('payment_mode', paymentData.payment_mode)
        .select()

      if (error) {
        console.error('❌ PaymentService.processPayment - Database error:', error)
        return {
          success: false,
          data: null,
          error: error.message || 'Failed to process payment'
        }
      }

      console.log('✅ PaymentService.processPayment - Payment processed successfully')
      return {
        success: true,
        data: data[0],
        error: null
      }

    } catch (error) {
      console.error('❌ PaymentService.processPayment - Unexpected error:', error)
      return {
        success: false,
        data: null,
        error: 'An unexpected error occurred while processing payment'
      }
    }
  },

  /**
   * Update payment status
   * @param {string} paymentId - Payment ID
   * @param {string} status - New payment status
   * @param {Object} metadata - Additional metadata
   * @returns {Object} Result with success/error status
   */
  async updatePaymentStatus(paymentId, status, metadata = {}) {
    console.log('🔄 PaymentService.updatePaymentStatus - Updating status:', { paymentId, status })

    try {
      if (!paymentId || !status) {
        return {
          success: false,
          data: null,
          error: 'Payment ID and status are required'
        }
      }

      if (!Object.values(PAYMENT_STATUS).includes(status)) {
        return {
          success: false,
          data: null,
          error: 'Invalid payment status'
        }
      }

      const updateData = {
        payment_status: status,
        updated_at: new Date().toISOString()
      }

      // Add status-specific fields
      if (status === PAYMENT_STATUS.COMPLETED) {
        updateData.processed_at = new Date().toISOString()
      } else if (status === PAYMENT_STATUS.FAILED) {
        updateData.failed_at = new Date().toISOString()
        updateData.failure_reason = metadata.failure_reason
      } else if (status === PAYMENT_STATUS.REFUNDED) {
        updateData.refunded_at = new Date().toISOString()
        updateData.refund_amount = metadata.refund_amount
      }

      const { data, error } = await supabase
        .from('order_payments')
        .update(updateData)
        .eq('id', paymentId)
        .select()

      if (error) {
        console.error('❌ PaymentService.updatePaymentStatus - Database error:', error)
        return {
          success: false,
          data: null,
          error: error.message || 'Failed to update payment status'
        }
      }

      console.log('✅ PaymentService.updatePaymentStatus - Status updated successfully')
      return {
        success: true,
        data: data[0],
        error: null
      }

    } catch (error) {
      console.error('❌ PaymentService.updatePaymentStatus - Unexpected error:', error)
      return {
        success: false,
        data: null,
        error: 'An unexpected error occurred while updating payment status'
      }
    }
  },

  /**
   * Get payment details for order
   * @param {string} orderId - Order ID
   * @returns {Object} Result with payment data
   */
  async getOrderPayments(orderId) {
    console.log('🔍 PaymentService.getOrderPayments - Fetching payments for order:', orderId)

    try {
      if (!orderId) {
        return {
          success: false,
          data: null,
          error: 'Order ID is required'
        }
      }

      const { data, error } = await supabase
        .from('order_payments')
        .select('*')
        .eq('order_id', orderId)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('❌ PaymentService.getOrderPayments - Database error:', error)
        return {
          success: false,
          data: null,
          error: error.message || 'Failed to fetch payment details'
        }
      }

      console.log('✅ PaymentService.getOrderPayments - Payments fetched successfully')
      return {
        success: true,
        data: data || [],
        error: null
      }

    } catch (error) {
      console.error('❌ PaymentService.getOrderPayments - Unexpected error:', error)
      return {
        success: false,
        data: null,
        error: 'An unexpected error occurred while fetching payment details'
      }
    }
  },

  /**
   * Handle COD payment collection
   * @param {string} orderId - Order ID
   * @param {Object} collectionData - COD collection data
   * @returns {Object} Result with success/error status
   */
  async collectCODPayment(orderId, collectionData) {
    console.log('💵 PaymentService.collectCODPayment - Collecting COD payment:', orderId)

    try {
      if (!orderId) {
        return {
          success: false,
          data: null,
          error: 'Order ID is required'
        }
      }

      const { data, error } = await supabase
        .from('order_payments')
        .update({
          payment_status: PAYMENT_STATUS.COMPLETED,
          cod_collected_at: new Date().toISOString(),
          cod_collected_by: collectionData.collected_by,
          cod_receipt_number: collectionData.receipt_number,
          payment_notes: collectionData.notes,
          updated_at: new Date().toISOString()
        })
        .eq('order_id', orderId)
        .eq('payment_mode', PAYMENT_MODE.COD)
        .select()

      if (error) {
        console.error('❌ PaymentService.collectCODPayment - Database error:', error)
        return {
          success: false,
          data: null,
          error: error.message || 'Failed to record COD collection'
        }
      }

      console.log('✅ PaymentService.collectCODPayment - COD payment collected successfully')
      return {
        success: true,
        data: data[0],
        error: null
      }

    } catch (error) {
      console.error('❌ PaymentService.collectCODPayment - Unexpected error:', error)
      return {
        success: false,
        data: null,
        error: 'An unexpected error occurred while collecting COD payment'
      }
    }
  },

  /**
   * Get payment analytics
   * @param {Object} filters - Analytics filters
   * @returns {Object} Result with analytics data
   */
  async getPaymentAnalytics(filters = {}) {
    console.log('📊 PaymentService.getPaymentAnalytics - Fetching payment analytics')

    try {
      const { date_from, date_to, payment_mode, payment_status } = filters

      let query = supabase
        .from('order_payments')
        .select(`
          payment_mode,
          payment_status,
          amount,
          created_at,
          order_id,
          orders (
            order_status
          )
        `)

      // Apply filters
      if (date_from) {
        query = query.gte('created_at', date_from)
      }
      if (date_to) {
        query = query.lte('created_at', date_to)
      }
      if (payment_mode) {
        query = query.eq('payment_mode', payment_mode)
      }
      if (payment_status) {
        query = query.eq('payment_status', payment_status)
      }

      const { data, error } = await query

      if (error) {
        console.error('❌ PaymentService.getPaymentAnalytics - Database error:', error)
        return {
          success: false,
          data: null,
          error: error.message || 'Failed to fetch payment analytics'
        }
      }

      // Process analytics data
      const analytics = {
        total_payments: data.length,
        total_amount: data.reduce((sum, payment) => sum + (payment.amount || 0), 0),
        by_mode: {},
        by_status: {},
        success_rate: 0
      }

      data.forEach(payment => {
        // Group by payment mode
        analytics.by_mode[payment.payment_mode] = 
          (analytics.by_mode[payment.payment_mode] || 0) + 1

        // Group by payment status
        analytics.by_status[payment.payment_status] = 
          (analytics.by_status[payment.payment_status] || 0) + 1
      })

      // Calculate success rate
      const successfulPayments = analytics.by_status[PAYMENT_STATUS.COMPLETED] || 0
      analytics.success_rate = data.length > 0 ? (successfulPayments / data.length) * 100 : 0

      console.log('✅ PaymentService.getPaymentAnalytics - Analytics calculated successfully')
      return {
        success: true,
        data: analytics,
        error: null
      }

    } catch (error) {
      console.error('❌ PaymentService.getPaymentAnalytics - Unexpected error:', error)
      return {
        success: false,
        data: null,
        error: 'An unexpected error occurred while calculating payment analytics'
      }
    }
  }
}
