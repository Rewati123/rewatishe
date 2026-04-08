/**
 * TypeScript interfaces for database schema
 * Generated from SQL migration files
 */

/**
 * Source: 001_create_addresses_table.sql, table: addresses
 */
export interface Address {
  id: string;
  user_id: string;
  address_line_1: string;
  address_line_2: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  address_type: 'home' | 'work' | 'shipping' | 'billing' | 'business';
  is_default: boolean;
  address_label: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 008_create_shops_table.sql, table: shops
 */
export interface Shop {
  id: string;
  user_id: string;
  shop_name: string;
  shop_description: string | null;
  logo_url: string | null;
  website_url: string | null;
  shop_phone_number: string | null;
  shop_email: string | null;
  shop_address_id: string | null;
  shop_categories: {
    id: string;
    name: string;
    slug: string;
  }[];
  shop_hours: Record<string, {
    open: string;
    close: string;
    is_closed: boolean;
  }>;
  social_links: Record<string, {
    url: string;
    username?: string;
  }>;
  shop_currency: string;
  shop_metadata: Record<string, string | number | boolean | null>;
  is_active: boolean;
  verified: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 011_create_marketplace_schema.sql, enum: listing_type_enum
 */
export type ListingType = 'physical' | 'digital' | 'service';

/**
 * Source: 011_create_marketplace_schema.sql, enum: listing_status_enum
 */
export type ListingStatus = 'draft' | 'active' | 'paused' | 'sold_out' | 'archived';

/**
 * Source: 011_create_marketplace_schema.sql, table: listings
 */
export interface Listing {
  id: string;
  shop_id: string;
  title: string;
  description: string | null;
  listing_type: ListingType;
  price: number;
  quantity: number;
  is_featured: boolean;
  is_active: boolean;
  listing_status: ListingStatus;
  slug: string | null;
  meta_title: string | null;
  meta_description: string | null;
  tags: string[] | null;
  
  // Digital product fields
  digital_file_url: string | null;
  digital_file_size: number | null;
  digital_file_type: string | null;
  download_limit: number | null;
  
  // Physical product fields
  stock: number | null;
  sku: string | null;
  weight: number | null;
  dimensions: {
    width?: number;
    height?: number;
    depth?: number;
    unit?: string;
  } | null;
  shipping_required: boolean | null;
  
  // Service fields
  is_online: boolean | null;
  booking_duration_minutes: number | null;
  location_id: string | null;
  meeting_url: string | null;
  max_attendees: number | null;
  requires_approval: boolean | null;
  
  listing_metadata: Record<string, string | number | boolean | null>;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

/**
 * Source: 011_create_marketplace_schema.sql, table: listing_images
 */
export interface ListingImage {
  id: string;
  listing_id: string;
  image_url: string;
  alt_text: string | null;
  display_order: number;
  is_primary: boolean;
  file_size: number | null;
  width: number | null;
  height: number | null;
  image_type: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 011_create_marketplace_schema.sql, table: listing_variations
 */
export interface ListingVariation {
  id: string;
  listing_id: string;
  variation_name: string;
  variation_value: string;
  price_adjustment: number;
  stock: number | null;
  sku: string | null;
  weight: number | null;
  display_order: number;
  is_available: boolean;
  variation_metadata: Record<string, string | number | boolean | null>;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 011_create_marketplace_schema.sql, table: listing_attributes
 */
export interface ListingAttribute {
  id: string;
  listing_id: string;
  attribute_name: string;
  attribute_value: string;
  attribute_type: 'text' | 'number' | 'boolean' | 'date' | 'url';
  display_order: number;
  is_filterable: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 011_create_marketplace_schema.sql, table: listing_materials
 */
export interface ListingMaterial {
  id: string;
  listing_id: string;
  material_name: string;
  percentage: number | null;
  is_primary: boolean;
  is_sustainable: boolean;
  certification: string | null;
  created_at: string;
}

/**
 * Source: 011_create_marketplace_schema.sql, table: delivery_profiles
 */
export interface DeliveryProfile {
  id: string;
  shop_id: string;
  profile_name: string;
  is_default: boolean;
  shipping_zones: {
    zone_name: string;
    countries: string[];
    regions?: string[];
    postal_codes?: string[];
    shipping_rates: {
      rate_name: string;
      base_rate: number;
      additional_item_rate?: number;
      free_shipping_threshold?: number;
      delivery_time_min: number;
      delivery_time_max: number;
      delivery_time_unit: 'hours' | 'days' | 'weeks';
    }[];
  }[];
  processing_time_min: number;
  processing_time_max: number;
  free_shipping_threshold: number | null;
  delivery_metadata: Record<string, string | number | boolean | null>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 011_create_marketplace_schema.sql, table: return_policies
 */
export interface ReturnPolicy {
  id: string;
  shop_id: string;
  policy_name: string;
  is_default: boolean;
  return_window_days: number;
  accepts_returns: boolean;
  accepts_exchanges: boolean;
  accepts_refunds: boolean;
  condition_description: string | null;
  return_shipping_paid_by: 'buyer' | 'seller' | 'shared';
  policy_details: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 011_create_marketplace_schema.sql, table: shop_sections
 */
export interface ShopSection {
  id: string;
  shop_id: string;
  section_name: string;
  description: string | null;
  display_order: number;
  is_active: boolean;
  slug: string | null;
  section_metadata: Record<string, string | number | boolean | null>;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 019_create_taxes_and_delivery_schema.sql, table: tax_categories
 */
export interface TaxCategory {
  id: string;
  category_name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 019_create_taxes_and_delivery_schema.sql, table: taxes
 */
export interface Tax {
  id: string;
  tax_category_id: string;
  country: string;
  state_province: string | null;
  city: string | null;
  postal_code_pattern: string | null;
  tax_name: string;
  tax_type: 'percentage' | 'fixed' | 'tiered';
  tax_rate: number;
  applies_to_shipping: boolean;
  applies_to_digital: boolean;
  applies_to_physical: boolean;
  applies_to_services: boolean;
  minimum_taxable_amount: number;
  maximum_taxable_amount: number | null;
  effective_from: string;
  effective_until: string | null;
  is_active: boolean;
  tax_metadata: Record<string, string | number | boolean | null>;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 019_create_taxes_and_delivery_schema.sql, table: listing_delivery_profiles
 */
export interface ListingDeliveryProfile {
  id: string;
  listing_id: string;
  profile_name: string;
  is_primary: boolean;
  shipping_methods: {
    method_name: string;
    carrier: string;
    service_level: string;
    rate: number;
    delivery_time_min: number;
    delivery_time_max: number;
    delivery_time_unit: 'hours' | 'days' | 'weeks';
  }[];
  processing_time_min: number;
  processing_time_max: number;
  processing_time_unit: 'hours' | 'days' | 'weeks';
  origin_address_id: string | null;
  origin_country: string;
  ships_to_countries: string[];
  excluded_regions: string[];
  requires_signature: boolean;
  is_fragile: boolean;
  requires_adult_signature: boolean;
  insurance_available: boolean;
  tracking_available: boolean;
  delivery_metadata: Record<string, string | number | boolean | null>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 019_create_taxes_and_delivery_schema.sql, table: listing_return_policy
 */
export interface ListingReturnPolicy {
  id: string;
  listing_id: string;
  policy_name: string;
  is_primary: boolean;
  return_window_days: number;
  exchange_window_days: number | null;
  accepts_returns: boolean;
  accepts_exchanges: boolean;
  accepts_cancellations: boolean;
  cancellation_window_hours: number | null;
  condition_requirements: string;
  original_packaging_required: boolean;
  tags_labels_required: boolean;
  return_shipping_paid_by: 'buyer' | 'seller' | 'shared';
  free_return_shipping_threshold: number | null;
  restocking_fee_percentage: number;
  restocking_fee_applies_to: string[];
  refund_method: 'original' | 'credit' | 'both';
  refund_processing_days: number;
  final_sale_items: string[];
  no_return_reasons: string[];
  policy_details: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 020_create_orders_and_commerce_schema.sql, enum: order_status_enum
 */
export type OrderStatus = 
  | 'pending'
  | 'awaiting_payment'
  | 'payment_failed'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'completed'
  | 'cancelled'
  | 'refunded'
  | 'disputed'
  | 'returned'
  | 'partially_shipped'
  | 'on_hold';

/**
 * Source: 020_create_orders_and_commerce_schema.sql, enum: payment_status_enum
 */
export type PaymentStatus = 
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'refunded'
  | 'disputed'
  | 'on_hold';

/**
 * Source: 020_create_orders_and_commerce_schema.sql, enum: payment_mode_enum
 */
export type PaymentMode = 
  | 'cod'
  | 'online'
  | 'bank_transfer'
  | 'wallet'
  | 'upi'
  | 'card'
  | 'emi'
  | 'pay_later';

/**
 * Source: 020_create_orders_and_commerce_schema.sql, enum: delivery_status_enum
 */
export type DeliveryStatus = 
  | 'pending'
  | 'ready_to_ship'
  | 'shipped'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'failed_delivery'
  | 'returned_to_sender'
  | 'lost'
  | 'damaged'
  | 'cancelled';

/**
 * Source: 020_create_orders_and_commerce_schema.sql, enum: fulfillment_status_enum
 */
export type FulfillmentStatus = 
  | 'pending'
  | 'processing'
  | 'ready_to_ship'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'delivery_failed'
  | 'returned_to_sender'
  | 'cancelled'
  | 'returned'
  | 'exception';

/**
 * Source: 020_create_orders_and_commerce_schema.sql, enum: refund_status_enum
 */
export type RefundStatus = 
  | 'requested'
  | 'processing'
  | 'approved'
  | 'completed'
  | 'rejected'
  | 'cancelled';

/**
 * Source: 020_create_orders_and_commerce_schema.sql, table: orders
 */
export interface Order {
  id: string;
  user_id: string;
  order_number: string;
  order_status: OrderStatus;
  subtotal_amount: number;
  shipping_amount: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  currency: string;
  payment_required: boolean;
  billing_address_id: string | null;
  shipping_address_id: string | null;
  customer_notes: string | null;
  order_source: string;
  special_instructions: string | null;
  order_metadata: Record<string, string | number | boolean | null>;
  estimated_delivery_date: string | null;
  requested_delivery_date: string | null;
  created_at: string;
  updated_at: string;
  confirmed_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  completed_at: string | null;
}

/**
 * Source: 020_create_orders_and_commerce_schema.sql, table: order_items
 */
export interface OrderItem {
  id: string;
  order_id: string;
  listing_id: string;
  vendor_id: string;
  listing_return_policy_id: string | null;
  product_title: string;
  product_description: string | null;
  product_sku: string | null;
  variation_details: Record<string, string | number | boolean | null>;
  quantity: number;
  unit_price: number;
  total_price: number;
  item_discount_amount: number;
  digital_download_url: string | null;
  download_attempts: number;
  download_expires_at: string | null;
  item_status: OrderStatus;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 020_create_orders_and_commerce_schema.sql, table: order_payments
 */
export interface OrderPayment {
  id: string;
  order_id: string;
  amount: number;
  payment_status: PaymentStatus;
  payment_mode: PaymentMode;
  transaction_id: string | null;
  payment_gateway: string | null;
  gateway_transaction_id: string | null;
  payment_metadata: Record<string, string | number | boolean | null>;
  cod_amount: number | null;
  cod_collected_at: string | null;
  cod_collected_by: string | null;
  failure_reason: string | null;
  failure_code: string | null;
  created_at: string;
  updated_at: string;
  processed_at: string | null;
}

/**
 * Source: 020_create_orders_and_commerce_schema.sql, table: order_delivery
 */
export interface OrderDelivery {
  id: string;
  order_id: string;
  order_item_id: string | null;
  listing_delivery_profile_id: string | null;
  delivery_status: DeliveryStatus;
  delivery_mode: string;
  tracking_number: string | null;
  carrier_name: string | null;
  carrier_tracking_url: string | null;
  estimated_delivery_date: string | null;
  actual_delivery_date: string | null;
  delivery_time_slot: string | null;
  delivery_address: {
    address_line_1: string;
    address_line_2?: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
    recipient_name?: string;
    phone_number?: string;
  };
  delivery_person_name: string | null;
  delivery_person_phone: string | null;
  delivery_instructions: string | null;
  delivery_metadata: Record<string, string | number | boolean | null>;
  delivery_signature_url: string | null;
  delivery_photo_url: string | null;
  delivery_otp: string | null;
  created_at: string;
  updated_at: string;
  shipped_at: string | null;
  delivered_at: string | null;
}

/**
 * Source: 020_create_orders_and_commerce_schema.sql, table: order_fulfillments
 */
export interface OrderFulfillment {
  id: string;
  order_item_id: string;
  fulfillment_number: string;
  wave_id: string | null;
  parent_fulfillment_id: string | null;
  quantity_to_fulfill: number;
  quantity_fulfilled: number;
  quantity_shipped: number;
  quantity_delivered: number;
  quantity_returned: number;
  fulfilled_by: string;
  fulfillment_center_id: string | null;
  fulfillment_center_name: string | null;
  pick_location: string | null;
  fulfillment_status: FulfillmentStatus;
  priority_level: number;
  fulfillment_method: string;
  carrier_code: string | null;
  carrier_name: string | null;
  carrier_service_code: string | null;
  carrier_service_name: string | null;
  tracking_number: string | null;
  master_tracking_number: string | null;
  shipping_label_url: string | null;
  package_weight_grams: number | null;
  package_dimensions_cm: string | null;
  package_type: string | null;
  insurance_value: number | null;
  signature_required: boolean;
  adult_signature_required: boolean;
  estimated_ship_date: string | null;
  estimated_delivery_date: string | null;
  promised_delivery_date: string | null;
  latest_delivery_date: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  returned_at: string | null;
  shipping_address_validated: boolean;
  delivery_instructions: string | null;
  special_handling_instructions: string | null;
  delivery_confirmation_method: string | null;
  delivery_photo_url: string | null;
  delivery_signature_url: string | null;
  fulfillment_cost: number | null;
  shipping_cost: number | null;
  insurance_cost: number | null;
  packaging_cost: number | null;
  attempt_count: number;
  max_attempts: number;
  last_failure_reason: string | null;
  last_failure_at: string | null;
  next_retry_at: string | null;
  return_tracking_number: string | null;
  return_carrier_name: string | null;
  return_reason: string | null;
  return_authorized_at: string | null;
  return_received_at: string | null;
  return_condition: string | null;
  external_fulfillment_id: string | null;
  automation_rules_applied: {
    rule_id: string;
    rule_name: string;
    action_taken: string;
    applied_at: string;
  }[];
  fulfillment_notes: string | null;
  internal_notes: string | null;
  customer_notifications: {
    type: 'email' | 'sms' | 'push';
    sent_at: string;
    status: 'sent' | 'failed' | 'delivered';
    template_id?: string;
  }[];
  fulfillment_metadata: Record<string, string | number | boolean | null>;
  carrier_metadata: Record<string, string | number | boolean | null> | null;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 020_create_orders_and_commerce_schema.sql, table: refunds
 */
export interface Refund {
  id: string;
  order_item_id: string;
  refund_amount: number;
  refund_reason: string;
  detailed_reason: string | null;
  initiated_by: string;
  approved_by: string | null;
  refund_status: RefundStatus;
  item_refund_amount: number;
  shipping_fee_refunded: number;
  shipping_fee_deducted: number;
  restocking_fee: number;
  refund_method: string | null;
  refund_transaction_id: string | null;
  return_tracking_number: string | null;
  return_shipped_at: string | null;
  return_received_at: string | null;
  created_at: string;
  updated_at: string;
  approved_at: string | null;
  processed_at: string | null;
  completed_at: string | null;
}

/**
 * Source: 023_create_connections_table.sql, table: connections
 */
export interface Connection {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: 'pending' | 'accepted' | 'rejected';
  message: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 023_create_sales_analytics_view.sql, table: sales_analytics
 */
export interface SalesAnalytics {
  id: string;
  order_item_id: string;
  order_id: string;
  listing_id: string;
  shop_id: string;
  customer_id: string | null;
  product_title: string;
  product_sku: string | null;
  product_category: string | null;
  variation_details: Record<string, string | number | boolean | null>;
  order_number: string;
  quantity: number;
  unit_price: number;
  total_item_price: number;
  order_subtotal_amount: number;
  order_shipping_amount: number;
  order_tax_amount: number;
  order_discount_amount: number;
  order_total_amount: number;
  item_discount_amount: number;
  total_revenue: number;
  payment_mode: PaymentMode;
  payment_status: PaymentStatus;
  currency: string;
  delivery_status: DeliveryStatus;
  delivery_region: string | null;
  delivery_country: string;
  delivery_mode: string | null;
  is_returned: boolean;
  return_reason: string | null;
  returned_at: string | null;
  is_refunded: boolean;
  refund_amount: number;
  refund_status: RefundStatus | null;
  refunded_at: string | null;
  sale_status: 'completed' | 'returned' | 'refunded' | 'disputed';
  ordered_at: string;
  delivered_at: string;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 024_create_vendor_payment_system.sql, enum: payment_provider_enum
 */
export type PaymentProvider = 
  | 'razorpay'
  | 'paypal'
  | 'stripe'
  | 'payu'
  | 'cashfree'
  | 'phonepe'
  | 'googlepay'
  | 'paytm';

/**
 * Source: 024_create_vendor_payment_system.sql, enum: payment_account_status_enum
 */
export type PaymentAccountStatus = 
  | 'connected'
  | 'disconnected'
  | 'pending'
  | 'suspended'
  | 'expired';

/**
 * Source: 024_create_vendor_payment_system.sql, table: shop_payment_accounts
 */
export interface ShopPaymentAccount {
  id: string;
  shop_id: string;
  provider: PaymentProvider;
  merchant_id: string;
  access_token: string | null;
  refresh_token: string | null;
  token_expiry: string | null;
  status: PaymentAccountStatus;
  connected_at: string;
  last_sync_at: string | null;
  metadata: Record<string, string | number | boolean | null>;
  created_at: string;
  updated_at: string;
}

/**
 * Source: 024_create_vendor_payment_system.sql, table: vendor_payment_settings
 */
export interface VendorPaymentSettings {
  id: string;
  shop_id: string;
  accepts_international: boolean;
  settlement_currency: string;
  fx_markup_percent: number;
  auto_settlement: boolean;
  settlement_schedule: string;
  minimum_settlement_amount: number;
  webhook_url: string | null;
  webhook_secret: string | null;
  is_live_mode: boolean;
  created_at: string;
  updated_at: string;
}