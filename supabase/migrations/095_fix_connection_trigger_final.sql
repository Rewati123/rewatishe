-- =====================================================================================
-- Migration: 095_fix_connection_trigger_final.sql
-- =====================================================================================


-- =====================================================================================
-- 1. DROP ALL DEPENDENT TRIGGERS FIRST, THEN FUNCTION
-- =====================================================================================

DROP TRIGGER IF EXISTS trigger_connection_notification ON connections;
DROP TRIGGER IF EXISTS trigger_notify_connection_request ON connections;
DROP FUNCTION IF EXISTS notify_connection_request() CASCADE;


-- =====================================================================================
-- 2. FIX connection_request TEMPLATE (platform + category were wrong)
-- =====================================================================================

UPDATE notification_templates
SET
    platform   = 'community',
    category   = 'social',
    updated_at = NOW()
WHERE template_key = 'connection_request';


-- =====================================================================================
-- 3. ADD connection_accepted TEMPLATE
-- =====================================================================================

DELETE FROM notification_templates WHERE template_key = 'connection_accepted';

INSERT INTO notification_templates (
    template_key, platform, category,
    title_template, message_template,
    email_subject_template, email_body_template,
    sms_template,
    push_title_template, push_body_template,
    variables, required_variables,
    default_priority, default_channels,
    action_url_template, action_button_text
) VALUES (
    'connection_accepted',
    'community', 'social',

    '{{receiver_name}} accepted your connection request',
    'You and {{receiver_name}} are now connected on Sheconomy.',
    '🎉 {{receiver_name}} accepted your connection request',

    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#10b981,#059669);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#059669;text-transform:uppercase;letter-spacing:1.5px;">Community &bull; Connection Accepted</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">You''re now connected! 🎉</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;"><strong style="color:#111827;">{{receiver_name}}</strong> accepted your connection request. You are now connected on Sheconomy.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border-radius:12px;border:1px solid #bbf7d0;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<p style="margin:0 0 12px;font-size:11px;font-weight:700;color:#065f46;text-transform:uppercase;letter-spacing:0.8px;">Connection Details</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Connected with</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{receiver_name}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Platform</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">Sheconomy Community</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#dcfce7;color:#16a34a;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Connected</span></td></tr>
</table>
</td></tr></table>
<p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">Visit your network to view your connections and start engaging.</p>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="https://sheconomy.in/community/network" style="display:inline-block;background:linear-gradient(135deg,#10b981 0%,#059669 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(16,185,129,0.40);letter-spacing:0.3px;">View Network</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

    '🎉 {{receiver_name}} accepted your connection request on Sheconomy. View your network: {{action_url}}',
    'Connection accepted!',
    '{{receiver_name}} accepted your connection request',

    '["sender_name", "sender_id", "receiver_name", "connection_id"]',
    '["receiver_name"]',

    3,
    '{"in_app","email","push"}',
    'https://sheconomy.in/community/network',
    'View Network'
);


-- =====================================================================================
-- 4. RECREATE TRIGGER FUNCTION
-- =====================================================================================

CREATE OR REPLACE FUNCTION notify_connection_request()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_variables     JSONB;
    v_sender_name   TEXT;
    v_receiver_name TEXT;
BEGIN
    SELECT full_name INTO v_sender_name   FROM profiles WHERE id = NEW.sender_id;
    SELECT full_name INTO v_receiver_name FROM profiles WHERE id = NEW.receiver_id;

    -- ── INSERT: new pending request → notify receiver ─────────────────────
    IF TG_OP = 'INSERT' AND NEW.status = 'pending' THEN

        v_variables := jsonb_build_object(
            'requester_name', COALESCE(v_sender_name, 'Someone'),
            'requester_id',   NEW.sender_id
        );

        PERFORM create_smart_notification(
            'connection_request'::VARCHAR,
            NEW.receiver_id,
            v_variables,
            'connection'::VARCHAR,
            NEW.id,
            'user_profile'::VARCHAR,
            NEW.sender_id,
            3,
            NULL::TIMESTAMPTZ,
            'trigger'::VARCHAR
        );

    -- ── UPDATE: pending → accepted → notify sender ────────────────────────
    ELSIF TG_OP = 'UPDATE'
        AND OLD.status = 'pending'
        AND NEW.status = 'accepted'
    THEN

        v_variables := jsonb_build_object(
            'receiver_name',  COALESCE(v_receiver_name, 'Someone'),
            'sender_name',    COALESCE(v_sender_name, 'Someone'),
            'sender_id',      NEW.sender_id,
            'connection_id',  NEW.id
        );

        PERFORM create_smart_notification(
            'connection_accepted'::VARCHAR,
            NEW.sender_id,
            v_variables,
            'connection'::VARCHAR,
            NEW.id,
            'user_profile'::VARCHAR,
            NEW.receiver_id,
            3,
            NULL::TIMESTAMPTZ,
            'trigger'::VARCHAR
        );

    END IF;

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_connection_request] %: %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;


-- =====================================================================================
-- 5. RECREATE TRIGGER
-- =====================================================================================

CREATE TRIGGER trigger_connection_notification
    AFTER INSERT OR UPDATE OF status
    ON connections
    FOR EACH ROW
    EXECUTE FUNCTION notify_connection_request();


-- =====================================================================================
-- VERIFY
-- =====================================================================================

SELECT
    template_key,
    platform,
    category,
    default_channels,
    default_priority,
    action_url_template,
    CASE WHEN email_body_template IS NOT NULL THEN 'YES' ELSE 'NO' END AS has_email_html,
    CASE WHEN push_title_template IS NOT NULL THEN 'YES' ELSE 'NO' END AS has_push
FROM notification_templates
WHERE template_key IN ('connection_request', 'connection_accepted')
ORDER BY template_key;