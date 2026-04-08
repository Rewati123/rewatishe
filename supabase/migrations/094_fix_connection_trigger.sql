-- Fix connection notification trigger to use correct column names
-- Migration: 094_fix_connection_trigger.sql

-- Drop existing trigger
DROP TRIGGER IF EXISTS trigger_connection_notification ON connections;

-- Update the connection request notification function to use correct column names
CREATE OR REPLACE FUNCTION notify_connection_request()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_variables JSONB;
    v_sender_name TEXT;
    v_receiver_name TEXT;
BEGIN
    -- Get names
    SELECT full_name INTO v_sender_name
    FROM profiles WHERE id = NEW.sender_id;
    
    SELECT full_name INTO v_receiver_name
    FROM profiles WHERE id = NEW.receiver_id;

    v_variables := jsonb_build_object(
        'sender_name', v_sender_name,
        'sender_id', NEW.sender_id,
        'receiver_name', v_receiver_name,
        'connection_id', NEW.id
    );

    -- Notify the person receiving the request
    IF TG_OP = 'INSERT' AND NEW.status = 'pending' THEN
        PERFORM create_smart_notification(
            'connection_request',
            NEW.receiver_id,
            v_variables,
            'connection',
            NEW.id,
            'user_profile',
            NEW.sender_id,
            3
        );
    ELSIF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status = 'accepted' THEN
        -- Notify sender that connection was accepted
        PERFORM create_smart_notification(
            'connection_accepted',
            NEW.sender_id,
            v_variables,
            'connection',
            NEW.id,
            'user_profile',
            NEW.receiver_id,
            3
        );
    END IF;

    RETURN NEW;
END;
$$;

-- Recreate the trigger with correct function
CREATE TRIGGER trigger_connection_notification
    AFTER INSERT OR UPDATE OF status ON connections
    FOR EACH ROW
    EXECUTE FUNCTION notify_connection_request();