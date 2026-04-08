/**
 * Order System Formatters and Utilities
 * Consolidated utility functions for formatting and order workflow management
 */

import { 
  ORDER_STATUS, 
  PAYMENT_STATUS,
  DELIVERY_STATUS,
  DEFAULT_VALUES,
  DATE_FORMATS,
  USER_ROLES
} from './constants.js'

// Lucide React icon names (without the 'Icon' suffix)
const ICONS = {
  PENDING: 'Clock',
  CONFIRMED: 'CheckCircle',
  PROCESSING: 'Package',
  SHIPPED: 'Truck',
  DELIVERED: 'PackageCheck',
  CANCELLED: 'XCircle',
  REFUNDED: 'ArrowLeftRight',
  COMPLETED: 'CheckCircle2',
  PAYMENT_FAILED: 'CreditCard',
  AWAITING_PAYMENT: 'CreditCard',
  IN_TRANSIT: 'Truck',
  OUT_FOR_DELIVERY: 'Truck',
  RETURNED: 'RotateCcw',
  DISPUTED: 'AlertTriangle',
  ON_HOLD: 'PauseCircle',
  DEFAULT: 'HelpCircle'
}

/**
 * Formats order amount with currency
 * @param {number} amount - Amount to format
 * @param {string} currency - Currency code
 * @returns {string} Formatted amount
 */
export const formatOrderAmount = (amount, currency = DEFAULT_VALUES.CURRENCY) => {
  if (!amount || isNaN(amount)) return `${currency} 0.00`
  
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2
  }).format(amount)
}

/**
 * Formats currency amount (alias for formatOrderAmount)
 * @param {number} amount - Amount to format
 * @param {string} currency - Currency code
 * @returns {string} Formatted amount
 */
export const formatCurrency = (amount, currency = DEFAULT_VALUES.CURRENCY) => {
  return formatOrderAmount(amount, currency)
}

/**
 * Formats order date
 * @param {string|Date} date - Date to format
 * @param {string} format - Format type
 * @returns {string} Formatted date
 */
export const formatOrderDate = (date, format = DATE_FORMATS.ORDER_DISPLAY) => {
  if (!date) return 'N/A'
  
  const dateObj = new Date(date)
  if (isNaN(dateObj.getTime())) return 'Invalid Date'
  
  switch (format) {
    case DATE_FORMATS.ORDER_DISPLAY:
      return dateObj.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    case DATE_FORMATS.DATETIME_DISPLAY:
      return dateObj.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })
    default:
      return dateObj.toISOString()
  }
}

/**
 * Gets comprehensive status display information
 * @param {string} status - Status value
 * @param {string} type - Status type (order|payment|delivery)
 * @returns {Object} Status display data with Lucide icon names
 */
export const getStatusDisplay = (status, type = 'order') => {
  const statusMaps = {
    order: {
      [ORDER_STATUS.PENDING]: { 
        label: 'Pending', 
        color: 'yellow', 
        icon: ICONS.PENDING,
        description: 'Order is being processed'
      },
      [ORDER_STATUS.AWAITING_PAYMENT]: {
        label: 'Awaiting Payment',
        color: 'orange',
        icon: ICONS.AWAITING_PAYMENT,
        description: 'Payment is being processed'
      },
      [ORDER_STATUS.PAYMENT_FAILED]: {
        label: 'Payment Failed',
        color: 'red',
        icon: ICONS.PAYMENT_FAILED,
        description: 'Payment could not be processed'
      },
      [ORDER_STATUS.CONFIRMED]: { 
        label: 'Confirmed', 
        color: 'blue', 
        icon: ICONS.CONFIRMED,
        description: 'Order confirmed and being prepared'
      },
      [ORDER_STATUS.PROCESSING]: { 
        label: 'Processing', 
        color: 'orange', 
        icon: ICONS.PROCESSING,
        description: 'Order is being prepared for shipment'
      },
      [ORDER_STATUS.SHIPPED]: { 
        label: 'Shipped', 
        color: 'purple', 
        icon: ICONS.SHIPPED,
        description: 'Order has been shipped'
      },
      [ORDER_STATUS.PARTIALLY_SHIPPED]: {
        label: 'Partially Shipped',
        color: 'purple',
        icon: ICONS.SHIPPED,
        description: 'Some items have been shipped'
      },
      [ORDER_STATUS.IN_TRANSIT]: {
        label: 'In Transit',
        color: 'blue',
        icon: ICONS.IN_TRANSIT,
        description: 'Order is on the way'
      },
      [ORDER_STATUS.OUT_FOR_DELIVERY]: {
        label: 'Out for Delivery',
        color: 'green',
        icon: ICONS.OUT_FOR_DELIVERY,
        description: 'Order is out for delivery'
      },
      [ORDER_STATUS.DELIVERED]: { 
        label: 'Delivered', 
        color: 'green', 
        icon: ICONS.DELIVERED,
        description: 'Order has been delivered'
      },
      [ORDER_STATUS.CANCELLED]: { 
        label: 'Cancelled', 
        color: 'red', 
        icon: ICONS.CANCELLED,
        description: 'Order has been cancelled'
      },
      [ORDER_STATUS.REFUNDED]: { 
        label: 'Refunded', 
        color: 'gray', 
        icon: ICONS.REFUNDED,
        description: 'Order amount has been refunded'
      },
      [ORDER_STATUS.COMPLETED]: { 
        label: 'Completed', 
        color: 'green', 
        icon: ICONS.COMPLETED,
        description: 'Order completed successfully'
      },
      [ORDER_STATUS.RETURNED]: {
        label: 'Returned',
        color: 'orange',
        icon: ICONS.RETURNED,
        description: 'Order has been returned'
      },
      [ORDER_STATUS.DISPUTED]: {
        label: 'Disputed',
        color: 'red',
        icon: ICONS.DISPUTED,
        description: 'Order is under dispute'
      },
      [ORDER_STATUS.ON_HOLD]: {
        label: 'On Hold',
        color: 'gray',
        icon: ICONS.ON_HOLD,
        description: 'Order is temporarily on hold'
      }
    },
    payment: {
      [PAYMENT_STATUS.PENDING]: { 
        label: 'Pending', 
        color: 'yellow', 
        icon: ICONS.PENDING 
      },
      [PAYMENT_STATUS.COMPLETED]: { 
        label: 'Paid', 
        color: 'green', 
        icon: ICONS.CONFIRMED 
      },
      [PAYMENT_STATUS.FAILED]: { 
        label: 'Failed', 
        color: 'red', 
        icon: ICONS.PAYMENT_FAILED 
      },
      [PAYMENT_STATUS.REFUNDED]: { 
        label: 'Refunded', 
        color: 'gray', 
        icon: ICONS.REFUNDED 
      }
    },
    delivery: {
      [DELIVERY_STATUS.PENDING]: { 
        label: 'Preparing', 
        color: 'yellow', 
        icon: ICONS.PENDING 
      },
      [DELIVERY_STATUS.IN_TRANSIT]: { 
        label: 'In Transit', 
        color: 'blue', 
        icon: ICONS.IN_TRANSIT 
      },
      [DELIVERY_STATUS.DELIVERED]: { 
        label: 'Delivered', 
        color: 'green', 
        icon: ICONS.DELIVERED 
      },
      [DELIVERY_STATUS.FAILED]: { 
        label: 'Failed', 
        color: 'red', 
        icon: ICONS.CANCELLED 
      }
    }
  }

  const statusMap = statusMaps[type] || statusMaps.order
  return statusMap[status] || { 
    label: status, 
    color: 'gray', 
    icon: ICONS.DEFAULT,
    description: 'Unknown status' 
  }
}

/**
 * Check if order status transition is valid
 * @param {string} currentStatus - Current order status
 * @param {string} newStatus - Target order status
 * @param {string} userRole - User role (A = Admin, V = Vendor, U = Customer)
 * @returns {boolean} Whether the transition is valid
 */
export const isValidStatusTransition = (currentStatus, newStatus, userRole = USER_ROLES.USER) => {
  const transitions = {
    [ORDER_STATUS.PENDING]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED, ORDER_STATUS.PAYMENT_FAILED],
    [ORDER_STATUS.AWAITING_PAYMENT]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.PAYMENT_FAILED, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.PAYMENT_FAILED]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.PROCESSING, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.PROCESSING]: [ORDER_STATUS.SHIPPED, ORDER_STATUS.PARTIALLY_SHIPPED, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.SHIPPED]: [ORDER_STATUS.IN_TRANSIT, ORDER_STATUS.DELIVERED, ORDER_STATUS.RETURNED],
    [ORDER_STATUS.PARTIALLY_SHIPPED]: [ORDER_STATUS.IN_TRANSIT, ORDER_STATUS.DELIVERED, ORDER_STATUS.RETURNED],
    [ORDER_STATUS.IN_TRANSIT]: [ORDER_STATUS.OUT_FOR_DELIVERY, ORDER_STATUS.DELIVERED, ORDER_STATUS.RETURNED],
    [ORDER_STATUS.OUT_FOR_DELIVERY]: [ORDER_STATUS.DELIVERED, ORDER_STATUS.RETURNED],
    [ORDER_STATUS.DELIVERED]: [ORDER_STATUS.COMPLETED, ORDER_STATUS.RETURNED, ORDER_STATUS.DISPUTED],
    [ORDER_STATUS.COMPLETED]: [],
    [ORDER_STATUS.CANCELLED]: [],
    [ORDER_STATUS.RETURNED]: [],
    [ORDER_STATUS.REFUNDED]: [],
    [ORDER_STATUS.DISPUTED]: [ORDER_STATUS.RESOLVED, ORDER_STATUS.REFUNDED]
  }

  // Admin can force certain transitions
  if (userRole === USER_ROLES.ADMIN) {
    const adminAllowed = [ORDER_STATUS.CANCELLED, ORDER_STATUS.REFUNDED, ORDER_STATUS.ON_HOLD]
    if (adminAllowed.includes(newStatus)) {
      return true
    }
  }

  return transitions[currentStatus]?.includes(newStatus) || false
}

/**
 * Get next possible statuses for an order
 * @param {string} currentStatus - Current order status
 * @param {string} userRole - User role
 * @returns {Array} Array of possible next statuses
 */
export const getNextPossibleStatuses = (currentStatus, userRole = USER_ROLES.USER) => {
  const transitions = {
    [ORDER_STATUS.PENDING]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.AWAITING_PAYMENT]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.PAYMENT_FAILED, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.PAYMENT_FAILED]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.PROCESSING, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.PROCESSING]: [ORDER_STATUS.SHIPPED, ORDER_STATUS.PARTIALLY_SHIPPED, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.SHIPPED]: [ORDER_STATUS.IN_TRANSIT, ORDER_STATUS.DELIVERED],
    [ORDER_STATUS.PARTIALLY_SHIPPED]: [ORDER_STATUS.IN_TRANSIT, ORDER_STATUS.DELIVERED],
    [ORDER_STATUS.IN_TRANSIT]: [ORDER_STATUS.OUT_FOR_DELIVERY, ORDER_STATUS.DELIVERED],
    [ORDER_STATUS.OUT_FOR_DELIVERY]: [ORDER_STATUS.DELIVERED],
    [ORDER_STATUS.DELIVERED]: [ORDER_STATUS.COMPLETED, ORDER_STATUS.RETURNED, ORDER_STATUS.DISPUTED],
    [ORDER_STATUS.COMPLETED]: [],
    [ORDER_STATUS.CANCELLED]: [],
    [ORDER_STATUS.RETURNED]: [],
    [ORDER_STATUS.REFUNDED]: [],
    [ORDER_STATUS.DISPUTED]: [ORDER_STATUS.RESOLVED, ORDER_STATUS.REFUNDED]
  }

  let possibleStatuses = transitions[currentStatus] || []

  // Add admin-only statuses
  if (userRole === USER_ROLES.ADMIN) {
    possibleStatuses = [...possibleStatuses, ORDER_STATUS.ON_HOLD, ORDER_STATUS.REFUNDED]
  }

  return [...new Set(possibleStatuses)]
}

/**
 * Check if order can be cancelled by current user
 * @param {string} orderStatus - Current order status
 * @param {string} userRole - User role
 * @returns {boolean} Whether order can be cancelled
 */
export const canCancelOrder = (orderStatus, userRole = USER_ROLES.USER) => {
  const cancellableStatuses = [
    ORDER_STATUS.PENDING,
    ORDER_STATUS.AWAITING_PAYMENT,
    ORDER_STATUS.PAYMENT_FAILED,
    ORDER_STATUS.CONFIRMED,
    ORDER_STATUS.PROCESSING
  ]

  // Admin can cancel more statuses
  if (userRole === USER_ROLES.ADMIN) {
    return ![ORDER_STATUS.COMPLETED, ORDER_STATUS.CANCELLED, ORDER_STATUS.REFUNDED].includes(orderStatus)
  }

  return cancellableStatuses.includes(orderStatus)
}

/**
 * Check if order can be refunded
 * @param {string} orderStatus - Current order status
 * @param {Date} deliveredAt - Delivery date
 * @param {number} returnWindowDays - Return window in days
 * @returns {boolean} Whether order can be refunded
 */
export const canRefundOrder = (orderStatus, deliveredAt = null, returnWindowDays = 7) => {
  const refundableStatuses = [
    ORDER_STATUS.DELIVERED,
    ORDER_STATUS.COMPLETED,
    ORDER_STATUS.CANCELLED
  ]

  if (!refundableStatuses.includes(orderStatus)) {
    return false
  }

  // Check return window for delivered orders
  if (orderStatus === ORDER_STATUS.DELIVERED || orderStatus === ORDER_STATUS.COMPLETED) {
    if (!deliveredAt) return false
    
    const daysSinceDelivery = (new Date() - new Date(deliveredAt)) / (1000 * 60 * 60 * 24)
    return daysSinceDelivery <= returnWindowDays
  }

  return true
}

/**
 * Calculate order progress percentage
 * @param {string} orderStatus - Current order status
 * @returns {number} Progress percentage (0-100)
 */
export const calculateOrderProgress = (orderStatus) => {
  const progressMap = {
    [ORDER_STATUS.PENDING]: 10,
    [ORDER_STATUS.AWAITING_PAYMENT]: 15,
    [ORDER_STATUS.PAYMENT_FAILED]: 10,
    [ORDER_STATUS.CONFIRMED]: 25,
    [ORDER_STATUS.PROCESSING]: 40,
    [ORDER_STATUS.SHIPPED]: 60,
    [ORDER_STATUS.PARTIALLY_SHIPPED]: 55,
    [ORDER_STATUS.IN_TRANSIT]: 75,
    [ORDER_STATUS.OUT_FOR_DELIVERY]: 90,
    [ORDER_STATUS.DELIVERED]: 95,
    [ORDER_STATUS.COMPLETED]: 100,
    [ORDER_STATUS.CANCELLED]: 0,
    [ORDER_STATUS.RETURNED]: 0,
    [ORDER_STATUS.REFUNDED]: 0,
    [ORDER_STATUS.DISPUTED]: 50
  }

  return progressMap[orderStatus] || 0
}

/**
 * Check if order status is final (no further transitions possible)
 * @param {string} orderStatus - Order status
 * @returns {boolean} Whether status is final
 */
export const isFinalStatus = (orderStatus) => {
  const finalStatuses = [
    ORDER_STATUS.COMPLETED,
    ORDER_STATUS.CANCELLED,
    ORDER_STATUS.RETURNED,
    ORDER_STATUS.REFUNDED
  ]

  return finalStatuses.includes(orderStatus)
}

/**
 * Get estimated delivery time based on shipping method
 * @param {string} shippingMethod - Shipping method
 * @param {string} carrierCode - Carrier code
 * @returns {Object} Estimated delivery time range
 */
export const getEstimatedDeliveryTime = (shippingMethod, carrierCode) => {
  const deliveryTimes = {
    standard: { min: 3, max: 7 },
    express: { min: 1, max: 3 },
    overnight: { min: 1, max: 1 },
    economy: { min: 5, max: 10 }
  }

  const carrierAdjustments = {
    BLUEDART: { express: -1, standard: -1 },
    FEDEX: { express: -1, overnight: 0 },
    DTDC: { standard: 1, economy: 2 },
    DELHIVERY: { express: 0, standard: 0 }
  }

  let baseTime = deliveryTimes[shippingMethod] || deliveryTimes.standard
  const adjustment = carrierAdjustments[carrierCode]?.[shippingMethod] || 0

  return {
    min: Math.max(1, baseTime.min + adjustment),
    max: Math.max(baseTime.min + adjustment + 1, baseTime.max + adjustment)
  }
}

/**
 * Calculate order timeline milestones
 * @param {Object} order - Order object with timestamps
 * @returns {Array} Timeline milestones
 */
export const calculateOrderTimeline = (order) => {
  const timeline = []

  if (order.created_at) {
    timeline.push({
      status: ORDER_STATUS.PENDING,
      timestamp: order.created_at,
      completed: true
    })
  }

  if (order.confirmed_at) {
    timeline.push({
      status: ORDER_STATUS.CONFIRMED,
      timestamp: order.confirmed_at,
      completed: true
    })
  }

  if (order.shipped_at) {
    timeline.push({
      status: ORDER_STATUS.SHIPPED,
      timestamp: order.shipped_at,
      completed: true
    })
  }

  if (order.delivered_at) {
    timeline.push({
      status: ORDER_STATUS.DELIVERED,
      timestamp: order.delivered_at,
      completed: true
    })
  }

  if (order.completed_at) {
    timeline.push({
      status: ORDER_STATUS.COMPLETED,
      timestamp: order.completed_at,
      completed: true
    })
  }

  return timeline
}

/**
 * Calculates order summary
 * @param {Array} items - Order items
 * @param {Object} charges - Additional charges (shipping, tax, discount)
 * @returns {Object} Order summary
 */
export const calculateOrderSummary = (items = [], charges = {}) => {
  const subtotal = items.reduce((sum, item) => {
    return sum + (item.unit_price * item.quantity)
  }, 0)

  const shipping = charges.shipping_amount || 0
  const tax = charges.tax_amount || 0
  const discount = charges.discount_amount || 0

  const total = subtotal + shipping + tax - discount

  return {
    item_count: items.length,
    total_quantity: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: subtotal,
    shipping_amount: shipping,
    tax_amount: tax,
    discount_amount: discount,
    total_amount: Math.max(0, total),
    savings: discount
  }
}

/**
 * Generates order progress steps
 * @param {string} currentStatus - Current order status
 * @param {Array} statusLogs - Order status history
 * @returns {Array} Progress steps
 */
export const generateOrderProgress = (currentStatus, statusLogs = []) => {
  const defaultSteps = [
    { status: ORDER_STATUS.PENDING, label: 'Order Placed', icon: ICONS.PENDING },
    { status: ORDER_STATUS.CONFIRMED, label: 'Confirmed', icon: ICONS.CONFIRMED },
    { status: ORDER_STATUS.PROCESSING, label: 'Processing', icon: ICONS.PROCESSING },
    { status: ORDER_STATUS.SHIPPED, label: 'Shipped', icon: ICONS.SHIPPED },
    { status: ORDER_STATUS.DELIVERED, label: 'Delivered', icon: ICONS.DELIVERED }
  ]

  const currentIndex = defaultSteps.findIndex(step => step.status === currentStatus)
  
  return defaultSteps.map((step, index) => {
    const logEntry = statusLogs.find(log => log.to_status === step.status)
    
    return {
      ...step,
      completed: index <= currentIndex,
      active: index === currentIndex,
      timestamp: logEntry?.changed_at || null,
      note: logEntry?.note || null
    }
  })
}

/**
 * Formats cart items for order creation
 * @param {Array} cartItems - Raw cart items
 * @returns {Array} Formatted cart items
 */
export const formatCartItemsForOrder = (cartItems) => {
  if (!Array.isArray(cartItems)) return []
  
  return cartItems.map(item => ({
    listing_id: item.listing_id || item.id,
    quantity: parseInt(item.quantity) || 1,
    variation_details: item.variation_details || item.selectedVariation || {}
  }))
}

/**
 * Calculates estimated delivery date
 * @param {Date} orderDate - Order creation date
 * @param {number} deliveryDays - Expected delivery days
 * @param {Array} holidays - Holiday dates to exclude
 * @returns {Date} Estimated delivery date
 */
export const calculateEstimatedDelivery = (orderDate, deliveryDays = 3, holidays = []) => {
  const date = new Date(orderDate)
  let daysAdded = 0
  
  while (daysAdded < deliveryDays) {
    date.setDate(date.getDate() + 1)
    
    // Skip weekends and holidays
    const dayOfWeek = date.getDay()
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
    const isHoliday = holidays.some(holiday => 
      new Date(holiday).toDateString() === date.toDateString()
    )
    
    if (!isWeekend && !isHoliday) {
      daysAdded++
    }
  }
  
  return date
}

/**
 * Generates order export data
 * @param {Array} orders - Orders to export
 * @returns {Array} CSV-ready data
 */
export const generateOrderExportData = (orders) => {
  if (!Array.isArray(orders)) return []
  
  return orders.map(order => ({
    'Order Number': order.order_number,
    'Order Date': formatOrderDate(order.created_at),
    'Customer Name': order.customer_name || 'N/A',
    'Status': order.order_status,
    'Items': order.items?.length || 0,
    'Subtotal': formatOrderAmount(order.subtotal_amount),
    'Shipping': formatOrderAmount(order.shipping_amount),
    'Tax': formatOrderAmount(order.tax_amount),
    'Total': formatOrderAmount(order.total_amount),
    'Payment Mode': order.payment_mode,
    'Payment Status': order.payment_status
  }))
}

/**
 * Groups orders by status
 * @param {Array} orders - Orders to group
 * @returns {Object} Grouped orders
 */
export const groupOrdersByStatus = (orders) => {
  if (!Array.isArray(orders)) return {}
  
  return orders.reduce((groups, order) => {
    const status = order.order_status || 'unknown'
    
    if (!groups[status]) {
      groups[status] = []
    }
    
    groups[status].push(order)
    return groups
  }, {})
}

/**
 * Generates order analytics summary
 * @param {Array} orders - Orders for analysis
 * @returns {Object} Analytics summary
 */
export const generateOrderAnalytics = (orders) => {
  if (!Array.isArray(orders) || orders.length === 0) {
    return {
      total_orders: 0,
      total_revenue: 0,
      average_order_value: 0,
      status_breakdown: {},
      payment_mode_breakdown: {}
    }
  }

  const totalRevenue = orders.reduce((sum, order) => sum + (order.total_amount || 0), 0)
  const statusBreakdown = groupOrdersByStatus(orders)
  const paymentModeBreakdown = orders.reduce((groups, order) => {
    const mode = order.payment_mode || 'unknown'
    groups[mode] = (groups[mode] || 0) + 1
    return groups
  }, {})

  return {
    total_orders: orders.length,
    total_revenue: totalRevenue,
    average_order_value: orders.length > 0 ? totalRevenue / orders.length : 0,
    status_breakdown: Object.keys(statusBreakdown).reduce((result, status) => {
      result[status] = statusBreakdown[status].length
      return result
    }, {}),
    payment_mode_breakdown: paymentModeBreakdown
  }
}