-- Fix notifications and orders tables
-- Migration: 086_fix_notifications_orders_tables.sql

-- Handle notifications table
DO $$
BEGIN
  -- Add missing columns to notifications if they don't exist
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'user_id') THEN
    ALTER TABLE public.notifications ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'read') THEN
    ALTER TABLE public.notifications ADD COLUMN read BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'type') THEN
    ALTER TABLE public.notifications ADD COLUMN type VARCHAR(50);
  END IF;
END $$;

-- Handle orders table
DO $$
BEGIN
  -- Add missing columns to orders if they don't exist
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'user_id') THEN
    ALTER TABLE public.orders ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'status') THEN
    ALTER TABLE public.orders ADD COLUMN status VARCHAR(50) DEFAULT 'pending';
  END IF;
END $$;

-- Create indexes safely
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'user_id') THEN
    CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
  END IF;
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'read') THEN
    CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(read);
  END IF;
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'user_id') THEN
    CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
  END IF;
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'status') THEN
    CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
  END IF;
END $$;

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- RLS policies with error handling
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'user_id') THEN
    CREATE POLICY "notifications_select" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "notifications_insert" ON public.notifications FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "notifications_update" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);
  END IF;
  
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'user_id') THEN
    CREATE POLICY "orders_select" ON public.orders FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "orders_insert" ON public.orders FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "orders_update" ON public.orders FOR UPDATE USING (auth.uid() = user_id);
  END IF;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Grant permissions
GRANT ALL ON public.notifications TO authenticated;
GRANT ALL ON public.orders TO authenticated;