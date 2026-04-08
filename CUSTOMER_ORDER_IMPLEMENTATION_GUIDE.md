# Customer Order Management Implementation Guide

## Overview

This document provides a comprehensive guide for implementing the customer-level order management system. The implementation includes optimized database views, atomic operations via stored procedures, and comprehensive state management.

## Database Structure

### Views Created

1. **customer_orders_view** - Optimized view with all order details and related information
2. **customer_order_items_view** - Detailed view for order items with product and vendor information
3. **customer_order_history_view** - Simplified view for order history and analytics

### Functions Created

1. **create_customer_order()** - Atomic order creation with full validation
2. **update_customer_order_status()** - Safe status updates with validation
3. **get_customer_order_summary()** - Customer analytics and summary
4. **calculate_order_totals()** - Calculate taxes, shipping, discounts

### Triggers Implemented

1. **update_order_status_from_items** - Auto-update order status based on item statuses
2. **log_order_status_change** - Automatic status change logging
3. **handle_order_cancellation** - Proper cancellation handling
4. **validate_item_status_transition** - Status transition validation
5. **send_order_notifications** - Real-time notifications via pg_notify

## Service Implementation

### Customer Order Service Features

```javascript
// Key methods available:
customerOrderService.getCustomerOrders(options);
customerOrderService.getCustomerOrder(orderId);
customerOrderService.createOrder(orderData);
customerOrderService.cancelOrder(orderId, reason);
customerOrderService.cancelOrderItem(orderItemId, reason);
customerOrderService.requestRefund(orderItemId, refundData);
customerOrderService.getCustomerOrderHistory(options);
customerOrderService.trackOrder(orderNumber);
customerOrderService.reorder(orderId, itemIds);
customerOrderService.getCustomerOrderSummary();
```

### Store Implementation

```javascript
// Store usage example:
const customerOrderStore = useCustomerOrderStore()

// Fetch orders
await customerOrderStore.fetchCustomerOrders({
  status: 'pending',
  page: 1,
  limit: 20
})

// Create order
await customerOrderStore.createOrder({
  cart_items: [...],
  shipping_address_id: 'uuid',
  payment_mode: 'online'
})

// Cancel order
await customerOrderStore.cancelOrder(orderId, 'Customer requested')
```

## Usage Examples

### 1. Fetching Customer Orders with Filters

```javascript
import { useCustomerOrderStore } from "@/stores/orders/customerOrderStore";

function OrdersPage() {
  const store = useCustomerOrderStore();

  useEffect(() => {
    store.fetchCustomerOrders({
      status: "pending",
      date_from: "2024-01-01",
      date_to: "2024-12-31",
      page: 1,
      limit: 20,
    });
  }, []);

  return (
    <div>
      {store.loading.orders ? (
        <div>Loading...</div>
      ) : (
        <div>
          {store.customerOrders.map((order) => (
            <OrderCard key={order.order_id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}
```

### 2. Creating an Order

```javascript
async function createNewOrder(cartItems, addresses, paymentInfo) {
  const orderData = {
    cart_items: cartItems.map((item) => ({
      listing_id: item.listing_id,
      quantity: item.quantity,
    })),
    shipping_address_id: addresses.shipping.id,
    billing_address_id: addresses.billing?.id,
    payment_mode: paymentInfo.mode,
    customer_notes: "Please handle with care",
    discount_codes: ["SAVE10"],
  };

  const result = await customerOrderStore.createOrder(orderData);

  if (result.success) {
    console.log("Order created:", result.data.order_number);
    // Redirect to order confirmation
  } else {
    console.error("Order creation failed:", result.error);
  }
}
```

### 3. Order Tracking

```javascript
function TrackOrderPage({ orderNumber }) {
  const store = useCustomerOrderStore();

  useEffect(() => {
    store.trackOrder(orderNumber);
  }, [orderNumber]);

  if (store.loading.tracking) return <div>Loading...</div>;

  const tracking = store.trackingData?.tracking_summary;

  return (
    <div>
      <h2>Order Tracking: {orderNumber}</h2>
      <div>Status: {tracking?.current_status?.label}</div>
      <div>Progress: {tracking?.progress_percentage}%</div>

      {tracking?.tracking_numbers?.map((track) => (
        <div key={track.tracking_number}>
          <p>Product: {track.product_title}</p>
          <p>Tracking: {track.tracking_number}</p>
          <p>Carrier: {track.carrier_name}</p>
        </div>
      ))}
    </div>
  );
}
```

### 4. Order Cancellation

```javascript
async function handleOrderCancellation(orderId) {
  const reason = "Changed my mind";

  const result = await customerOrderStore.cancelOrder(orderId, reason);

  if (result.success) {
    toast.success("Order cancelled successfully");
  } else {
    toast.error(result.error);
  }
}

// Cancel specific item
async function handleItemCancellation(orderItemId) {
  const reason = "Wrong size ordered";

  const result = await customerOrderStore.cancelOrderItem(orderItemId, reason);

  if (result.success) {
    toast.success("Item cancelled successfully");
  }
}
```

### 5. Refund Request

```javascript
async function requestRefund(orderItemId) {
  const refundData = {
    refund_amount: 999.99, // Optional, defaults to item price
    reason: "Product defective",
    customer_notes: "The product arrived damaged",
  };

  const result = await customerOrderStore.requestRefund(
    orderItemId,
    refundData
  );

  if (result.success) {
    toast.success("Refund request submitted");
  }
}
```

### 6. Reordering Items

```javascript
async function handleReorder(orderId) {
  // Check which items can be reordered
  const result = await customerOrderStore.prepareReorder(orderId);

  if (result.success) {
    const { available_items, unavailable_items } = result.data;

    if (available_items.length > 0) {
      // Add available items to cart
      const cartItems = available_items.map((item) => ({
        listing_id: item.listing_id,
        quantity: item.quantity,
      }));

      // Add to cart and redirect to checkout
      addToCart(cartItems);
    }

    if (unavailable_items.length > 0) {
      // Show unavailable items message
      showUnavailableItemsDialog(unavailable_items);
    }
  }
}
```

### 7. Order History and Analytics

```javascript
function OrderHistoryPage() {
  const store = useCustomerOrderStore();

  useEffect(() => {
    store.fetchOrderHistory({
      period: "last_30_days",
      limit: 50,
    });
  }, []);

  const { orderHistory, analytics } = store;

  return (
    <div>
      <div className="analytics-section">
        <div>Total Orders: {analytics?.total_orders}</div>
        <div>Total Spent: {analytics?.formatted_total_spent}</div>
        <div>Average Order: {analytics?.formatted_average_order_value}</div>
      </div>

      <div className="order-history">
        {orderHistory?.map((order) => (
          <OrderHistoryCard key={order.order_id} order={order} />
        ))}
      </div>

      <div className="favorite-shops">
        <h3>Favorite Shops</h3>
        {analytics?.favorite_shops?.map((shop) => (
          <div key={shop.shop_name}>
            {shop.shop_name} - {shop.order_count} orders
          </div>
        ))}
      </div>
    </div>
  );
}
```

### 8. Order Summary Dashboard

```javascript
function OrderDashboard() {
  const store = useCustomerOrderStore();

  useEffect(() => {
    store.fetchOrderSummary();
  }, []);

  const summary = store.orderSummary;

  return (
    <div>
      <div className="recent-orders">
        <h3>Recent Orders</h3>
        {summary?.recent_orders?.map((order) => (
          <RecentOrderCard key={order.order_id} order={order} />
        ))}
      </div>

      <div className="statistics">
        <StatCard
          title="Total Orders"
          value={summary?.statistics?.total_orders}
        />
        <StatCard title="Pending" value={summary?.statistics?.pending_orders} />
        <StatCard
          title="Delivered"
          value={summary?.statistics?.delivered_orders}
        />
      </div>

      <div className="quick-actions">
        {summary?.quick_actions?.can_track_orders && (
          <Button onClick={() => navigate("/track-order")}>Track Orders</Button>
        )}

        {summary?.quick_actions?.can_reorder && (
          <Button onClick={() => navigate("/order-history")}>
            Reorder Items
          </Button>
        )}
      </div>
    </div>
  );
}
```

## Database Migration

To implement this system, run the following migrations in order:

1. `020_create_orders_and_commerce_schema.sql` (Base schema)
2. `021_create_customer_order_views_and_triggers.sql` (Views and triggers)
3. `022_create_customer_order_functions.sql` (Database functions)

## Key Features

### ✅ Optimized Performance

- Database views eliminate complex joins
- Indexed queries for fast lookups
- Atomic operations via stored procedures

### ✅ Comprehensive Order Management

- Create, cancel, track orders
- Item-level operations
- Refund request system
- Reorder functionality

### ✅ Real-time Updates

- Automatic status transitions
- Trigger-based notifications
- State synchronization

### ✅ Analytics and Reporting

- Order history with metrics
- Customer analytics
- Spending patterns
- Favorite shops tracking

### ✅ Robust Validation

- Status transition validation
- Business rule enforcement
- Error handling and logging

### ✅ Customer-Centric Design

- Easy order tracking
- Self-service cancellations
- Transparent refund process
- Purchase history access

## Integration with Existing Systems

The customer order system integrates seamlessly with:

- Cart system (for order creation)
- Payment processing
- Inventory management
- Notification system
- Analytics dashboard

All functions use the existing utilities and constants for consistency and maintainability.

## Security Considerations

- Row Level Security (RLS) policies ensure data access control
- Database functions use SECURITY DEFINER for controlled access
- Input validation prevents injection attacks
- Audit trail via status logs

This implementation provides a complete, production-ready customer order management system with optimal performance and user experience.
