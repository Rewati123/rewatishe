-- Migration: Add unique constraint for one shop per active user
-- This ensures that each user can only have one active shop

-- Add unique constraint to prevent multiple active shops per user
ALTER TABLE public.shops 
ADD CONSTRAINT unique_active_shop_per_user 
UNIQUE (user_id, is_active) 
DEFERRABLE INITIALLY DEFERRED;

-- Note: This constraint allows users to have multiple shops if is_active=false
-- but only one active shop at a time (is_active=true)

-- Create partial unique index for better performance on active shops
CREATE UNIQUE INDEX IF NOT EXISTS idx_shops_user_active 
ON public.shops (user_id) 
WHERE is_active = true;

-- Add comment explaining the constraint
COMMENT ON CONSTRAINT unique_active_shop_per_user ON public.shops 
IS 'Ensures each user can only have one active shop at a time';
