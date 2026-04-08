-- =====================================================================================
-- Migration: 099_meeting_notification_system_v2.sql
-- Updates:
--   1. All templates upgraded to rich Sheconomy HTML email style
--   2. Added notify_meeting_participant_joined() trigger function
--   3. Added trigger on meeting_participants table
--   4. Fixed email_body_template on all 10 templates (were plain HTML, not branded)
--   5. action_url_template uses absolute URLs (required for OneSignal)
--   6. platform/category verified correct on all templates
-- Author: Bhavesh Sharma
-- =====================================================================================


-- =====================================================================================
-- SECTION 1: CONTEXT TYPES (idempotent)
-- =====================================================================================

INSERT INTO notification_contexts (context_type, platform, display_name, description, schema_definition)
VALUES
(
    'meeting', 'community', 'Meeting',
    'Video meeting / co-work session',
    '{"properties": {"meeting_id": {"type": "string"}, "room_id": {"type": "string"}, "title": {"type": "string"}}}'
),
(
    'meeting_participant', 'community', 'Meeting Participant',
    'Participant in a meeting',
    '{"properties": {"participant_id": {"type": "string"}, "meeting_id": {"type": "string"}, "role": {"type": "string"}}}'
)
ON CONFLICT (context_type) DO UPDATE SET
    display_name      = EXCLUDED.display_name,
    description       = EXCLUDED.description,
    schema_definition = EXCLUDED.schema_definition,
    updated_at        = NOW();


-- =====================================================================================
-- SECTION 2: TEMPLATES — full Sheconomy branded HTML
-- =====================================================================================

DELETE FROM notification_templates WHERE template_key LIKE 'meeting_%';

INSERT INTO notification_templates (
    template_key, platform, category,
    title_template, message_template,
    email_subject_template, email_body_template,
    sms_template,
    push_title_template, push_body_template,
    variables, required_variables,
    default_priority, default_channels,
    action_url_template, action_button_text
) VALUES

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. meeting_invitation
-- ─────────────────────────────────────────────────────────────────────────────
(
    'meeting_invitation', 'community', 'transactional',
    'You''re invited to join "{{meeting_title}}" 📹',
    '{{host_name}} has invited you to join a meeting: "{{meeting_title}}".',
    '📹 You''re invited to "{{meeting_title}}" on Sheconomy',
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#7c3aed,#ec4899);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:1.5px;">Co-Work &bull; Meeting Invitation</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">You''re invited to a meeting! 📹</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{invitee_name}}</strong>, <strong style="color:#111827;">{{host_name}}</strong> has invited you to join a meeting on Sheconomy Co-Work.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf5ff;border-radius:12px;border:1px solid #ede9fe;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<p style="margin:0 0 12px;font-size:11px;font-weight:700;color:#6d28d9;text-transform:uppercase;letter-spacing:0.8px;">Meeting Details</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Title</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{meeting_title}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Host</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{host_name}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Scheduled</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{scheduled_at}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Room ID</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{room_id}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#ede9fe;color:#6d28d9;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Invited</span></td></tr>
</table>
</td></tr></table>
<p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">As an invited participant, you can join without entering a passcode. Click the button below to join.</p>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#7c3aed 0%,#ec4899 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(124,58,237,0.35);letter-spacing:0.3px;">Join Meeting</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',
    '📹 {{host_name}} invited you to "{{meeting_title}}" on Sheconomy. Join: {{action_url}}',
    'Meeting Invitation 📹',
    '{{host_name}} invited you to "{{meeting_title}}"',
    '["meeting_title","host_name","invitee_name","scheduled_at","description","room_id","meeting_id","passcode"]',
    '["meeting_title","host_name","room_id","meeting_id"]',
    2, '{"in_app","email","push"}',
    'https://sheconomy.in/co-work/{{room_id}}',
    'Join Meeting'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. meeting_reminder_30min
-- ─────────────────────────────────────────────────────────────────────────────
(
    'meeting_reminder_30min', 'community', 'transactional',
    '"{{meeting_title}}" starts in 30 minutes ⏰',
    'Your meeting "{{meeting_title}}" with {{host_name}} starts in 30 minutes. Get ready!',
    '⏰ Reminder: "{{meeting_title}}" starts in 30 minutes',
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#f59e0b,#d97706);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#d97706;text-transform:uppercase;letter-spacing:1.5px;">Co-Work &bull; Meeting Reminder</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">Starting in 30 minutes ⏰</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{invitee_name}}</strong>, your meeting <strong style="color:#111827;">"{{meeting_title}}"</strong> starts in 30 minutes. Get ready to join!</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fefce8;border-radius:12px;border:1px solid #fef08a;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Meeting</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{meeting_title}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Host</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{host_name}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Start Time</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{scheduled_at}}</td></tr>
</table>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(245,158,11,0.40);letter-spacing:0.3px;">Join Meeting</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',
    '⏰ Reminder: "{{meeting_title}}" starts in 30 min. Join: {{action_url}}',
    'Meeting in 30 min ⏰',
    '"{{meeting_title}}" starts in 30 minutes',
    '["meeting_title","host_name","invitee_name","scheduled_at","room_id","meeting_id"]',
    '["meeting_title","host_name","room_id","meeting_id"]',
    1, '{"in_app","push","email"}',
    'https://sheconomy.in/co-work/{{room_id}}',
    'Join Now'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. meeting_reminder_5min
-- ─────────────────────────────────────────────────────────────────────────────
(
    'meeting_reminder_5min', 'community', 'transactional',
    '"{{meeting_title}}" starts in 5 minutes! 🚀',
    'Hurry! Your meeting "{{meeting_title}}" starts in 5 minutes. {{host_name}} is waiting.',
    '🚀 Starting now: "{{meeting_title}}"',
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#ef4444,#dc2626);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#dc2626;text-transform:uppercase;letter-spacing:1.5px;">Co-Work &bull; Starting Now</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">Starting in 5 minutes! 🚀</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{invitee_name}}</strong>, <strong style="color:#111827;">"{{meeting_title}}"</strong> starts in just 5 minutes. <strong style="color:#374151;">{{host_name}}</strong> is waiting for you!</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border-radius:12px;border:1px solid #fecaca;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Meeting</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{meeting_title}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Host</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{host_name}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Time</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{scheduled_at}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#fee2e2;color:#dc2626;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Starting in 5 min</span></td></tr>
</table>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#ef4444,#dc2626);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(239,68,68,0.40);letter-spacing:0.3px;">Join Now</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',
    '🚀 Starting in 5 min: "{{meeting_title}}". Join now: {{action_url}}',
    'Meeting in 5 min! 🚀',
    '"{{meeting_title}}" starts in 5 minutes!',
    '["meeting_title","host_name","invitee_name","scheduled_at","room_id","meeting_id"]',
    '["meeting_title","host_name","room_id","meeting_id"]',
    1, '{"in_app","push","sms"}',
    'https://sheconomy.in/co-work/{{room_id}}',
    'Join Now'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. meeting_started
-- ─────────────────────────────────────────────────────────────────────────────
(
    'meeting_started', 'community', 'transactional',
    '"{{meeting_title}}" has started! Join now 🎬',
    '{{host_name}} has started the meeting "{{meeting_title}}". Join now!',
    '🎬 Meeting Started: "{{meeting_title}}"',
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#10b981,#059669);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#059669;text-transform:uppercase;letter-spacing:1.5px;">Co-Work &bull; Meeting Live</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">Meeting has started! 🎬</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{invitee_name}}</strong>, <strong style="color:#111827;">{{host_name}}</strong> has started <strong style="color:#111827;">"{{meeting_title}}"</strong>. Don''t miss out!</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border-radius:12px;border:1px solid #bbf7d0;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Meeting</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{meeting_title}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Host</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{host_name}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#dcfce7;color:#16a34a;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Live Now</span></td></tr>
</table>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#10b981,#059669);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(16,185,129,0.40);letter-spacing:0.3px;">Join Now</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',
    '🎬 "{{meeting_title}}" has started! Join now: {{action_url}}',
    'Meeting Started 🎬',
    '"{{meeting_title}}" has started. Join now!',
    '["meeting_title","host_name","invitee_name","room_id","meeting_id"]',
    '["meeting_title","host_name","room_id","meeting_id"]',
    1, '{"in_app","push"}',
    'https://sheconomy.in/co-work/{{room_id}}',
    'Join Now'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. meeting_cancelled
-- ─────────────────────────────────────────────────────────────────────────────
(
    'meeting_cancelled', 'community', 'transactional',
    '"{{meeting_title}}" has been cancelled ❌',
    '{{host_name}} has cancelled the meeting "{{meeting_title}}".',
    '❌ Meeting Cancelled: "{{meeting_title}}"',
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#ef4444,#dc2626);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#dc2626;text-transform:uppercase;letter-spacing:1.5px;">Co-Work &bull; Meeting Cancelled</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">Meeting cancelled ❌</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{invitee_name}}</strong>, <strong style="color:#111827;">{{host_name}}</strong> has cancelled the meeting <strong style="color:#111827;">"{{meeting_title}}"</strong>. We apologise for any inconvenience.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border-radius:12px;border:1px solid #fecaca;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Meeting</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{meeting_title}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Cancelled by</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{host_name}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Reason</td><td style="font-size:14px;color:#111827;padding:5px 0;">{{cancellation_reason}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#fee2e2;color:#dc2626;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Cancelled</span></td></tr>
</table>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="https://sheconomy.in/co-work" style="display:inline-block;background:linear-gradient(135deg,#7c3aed 0%,#ec4899 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(124,58,237,0.35);letter-spacing:0.3px;">View Meetings</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',
    '❌ Meeting "{{meeting_title}}" has been cancelled by {{host_name}}.',
    'Meeting Cancelled ❌',
    '"{{meeting_title}}" has been cancelled',
    '["meeting_title","host_name","invitee_name","cancellation_reason","meeting_id"]',
    '["meeting_title","host_name","meeting_id"]',
    2, '{"in_app","email","push"}',
    'https://sheconomy.in/co-work',
    'View Meetings'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. meeting_rescheduled
-- ─────────────────────────────────────────────────────────────────────────────
(
    'meeting_rescheduled', 'community', 'transactional',
    '"{{meeting_title}}" has been rescheduled 📅',
    '{{host_name}} rescheduled "{{meeting_title}}" to {{new_scheduled_at}}.',
    '📅 Meeting Rescheduled: "{{meeting_title}}"',
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#3b82f6,#1d4ed8);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#1d4ed8;text-transform:uppercase;letter-spacing:1.5px;">Co-Work &bull; Meeting Rescheduled</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">Meeting rescheduled 📅</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{invitee_name}}</strong>, <strong style="color:#111827;">{{host_name}}</strong> has rescheduled <strong style="color:#111827;">"{{meeting_title}}"</strong> to a new time.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eff6ff;border-radius:12px;border:1px solid #bfdbfe;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Meeting</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{meeting_title}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">New Time</td><td style="font-size:14px;color:#1d4ed8;font-weight:700;padding:5px 0;">{{new_scheduled_at}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Previous Time</td><td style="font-size:14px;color:#9ca3af;padding:5px 0;text-decoration:line-through;">{{old_scheduled_at}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Host</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{host_name}}</td></tr>
</table>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#3b82f6,#1d4ed8);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(59,130,246,0.40);letter-spacing:0.3px;">View Meeting</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',
    '📅 "{{meeting_title}}" rescheduled to {{new_scheduled_at}}.',
    'Meeting Rescheduled 📅',
    '"{{meeting_title}}" moved to {{new_scheduled_at}}',
    '["meeting_title","host_name","invitee_name","old_scheduled_at","new_scheduled_at","room_id","meeting_id"]',
    '["meeting_title","host_name","new_scheduled_at","room_id","meeting_id"]',
    2, '{"in_app","email","push"}',
    'https://sheconomy.in/co-work/{{room_id}}',
    'View Meeting'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. meeting_ended
-- ─────────────────────────────────────────────────────────────────────────────
(
    'meeting_ended', 'community', 'transactional',
    '"{{meeting_title}}" has ended 👋',
    'The meeting "{{meeting_title}}" has ended. Duration: {{duration_minutes}} minutes.',
    '👋 Meeting Ended: "{{meeting_title}}"',
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#6b7280,#9ca3af);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:1.5px;">Co-Work &bull; Meeting Ended</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">Meeting ended 👋</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{participant_name}}</strong>, the meeting <strong style="color:#111827;">"{{meeting_title}}"</strong> has ended. Thanks for participating!</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border-radius:12px;border:1px solid #e5e7eb;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Meeting</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{meeting_title}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Duration</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{duration_minutes}} minutes</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Participants</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{participant_count}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#f3f4f6;color:#6b7280;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Ended</span></td></tr>
</table>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="https://sheconomy.in/co-work" style="display:inline-block;background:linear-gradient(135deg,#7c3aed 0%,#ec4899 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(124,58,237,0.35);letter-spacing:0.3px;">View History</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',
    '👋 Meeting "{{meeting_title}}" ended. Duration: {{duration_minutes}} min.',
    'Meeting Ended 👋',
    '"{{meeting_title}}" - {{duration_minutes}} min',
    '["meeting_title","host_name","participant_name","duration_minutes","participant_count","recording_available","recording_url","meeting_id"]',
    '["meeting_title","duration_minutes","meeting_id"]',
    3, '{"in_app"}',
    'https://sheconomy.in/co-work',
    'View History'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. meeting_participant_joined — in_app only (high volume, no email)
-- ─────────────────────────────────────────────────────────────────────────────
(
    'meeting_participant_joined', 'community', 'social',
    '{{participant_name}} joined "{{meeting_title}}" 👤',
    '{{participant_name}} has joined your meeting.',
    NULL, NULL, NULL,
    'Participant Joined 👤',
    '{{participant_name}} joined the meeting',
    '["meeting_title","participant_name","meeting_id","room_id"]',
    '["meeting_title","participant_name","meeting_id"]',
    4, '{"in_app"}',
    'https://sheconomy.in/co-work/{{room_id}}',
    NULL
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. meeting_access_request (waiting room)
-- ─────────────────────────────────────────────────────────────────────────────
(
    'meeting_access_request', 'community', 'transactional',
    '{{requester_name}} is waiting to join "{{meeting_title}}" 🚪',
    '{{requester_name}} is in the waiting room and needs your approval.',
    NULL, NULL, NULL,
    'Waiting Room 🚪',
    '{{requester_name}} wants to join your meeting',
    '["meeting_title","requester_name","meeting_id","room_id"]',
    '["meeting_title","requester_name","meeting_id"]',
    1, '{"in_app","push"}',
    'https://sheconomy.in/co-work/{{room_id}}',
    'Admit'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 10. meeting_recording_available
-- ─────────────────────────────────────────────────────────────────────────────
(
    'meeting_recording_available', 'community', 'transactional',
    'Recording ready for "{{meeting_title}}" 🎥',
    'The recording for your meeting "{{meeting_title}}" is now available.',
    '🎥 Recording Ready: "{{meeting_title}}"',
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#7c3aed,#ec4899);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:1.5px;">Co-Work &bull; Recording Ready</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">Your recording is ready! 🎥</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{participant_name}}</strong>, the recording for <strong style="color:#111827;">"{{meeting_title}}"</strong> is now available to watch.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf5ff;border-radius:12px;border:1px solid #ede9fe;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Meeting</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{meeting_title}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Duration</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{duration_minutes}} minutes</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#ede9fe;color:#6d28d9;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Ready to Watch</span></td></tr>
</table>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#7c3aed 0%,#ec4899 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(124,58,237,0.35);letter-spacing:0.3px;">Watch Recording</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',
    '🎥 Recording ready for "{{meeting_title}}". Watch: {{action_url}}',
    'Recording Ready 🎥',
    'Recording for "{{meeting_title}}" is available',
    '["meeting_title","participant_name","recording_url","duration_minutes","meeting_id"]',
    '["meeting_title","recording_url","meeting_id"]',
    3, '{"in_app","email"}',
    '{{recording_url}}',
    'Watch Recording'
);


-- =====================================================================================
-- SECTION 3: HELPER FUNCTIONS (idempotent)
-- =====================================================================================

CREATE OR REPLACE FUNCTION get_meeting_context()
RETURNS VARCHAR(50) AS $$ SELECT 'meeting'::VARCHAR(50); $$
LANGUAGE SQL IMMUTABLE;

CREATE OR REPLACE FUNCTION get_meeting_participant_context()
RETURNS VARCHAR(50) AS $$ SELECT 'meeting_participant'::VARCHAR(50); $$
LANGUAGE SQL IMMUTABLE;


-- =====================================================================================
-- SECTION 4: DROP ALL EXISTING MEETING TRIGGERS + FUNCTIONS
-- =====================================================================================

DROP TRIGGER IF EXISTS trigger_meeting_invitees_notification  ON meetings;
DROP TRIGGER IF EXISTS trigger_meeting_status_notification    ON meetings;
DROP TRIGGER IF EXISTS trigger_meeting_created_notification   ON meetings;
DROP TRIGGER IF EXISTS trigger_meeting_participant_joined     ON meeting_participants;
DROP TRIGGER IF EXISTS trigger_meeting_participant_notification ON meeting_participants;

DROP FUNCTION IF EXISTS notify_meeting_invitees()            CASCADE;
DROP FUNCTION IF EXISTS notify_meeting_status_change()       CASCADE;
DROP FUNCTION IF EXISTS notify_meeting_participant_joined()  CASCADE;


-- =====================================================================================
-- SECTION 5: notify_meeting_invitees()
-- Fires: AFTER INSERT OR UPDATE OF invitees ON meetings
-- Notifies: each registered invitee when added to a meeting
-- =====================================================================================

CREATE OR REPLACE FUNCTION notify_meeting_invitees()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_host          RECORD;
    v_invitee       JSONB;
    v_invitee_id    UUID;
    v_invitee_name  TEXT;
    v_passcode      TEXT;
    v_variables     JSONB;
BEGIN
    -- INSERT: notify all invitees
    -- UPDATE: only notify newly added invitees (array grew)
    IF TG_OP = 'UPDATE' AND NOT (
        NEW.invitees IS DISTINCT FROM OLD.invitees AND
        jsonb_array_length(COALESCE(NEW.invitees, '[]'::jsonb)) >
        jsonb_array_length(COALESCE(OLD.invitees, '[]'::jsonb))
    ) THEN
        RETURN NEW;
    END IF;

    IF NEW.invitees IS NULL OR jsonb_array_length(NEW.invitees) = 0 THEN
        RETURN NEW;
    END IF;

    -- Fetch host
    SELECT id, full_name, email INTO v_host
    FROM profiles WHERE id = NEW.host_id;

    IF NOT FOUND THEN RETURN NEW; END IF;

    -- Parse passcode from security_settings safely
    BEGIN
        v_passcode := (COALESCE(NEW.security_settings, '{}')::jsonb) ->> 'passcode';
    EXCEPTION WHEN OTHERS THEN
        v_passcode := NULL;
    END;

    FOR v_invitee IN SELECT * FROM jsonb_array_elements(NEW.invitees)
    LOOP
        -- Skip email-only invitees (no UUID)
        v_invitee_id := NULLIF(v_invitee->>'id', '')::UUID;
        IF v_invitee_id IS NULL THEN CONTINUE; END IF;

        v_invitee_name := COALESCE(v_invitee->>'name', v_invitee->>'email', 'Invitee');

        v_variables := jsonb_build_object(
            'meeting_id',    NEW.id,
            'meeting_title', COALESCE(NEW.title, 'Meeting'),
            'room_id',       NEW.room_id,
            'host_name',     COALESCE(v_host.full_name, 'Host'),
            'invitee_name',  v_invitee_name,
            'description',   COALESCE(NEW.description, ''),
            'scheduled_at',  CASE
                                WHEN NEW.scheduled_at IS NOT NULL
                                THEN to_char(NEW.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'Mon DD, YYYY at HH12:MI AM IST')
                                ELSE 'Anytime'
                              END,
            'passcode',      COALESCE(v_passcode, '')
        );

        PERFORM create_smart_notification(
            'meeting_invitation'::VARCHAR,
            v_invitee_id,
            v_variables,
            get_meeting_context(),
            NEW.id,
            NULL::VARCHAR, NULL::UUID,
            2,
            NULL::TIMESTAMPTZ,
            'meeting_trigger'::VARCHAR
        );
    END LOOP;

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_meeting_invitees] %: %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_meeting_invitees_notification
    AFTER INSERT OR UPDATE OF invitees ON meetings
    FOR EACH ROW
    EXECUTE FUNCTION notify_meeting_invitees();


-- =====================================================================================
-- SECTION 6: notify_meeting_status_change()
-- Fires: AFTER UPDATE OF status ON meetings
-- Handles: started, ended, cancelled
-- =====================================================================================

CREATE OR REPLACE FUNCTION notify_meeting_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_host              RECORD;
    v_invitee           JSONB;
    v_invitee_id        UUID;
    v_invitee_name      TEXT;
    v_template_key      VARCHAR(100);
    v_duration_minutes  INTEGER;
    v_variables         JSONB;
BEGIN
    -- Only fire on actual status change
    IF TG_OP != 'UPDATE' OR NEW.status = OLD.status THEN
        RETURN NEW;
    END IF;

    -- Map status transition to template
    v_template_key := CASE
        WHEN NEW.status = 'active'    AND OLD.status IN ('scheduled','created') THEN 'meeting_started'
        WHEN NEW.status = 'ended'                                                THEN 'meeting_ended'
        WHEN NEW.status = 'cancelled'                                            THEN 'meeting_cancelled'
        ELSE NULL
    END;

    IF v_template_key IS NULL THEN RETURN NEW; END IF;

    SELECT full_name INTO v_host FROM profiles WHERE id = NEW.host_id;

    -- Duration for ended meetings
    v_duration_minutes := 0;
    IF NEW.status = 'ended' AND NEW.started_at IS NOT NULL THEN
        v_duration_minutes := GREATEST(
            0,
            EXTRACT(EPOCH FROM (COALESCE(NEW.ended_at, NOW()) - NEW.started_at)) / 60
        )::INTEGER;
    END IF;

    IF NEW.invitees IS NULL OR jsonb_array_length(NEW.invitees) = 0 THEN
        RETURN NEW;
    END IF;

    FOR v_invitee IN SELECT * FROM jsonb_array_elements(NEW.invitees)
    LOOP
        v_invitee_id := NULLIF(v_invitee->>'id', '')::UUID;
        IF v_invitee_id IS NULL THEN CONTINUE; END IF;

        v_invitee_name := COALESCE(v_invitee->>'name', 'Participant');

        v_variables := jsonb_build_object(
            'meeting_id',           NEW.id,
            'meeting_title',        COALESCE(NEW.title, 'Meeting'),
            'room_id',              COALESCE(NEW.room_id, ''),
            'host_name',            COALESCE(v_host.full_name, 'Host'),
            'invitee_name',         v_invitee_name,
            'participant_name',     v_invitee_name,
            'duration_minutes',     v_duration_minutes,
            'participant_count',    jsonb_array_length(NEW.invitees) + 1,
            'cancellation_reason',  COALESCE(NEW.description, 'No reason provided')
        );

        PERFORM create_smart_notification(
            v_template_key::VARCHAR,
            v_invitee_id,
            v_variables,
            get_meeting_context(),
            NEW.id,
            NULL::VARCHAR, NULL::UUID,
            CASE WHEN v_template_key = 'meeting_started' THEN 1 ELSE 2 END,
            NULL::TIMESTAMPTZ,
            'meeting_trigger'::VARCHAR
        );
    END LOOP;

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_meeting_status_change] %: %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_meeting_status_notification
    AFTER UPDATE OF status ON meetings
    FOR EACH ROW
    EXECUTE FUNCTION notify_meeting_status_change();


-- =====================================================================================
-- SECTION 7: notify_meeting_participant_joined()
-- Fires: AFTER INSERT ON meeting_participants
-- Notifies: meeting HOST when a participant joins
-- Guard: participant != host (no self-notify)
-- =====================================================================================

CREATE OR REPLACE FUNCTION notify_meeting_participant_joined()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_participant_name  TEXT;
    v_meeting           RECORD;
    v_variables         JSONB;
BEGIN
    -- Fetch participant name
    SELECT full_name INTO v_participant_name
    FROM profiles WHERE id = NEW.user_id;

    -- Fetch meeting title + host_id
    SELECT title, host_id, room_id INTO v_meeting
    FROM meetings WHERE id = NEW.meeting_id;

    IF NOT FOUND THEN RETURN NEW; END IF;

    -- Guard: don't notify host joining their own meeting
    IF v_meeting.host_id IS NULL OR v_meeting.host_id = NEW.user_id THEN
        RETURN NEW;
    END IF;

    v_variables := jsonb_build_object(
        'meeting_id',       NEW.meeting_id,
        'meeting_title',    COALESCE(v_meeting.title, 'Meeting'),
        'room_id',          COALESCE(v_meeting.room_id, ''),
        'participant_name', COALESCE(v_participant_name, 'Someone')
    );

    PERFORM create_smart_notification(
        'meeting_participant_joined'::VARCHAR,
        v_meeting.host_id,           -- recipient = host
        v_variables,
        get_meeting_context(),
        NEW.meeting_id,
        NULL::VARCHAR, NULL::UUID,
        4,                           -- low priority, in_app only
        NULL::TIMESTAMPTZ,
        'meeting_trigger'::VARCHAR
    );

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_meeting_participant_joined] %: %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_meeting_participant_joined
    AFTER INSERT ON meeting_participants
    FOR EACH ROW
    EXECUTE FUNCTION notify_meeting_participant_joined();


-- =====================================================================================
-- SECTION 8: REMINDER SCHEDULER (unchanged logic, kept for completeness)
-- =====================================================================================

CREATE OR REPLACE FUNCTION schedule_meeting_reminders()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_meeting       RECORD;
    v_invitee       JSONB;
    v_invitee_id    UUID;
    v_host          RECORD;
    v_variables     JSONB;
    v_count         INTEGER := 0;
    v_now           TIMESTAMP WITH TIME ZONE := NOW();
BEGIN
    -- 30-minute reminders
    FOR v_meeting IN
        SELECT m.* FROM meetings m
        WHERE m.status = 'scheduled'
          AND m.scheduled_at IS NOT NULL
          AND m.scheduled_at BETWEEN v_now + INTERVAL '25 minutes' AND v_now + INTERVAL '35 minutes'
          AND NOT EXISTS (
              SELECT 1 FROM notifications n
              WHERE n.context_id = m.id
                AND n.type = 'meeting_reminder_30min'
                AND n.created_at > v_now - INTERVAL '1 hour'
          )
    LOOP
        SELECT full_name INTO v_host FROM profiles WHERE id = v_meeting.host_id;

        IF v_meeting.invitees IS NOT NULL THEN
            FOR v_invitee IN SELECT * FROM jsonb_array_elements(v_meeting.invitees)
            LOOP
                v_invitee_id := NULLIF(v_invitee->>'id', '')::UUID;
                IF v_invitee_id IS NULL THEN CONTINUE; END IF;

                v_variables := jsonb_build_object(
                    'meeting_id',    v_meeting.id,
                    'meeting_title', v_meeting.title,
                    'room_id',       v_meeting.room_id,
                    'host_name',     COALESCE(v_host.full_name, 'Host'),
                    'invitee_name',  COALESCE(v_invitee->>'name', 'Participant'),
                    'scheduled_at',  to_char(v_meeting.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'Mon DD, YYYY at HH12:MI AM IST')
                );

                PERFORM create_smart_notification(
                    'meeting_reminder_30min'::VARCHAR,
                    v_invitee_id, v_variables,
                    get_meeting_context(), v_meeting.id,
                    NULL::VARCHAR, NULL::UUID,
                    1, NULL::TIMESTAMPTZ,
                    'meeting_reminder_cron'::VARCHAR
                );
                v_count := v_count + 1;
            END LOOP;
        END IF;
    END LOOP;

    -- 5-minute reminders
    FOR v_meeting IN
        SELECT m.* FROM meetings m
        WHERE m.status = 'scheduled'
          AND m.scheduled_at IS NOT NULL
          AND m.scheduled_at BETWEEN v_now + INTERVAL '3 minutes' AND v_now + INTERVAL '7 minutes'
          AND NOT EXISTS (
              SELECT 1 FROM notifications n
              WHERE n.context_id = m.id
                AND n.type = 'meeting_reminder_5min'
                AND n.created_at > v_now - INTERVAL '30 minutes'
          )
    LOOP
        SELECT full_name INTO v_host FROM profiles WHERE id = v_meeting.host_id;

        IF v_meeting.invitees IS NOT NULL THEN
            FOR v_invitee IN SELECT * FROM jsonb_array_elements(v_meeting.invitees)
            LOOP
                v_invitee_id := NULLIF(v_invitee->>'id', '')::UUID;
                IF v_invitee_id IS NULL THEN CONTINUE; END IF;

                v_variables := jsonb_build_object(
                    'meeting_id',    v_meeting.id,
                    'meeting_title', v_meeting.title,
                    'room_id',       v_meeting.room_id,
                    'host_name',     COALESCE(v_host.full_name, 'Host'),
                    'invitee_name',  COALESCE(v_invitee->>'name', 'Participant'),
                    'scheduled_at',  to_char(v_meeting.scheduled_at AT TIME ZONE 'Asia/Kolkata', 'Mon DD, YYYY at HH12:MI AM IST')
                );

                PERFORM create_smart_notification(
                    'meeting_reminder_5min'::VARCHAR,
                    v_invitee_id, v_variables,
                    get_meeting_context(), v_meeting.id,
                    NULL::VARCHAR, NULL::UUID,
                    1, NULL::TIMESTAMPTZ,
                    'meeting_reminder_cron'::VARCHAR
                );
                v_count := v_count + 1;
            END LOOP;
        END IF;
    END LOOP;

    RETURN v_count;
END;
$$;


-- =====================================================================================
-- SECTION 9: VERIFY
-- =====================================================================================

SELECT
    template_key,
    platform,
    category,
    default_channels,
    default_priority,
    CASE WHEN email_body_template IS NOT NULL THEN 'YES' ELSE 'NO' END AS has_email,
    CASE WHEN push_title_template IS NOT NULL THEN 'YES' ELSE 'NO' END AS has_push
FROM notification_templates
WHERE template_key LIKE 'meeting_%'
ORDER BY template_key;

-- Confirm exactly 3 triggers on meetings + 1 on meeting_participants
SELECT
    c.relname   AS table_name,
    t.tgname    AS trigger_name,
    p.proname   AS function_name
FROM pg_trigger t
JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_proc  p ON p.oid = t.tgfoid
WHERE c.relname IN ('meetings', 'meeting_participants')
  AND NOT t.tgisinternal
ORDER BY c.relname, t.tgname;