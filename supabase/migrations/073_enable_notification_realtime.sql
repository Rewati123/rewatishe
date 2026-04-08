-- =====================================================================================
-- ENABLE REALTIME FOR NOTIFICATION SERVICE
-- =====================================================================================
-- This migration ensures Supabase Realtime is enabled for the notifications table
-- so that the server-side NotificationService can listen to INSERT/UPDATE events
-- =====================================================================================

-- Enable realtime for notifications table
ALTER publication supabase_realtime ADD TABLE notifications;

-- Enable row level security on notifications if not already enabled
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Create RLS policy for service role to access all notifications
CREATE POLICY "Service role can access all notifications"
ON notifications
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Create RLS policy for authenticated users to see their own notifications
CREATE POLICY "Users can see their own notifications"
ON notifications
FOR SELECT
TO authenticated
USING (recipient_id = auth.uid());

-- Grant necessary permissions to service role
GRANT ALL ON notifications TO service_role;
GRANT ALL ON notification_events TO service_role;
GRANT ALL ON notification_templates TO service_role;
GRANT ALL ON notification_preferences TO service_role;

-- Ensure the service role can execute notification functions
GRANT EXECUTE ON FUNCTION create_smart_notification TO service_role;
GRANT EXECUTE ON FUNCTION process_notification_queue TO service_role;
GRANT EXECUTE ON FUNCTION get_notification_system_health TO service_role;

-- Create index for realtime performance on notifications
CREATE INDEX IF NOT EXISTS idx_notifications_realtime_insert 
ON notifications (created_at DESC, recipient_id) 
WHERE delivery_status ? 'pending';

CREATE INDEX IF NOT EXISTS idx_notifications_realtime_scheduled 
ON notifications (scheduled_for, delivery_status) 
WHERE scheduled_for IS NOT NULL;

-- Log successful completion
SELECT NOW() as "Realtime enabled for notifications table";