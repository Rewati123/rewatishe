-- Migration: 020_create_orders_and_commerce_schema.sql
-- Description: Create comprehensive order management system for marketplace
-- Dependencies: 019_create_taxes_and_delivery_schema.sql

-- ===================================
-- ORDER STATUS ENUMS
-- ===================================

CREATE TYPE public.order_status_enum AS ENUM (
  'pending',           -- Order created, awaiting payment
  'awaiting_payment',  -- Payment in progress
  'payment_failed',    -- Payment failed, order on hold
  'confirmed',         -- Payment confirmed, order confirmed
  'processing',        -- Order being prepared/manufactured
  'shipped',           -- Order shipped
  'in_transit',        -- Order in transit
  'out_for_delivery',  -- Order out for delivery
  'delivered',         -- Order delivered successfully
  'completed',         -- Order completed (after return window)
  'cancelled',         -- Order cancelled
  'refunded',          -- Order refunded
  'disputed',          -- Order in dispute
  'returned',          -- Order returned
  'partially_shipped', -- Partial shipment sent
  'on_hold'           -- Order on hold (various reasons)
);

CREATE TYPE public.payment_status_enum AS ENUM (
  'pending',     -- Payment initiated
  'processing',  -- Payment being processed
  'completed',   -- Payment successful
  'failed',      -- Payment failed
  'cancelled',   -- Payment cancelled
  'refunded',    -- Payment refunded
  'disputed',    -- Payment disputed/chargeback
  'on_hold'      -- Payment on hold for review
);

CREATE TYPE public.payment_mode_enum AS ENUM (
  'cod',           -- Cash on Delivery
  'online',        -- Online payment (UPI, Card, Wallet)
  'bank_transfer', -- Bank transfer
  'wallet',        -- Digital wallet
  'upi',           -- UPI payment
  'card',          -- Credit/Debit card
  'emi',           -- EMI payment
  'pay_later'      -- Buy now, pay later
);

CREATE TYPE public.delivery_status_enum AS ENUM (
  'pending',         -- Awaiting shipment
  'ready_to_ship',   -- Ready to be shipped
  'shipped',         -- Package shipped
  'in_transit',      -- Package in transit
  'out_for_delivery', -- Out for delivery
  'delivered',       -- Successfully delivered
  'failed_delivery', -- Delivery failed
  'returned_to_sender', -- Returned to sender
  'lost',            -- Package lost
  'damaged',         -- Package damaged
  'cancelled'        -- Delivery cancelled
);

CREATE TYPE public.fulfillment_status_enum AS ENUM (
  'pending',           -- Awaiting fulfillment
  'processing',        -- Being processed/picked
  'ready_to_ship',     -- Packed and ready to ship
  'shipped',           -- Shipped/in transit
  'out_for_delivery',  -- Out for delivery
  'delivered',         -- Successfully delivered
  'delivery_failed',   -- Delivery attempt failed
  'returned_to_sender', -- Returned to sender
  'cancelled',         -- Fulfillment cancelled
  'returned',          -- Item returned by customer
  'exception'          -- Shipping exception/issue
);

CREATE TYPE public.refund_status_enum AS ENUM (
  'requested',  -- Refund requested
  'processing', -- Refund being processed
  'approved',   -- Refund approved
  'completed',  -- Refund completed
  'rejected',   -- Refund rejected
  'cancelled'   -- Refund request cancelled
);

-- ===================================
-- MAIN ORDERS TABLE
-- ===================================

CREATE TABLE public.orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE RESTRICT NOT NULL,
  
  -- Order identification
  order_number VARCHAR(50) UNIQUE NOT NULL, -- Human-friendly order number
  
  -- Order status and workflow
  order_status public.order_status_enum DEFAULT 'pending' NOT NULL,
  
  -- Financial details
  subtotal_amount NUMERIC(12,2) NOT NULL CHECK (subtotal_amount >= 0),
  shipping_amount NUMERIC(12,2) DEFAULT 0 CHECK (shipping_amount >= 0),
  tax_amount NUMERIC(12,2) DEFAULT 0 CHECK (tax_amount >= 0),
  discount_amount NUMERIC(12,2) DEFAULT 0 CHECK (discount_amount >= 0),
  total_amount NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),
  
  -- Currency and payment
  currency VARCHAR(3) DEFAULT 'INR' NOT NULL,
  payment_required BOOLEAN DEFAULT true NOT NULL, -- COD orders set to false initially
  
  -- Customer information
  billing_address_id UUID REFERENCES public.addresses(id) ON DELETE RESTRICT,
  shipping_address_id UUID REFERENCES public.addresses(id) ON DELETE RESTRICT,
  customer_notes TEXT,
  
  -- Order metadata
  order_source VARCHAR(50) DEFAULT 'web', -- 'web', 'mobile', 'api'
  special_instructions TEXT,
  order_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Delivery expectations
  estimated_delivery_date DATE,
  requested_delivery_date DATE,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  confirmed_at TIMESTAMPTZ,
  shipped_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  
  -- Constraints
  CONSTRAINT valid_amounts CHECK (
    total_amount = subtotal_amount + shipping_amount + tax_amount - discount_amount
  ),
  CONSTRAINT valid_delivery_dates CHECK (
    requested_delivery_date IS NULL OR requested_delivery_date >= created_at::date
  )
);

-- ===================================
-- ORDER ITEMS TABLE
-- ===================================

CREATE TABLE public.order_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  listing_id UUID REFERENCES public.listings(id) ON DELETE RESTRICT NOT NULL,
  vendor_id UUID REFERENCES public.shops(id) ON DELETE RESTRICT NOT NULL, -- Shop that owns the listing
  
  -- Shop-level policies
  listing_return_policy_id UUID REFERENCES public.return_policies(id) ON DELETE SET NULL,
  
  -- Product details at time of order
  product_title TEXT NOT NULL,
  product_description TEXT,
  product_sku TEXT,
  
  -- Variation details (if applicable)
  variation_details JSONB DEFAULT '{}'::jsonb, -- Size, color, etc. selected
  
  -- Pricing and quantity
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
  total_price NUMERIC(12,2) NOT NULL CHECK (total_price >= 0),
  
  -- Item-specific discounts
  item_discount_amount NUMERIC(12,2) DEFAULT 0 CHECK (item_discount_amount >= 0),
  
  -- Digital product details
  digital_download_url TEXT,
  download_attempts INTEGER DEFAULT 0,
  download_expires_at TIMESTAMPTZ,
  
  -- Status tracking
  item_status public.order_status_enum DEFAULT 'pending' NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_total_price CHECK (
    total_price = (unit_price * quantity) - item_discount_amount
  )
);

-- ===================================
-- ORDER PAYMENTS TABLE
-- ===================================

CREATE TABLE public.order_payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  
  -- Payment details
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  payment_status public.payment_status_enum DEFAULT 'pending' NOT NULL,
  payment_mode public.payment_mode_enum NOT NULL,
  
  -- External payment tracking
  transaction_id VARCHAR(255), -- External payment gateway transaction ID
  payment_gateway VARCHAR(50), -- 'razorpay', 'payu', 'phonepe', etc.
  gateway_transaction_id VARCHAR(255), -- Gateway-specific transaction ID
  
  -- Payment metadata
  payment_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- COD specific
  cod_amount NUMERIC(12,2), -- Amount to be collected on delivery
  cod_collected_at TIMESTAMPTZ,
  cod_collected_by UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- Delivery person
  
  -- Failure details
  failure_reason TEXT,
  failure_code VARCHAR(50),
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  processed_at TIMESTAMPTZ,
  
  -- Constraints
  CONSTRAINT cod_payment_validation CHECK (
    (payment_mode = 'cod' AND cod_amount IS NOT NULL) OR 
    (payment_mode != 'cod' AND cod_amount IS NULL)
  )
);

-- ===================================
-- ORDER DELIVERY TABLE
-- ===================================

CREATE TABLE public.order_delivery (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE CASCADE, -- NULL for full order delivery
  
  -- Delivery profile reference
  listing_delivery_profile_id UUID,
  
  -- Delivery status and tracking
  delivery_status public.delivery_status_enum DEFAULT 'pending' NOT NULL,
  delivery_mode VARCHAR(50) NOT NULL, -- 'standard', 'express', 'overnight', 'pickup'
  
  -- Tracking information
  tracking_number VARCHAR(255),
  carrier_name VARCHAR(100),
  carrier_tracking_url TEXT,
  
  -- Delivery scheduling
  estimated_delivery_date DATE,
  actual_delivery_date DATE,
  delivery_time_slot VARCHAR(50), -- '9AM-12PM', '2PM-6PM', etc.
  
  -- Delivery address (snapshot at time of delivery)
  delivery_address JSONB NOT NULL,
  
  -- Delivery person details
  delivery_person_name VARCHAR(100),
  delivery_person_phone VARCHAR(20),
  
  -- Delivery metadata
  delivery_instructions TEXT,
  delivery_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Proof of delivery
  delivery_signature_url TEXT,
  delivery_photo_url TEXT,
  delivery_otp VARCHAR(10),
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  shipped_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  
  -- Constraints
  CONSTRAINT valid_delivery_dates CHECK (
    actual_delivery_date IS NULL OR 
    shipped_at IS NULL OR 
    actual_delivery_date >= shipped_at::date
  )
);

-- ===================================
-- ORDER TAX TABLE
-- ===================================

CREATE TABLE public.order_tax (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE CASCADE, -- NULL for order-level taxes
  tax_id UUID REFERENCES public.taxes(id) ON DELETE RESTRICT NOT NULL,
  
  -- Tax calculation
  taxable_amount NUMERIC(12,2) NOT NULL CHECK (taxable_amount >= 0),
  tax_rate NUMERIC(8,4) NOT NULL CHECK (tax_rate >= 0),
  tax_amount NUMERIC(12,2) NOT NULL CHECK (tax_amount >= 0),
  
  -- Tax metadata
  tax_name VARCHAR(100) NOT NULL,
  tax_type VARCHAR(20) NOT NULL,
  tax_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_tax_calculation CHECK (
    (tax_type = 'percentage' AND tax_amount = ROUND(taxable_amount * tax_rate / 100, 2)) OR
    (tax_type = 'fixed' AND tax_amount = tax_rate) OR
    tax_type = 'tiered'
  )
);

-- ===================================
-- ORDER STATUS LOGS TABLE
-- ===================================

CREATE TABLE public.order_status_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  
  -- Status change details
  from_status public.order_status_enum,
  to_status public.order_status_enum NOT NULL,
  
  -- Change tracking
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  changed_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Change reason and notes
  change_reason VARCHAR(100),
  note TEXT,
  system_generated BOOLEAN DEFAULT false NOT NULL,
  
  -- Additional metadata
  change_metadata JSONB DEFAULT '{}'::jsonb NOT NULL
);

-- ===================================
-- DISCOUNT SYSTEM TABLES
-- ===================================

-- Discount Profiles (Centralized discount management)
CREATE TABLE public.discount_profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_id UUID REFERENCES public.shops(id) ON DELETE CASCADE, -- NULL for platform-level discounts
  
  -- Discount identification
  discount_name VARCHAR(100) NOT NULL,
  discount_code VARCHAR(50), -- Optional code for customer entry
  description TEXT,
  
  -- Discount type and value
  discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage', 'fixed', 'bogo', 'free_shipping')),
  discount_value NUMERIC(10,2) NOT NULL CHECK (discount_value >= 0),
  max_discount_amount NUMERIC(10,2), -- Cap for percentage discounts
  
  -- Application scope
  applies_to VARCHAR(20) NOT NULL CHECK (applies_to IN ('order', 'item', 'shipping', 'category')),
  
  -- Usage restrictions
  min_order_amount NUMERIC(10,2), -- Minimum order value
  max_uses_total INTEGER, -- Total usage limit
  max_uses_per_customer INTEGER DEFAULT 1,
  
  -- Eligibility
  eligible_user_types TEXT[] DEFAULT ARRAY['all'], -- 'all', 'new', 'returning', 'vip'
  eligible_categories TEXT[], -- Product categories
  eligible_listings UUID[], -- Specific listings
  
  -- Validity period
  is_active BOOLEAN DEFAULT true NOT NULL,
  valid_from TIMESTAMPTZ DEFAULT now() NOT NULL,
  valid_until TIMESTAMPTZ,
  
  -- Usage tracking
  total_uses INTEGER DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT unique_shop_discount_code UNIQUE (shop_id, discount_code),
  CONSTRAINT valid_discount_percentage CHECK (
    discount_type != 'percentage' OR discount_value <= 100
  ),
  CONSTRAINT valid_validity_period CHECK (
    valid_until IS NULL OR valid_until > valid_from
  )
);

-- Listing Discounts (Link discounts to specific listings)
CREATE TABLE public.listing_discounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE NOT NULL,
  discount_profile_id UUID REFERENCES public.discount_profiles(id) ON DELETE CASCADE NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT unique_listing_discount UNIQUE (listing_id, discount_profile_id)
);

-- Order Discounts (Track applied discounts per order item)
CREATE TABLE public.order_discounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE CASCADE NOT NULL,
  
  -- Discount references
  listing_discount_id UUID REFERENCES public.listing_discounts(id) ON DELETE SET NULL,
  discount_profile_id UUID REFERENCES public.discount_profiles(id) ON DELETE SET NULL NOT NULL,
  
  -- Applied discount details
  discount_name VARCHAR(100) NOT NULL,
  discount_type VARCHAR(20) NOT NULL,
  discount_amount NUMERIC(10,2) NOT NULL CHECK (discount_amount >= 0),
  
  -- Application details
  applied_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  applied_by_code BOOLEAN DEFAULT false, -- Whether customer entered a code
  
  -- Metadata
  discount_metadata JSONB DEFAULT '{}'::jsonb NOT NULL
);

-- ===================================
-- FULFILLMENT AND RETURNS TABLES
-- ===================================

-- Order Fulfillments (Advanced logistics and fulfillment tracking)
CREATE TABLE public.order_fulfillments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE CASCADE NOT NULL,
  
  -- Fulfillment identification and grouping
  fulfillment_number VARCHAR(50) UNIQUE NOT NULL, -- Human-readable fulfillment ID
  wave_id VARCHAR(50), -- Batch/wave processing ID for efficiency
  parent_fulfillment_id UUID REFERENCES public.order_fulfillments(id) ON DELETE SET NULL, -- For split shipments
  
  -- Quantity tracking for partial fulfillments
  quantity_to_fulfill INTEGER NOT NULL CHECK (quantity_to_fulfill > 0),
  quantity_fulfilled INTEGER DEFAULT 0 NOT NULL CHECK (quantity_fulfilled >= 0),
  quantity_shipped INTEGER DEFAULT 0 NOT NULL CHECK (quantity_shipped >= 0),
  quantity_delivered INTEGER DEFAULT 0 NOT NULL CHECK (quantity_delivered >= 0),
  quantity_returned INTEGER DEFAULT 0 NOT NULL CHECK (quantity_returned >= 0),
  
  -- Fulfillment ownership and location
  fulfilled_by UUID REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL, -- Shop owner/staff
  fulfillment_center_id VARCHAR(50), -- Warehouse/3PL center identifier
  fulfillment_center_name VARCHAR(100), -- Human-readable center name
  pick_location VARCHAR(100), -- Specific location in warehouse (aisle, bin, etc.)
  
  -- Status and workflow
  fulfillment_status public.fulfillment_status_enum DEFAULT 'pending' NOT NULL,
  priority_level INTEGER DEFAULT 3 CHECK (priority_level BETWEEN 1 AND 5), -- 1=highest, 5=lowest
  fulfillment_method VARCHAR(50) DEFAULT 'standard', -- standard, express, overnight, etc.
  
  -- Enhanced shipping and carrier details
  carrier_code VARCHAR(10), -- Standardized carrier codes (UPS, FEDX, USPS, etc.)
  carrier_name VARCHAR(100),
  carrier_service_code VARCHAR(50), -- Specific service level code
  carrier_service_name VARCHAR(100), -- Human-readable service name
  tracking_number VARCHAR(255),
  master_tracking_number VARCHAR(255), -- For consolidated shipments
  
  -- Advanced shipping details
  shipping_label_url TEXT, -- URL to shipping label PDF
  package_weight_grams INTEGER CHECK (package_weight_grams > 0),
  package_dimensions_cm VARCHAR(50), -- "LxWxH" format
  package_type VARCHAR(50), -- box, envelope, tube, etc.
  insurance_value NUMERIC(12,2) CHECK (insurance_value >= 0),
  signature_required BOOLEAN DEFAULT false,
  adult_signature_required BOOLEAN DEFAULT false,
  
  -- Timing and delivery estimates
  estimated_ship_date DATE,
  estimated_delivery_date DATE,
  promised_delivery_date DATE, -- What was promised to customer
  latest_delivery_date DATE, -- Latest acceptable delivery date
  shipped_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  returned_at TIMESTAMPTZ,
  
  -- Address validation and delivery details
  shipping_address_validated BOOLEAN DEFAULT false,
  delivery_instructions TEXT,
  special_handling_instructions TEXT,
  delivery_confirmation_method VARCHAR(50), -- signature, photo, etc.
  delivery_photo_url TEXT,
  delivery_signature_url TEXT,
  
  -- Cost tracking
  fulfillment_cost NUMERIC(10,2) CHECK (fulfillment_cost >= 0), -- Internal cost
  shipping_cost NUMERIC(10,2) CHECK (shipping_cost >= 0), -- Charged to customer
  insurance_cost NUMERIC(10,2) CHECK (insurance_cost >= 0),
  packaging_cost NUMERIC(10,2) CHECK (packaging_cost >= 0),
  
  -- Failure and retry tracking
  attempt_count INTEGER DEFAULT 1 CHECK (attempt_count > 0),
  max_attempts INTEGER DEFAULT 3 CHECK (max_attempts > 0),
  last_failure_reason TEXT,
  last_failure_at TIMESTAMPTZ,
  next_retry_at TIMESTAMPTZ,
  
  -- Return handling
  return_tracking_number VARCHAR(255),
  return_carrier_name VARCHAR(100),
  return_reason VARCHAR(100),
  return_authorized_at TIMESTAMPTZ,
  return_received_at TIMESTAMPTZ,
  return_condition VARCHAR(50), -- new, used, damaged, etc.
  
  -- Integration and automation
  external_fulfillment_id VARCHAR(100), -- 3PL or external system ID
  automation_rules_applied JSONB DEFAULT '[]'::jsonb, -- Track which rules were applied
  
  -- Notes and communication
  fulfillment_notes TEXT, -- Customer-visible notes
  internal_notes TEXT, -- Private notes for shop/staff
  customer_notifications JSONB DEFAULT '[]'::jsonb, -- Track notifications sent
  
  -- Metadata and extensions
  fulfillment_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  carrier_metadata JSONB DEFAULT '{}'::jsonb, -- Carrier-specific data
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints to ensure data integrity
  CONSTRAINT valid_quantities CHECK (
    quantity_fulfilled <= quantity_to_fulfill AND
    quantity_shipped <= quantity_fulfilled AND
    quantity_delivered <= quantity_shipped AND
    quantity_returned <= quantity_delivered
  ),
  
  CONSTRAINT valid_dates CHECK (
    (shipped_at IS NULL OR created_at <= shipped_at) AND
    (delivered_at IS NULL OR shipped_at <= delivered_at) AND
    (returned_at IS NULL OR delivered_at <= returned_at) AND
    (estimated_ship_date IS NULL OR estimated_ship_date >= CURRENT_DATE) AND
    (estimated_delivery_date IS NULL OR estimated_ship_date <= estimated_delivery_date)
  ),
  
  CONSTRAINT valid_tracking CHECK (
    (fulfillment_status IN ('shipped', 'out_for_delivery', 'delivered', 'delivery_failed', 'returned_to_sender') 
     AND tracking_number IS NOT NULL) OR
    (fulfillment_status NOT IN ('shipped', 'out_for_delivery', 'delivered', 'delivery_failed', 'returned_to_sender'))
  )
);

-- Function to generate unique fulfillment numbers
CREATE OR REPLACE FUNCTION generate_fulfillment_number()
RETURNS TEXT AS $$
DECLARE
  new_number TEXT;
  exists_check BOOLEAN;
BEGIN
  LOOP
    -- Generate format: FUL-YYYYMMDD-XXXXX (e.g., FUL-20240315-00123)
    new_number := 'FUL-' || to_char(CURRENT_DATE, 'YYYYMMDD') || '-' || 
                  LPAD((EXTRACT(EPOCH FROM now()) * 1000000)::BIGINT % 100000, 5, '0');
    
    -- Check if this number already exists
    SELECT EXISTS(
      SELECT 1 FROM public.order_fulfillments 
      WHERE fulfillment_number = new_number
    ) INTO exists_check;
    
    -- If it doesn't exist, we can use it
    IF NOT exists_check THEN
      RETURN new_number;
    END IF;
    
    -- If it exists, wait a tiny bit and try again
    PERFORM pg_sleep(0.001);
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-generate fulfillment numbers
CREATE OR REPLACE FUNCTION set_fulfillment_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.fulfillment_number IS NULL OR NEW.fulfillment_number = '' THEN
    NEW.fulfillment_number := generate_fulfillment_number();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_set_fulfillment_number
  BEFORE INSERT ON public.order_fulfillments
  FOR EACH ROW
  EXECUTE FUNCTION set_fulfillment_number();

-- Fulfillment Events (Complete audit trail for logistics operations)
CREATE TABLE public.fulfillment_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  fulfillment_id UUID REFERENCES public.order_fulfillments(id) ON DELETE CASCADE NOT NULL,
  
  -- Event details
  event_type VARCHAR(50) NOT NULL, -- status_change, scan, exception, etc.
  event_code VARCHAR(20), -- Carrier-specific event codes
  event_description TEXT NOT NULL,
  event_location VARCHAR(200), -- City, state, facility, etc.
  
  -- Event metadata
  previous_status public.fulfillment_status_enum,
  new_status public.fulfillment_status_enum,
  triggered_by VARCHAR(50), -- system, carrier, manual, etc.
  source_system VARCHAR(50), -- internal, ups, fedex, shopify, etc.
  
  -- Geolocation data
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  timezone VARCHAR(50),
  
  -- Event metadata
  event_data JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Timestamps
  event_timestamp TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);


-- Refunds (Comprehensive refund management)
CREATE TABLE public.refunds (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE CASCADE NOT NULL,
  
  -- Refund details
  refund_amount NUMERIC(12,2) NOT NULL CHECK (refund_amount > 0),
  refund_reason VARCHAR(100) NOT NULL,
  detailed_reason TEXT,
  
  -- Refund workflow
  initiated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  refund_status public.refund_status_enum DEFAULT 'requested' NOT NULL,
  
  -- Refund calculations
  item_refund_amount NUMERIC(12,2) NOT NULL CHECK (item_refund_amount >= 0),
  shipping_fee_refunded NUMERIC(12,2) DEFAULT 0 CHECK (shipping_fee_refunded >= 0),
  shipping_fee_deducted NUMERIC(12,2) DEFAULT 0 CHECK (shipping_fee_deducted >= 0),
  restocking_fee NUMERIC(12,2) DEFAULT 0 CHECK (restocking_fee >= 0),
  
  -- Payment details
  refund_method VARCHAR(50), -- 'original_payment', 'bank_transfer', 'store_credit'
  refund_transaction_id VARCHAR(255),
  
  -- Return shipping
  return_tracking_number VARCHAR(255),
  return_shipped_at TIMESTAMPTZ,
  return_received_at TIMESTAMPTZ,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  approved_at TIMESTAMPTZ,
  processed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  
  -- Constraints
  CONSTRAINT valid_refund_amount CHECK (
    refund_amount = item_refund_amount + shipping_fee_refunded - shipping_fee_deducted - restocking_fee
  )
);

-- Order Issues (Customer complaints and disputes)
CREATE TABLE public.order_issues (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE CASCADE, -- NULL for order-level issues
  
  -- Issue details
  reported_by UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL, -- Customer
  issue_type VARCHAR(50) NOT NULL, -- 'damaged', 'missing', 'wrong_item', 'late_delivery', etc.
  issue_priority VARCHAR(20) DEFAULT 'medium' CHECK (issue_priority IN ('low', 'medium', 'high', 'urgent')),
  
  -- Issue description
  issue_title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  
  -- Issue status
  status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'resolved', 'closed', 'escalated')),
  
  -- Assignment and resolution
  assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- Support staff
  resolution_note TEXT,
  resolution_action VARCHAR(100), -- 'refund_issued', 'replacement_sent', etc.
  
  -- Evidence
  evidence_urls TEXT[], -- Photos, documents, etc.
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  resolved_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ
);

-- ===================================
-- INDEXES FOR PERFORMANCE
-- ===================================

-- Orders table indexes
CREATE INDEX idx_orders_user_id ON public.orders(user_id);
CREATE INDEX idx_orders_order_number ON public.orders(order_number);
CREATE INDEX idx_orders_status ON public.orders(order_status);
CREATE INDEX idx_orders_created_at ON public.orders(created_at);
CREATE INDEX idx_orders_total_amount ON public.orders(total_amount);
CREATE INDEX idx_orders_currency ON public.orders(currency);

-- Order items indexes
CREATE INDEX idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX idx_order_items_listing_id ON public.order_items(listing_id);
CREATE INDEX idx_order_items_vendor_id ON public.order_items(vendor_id);
CREATE INDEX idx_order_items_status ON public.order_items(item_status);

-- Payment indexes
CREATE INDEX idx_order_payments_order_id ON public.order_payments(order_id);
CREATE INDEX idx_order_payments_status ON public.order_payments(payment_status);
CREATE INDEX idx_order_payments_mode ON public.order_payments(payment_mode);
CREATE INDEX idx_order_payments_transaction_id ON public.order_payments(transaction_id);

-- Delivery indexes
CREATE INDEX idx_order_delivery_order_id ON public.order_delivery(order_id);
CREATE INDEX idx_order_delivery_order_item_id ON public.order_delivery(order_item_id);
CREATE INDEX idx_order_delivery_status ON public.order_delivery(delivery_status);
CREATE INDEX idx_order_delivery_tracking ON public.order_delivery(tracking_number);

-- Tax indexes
CREATE INDEX idx_order_tax_order_id ON public.order_tax(order_id);
CREATE INDEX idx_order_tax_order_item_id ON public.order_tax(order_item_id);
CREATE INDEX idx_order_tax_tax_id ON public.order_tax(tax_id);

-- Status logs indexes
CREATE INDEX idx_order_status_logs_order_id ON public.order_status_logs(order_id);
CREATE INDEX idx_order_status_logs_changed_at ON public.order_status_logs(changed_at);

-- Discount indexes
CREATE INDEX idx_discount_profiles_shop_id ON public.discount_profiles(shop_id);
CREATE INDEX idx_discount_profiles_code ON public.discount_profiles(discount_code) WHERE discount_code IS NOT NULL;
CREATE INDEX idx_discount_profiles_active ON public.discount_profiles(is_active, valid_from, valid_until) WHERE is_active = true;

CREATE INDEX idx_listing_discounts_listing_id ON public.listing_discounts(listing_id);
CREATE INDEX idx_listing_discounts_profile_id ON public.listing_discounts(discount_profile_id);

CREATE INDEX idx_order_discounts_order_item_id ON public.order_discounts(order_item_id);
CREATE INDEX idx_order_discounts_profile_id ON public.order_discounts(discount_profile_id);

-- Fulfillment and returns indexes
-- Order Fulfillments indexes (Enhanced for logistics operations)
CREATE INDEX idx_order_fulfillments_order_item_id ON public.order_fulfillments(order_item_id);
CREATE INDEX idx_order_fulfillments_fulfilled_by ON public.order_fulfillments(fulfilled_by);
CREATE INDEX idx_order_fulfillments_status ON public.order_fulfillments(fulfillment_status);
CREATE INDEX idx_order_fulfillments_number ON public.order_fulfillments(fulfillment_number);
CREATE INDEX idx_order_fulfillments_tracking ON public.order_fulfillments(tracking_number) WHERE tracking_number IS NOT NULL;
CREATE INDEX idx_order_fulfillments_carrier ON public.order_fulfillments(carrier_code, carrier_service_code);
CREATE INDEX idx_order_fulfillments_wave ON public.order_fulfillments(wave_id) WHERE wave_id IS NOT NULL;
CREATE INDEX idx_order_fulfillments_center ON public.order_fulfillments(fulfillment_center_id) WHERE fulfillment_center_id IS NOT NULL;
CREATE INDEX idx_order_fulfillments_dates ON public.order_fulfillments(estimated_ship_date, estimated_delivery_date);
CREATE INDEX idx_order_fulfillments_priority ON public.order_fulfillments(priority_level, fulfillment_status);
CREATE INDEX idx_order_fulfillments_retry ON public.order_fulfillments(next_retry_at) WHERE next_retry_at IS NOT NULL;
CREATE INDEX idx_order_fulfillments_parent ON public.order_fulfillments(parent_fulfillment_id) WHERE parent_fulfillment_id IS NOT NULL;

-- Fulfillment Events indexes (For logistics audit trail and tracking)
CREATE INDEX idx_fulfillment_events_fulfillment_id ON public.fulfillment_events(fulfillment_id);
CREATE INDEX idx_fulfillment_events_type ON public.fulfillment_events(event_type);
CREATE INDEX idx_fulfillment_events_timestamp ON public.fulfillment_events(event_timestamp);
CREATE INDEX idx_fulfillment_events_status_change ON public.fulfillment_events(previous_status, new_status) WHERE event_type = 'status_change';
CREATE INDEX idx_fulfillment_events_location ON public.fulfillment_events(event_location) WHERE event_location IS NOT NULL;
CREATE INDEX idx_fulfillment_events_source ON public.fulfillment_events(source_system, triggered_by);
CREATE INDEX idx_fulfillment_events_code ON public.fulfillment_events(event_code) WHERE event_code IS NOT NULL;


CREATE INDEX idx_refunds_order_item_id ON public.refunds(order_item_id);
CREATE INDEX idx_refunds_initiated_by ON public.refunds(initiated_by);
CREATE INDEX idx_refunds_status ON public.refunds(refund_status);

CREATE INDEX idx_order_issues_order_id ON public.order_issues(order_id);
CREATE INDEX idx_order_issues_reported_by ON public.order_issues(reported_by);
CREATE INDEX idx_order_issues_status ON public.order_issues(status);
CREATE INDEX idx_order_issues_assigned_to ON public.order_issues(assigned_to);

-- ===================================
-- ROW LEVEL SECURITY (RLS)
-- ===================================

-- Enable RLS on all tables
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_delivery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_tax ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discount_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_fulfillments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fulfillment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_issues ENABLE ROW LEVEL SECURITY;

-- Orders policies
CREATE POLICY "Users can view own orders" ON public.orders
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can create own orders" ON public.orders
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Vendors can view orders containing their items" ON public.orders
  FOR SELECT USING (
    id IN (
      SELECT DISTINCT oi.order_id 
      FROM public.order_items oi 
      JOIN public.shops s ON oi.vendor_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all orders" ON public.orders
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

-- Order items policies
CREATE POLICY "Users can view own order items" ON public.order_items
  FOR SELECT USING (
    order_id IN (
      SELECT id FROM public.orders WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Vendors can view their order items" ON public.order_items
  FOR ALL USING (
    vendor_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

-- Payment policies
CREATE POLICY "Users can view own order payments" ON public.order_payments
  FOR SELECT USING (
    order_id IN (
      SELECT id FROM public.orders WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Vendors can view payments for their orders" ON public.order_payments
  FOR SELECT USING (
    order_id IN (
      SELECT DISTINCT oi.order_id 
      FROM public.order_items oi 
      JOIN public.shops s ON oi.vendor_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

-- Delivery policies
CREATE POLICY "Users can view own order deliveries" ON public.order_delivery
  FOR SELECT USING (
    order_id IN (
      SELECT id FROM public.orders WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Vendors can manage their order deliveries" ON public.order_delivery
  FOR ALL USING (
    order_id IN (
      SELECT DISTINCT oi.order_id 
      FROM public.order_items oi 
      JOIN public.shops s ON oi.vendor_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

-- Tax policies (readable by all for transparency)
CREATE POLICY "Users can view order taxes" ON public.order_tax
  FOR SELECT USING (
    order_id IN (
      SELECT id FROM public.orders WHERE user_id = auth.uid()
    ) OR 
    order_id IN (
      SELECT DISTINCT oi.order_id 
      FROM public.order_items oi 
      JOIN public.shops s ON oi.vendor_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

-- Status logs policies
CREATE POLICY "Order participants can view status logs" ON public.order_status_logs
  FOR SELECT USING (
    order_id IN (
      SELECT id FROM public.orders WHERE user_id = auth.uid()
    ) OR 
    order_id IN (
      SELECT DISTINCT oi.order_id 
      FROM public.order_items oi 
      JOIN public.shops s ON oi.vendor_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

-- Discount profiles policies
CREATE POLICY "Shop owners can manage their discount profiles" ON public.discount_profiles
  FOR ALL USING (
    shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    ) OR shop_id IS NULL -- Platform-level discounts (admin only via separate policy)
  );

CREATE POLICY "Admins can manage platform discount profiles" ON public.discount_profiles
  FOR ALL USING (
    shop_id IS NULL AND EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

-- Listing discounts policies
CREATE POLICY "Shop owners can manage their listing discounts" ON public.listing_discounts
  FOR ALL USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops s ON l.shop_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

-- Order discounts policies (read-only for order participants)
CREATE POLICY "Order participants can view order discounts" ON public.order_discounts
  FOR SELECT USING (
    order_item_id IN (
      SELECT oi.id FROM public.order_items oi 
      JOIN public.orders o ON oi.order_id = o.id 
      WHERE o.user_id = auth.uid()
    ) OR 
    order_item_id IN (
      SELECT oi.id FROM public.order_items oi 
      JOIN public.shops s ON oi.vendor_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

-- Fulfillment policies
CREATE POLICY "Vendors can manage their order fulfillments" ON public.order_fulfillments
  FOR ALL USING (
    order_item_id IN (
      SELECT oi.id FROM public.order_items oi 
      JOIN public.shops s ON oi.vendor_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

CREATE POLICY "Customers can view their order fulfillments" ON public.order_fulfillments
  FOR SELECT USING (
    order_item_id IN (
      SELECT oi.id FROM public.order_items oi 
      JOIN public.orders o ON oi.order_id = o.id 
      WHERE o.user_id = auth.uid()
    )
  );

-- Fulfillment Events policies
CREATE POLICY "Vendors can view their fulfillment events" ON public.fulfillment_events
  FOR SELECT USING (
    fulfillment_id IN (
      SELECT f.id FROM public.order_fulfillments f
      JOIN public.order_items oi ON f.order_item_id = oi.id 
      JOIN public.shops s ON oi.vendor_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

CREATE POLICY "Customers can view their fulfillment events" ON public.fulfillment_events
  FOR SELECT USING (
    fulfillment_id IN (
      SELECT f.id FROM public.order_fulfillments f
      JOIN public.order_items oi ON f.order_item_id = oi.id 
      JOIN public.orders o ON oi.order_id = o.id 
      WHERE o.user_id = auth.uid()
    )
  );

CREATE POLICY "Vendors can create fulfillment events" ON public.fulfillment_events
  FOR INSERT WITH CHECK (
    fulfillment_id IN (
      SELECT f.id FROM public.order_fulfillments f
      JOIN public.order_items oi ON f.order_item_id = oi.id 
      JOIN public.shops s ON oi.vendor_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

CREATE POLICY "System can manage all fulfillment events" ON public.fulfillment_events
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );


-- Refunds policies
CREATE POLICY "Order participants can manage refunds" ON public.refunds
  FOR ALL USING (
    order_item_id IN (
      SELECT oi.id FROM public.order_items oi 
      JOIN public.orders o ON oi.order_id = o.id 
      WHERE o.user_id = auth.uid()
    ) OR 
    order_item_id IN (
      SELECT oi.id FROM public.order_items oi 
      JOIN public.shops s ON oi.vendor_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

-- Order issues policies
CREATE POLICY "Order participants can manage issues" ON public.order_issues
  FOR ALL USING (
    order_id IN (
      SELECT id FROM public.orders WHERE user_id = auth.uid()
    ) OR 
    order_id IN (
      SELECT DISTINCT oi.order_id 
      FROM public.order_items oi 
      JOIN public.shops s ON oi.vendor_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

-- ===================================
-- FUNCTIONS FOR ORDER MANAGEMENT
-- ===================================

-- Generate unique order number
CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS TEXT AS $$
DECLARE
  order_num TEXT;
  counter INTEGER;
BEGIN
  -- Generate order number in format: SHE-YYYY-NNNNNN
  FOR counter IN 1..100 LOOP
    order_num := 'SHE-' || EXTRACT(YEAR FROM now()) || '-' || 
                 LPAD((EXTRACT(EPOCH FROM now())::BIGINT % 1000000)::TEXT, 6, '0');
    
    -- Check if this order number already exists
    IF NOT EXISTS (SELECT 1 FROM public.orders WHERE order_number = order_num) THEN
      RETURN order_num;
    END IF;
    
    -- Add small delay and try again
    PERFORM pg_sleep(0.001);
  END LOOP;
  
  -- Fallback: use UUID-based number
  RETURN 'SHE-' || EXTRACT(YEAR FROM now()) || '-' || 
         UPPER(SUBSTRING(gen_random_uuid()::TEXT FROM 1 FOR 6));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Calculate order tax
CREATE OR REPLACE FUNCTION public.calculate_order_tax(
  p_order_id UUID,
  p_shipping_address_id UUID
)
RETURNS NUMERIC AS $$
DECLARE
  total_tax NUMERIC := 0;
  item_record RECORD;
  tax_record RECORD;
  shipping_address RECORD;
  calculated_tax NUMERIC;
BEGIN
  -- Get shipping address details
  SELECT country, state, city, postal_code 
  INTO shipping_address
  FROM public.addresses 
  WHERE id = p_shipping_address_id;
  
  -- Calculate tax for each order item
  FOR item_record IN 
    SELECT oi.*, l.listing_type 
    FROM public.order_items oi
    JOIN public.listings l ON oi.listing_id = l.id
    WHERE oi.order_id = p_order_id
  LOOP
    -- Find applicable taxes
    FOR tax_record IN 
      SELECT t.* 
      FROM public.taxes t
      WHERE t.is_active = true 
        AND (t.effective_until IS NULL OR t.effective_until > now())
        AND t.country = COALESCE(shipping_address.country, 'IND')
        AND (t.state_province IS NULL OR t.state_province = shipping_address.state)
        AND (
          (item_record.listing_type = 'physical' AND t.applies_to_physical) OR
          (item_record.listing_type = 'digital' AND t.applies_to_digital) OR
          (item_record.listing_type = 'service' AND t.applies_to_services)
        )
        AND item_record.total_price >= t.minimum_taxable_amount
        AND (t.maximum_taxable_amount IS NULL OR item_record.total_price <= t.maximum_taxable_amount)
    LOOP
      -- Calculate tax amount
      IF tax_record.tax_type = 'percentage' THEN
        calculated_tax := ROUND(item_record.total_price * tax_record.tax_rate / 100, 2);
      ELSIF tax_record.tax_type = 'fixed' THEN
        calculated_tax := tax_record.tax_rate;
      ELSE
        calculated_tax := 0; -- Tiered calculation would be more complex
      END IF;
      
      -- Insert tax record
      INSERT INTO public.order_tax (
        order_id, order_item_id, tax_id, taxable_amount, 
        tax_rate, tax_amount, tax_name, tax_type
      ) VALUES (
        p_order_id, item_record.id, tax_record.id, item_record.total_price,
        tax_record.tax_rate, calculated_tax, tax_record.tax_name, tax_record.tax_type
      );
      
      total_tax := total_tax + calculated_tax;
    END LOOP;
  END LOOP;
  
  RETURN total_tax;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================
-- TRIGGERS
-- ===================================

-- Auto-generate order number
CREATE OR REPLACE FUNCTION public.set_order_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.order_number IS NULL THEN
    NEW.order_number := public.generate_order_number();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_set_order_number
  BEFORE INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_order_number();

-- Auto-log order status changes
CREATE OR REPLACE FUNCTION public.log_order_status_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Only log if status actually changed
  IF OLD.order_status IS DISTINCT FROM NEW.order_status THEN
    INSERT INTO public.order_status_logs (
      order_id, from_status, to_status, changed_by, system_generated
    ) VALUES (
      NEW.id, OLD.order_status, NEW.order_status, auth.uid(), true
    );
  END IF;
  
  -- Set timestamps based on status
  IF NEW.order_status = 'confirmed' AND OLD.order_status != 'confirmed' THEN
    NEW.confirmed_at := now();
  END IF;
  
  IF NEW.order_status = 'shipped' AND OLD.order_status != 'shipped' THEN
    NEW.shipped_at := now();
  END IF;
  
  IF NEW.order_status = 'delivered' AND OLD.order_status != 'delivered' THEN
    NEW.delivered_at := now();
  END IF;
  
  IF NEW.order_status = 'completed' AND OLD.order_status != 'completed' THEN
    NEW.completed_at := now();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_log_order_status_change
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.log_order_status_change();

-- Update timestamps trigger
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER trigger_order_items_updated_at
  BEFORE UPDATE ON public.order_items
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER trigger_order_payments_updated_at
  BEFORE UPDATE ON public.order_payments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER trigger_order_delivery_updated_at
  BEFORE UPDATE ON public.order_delivery
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER trigger_order_fulfillments_updated_at
  BEFORE UPDATE ON public.order_fulfillments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER trigger_fulfillment_events_updated_at
  BEFORE UPDATE ON public.fulfillment_events
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();



-- ===================================
-- GRANT PERMISSIONS
-- ===================================

-- Grant permissions on new tables
GRANT ALL ON public.orders TO authenticated;
GRANT ALL ON public.order_items TO authenticated;
GRANT ALL ON public.order_payments TO authenticated;
GRANT ALL ON public.order_delivery TO authenticated;
GRANT ALL ON public.order_tax TO authenticated;
GRANT ALL ON public.order_status_logs TO authenticated;
GRANT ALL ON public.discount_profiles TO authenticated;
GRANT ALL ON public.listing_discounts TO authenticated;
GRANT ALL ON public.order_discounts TO authenticated;
GRANT ALL ON public.order_fulfillments TO authenticated;
GRANT ALL ON public.fulfillment_events TO authenticated;
GRANT ALL ON public.refunds TO authenticated;
GRANT ALL ON public.order_issues TO authenticated;

-- Grant usage on custom types
GRANT USAGE ON TYPE public.order_status_enum TO authenticated, anon;
GRANT USAGE ON TYPE public.payment_status_enum TO authenticated, anon;
GRANT USAGE ON TYPE public.payment_mode_enum TO authenticated, anon;
GRANT USAGE ON TYPE public.delivery_status_enum TO authenticated, anon;
GRANT USAGE ON TYPE public.fulfillment_status_enum TO authenticated, anon;
GRANT USAGE ON TYPE public.refund_status_enum TO authenticated, anon;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION public.generate_order_number() TO authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_order_tax(UUID, UUID) TO authenticated;

-- ===================================
-- COMMENTS FOR DOCUMENTATION
-- ===================================

COMMENT ON TABLE public.orders IS 'Main orders table storing customer orders';
COMMENT ON TABLE public.order_items IS 'Individual items within orders with vendor tracking';
COMMENT ON TABLE public.order_payments IS 'Payment tracking for orders with support for COD and online payments';
COMMENT ON TABLE public.order_delivery IS 'Delivery tracking and logistics management';
COMMENT ON TABLE public.order_tax IS 'Tax calculations and tracking per order/item';
COMMENT ON TABLE public.order_status_logs IS 'Audit trail for order status changes';
COMMENT ON TABLE public.discount_profiles IS 'Centralized discount management system';
COMMENT ON TABLE public.order_fulfillments IS 'Comprehensive fulfillment tracking supporting partial/split shipments, 3PL integration, and multi-carrier logistics';
COMMENT ON TABLE public.fulfillment_events IS 'Complete audit trail for all fulfillment activities including status changes, carrier scans, exceptions, and delivery events';
COMMENT ON TABLE public.refunds IS 'Comprehensive refund and return management';
COMMENT ON TABLE public.order_issues IS 'Customer issues and dispute tracking';

COMMENT ON COLUMN public.orders.payment_required IS 'False for COD orders until delivery, true for prepaid orders';
COMMENT ON COLUMN public.order_payments.cod_amount IS 'Amount to be collected on delivery for COD orders';
COMMENT ON COLUMN public.order_delivery.delivery_address IS 'Snapshot of delivery address at time of shipment';
COMMENT ON COLUMN public.discount_profiles.shop_id IS 'NULL for platform-level discounts, specific shop_id for shop-level discounts';

-- Enhanced comments for fulfillment system
COMMENT ON COLUMN public.order_fulfillments.fulfillment_number IS 'Unique human-readable fulfillment ID (auto-generated)';
COMMENT ON COLUMN public.order_fulfillments.parent_fulfillment_id IS 'Links child fulfillments to parent for split shipment tracking';
COMMENT ON COLUMN public.order_fulfillments.quantity_to_fulfill IS 'Original quantity planned for this fulfillment';
COMMENT ON COLUMN public.order_fulfillments.quantity_fulfilled IS 'Quantity actually picked and packed';
COMMENT ON COLUMN public.order_fulfillments.quantity_shipped IS 'Quantity shipped and in transit';
COMMENT ON COLUMN public.order_fulfillments.quantity_delivered IS 'Quantity successfully delivered';
COMMENT ON COLUMN public.order_fulfillments.quantity_returned IS 'Quantity returned or rejected';
COMMENT ON COLUMN public.order_fulfillments.fulfillment_center_id IS 'Source warehouse/fulfillment center';
COMMENT ON COLUMN public.order_fulfillments.third_party_logistics_provider IS '3PL provider handling this fulfillment';
COMMENT ON COLUMN public.order_fulfillments.tracking_number IS 'Carrier-provided tracking number';
COMMENT ON COLUMN public.order_fulfillments.tracking_url IS 'Direct link to carrier tracking page';
COMMENT ON COLUMN public.order_fulfillments.shipping_label_url IS 'URL to downloadable shipping label';
COMMENT ON COLUMN public.order_fulfillments.package_weight IS 'Actual package weight in grams';
COMMENT ON COLUMN public.order_fulfillments.package_dimensions IS 'Package dimensions as JSON {length, width, height, unit}';
COMMENT ON COLUMN public.order_fulfillments.shipping_cost IS 'Actual shipping cost charged';
COMMENT ON COLUMN public.order_fulfillments.insurance_cost IS 'Insurance cost if applicable';
COMMENT ON COLUMN public.order_fulfillments.delivery_instructions IS 'Special delivery instructions';
COMMENT ON COLUMN public.order_fulfillments.delivery_failed_reason IS 'Reason for delivery failure';
COMMENT ON COLUMN public.order_fulfillments.delivery_retry_count IS 'Number of delivery attempts made';
COMMENT ON COLUMN public.order_fulfillments.max_delivery_retries IS 'Maximum delivery attempts allowed';
COMMENT ON COLUMN public.order_fulfillments.return_tracking_number IS 'Tracking number for return shipment';
COMMENT ON COLUMN public.order_fulfillments.return_reason IS 'Reason for return';
COMMENT ON COLUMN public.order_fulfillments.automated_by_system IS 'True if fulfillment was automated by integration';
COMMENT ON COLUMN public.order_fulfillments.integration_reference IS 'External system reference ID';
COMMENT ON COLUMN public.order_fulfillments.fulfillment_metadata IS 'Additional integration-specific data';
COMMENT ON COLUMN public.order_fulfillments.internal_notes IS 'Internal fulfillment notes not visible to customer';

COMMENT ON COLUMN public.fulfillment_events.event_type IS 'Type of event: status_change, carrier_scan, exception, delivery_attempt, etc.';
COMMENT ON COLUMN public.fulfillment_events.event_code IS 'Standardized event code from carrier or system';
COMMENT ON COLUMN public.fulfillment_events.event_location IS 'Geographic location where event occurred';
COMMENT ON COLUMN public.fulfillment_events.source_system IS 'System that generated the event (internal, carrier_api, webhook, etc.)';
COMMENT ON COLUMN public.fulfillment_events.triggered_by IS 'User or system that triggered the event';
COMMENT ON COLUMN public.fulfillment_events.event_data IS 'Additional structured data specific to event type';
