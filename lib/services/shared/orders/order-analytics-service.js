/**
 * Order Analytics Service
 * Analytics and reporting operations for orders
 */

import { supabase } from '@/lib/supabase'

export const orderAnalyticsService = {
  /**
   * Get comprehensive order analytics
   * @param {Object} options - Analytics options
   * @returns {Object} Result with analytics data
   */
  async getOrderAnalytics(options = {}) {
    console.log('📊 OrderAnalyticsService.getOrderAnalytics - Fetching analytics')

    try {
      const {
        start_date = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        end_date = new Date().toISOString(),
        group_by = 'day',
        status = null
      } = options

      let query = supabase
        .from('orders')
        .select(`
          id,
          order_status,
          total_amount,
          subtotal_amount,
          shipping_amount,
          tax_amount,
          discount_amount,
          currency,
          created_at,
          order_items!inner (
            id,
            quantity,
            unit_price,
            total_price,
            vendor_id
          )
        `)
        .gte('created_at', start_date)
        .lte('created_at', end_date)

      if (status) {
        query = query.eq('order_status', status)
      }

      const { data: orders, error } = await query

      if (error) {
        console.error('❌ OrderAnalyticsService.getOrderAnalytics - Database error:', error)
        return {
          success: false,
          error: error.message,
          error_code: 'DATABASE_ERROR'
        }
      }

      // Calculate analytics
      const analytics = this.calculateOrderAnalytics(orders, group_by)

      return {
        success: true,
        data: analytics
      }

    } catch (error) {
      console.error('❌ OrderAnalyticsService.getOrderAnalytics - Unexpected error:', error)
      return {
        success: false,
        error: error.message,
        error_code: 'UNEXPECTED_ERROR'
      }
    }
  },

  /**
   * Get vendor sales analytics
   * @param {string} vendorId - Vendor ID (optional, null for all vendors)
   * @param {Object} options - Analytics options
   * @returns {Object} Result with vendor analytics
   */
  async getVendorSalesAnalytics(vendorId = null, options = {}) {
    console.log('🏪 OrderAnalyticsService.getVendorSalesAnalytics - Fetching vendor analytics')

    try {
      const {
        limit = 20,
        sort_by = 'total_revenue',
        sort_order = 'desc',
        start_date = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        end_date = new Date().toISOString()
      } = options

      let query = supabase
        .from('order_items')
        .select(`
          vendor_id,
          quantity,
          unit_price,
          total_price,
          created_at,
          orders!inner (
            id,
            order_status,
            created_at
          ),
          shops!vendor_id (
            id,
            shop_name,
            user_id
          )
        `)
        .gte('orders.created_at', start_date)
        .lte('orders.created_at', end_date)

      if (vendorId) {
        query = query.eq('vendor_id', vendorId)
      }

      const { data: orderItems, error } = await query

      if (error) {
        console.error('❌ OrderAnalyticsService.getVendorSalesAnalytics - Database error:', error)
        return {
          success: false,
          error: error.message,
          error_code: 'DATABASE_ERROR'
        }
      }

      // Group by vendor and calculate metrics
      const vendorAnalytics = this.calculateVendorAnalytics(orderItems)

      // Sort and limit results
      const sortedAnalytics = vendorAnalytics
        .sort((a, b) => {
          const field = sort_by
          return sort_order === 'desc' 
            ? b[field] - a[field]
            : a[field] - b[field]
        })
        .slice(0, limit)

      return {
        success: true,
        data: sortedAnalytics
      }

    } catch (error) {
      console.error('❌ OrderAnalyticsService.getVendorSalesAnalytics - Unexpected error:', error)
      return {
        success: false,
        error: error.message,
        error_code: 'UNEXPECTED_ERROR'
      }
    }
  },

  /**
   * Get customer order history analytics
   * @param {string} customerId - Customer ID (optional, null for all customers)
   * @param {Object} options - Analytics options
   * @returns {Object} Result with customer analytics
   */
  async getCustomerOrderHistory(customerId = null, options = {}) {
    console.log('👤 OrderAnalyticsService.getCustomerOrderHistory - Fetching customer analytics')

    try {
      const {
        limit = 20,
        sort_by = 'total_spent',
        sort_order = 'desc'
      } = options

      let query = supabase
        .from('orders')
        .select(`
          user_id,
          total_amount,
          order_status,
          created_at,
          profiles!user_id (
            display_name,
            email
          )
        `)

      if (customerId) {
        query = query.eq('user_id', customerId)
      }

      const { data: orders, error } = await query

      if (error) {
        console.error('❌ OrderAnalyticsService.getCustomerOrderHistory - Database error:', error)
        return {
          success: false,
          error: error.message,
          error_code: 'DATABASE_ERROR'
        }
      }

      // Group by customer and calculate metrics
      const customerAnalytics = this.calculateCustomerAnalytics(orders)

      // Sort and limit results
      const sortedAnalytics = customerAnalytics
        .sort((a, b) => {
          const field = sort_by
          return sort_order === 'desc' 
            ? b[field] - a[field]
            : a[field] - b[field]
        })
        .slice(0, limit)

      return {
        success: true,
        data: sortedAnalytics
      }

    } catch (error) {
      console.error('❌ OrderAnalyticsService.getCustomerOrderHistory - Unexpected error:', error)
      return {
        success: false,
        error: error.message,
        error_code: 'UNEXPECTED_ERROR'
      }
    }
  },

  /**
   * Get order status distribution
   * @param {Object} options - Analytics options
   * @returns {Object} Result with status distribution
   */
  async getOrderStatusDistribution(options = {}) {
    console.log('📊 OrderAnalyticsService.getOrderStatusDistribution - Fetching status distribution')

    try {
      const {
        start_date = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        end_date = new Date().toISOString(),
        vendor_id = null
      } = options

      let query = supabase
        .from('orders')
        .select(`
          order_status,
          total_amount,
          created_at
        `)
        .gte('created_at', start_date)
        .lte('created_at', end_date)

      if (vendor_id) {
        query = query
          .select(`
            order_status,
            total_amount,
            created_at,
            order_items!inner (vendor_id)
          `)
          .eq('order_items.vendor_id', vendor_id)
      }

      const { data: orders, error } = await query

      if (error) {
        console.error('❌ OrderAnalyticsService.getOrderStatusDistribution - Database error:', error)
        return {
          success: false,
          error: error.message,
          error_code: 'DATABASE_ERROR'
        }
      }

      // Calculate status distribution
      const distribution = orders.reduce((acc, order) => {
        const status = order.order_status
        if (!acc[status]) {
          acc[status] = {
            count: 0,
            total_value: 0,
            percentage: 0
          }
        }
        acc[status].count++
        acc[status].total_value += parseFloat(order.total_amount || 0)
        return acc
      }, {})

      // Calculate percentages
      const totalOrders = orders.length
      Object.keys(distribution).forEach(status => {
        distribution[status].percentage = totalOrders > 0 
          ? (distribution[status].count / totalOrders) * 100 
          : 0
      })

      return {
        success: true,
        data: distribution
      }

    } catch (error) {
      console.error('❌ OrderAnalyticsService.getOrderStatusDistribution - Unexpected error:', error)
      return {
        success: false,
        error: error.message,
        error_code: 'UNEXPECTED_ERROR'
      }
    }
  },

  /**
   * Get revenue trends over time
   * @param {Object} options - Analytics options
   * @returns {Object} Result with revenue trends
   */
  async getRevenueTrends(options = {}) {
    console.log('📈 OrderAnalyticsService.getRevenueTrends - Fetching revenue trends')

    try {
      const {
        start_date = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        end_date = new Date().toISOString(),
        group_by = 'day'
      } = options

      const { data: orders, error } = await supabase
        .from('orders')
        .select('total_amount, created_at, order_status')
        .gte('created_at', start_date)
        .lte('created_at', end_date)
        .in('order_status', ['delivered', 'completed'])

      if (error) {
        console.error('❌ OrderAnalyticsService.getRevenueTrends - Database error:', error)
        return {
          success: false,
          error: error.message,
          error_code: 'DATABASE_ERROR'
        }
      }

      // Group by time period
      const trends = this.groupByTimePeriod(orders, group_by)

      return {
        success: true,
        data: trends
      }

    } catch (error) {
      console.error('❌ OrderAnalyticsService.getRevenueTrends - Unexpected error:', error)
      return {
        success: false,
        error: error.message,
        error_code: 'UNEXPECTED_ERROR'
      }
    }
  },

  /**
   * Helper method to calculate order analytics
   * @param {Array} orders - Orders data
   * @param {string} groupBy - Grouping period
   * @returns {Object} Calculated analytics
   */
  calculateOrderAnalytics(orders, groupBy) {
    const total_orders = orders.length
    const total_revenue = orders.reduce((sum, order) => sum + parseFloat(order.total_amount || 0), 0)
    const total_items = orders.reduce((sum, order) => 
      sum + order.order_items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0)

    const status_distribution = orders.reduce((acc, order) => {
      const status = order.order_status
      acc[status] = (acc[status] || 0) + 1
      return acc
    }, {})

    const average_order_value = total_orders > 0 ? total_revenue / total_orders : 0

    // Group orders by time period
    const time_series = this.groupByTimePeriod(orders, groupBy)

    return {
      summary: {
        total_orders,
        total_revenue,
        total_items,
        average_order_value
      },
      status_distribution,
      time_series,
      period: groupBy
    }
  },

  /**
   * Helper method to calculate vendor analytics
   * @param {Array} orderItems - Order items data
   * @returns {Array} Vendor analytics
   */
  calculateVendorAnalytics(orderItems) {
    const vendorMap = orderItems.reduce((acc, item) => {
      const vendorId = item.vendor_id
      if (!acc[vendorId]) {
        acc[vendorId] = {
          vendor_id: vendorId,
          shop_name: item.shops?.shop_name || 'Unknown Shop',
          total_orders: new Set(),
          total_items: 0,
          total_revenue: 0,
          orders_count: 0
        }
      }

      acc[vendorId].total_orders.add(item.orders.id)
      acc[vendorId].total_items += item.quantity
      acc[vendorId].total_revenue += parseFloat(item.total_price || 0)

      return acc
    }, {})

    return Object.values(vendorMap).map(vendor => ({
      ...vendor,
      orders_count: vendor.total_orders.size,
      average_order_value: vendor.orders_count > 0 ? vendor.total_revenue / vendor.orders_count : 0,
      total_orders: undefined // Remove Set object
    }))
  },

  /**
   * Helper method to calculate customer analytics
   * @param {Array} orders - Orders data
   * @returns {Array} Customer analytics
   */
  calculateCustomerAnalytics(orders) {
    const customerMap = orders.reduce((acc, order) => {
      const customerId = order.user_id
      if (!acc[customerId]) {
        acc[customerId] = {
          customer_id: customerId,
          customer_name: order.profiles?.display_name || 'Unknown Customer',
          customer_email: order.profiles?.email || '',
          total_orders: 0,
          total_spent: 0,
          first_order_date: order.created_at,
          last_order_date: order.created_at
        }
      }

      acc[customerId].total_orders++
      acc[customerId].total_spent += parseFloat(order.total_amount || 0)
      
      if (new Date(order.created_at) < new Date(acc[customerId].first_order_date)) {
        acc[customerId].first_order_date = order.created_at
      }
      
      if (new Date(order.created_at) > new Date(acc[customerId].last_order_date)) {
        acc[customerId].last_order_date = order.created_at
      }

      return acc
    }, {})

    return Object.values(customerMap).map(customer => ({
      ...customer,
      average_order_value: customer.total_orders > 0 ? customer.total_spent / customer.total_orders : 0
    }))
  },

  /**
   * Helper method to group data by time period
   * @param {Array} data - Data to group
   * @param {string} groupBy - Grouping period
   * @returns {Array} Grouped data
   */
  groupByTimePeriod(data, groupBy) {
    const groupMap = data.reduce((acc, item) => {
      const date = new Date(item.created_at)
      let key

      switch (groupBy) {
        case 'hour':
          key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:00`
          break
        case 'day':
          key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
          break
        case 'week':
          const startOfWeek = new Date(date)
          startOfWeek.setDate(date.getDate() - date.getDay())
          key = `${startOfWeek.getFullYear()}-W${Math.ceil(startOfWeek.getDate() / 7)}`
          break
        case 'month':
          key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
          break
        case 'year':
          key = `${date.getFullYear()}`
          break
        default:
          key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      }

      if (!acc[key]) {
        acc[key] = {
          period: key,
          orders_count: 0,
          total_revenue: 0,
          items_count: 0
        }
      }

      acc[key].orders_count++
      acc[key].total_revenue += parseFloat(item.total_amount || 0)
      
      return acc
    }, {})

    return Object.values(groupMap).sort((a, b) => a.period.localeCompare(b.period))
  }
}
