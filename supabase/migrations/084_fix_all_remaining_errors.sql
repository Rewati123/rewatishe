-- Fix all remaining database errors

-- Create notifications table with correct columns
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  recipient_id UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create messages table
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL,
  sender_id UUID NOT NULL,
  content TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Add missing columns to connections table
ALTER TABLE public.connections ADD COLUMN IF NOT EXISTS message TEXT;

-- Add missing columns to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS username VARCHAR(50);

-- Disable RLS on all tables
ALTER TABLE public.notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages DISABLE ROW LEVEL SECURITY;

-- Grant permissions
GRANT ALL ON public.notifications TO authenticated, anon, postgres;
GRANT ALL ON public.messages TO authenticated, anon, postgres;