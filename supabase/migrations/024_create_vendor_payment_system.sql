-- Migration: 024_create_vendor_payment_system.sql
-- Description: Create vendor payment integration and logging system
-- Dependencies: 020_create_orders_and_commerce_schema.sql

-- ===================================
-- PAYMENT PROVIDER ENUMS
-- ===================================

CREATE TYPE public.payment_provider_enum AS ENUM (
  'razorpay',
  'paypal',
  'stripe',
  'payu',
  'cashfree',
  'phonepe',
  'googlepay',
  'paytm'
);

CREATE TYPE public.payment_account_status_enum AS ENUM (
  'connected',
  'disconnected',
  'pending',
  'suspended',
  'expired'
);

CREATE TYPE public.payment_log_event_type_enum AS ENUM (
  'success',
  'failure',
  'refund',
  'webhook',
  'capture',
  'authorization',
  'settlement',
  'chargeback',
  'dispute'
);

CREATE TYPE public.payment_log_status_enum AS ENUM (
  'completed',
  'failed',
  'pending',
  'processing',
  'cancelled'
);

-- ===================================
-- SHOP PAYMENT ACCOUNTS TABLE
-- ===================================

CREATE TABLE public.shop_payment_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  provider public.payment_provider_enum NOT NULL,
  merchant_id TEXT NOT NULL,
  access_token TEXT,
  refresh_token TEXT,
  token_expiry TIMESTAMP WITH TIME ZONE,
  status public.payment_account_status_enum DEFAULT 'disconnected',
  connected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_sync_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT shop_payment_accounts_shop_provider_unique UNIQUE (shop_id, provider),
  CONSTRAINT shop_payment_accounts_merchant_id_check CHECK (char_length(merchant_id) >= 3)
);

-- ===================================
-- VENDOR PAYMENT SETTINGS TABLE
-- ===================================

CREATE TABLE public.vendor_payment_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE UNIQUE,
  accepts_international BOOLEAN DEFAULT false,
  settlement_currency TEXT DEFAULT 'INR',
  fx_markup_percent DECIMAL(5,2) DEFAULT 0.00,
  auto_settlement BOOLEAN DEFAULT true,
  settlement_schedule TEXT DEFAULT 'daily', -- daily, weekly, monthly
  minimum_settlement_amount DECIMAL(10,2) DEFAULT 100.00,
  webhook_url TEXT,
  webhook_secret TEXT,
  is_live_mode BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT vendor_payment_settings_fx_markup_check CHECK (fx_markup_percent >= 0 AND fx_markup_percent <= 10),
  CONSTRAINT vendor_payment_settings_min_settlement_check CHECK (minimum_settlement_amount >= 0),
  CONSTRAINT vendor_payment_settings_currency_check CHECK (char_length(settlement_currency) = 3)
);

-- ===================================
-- PAYMENT LOGS TABLE
-- ===================================

CREATE TABLE public.payment_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_payment_id UUID REFERENCES public.order_payments(id) ON DELETE SET NULL,
  shop_id UUID REFERENCES public.shops(id) ON DELETE SET NULL,
  event_type public.payment_log_event_type_enum NOT NULL,
  status public.payment_log_status_enum NOT NULL,
  provider public.payment_provider_enum,
  transaction_id TEXT,
  amount DECIMAL(10,2),
  currency TEXT DEFAULT 'INR',
  payload JSONB DEFAULT '{}',
  error_code TEXT,
  error_message TEXT,
  logged_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  processed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ===================================
-- PAYMENT WEBHOOKS TABLE
-- ===================================

CREATE TABLE public.payment_webhooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  provider public.payment_provider_enum NOT NULL,
  webhook_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  signature TEXT,
  processed BOOLEAN DEFAULT false,
  processed_at TIMESTAMP WITH TIME ZONE,
  retry_count INTEGER DEFAULT 0,
  last_retry_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ===================================
-- INDEXES FOR PERFORMANCE
-- ===================================

-- Payment Logs indexes
CREATE INDEX idx_payment_logs_order_payment_id ON public.payment_logs(order_payment_id);
CREATE INDEX idx_payment_logs_shop_id ON public.payment_logs(shop_id);
CREATE INDEX idx_payment_logs_event_type ON public.payment_logs(event_type);
CREATE INDEX idx_payment_logs_status ON public.payment_logs(status);
CREATE INDEX idx_payment_logs_logged_at ON public.payment_logs(logged_at);
CREATE INDEX idx_payment_logs_transaction_id ON public.payment_logs(transaction_id);
 
-- Payment Webhooks indexes
CREATE INDEX idx_payment_webhooks_shop_id ON public.payment_webhooks(shop_id);
CREATE INDEX idx_payment_webhooks_provider ON public.payment_webhooks(provider);
CREATE INDEX idx_payment_webhooks_processed ON public.payment_webhooks(processed);
CREATE INDEX idx_payment_webhooks_webhook_id ON public.payment_webhooks(webhook_id);

-- ===================================
-- UPDATE TRIGGERS
-- ===================================

-- Update timestamp triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers to all tables
CREATE TRIGGER update_shop_payment_accounts_updated_at 
  BEFORE UPDATE ON public.shop_payment_accounts 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_vendor_payment_settings_updated_at 
  BEFORE UPDATE ON public.vendor_payment_settings 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payment_logs_updated_at 
  BEFORE UPDATE ON public.payment_logs 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payment_webhooks_updated_at 
  BEFORE UPDATE ON public.payment_webhooks 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ===================================
-- ROW LEVEL SECURITY (RLS)
-- ===================================

-- Enable RLS on all tables
ALTER TABLE public.shop_payment_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_payment_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhooks ENABLE ROW LEVEL SECURITY;

-- RLS Policies for shop_payment_accounts
CREATE POLICY "Shop owners can manage their payment accounts" ON public.shop_payment_accounts
  FOR ALL USING (
    shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

-- RLS Policies for vendor_payment_settings
CREATE POLICY "Shop owners can manage their payment settings" ON public.vendor_payment_settings
  FOR ALL USING (
    shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

-- RLS Policies for payment_logs
CREATE POLICY "Shop owners can view their payment logs" ON public.payment_logs
  FOR SELECT USING (
    shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "System can insert payment logs" ON public.payment_logs
  FOR INSERT WITH CHECK (true);

-- RLS Policies for payment_webhooks
CREATE POLICY "Shop owners can view their webhooks" ON public.payment_webhooks
  FOR SELECT USING (
    shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "System can manage webhooks" ON public.payment_webhooks
  FOR ALL WITH CHECK (true);

-- ===================================
-- HELPER FUNCTIONS
-- ===================================

-- Function to get shop payment status
CREATE OR REPLACE FUNCTION get_shop_payment_status(shop_uuid UUID)
RETURNS TABLE (
  has_payment_account BOOLEAN,
  active_providers TEXT[],
  payment_settings_configured BOOLEAN
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    EXISTS(
      SELECT 1 FROM public.shop_payment_accounts 
      WHERE shop_id = shop_uuid AND status = 'connected'
    ) as has_payment_account,
    ARRAY(
      SELECT provider::TEXT FROM public.shop_payment_accounts 
      WHERE shop_id = shop_uuid AND status = 'connected'
    ) as active_providers,
    EXISTS(
      SELECT 1 FROM public.vendor_payment_settings 
      WHERE shop_id = shop_uuid
    ) as payment_settings_configured;
END;
$$;

-- Function to log payment events (for easy service integration)
CREATE OR REPLACE FUNCTION log_payment_event(
  p_order_payment_id UUID,
  p_shop_id UUID,
  p_event_type public.payment_log_event_type_enum,
  p_status public.payment_log_status_enum,
  p_provider public.payment_provider_enum DEFAULT NULL,
  p_transaction_id TEXT DEFAULT NULL,
  p_amount DECIMAL DEFAULT NULL,
  p_currency TEXT DEFAULT 'INR',
  p_payload JSONB DEFAULT '{}',
  p_error_code TEXT DEFAULT NULL,
  p_error_message TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  log_id UUID;
BEGIN
  INSERT INTO public.payment_logs (
    order_payment_id,
    shop_id,
    event_type,
    status,
    provider,
    transaction_id,
    amount,
    currency,
    payload,
    error_code,
    error_message
  ) VALUES (
    p_order_payment_id,
    p_shop_id,
    p_event_type,
    p_status,
    p_provider,
    p_transaction_id,
    p_amount,
    p_currency,
    p_payload,
    p_error_code,
    p_error_message
  ) RETURNING id INTO log_id;
  
  RETURN log_id;
END;
$$;

-- ===================================
-- VIEWS FOR ANALYTICS
-- ===================================

-- Payment analytics view
CREATE OR REPLACE VIEW public.payment_analytics AS
SELECT 
  s.id as shop_id,
  s.shop_name,
  spa.provider,
  COUNT(pl.id) as total_transactions,
  COUNT(CASE WHEN pl.status = 'completed' THEN 1 END) as successful_transactions,
  COUNT(CASE WHEN pl.status = 'failed' THEN 1 END) as failed_transactions,
  COALESCE(SUM(CASE WHEN pl.status = 'completed' THEN pl.amount END), 0) as total_amount,
  ROUND(
    COUNT(CASE WHEN pl.status = 'completed' THEN 1 END)::DECIMAL / 
    NULLIF(COUNT(pl.id), 0) * 100, 2
  ) as success_rate,
  DATE_TRUNC('month', pl.logged_at) as month
FROM public.shops s
LEFT JOIN public.shop_payment_accounts spa ON s.id = spa.shop_id
LEFT JOIN public.payment_logs pl ON s.id = pl.shop_id
WHERE spa.status = 'connected'
GROUP BY s.id, s.shop_name, spa.provider, DATE_TRUNC('month', pl.logged_at)
ORDER BY s.shop_name, month DESC;

-- ===================================
-- GRANTS AND PERMISSIONS
-- ===================================

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shop_payment_accounts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendor_payment_settings TO authenticated;
GRANT SELECT, INSERT ON public.payment_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.payment_webhooks TO authenticated;

-- Grant permissions on functions
GRANT EXECUTE ON FUNCTION get_shop_payment_status(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION log_payment_event(UUID, UUID, public.payment_log_event_type_enum, public.payment_log_status_enum, public.payment_provider_enum, TEXT, DECIMAL, TEXT, JSONB, TEXT, TEXT) TO authenticated;

-- Grant permissions on views
GRANT SELECT ON public.payment_analytics TO authenticated;

-- ===================================
-- COMMENTS
-- ===================================

COMMENT ON TABLE public.shop_payment_accounts IS 'Stores payment gateway account details for shops';
COMMENT ON TABLE public.vendor_payment_settings IS 'Payment configuration and preferences for vendor shops';
COMMENT ON TABLE public.payment_logs IS 'Comprehensive logging of all payment events and transactions';
COMMENT ON TABLE public.payment_webhooks IS 'Webhook events received from payment providers';

COMMENT ON FUNCTION get_shop_payment_status(UUID) IS 'Returns payment setup status for a shop';
COMMENT ON FUNCTION log_payment_event(UUID, UUID, public.payment_log_event_type_enum, public.payment_log_status_enum, public.payment_provider_enum, TEXT, DECIMAL, TEXT, JSONB, TEXT, TEXT) IS 'Utility function to log payment events with standardized format';
