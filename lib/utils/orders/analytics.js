/**
 * Order Analytics Utilities
 * Helper functions for order analytics and reporting
 */

import { ANALYTICS_PERIOD, ORDER_STATUS } from './constants.js'

/**
 * Get date range for analytics period
 * @param {string} period - Analytics period
 * @param {Date} customStart - Custom start date
 * @param {Date} customEnd - Custom end date
 * @returns {Object} Date range with start and end dates
 */
export const getAnalyticsDateRange = (period, customStart = null, customEnd = null) => {
  const now = new Date()
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59)

  switch (period) {
    case ANALYTICS_PERIOD.TODAY:
      return {
        start_date: startOfDay.toISOString(),
        end_date: endOfDay.toISOString()
      }

    case ANALYTICS_PERIOD.YESTERDAY:
      const yesterday = new Date(now)
      yesterday.setDate(yesterday.getDate() - 1)
      return {
        start_date: new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate()).toISOString(),
        end_date: new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate(), 23, 59, 59).toISOString()
      }

    case ANALYTICS_PERIOD.LAST_7_DAYS:
      const last7Days = new Date(now)
      last7Days.setDate(last7Days.getDate() - 7)
      return {
        start_date: new Date(last7Days.getFullYear(), last7Days.getMonth(), last7Days.getDate()).toISOString(),
        end_date: endOfDay.toISOString()
      }

    case ANALYTICS_PERIOD.LAST_30_DAYS:
      const last30Days = new Date(now)
      last30Days.setDate(last30Days.getDate() - 30)
      return {
        start_date: new Date(last30Days.getFullYear(), last30Days.getMonth(), last30Days.getDate()).toISOString(),
        end_date: endOfDay.toISOString()
      }

    case ANALYTICS_PERIOD.THIS_MONTH:
      return {
        start_date: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(),
        end_date: endOfDay.toISOString()
      }

    case ANALYTICS_PERIOD.LAST_MONTH:
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59)
      return {
        start_date: lastMonth.toISOString(),
        end_date: lastMonthEnd.toISOString()
      }

    case ANALYTICS_PERIOD.THIS_QUARTER:
      const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1)
      return {
        start_date: quarterStart.toISOString(),
        end_date: endOfDay.toISOString()
      }

    case ANALYTICS_PERIOD.LAST_QUARTER:
      const lastQuarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3 - 3, 1)
      const lastQuarterEnd = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 0, 23, 59, 59)
      return {
        start_date: lastQuarterStart.toISOString(),
        end_date: lastQuarterEnd.toISOString()
      }

    case ANALYTICS_PERIOD.THIS_YEAR:
      return {
        start_date: new Date(now.getFullYear(), 0, 1).toISOString(),
        end_date: endOfDay.toISOString()
      }

    case ANALYTICS_PERIOD.LAST_YEAR:
      return {
        start_date: new Date(now.getFullYear() - 1, 0, 1).toISOString(),
        end_date: new Date(now.getFullYear() - 1, 11, 31, 23, 59, 59).toISOString()
      }

    case ANALYTICS_PERIOD.CUSTOM:
      return {
        start_date: customStart ? customStart.toISOString() : null,
        end_date: customEnd ? customEnd.toISOString() : null
      }

    default:
      return {
        start_date: last30Days.toISOString(),
        end_date: endOfDay.toISOString()
      }
  }
}

/**
 * Calculate growth rate between two values
 * @param {number} current - Current value
 * @param {number} previous - Previous value
 * @returns {number} Growth rate as percentage
 */
export const calculateGrowthRate = (current, previous) => {
  if (!previous || previous === 0) {
    return current > 0 ? 100 : 0
  }
  return ((current - previous) / previous) * 100
}

/**
 * Calculate average order value from analytics data
 * @param {Array} analyticsData - Analytics data array
 * @returns {number} Average order value
 */
export const calculateAverageOrderValue = (analyticsData) => {
  if (!analyticsData || analyticsData.length === 0) return 0

  const totals = analyticsData.reduce(
    (acc, item) => ({
      revenue: acc.revenue + parseFloat(item.total_revenue || 0),
      orders: acc.orders + parseInt(item.order_count || 0)
    }),
    { revenue: 0, orders: 0 }
  )

  return totals.orders > 0 ? totals.revenue / totals.orders : 0
}

/**
 * Calculate conversion metrics
 * @param {number} orders - Number of orders
 * @param {number} visitors - Number of visitors
 * @param {number} carts - Number of cart creations
 * @returns {Object} Conversion metrics
 */
export const calculateConversionMetrics = (orders, visitors, carts) => {
  const conversionRate = visitors > 0 ? (orders / visitors) * 100 : 0
  const cartConversionRate = carts > 0 ? (orders / carts) * 100 : 0
  const cartAbandonmentRate = carts > 0 ? ((carts - orders) / carts) * 100 : 0

  return {
    conversion_rate: conversionRate,
    cart_conversion_rate: cartConversionRate,
    cart_abandonment_rate: cartAbandonmentRate
  }
}

/**
 * Group analytics data by time period
 * @param {Array} data - Analytics data
 * @param {string} groupBy - Group by period (day, week, month)
 * @returns {Array} Grouped analytics data
 */
export const groupAnalyticsData = (data, groupBy = 'day') => {
  if (!data || data.length === 0) return []

  const grouped = {}

  data.forEach(item => {
    let key
    const date = new Date(item.order_date || item.created_at)

    switch (groupBy) {
      case 'week':
        const weekStart = new Date(date)
        weekStart.setDate(date.getDate() - date.getDay())
        key = weekStart.toISOString().split('T')[0]
        break
      
      case 'month':
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
        break
      
      case 'quarter':
        const quarter = Math.floor(date.getMonth() / 3) + 1
        key = `${date.getFullYear()}-Q${quarter}`
        break
      
      case 'year':
        key = date.getFullYear().toString()
        break
      
      default: // day
        key = date.toISOString().split('T')[0]
        break
    }

    if (!grouped[key]) {
      grouped[key] = {
        period: key,
        order_count: 0,
        total_revenue: 0,
        total_shipping: 0,
        total_tax: 0,
        total_discounts: 0,
        average_order_value: 0
      }
    }

    grouped[key].order_count += parseInt(item.order_count || 0)
    grouped[key].total_revenue += parseFloat(item.total_revenue || 0)
    grouped[key].total_shipping += parseFloat(item.total_shipping || 0)
    grouped[key].total_tax += parseFloat(item.total_tax || 0)
    grouped[key].total_discounts += parseFloat(item.total_discounts || 0)
  })

  // Calculate average order value for each period
  Object.values(grouped).forEach(period => {
    period.average_order_value = period.order_count > 0 
      ? period.total_revenue / period.order_count 
      : 0
  })

  return Object.values(grouped).sort((a, b) => a.period.localeCompare(b.period))
}

/**
 * Calculate order status distribution
 * @param {Array} orders - Orders array
 * @returns {Object} Status distribution with counts and percentages
 */
export const calculateStatusDistribution = (orders) => {
  if (!orders || orders.length === 0) {
    return { total: 0, distribution: [] }
  }

  const statusCounts = {}
  const total = orders.length

  // Count orders by status
  orders.forEach(order => {
    const status = order.order_status
    statusCounts[status] = (statusCounts[status] || 0) + 1
  })

  // Convert to distribution array with percentages
  const distribution = Object.entries(statusCounts).map(([status, count]) => ({
    status,
    count,
    percentage: (count / total) * 100,
    label: getStatusLabel(status)
  }))

  return {
    total,
    distribution: distribution.sort((a, b) => b.count - a.count)
  }
}

/**
 * Get status label for display
 * @param {string} status - Order status
 * @returns {string} Display label
 */
const getStatusLabel = (status) => {
  const labels = {
    [ORDER_STATUS.PENDING]: 'Pending',
    [ORDER_STATUS.CONFIRMED]: 'Confirmed',
    [ORDER_STATUS.PROCESSING]: 'Processing',
    [ORDER_STATUS.SHIPPED]: 'Shipped',
    [ORDER_STATUS.DELIVERED]: 'Delivered',
    [ORDER_STATUS.COMPLETED]: 'Completed',
    [ORDER_STATUS.CANCELLED]: 'Cancelled',
    [ORDER_STATUS.RETURNED]: 'Returned',
    [ORDER_STATUS.REFUNDED]: 'Refunded'
  }
  return labels[status] || status
}

/**
 * Calculate revenue trends with growth
 * @param {Array} data - Revenue data over time
 * @returns {Array} Revenue trends with growth calculations
 */
export const calculateRevenueTrends = (data) => {
  if (!data || data.length === 0) return []

  const trends = data.map((item, index) => {
    const previous = index > 0 ? data[index - 1] : null
    const growth = previous 
      ? calculateGrowthRate(item.total_revenue, previous.total_revenue)
      : 0

    return {
      ...item,
      growth_rate: growth,
      growth_direction: growth > 0 ? 'up' : growth < 0 ? 'down' : 'stable'
    }
  })

  return trends
}

/**
 * Generate analytics summary
 * @param {Array} analyticsData - Analytics data
 * @param {Array} previousPeriodData - Previous period data for comparison
 * @returns {Object} Analytics summary with key metrics
 */
export const generateAnalyticsSummary = (analyticsData, previousPeriodData = []) => {
  if (!analyticsData || analyticsData.length === 0) {
    return {
      total_orders: 0,
      total_revenue: 0,
      average_order_value: 0,
      growth_rate: 0,
      top_performing_day: null
    }
  }

  // Current period metrics
  const current = analyticsData.reduce(
    (acc, item) => ({
      orders: acc.orders + parseInt(item.order_count || 0),
      revenue: acc.revenue + parseFloat(item.total_revenue || 0),
      shipping: acc.shipping + parseFloat(item.total_shipping || 0),
      tax: acc.tax + parseFloat(item.total_tax || 0),
      discounts: acc.discounts + parseFloat(item.total_discounts || 0)
    }),
    { orders: 0, revenue: 0, shipping: 0, tax: 0, discounts: 0 }
  )

  // Previous period metrics
  const previous = previousPeriodData.reduce(
    (acc, item) => ({
      orders: acc.orders + parseInt(item.order_count || 0),
      revenue: acc.revenue + parseFloat(item.total_revenue || 0)
    }),
    { orders: 0, revenue: 0 }
  )

  // Calculate metrics
  const averageOrderValue = current.orders > 0 ? current.revenue / current.orders : 0
  const revenueGrowth = calculateGrowthRate(current.revenue, previous.revenue)
  const orderGrowth = calculateGrowthRate(current.orders, previous.orders)

  // Find top performing day
  const topPerformingDay = analyticsData.reduce((max, current) => 
    parseFloat(current.total_revenue || 0) > parseFloat(max?.total_revenue || 0) ? current : max
  , null)

  return {
    total_orders: current.orders,
    total_revenue: current.revenue,
    total_shipping: current.shipping,
    total_tax: current.tax,
    total_discounts: current.discounts,
    average_order_value: averageOrderValue,
    revenue_growth: revenueGrowth,
    order_growth: orderGrowth,
    top_performing_day: topPerformingDay,
    net_revenue: current.revenue - current.discounts
  }
}

/**
 * Format analytics data for charts
 * @param {Array} data - Analytics data
 * @param {string} metric - Metric to format (revenue, orders, etc.)
 * @returns {Array} Formatted chart data
 */
export const formatChartData = (data, metric = 'total_revenue') => {
  if (!data || data.length === 0) return []

  return data.map(item => ({
    date: item.order_date || item.period,
    value: parseFloat(item[metric] || 0),
    label: formatChartLabel(item.order_date || item.period),
    orders: parseInt(item.order_count || 0)
  }))
}

/**
 * Format chart label based on date
 * @param {string} dateString - Date string
 * @returns {string} Formatted label
 */
const formatChartLabel = (dateString) => {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric' 
  })
}

/**
 * Calculate customer lifetime metrics
 * @param {Array} customerData - Customer order history data
 * @returns {Object} Customer lifetime metrics
 */
export const calculateCustomerLifetimeMetrics = (customerData) => {
  if (!customerData || customerData.length === 0) {
    return {
      average_lifetime_value: 0,
      average_order_frequency: 0,
      customer_retention_rate: 0,
      repeat_customer_rate: 0
    }
  }

  const totalCustomers = customerData.length
  const totalLTV = customerData.reduce((sum, customer) => sum + parseFloat(customer.total_spent || 0), 0)
  const totalOrders = customerData.reduce((sum, customer) => sum + parseInt(customer.total_orders || 0), 0)
  const repeatCustomers = customerData.filter(customer => parseInt(customer.total_orders || 0) > 1).length

  return {
    average_lifetime_value: totalCustomers > 0 ? totalLTV / totalCustomers : 0,
    average_order_frequency: totalCustomers > 0 ? totalOrders / totalCustomers : 0,
    repeat_customer_rate: totalCustomers > 0 ? (repeatCustomers / totalCustomers) * 100 : 0,
    total_customers: totalCustomers,
    total_revenue: totalLTV
  }
}
