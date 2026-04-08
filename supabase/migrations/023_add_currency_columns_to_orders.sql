-- Add currency tracking columns to orders table
-- This migration adds customer_currency and customer_country columns
-- to properly track multi-currency transactions

-- Add customer_currency column (currency customer saw during checkout)
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS customer_currency VARCHAR(3);

-- Add customer_country column (customer's detected country)
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS customer_country VARCHAR(2);

-- Add comment for clarity
COMMENT ON COLUMN public.orders.currency IS 'Shop/vendor currency for the order (e.g., INR, USD)';
COMMENT ON COLUMN public.orders.customer_currency IS 'Currency customer saw during checkout (e.g., USD, EUR)';
COMMENT ON COLUMN public.orders.customer_country IS 'Customer country code (e.g., US, IN, GB)';

-- Create index for analytics and reporting
CREATE INDEX IF NOT EXISTS idx_orders_customer_currency ON public.orders(customer_currency);
CREATE INDEX IF NOT EXISTS idx_orders_customer_country ON public.orders(customer_country);
CREATE INDEX IF NOT EXISTS idx_orders_currency_pair ON public.orders(currency, customer_currency);

-- Update existing orders with default values (if any exist)
UPDATE public.orders 
SET 
  customer_currency = COALESCE(customer_currency, currency),
  customer_country = COALESCE(customer_country, 'IN')
WHERE customer_currency IS NULL OR customer_country IS NULL;

-- Add check constraint to ensure valid currency codes (optional but recommended)
-- ALTER TABLE public.orders
-- ADD CONSTRAINT check_valid_currency_codes
-- CHECK (
--   currency ~ '^[A-Z]{3}$' AND
--   customer_currency ~ '^[A-Z]{3}$'
-- );

-- Add check constraint for country codes (optional but recommended)
-- ALTER TABLE public.orders
-- ADD CONSTRAINT check_valid_country_code
-- CHECK (customer_country ~ '^[A-Z]{2}$');
