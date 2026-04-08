-- Migration: 069_fix_notifications_rls.sql
-- Description: Disable RLS on notifications table to fix runtime errors

-- Temporarily disable RLS on notifications table to prevent column access errors
ALTER TABLE public.notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_settings DISABLE ROW LEVEL SECURITY;

-- Drop existing policies since we're disabling RLS
DROP POLICY IF EXISTS "Users can view their own notifications" ON notifications;
DROP POLICY IF EXISTS "Users can update their own notifications" ON notifications;
DROP POLICY IF EXISTS "System can create notifications" ON notifications;
DROP POLICY IF EXISTS "Users can manage their own notification settings" ON notification_settings;

-- Add a comment explaining this is temporary
COMMENT ON TABLE notifications IS 'RLS temporarily disabled - migration 069';
COMMENT ON TABLE notification_settings IS 'RLS temporarily disabled - migration 069';