**Order System Schema Documentation**

This document provides an overview of the order-related tables in our Etsy‑like marketplace, grouped by functional domain. It explains each table's purpose, key columns, and how they interrelate to support the end‑to‑end order lifecycle.

---

## 1. Core Order Tables

### 1.1 `orders`

- **Purpose**: Represents a single checkout event (an end‑to‑end order).
- **Key Columns**:
  - `id` (PK): Unique order identifier.
  - `user_id`: References buyer (`users.id`).
  - `order_status`: Current state (e.g., `pending`, `paid`, `shipped`, `completed`, `canceled`).
  - `total_amount`, `currency`: Final calculated order value.
  - `created_at`, `updated_at`: Timestamps for audit.

### 1.2 `order_items`

- **Purpose**: One row per listing in the order; supports multi-item carts across multiple vendors.
- **Key Columns**:
  - `order_id`: Links back to `orders`.
  - `listing_id`: Product reference.
  - `vendor_id`: Owner of the listing (`shops.id`).
  - `listing_return_policy_id`: Snapshot of return rules at checkout.
  - `quantity`, `unit_price`: Item-level quantity and price.
  - `created_at`: When the item was added to the order.

### 1.3 Relationships

```
order_items.order_id > orders.id
orders.user_id     > users.id
order_items.vendor_id > shops.id
```

---

## 2. Payment & Discount Tables

### 2.1 `order_payments`

- **Purpose**: Tracks payment attempts and methods for each order. Supports split or multi-currency payments.
- **Key Columns**:
  - `order_id`: Links back to `orders`.
  - `amount`, `currency`: Paid amount and currency.
  - `payment_status`, `payment_mode`: e.g., `pending`, `success`, and method (`cod`, `stripe`, `upi`).
  - `transaction_id`: Gateway reference.
  - `created_at`.

### 2.2 `discount_profiles`

- **Purpose**: Master list of all discount rules (vendor or platform). Used for both listing‑level and order‑level promotions.
- **Key Columns**:
  - `shop_id`: Null for platform‑wide offers.
  - `type`: `listing`, `order`, or `shipping`.
  - `code`: Coupon code (if applicable).
  - `discount_type`, `value`: `percentage` or fixed amount.
  - Validity window and usage limits.

### 2.3 `listing_discounts` & `order_discounts`

- **Purpose**: Junction tables that record which discounts applied to which listings or orders.
- **Key Columns**:
  - `listing_discounts`: `listing_id`, `discount_profile_id`.
  - `order_discounts`: `order_item_id`, `discount_profile_id`, `discount_amount`.
  - `applied_at`: Timestamp of application.

### 2.4 Relationships

```
order_payments.order_id > orders.id
listing_discounts.discount_profile_id > discount_profiles.id
order_discounts.order_item_id   > order_items.id
order_discounts.discount_profile_id > discount_profiles.id
```

---

## 3. Shipping & Fulfillment Tables

### 3.1 `order_delivery`

- **Purpose**: Stores shipping preferences and tracking for each item.
- **Key Columns**:
  - `order_item_id`: Links back to specific item.
  - `listing_delivery_profile_id`: Which shipping options were chosen.
  - `delivery_status`, `delivery_mode`: e.g., `pending`, `express`.
  - `tracking_number`, `estimated_delivery_date`.
  - `created_at`.

### 3.2 `order_fulfillments`

- **Purpose**: Captures one or more fulfillment steps per item (partial shipments, cancellations).
- **Key Columns**:
  - `order_item_id`, `fulfilled_by`: Who handled it.
  - `fulfillment_status`: `shipped`, `canceled`.
  - `tracking_number`, `shipped_at`, `delivered_at`.
  - `note`, `created_at`, `updated_at`.

### 3.3 Relationships

```
order_delivery.order_item_id     > order_items.id
order_delivery.listing_delivery_profile_id > listing_delivery_profiles.id
order_fulfillments.order_item_id > order_items.id
order_fulfillments.fulfilled_by  > users.id
```

---

## 4. Tax & Return Tables

### 4.1 `order_tax`

- **Purpose**: Records tax amount per order item.
- **Key Columns**:
  - `order_item_id`, `tax_id`: Links to `taxes` master table.
  - `tax_amount`, `created_at`.

### 4.2 `refunds`

- **Purpose**: Tracks refund requests and processing per item.
- **Key Columns**:
  - `order_item_id`, `refund_amount`, `reason`.
  - `initiated_by`: Who requested it.
  - `refund_status`, `shipping_fee_deducted`.
  - `created_at`, `processed_at`.

### 4.3 Return Policies

- **Tables**:
  - `return_policies`: Policy definitions per shop.
  - `listing_return_policy`: Links a listing to a policy.
- **Usage**: `order_items.listing_return_policy_id` points to the snapshot of that policy.

### 4.4 Relationships

```
order_tax.order_item_id         > order_items.id
order_tax.tax_id                > taxes.id
refunds.order_item_id           > order_items.id
order_items.listing_return_policy_id > listing_return_policy.id
```

---

## 5. Audit & Issue Tracking

### 5.1 `order_status_logs`

- **Purpose**: Full history of order status changes.
- **Key Columns**:
  - `from_status`, `to_status`, `changed_by`, `note`.
  - `changed_at`.

### 5.2 `order_issues`

- **Purpose**: Captures complaints or problems per order or per item.
- **Key Columns**:
  - `order_id`, `order_item_id`, `reported_by`.
  - `issue_type`, `status`, `description`.
  - `created_at`, `resolved_at`, `resolution_note`.

### 5.3 Relationships

```
order_status_logs.order_id   > orders.id
order_status_logs.changed_by > users.id
order_issues.order_id         > orders.id
order_issues.order_item_id    > order_items.id
order_issues.reported_by      > users.id
```

---

## 6. Integration & Best Practices

1. **Indexing**: Add indexes on foreign keys and status/date columns for fast lookups.
2. **RLS Policies**: Enforce row‑level security in Supabase so buyers see only their orders, vendors see only their items.
3. **ENUMs & Constraints**: Use PostgreSQL `ENUM` types or small lookup tables for status fields (`order_status`, `delivery_status`, etc.) to enforce data integrity.
4. **Soft Deletes**: Consider `deleted_at` columns if you need to archive rather than hard‑delete records.
5. **Audit Columns**: Where necessary, add `updated_by` and `updated_at` for deeper traceability.

---

With this documentation, your team will have a clear understanding of **which table handles which responsibility**, **how they link**, and **the end‑to‑end flow** from checkout through delivery, returns, and support.

