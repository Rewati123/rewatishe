-- Migration: 108_add_category_bogo_columns.sql
-- Description: Add category-based BOGO support to bogo_rules table
-- Dependencies: 107_create_bogo_rules_table.sql

-- ===================================
-- ADD CATEGORY COLUMNS TO BOGO_RULES
-- ===================================

-- Add buy_categories column for category-based buy conditions
ALTER TABLE public.bogo_rules
  ADD COLUMN IF NOT EXISTS buy_categories TEXT[] NOT NULL DEFAULT '{}';

-- Add get_categories column for category-based get conditions
ALTER TABLE public.bogo_rules
  ADD COLUMN IF NOT EXISTS get_categories TEXT[] NOT NULL DEFAULT '{}';

-- ===================================
-- INDEXES FOR CATEGORY ARRAYS
-- ===================================

-- GIN indexes for efficient array containment queries
CREATE INDEX IF NOT EXISTS idx_bogo_rules_buy_categories
  ON public.bogo_rules USING GIN (buy_categories);

CREATE INDEX IF NOT EXISTS idx_bogo_rules_get_categories
  ON public.bogo_rules USING GIN (get_categories);

-- ===================================
-- VALIDATION CONSTRAINT
-- ===================================

-- Ensure at least one of listing_ids or categories is provided for buy side
-- (Either buy_listing_ids has items OR buy_categories has items)
ALTER TABLE public.bogo_rules
  ADD CONSTRAINT check_buy_condition_present CHECK (
    array_length(buy_listing_ids, 1) > 0 OR array_length(buy_categories, 1) > 0
  );

-- Note: We intentionally allow get side to be empty when using same-as-buy logic
-- The application layer handles the case where get inherits from buy

-- ===================================
-- COMMENTS
-- ===================================

COMMENT ON COLUMN public.bogo_rules.buy_categories IS 'Category ID(s) to match for the buy condition. Customer must purchase item(s) from these categories.';
COMMENT ON COLUMN public.bogo_rules.get_categories IS 'Category ID(s) for the get condition. Customer receives free/discounted item from these categories. Empty means same as buy_categories.';
