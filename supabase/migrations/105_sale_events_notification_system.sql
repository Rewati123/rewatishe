-- =====================================================================================
--  SALE EVENTS NOTIFICATION SYSTEM
-- =====================================================================================
--  Notification templates and database triggers for the Sale Events feature.
--
--  Events covered
--  ─────────────────────────────────────────────────────────────────────────────
--  1.  Vendor enrolls in an event          → notify all Admin users
--  2.  Vendor withdraws enrollment         → notify all Admin users
--  3.  Admin accepts a vendor enrollment   → notify the Vendor
--  4.  Admin rejects a vendor enrollment   → notify the Vendor
--  5.  Sale event status → "active"        → notify all accepted enrolled Vendors
--  6.  Sale event status → "expired"       → notify all accepted enrolled Vendors
--  7.  Admin creates an offer on an event  → notify all accepted enrolled Vendors
--
--  Action URLs  (absolute — required by OneSignal click-tracking redirect)
--  ─────────────────────────────────────────────────────────────────────────────
--  Admin  event detail  :  https://www.sheconomy.in/admin/sales-events/{{event_id}}
--  Admin  events list   :  https://www.sheconomy.in/admin/sales-events
--  Vendor  enrollments  :  https://www.sheconomy.in/vendor/sales-events/enrolled
--  Vendor  discovery    :  https://www.sheconomy.in/vendor/sales-events
--
--  Fixes in v3
--  ─────────────────────────────────────────────────────────────────────────────
--  1.  All action_url_template values are now absolute (https://www.sheconomy.in/…)
--      so OneSignal click-tracking can redirect correctly.
--  2.  discount_type label now maps 'fixed' → '₹X off' (was checking for 'flat'
--      which never matched the event_offers CHECK constraint).
--  3.  Offer-created dedup check now keys on (offer_id = NEW.id) per vendor,
--      not (context_id = NEW.event_id), so a second offer on the same event
--      within 2 minutes correctly fires a new notification.
--
--  v4 updates (currency + registration)
--  ─────────────────────────────────────────────────────────────────────────────
--  1.  All templates now include {{currency}} variable in detail tables.
--  2.  Enrollment request template includes {{registration_end_date}} row.
--  3.  Template variables arrays updated with currency + registration fields.
--  4.  sale_event_announcement template added in migration 106.
--  5.  notify_sale_event_enrollment_change() updated in migration 106 (after
--      columns are added) to pass currency and registration variables.
--
--  Depends on:
--    069_create_unified_notification_system.sql  (tables, create_smart_notification)
--    072_create_notification_triggers_system.sql  (create_smart_notification function)
--
--  Author: Bhavesh Sharma
--  Date: 2026-03-10
--  Version: 4.0 — currency + registration in templates; v3 fixes retained
-- =====================================================================================


-- =====================================================================================
-- 1.  CONTEXT TYPES
-- =====================================================================================

INSERT INTO notification_contexts (context_type, platform, display_name, description, schema_definition)
VALUES
(
  'sale_event',
  'marketplace',
  'Sale Event',
  'Marketplace-wide sale / promotional event',
  '{"properties": {"event_id": {"type": "string"}, "event_name": {"type": "string"}, "event_slug": {"type": "string"}, "status": {"type": "string"}}}'
),
(
  'sale_event_enrollment',
  'marketplace',
  'Sale Event Enrollment',
  'Vendor enrollment record for a sale event',
  '{"properties": {"enrollment_id": {"type": "string"}, "event_id": {"type": "string"}, "shop_id": {"type": "string"}, "enrollment_status": {"type": "string"}}}'
)
ON CONFLICT (context_type) DO UPDATE SET
    display_name      = EXCLUDED.display_name,
    description       = EXCLUDED.description,
    schema_definition = EXCLUDED.schema_definition,
    updated_at        = NOW();


-- =====================================================================================
-- 2.  NOTIFICATION TEMPLATES
-- =====================================================================================

-- Clean up stale versions so the migration is idempotent
DELETE FROM notification_templates
WHERE template_key IN (
  'sale_event_enrollment_request',
  'sale_event_enrollment_withdrawn',
  'vendor_enrollment_accepted',
  'vendor_enrollment_rejected',
  'sale_event_now_live',
  'sale_event_now_expired',
  'sale_event_offer_created'
);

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
-- 1.  Admin: vendor requests enrollment
-- ─────────────────────────────────────────────────────────────────────────────
(
  'sale_event_enrollment_request',
  'marketplace', 'transactional',

  '{{shop_name}} wants to join "{{event_name}}" 🛍️',
  '{{vendor_name}} ({{shop_name}}) has requested to enroll in your sale event "{{event_name}}". Review and accept or reject their application.',

  '🛍️ New Enrollment Request — {{event_name}}',
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="padding:0;font-size:0;line-height:0;"><img src="{{event_banner_url}}" alt="{{event_name}}" width="600" style="display:{{event_banner_display}};width:100%;max-width:600px;border:none;" /></td></tr>
<tr><td style="background:linear-gradient(90deg,#f59e0b,#f97316);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;"><p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#f59e0b;text-transform:uppercase;letter-spacing:1.5px;">Admin Action Needed &bull; Enrollment Request</p><h2 style="margin:0 0 16px;font-size:26px;font-weight:800;color:#111827;line-height:1.2;">{{shop_name}} wants to join!</h2><p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;"><strong style="color:#374151;">{{vendor_name}}</strong> from <strong style="color:#374151;">{{shop_name}}</strong> has submitted an enrollment request for your sale event. Please review and take action.</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fefce8;border-radius:12px;border:1px solid #fef08a;margin-bottom:24px;"><tr><td style="padding:18px 22px;"><p style="margin:0 0 12px;font-size:11px;font-weight:700;color:#92400e;text-transform:uppercase;letter-spacing:0.8px;">Request Details</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Event</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{event_name}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Shop</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{shop_name}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Vendor</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{vendor_name}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Currency</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{currency}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Enroll By</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{registration_end_date}}</td></tr></table></td></tr></table></td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#f59e0b,#f97316);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(245,158,11,0.40);letter-spacing:0.3px;">Review Application</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

  '🛍️ {{shop_name}} applied to join "{{event_name}}". Review: {{action_url}}',
  'Enrollment Request 🛍️',
  '{{shop_name}} wants to join "{{event_name}}"',

  '["event_name", "event_id", "shop_name", "shop_id", "vendor_name", "enrollment_id", "currency", "registration_end_date", "event_banner_url", "event_banner_display"]',
  '["event_name", "event_id", "shop_name", "enrollment_id"]',

  2, '{"in_app", "email", "push"}',
  -- ✅ FIX: absolute URL
  'https://www.sheconomy.in/admin/sales-events/{{event_id}}',
  'Review Application'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 2.  Admin: vendor withdraws enrollment
-- ─────────────────────────────────────────────────────────────────────────────
(
  'sale_event_enrollment_withdrawn',
  'marketplace', 'transactional',

  '{{shop_name}} withdrew from "{{event_name}}" ↩️',
  '{{vendor_name}} ({{shop_name}}) has withdrawn their enrollment from the sale event "{{event_name}}".',

  '↩️ Enrollment Withdrawn — {{event_name}}',
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="padding:0;font-size:0;line-height:0;"><img src="{{event_banner_url}}" alt="{{event_name}}" width="600" style="display:{{event_banner_display}};width:100%;max-width:600px;border:none;" /></td></tr>
<tr><td style="background:linear-gradient(90deg,#6b7280,#9ca3af);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;"><p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:1.5px;">Enrollment Update &bull; Vendor Withdrew</p><h2 style="margin:0 0 16px;font-size:26px;font-weight:800;color:#111827;line-height:1.2;">{{shop_name}} has withdrawn ↩️</h2><p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;"><strong style="color:#374151;">{{vendor_name}}</strong> from <strong style="color:#374151;">{{shop_name}}</strong> has withdrawn their enrollment request from this sale event. No action is required.</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border-radius:12px;border:1px solid #e5e7eb;margin-bottom:24px;"><tr><td style="padding:18px 22px;"><p style="margin:0 0 12px;font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.8px;">Event Details</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Event</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{event_name}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Shop</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{shop_name}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Vendor</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{vendor_name}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Currency</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{currency}}</td></tr></table></td></tr></table></td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#7c3aed 0%,#ec4899 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(124,58,237,0.35);letter-spacing:0.3px;">View Event</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

  '{{shop_name}} withdrew from "{{event_name}}".',
  'Enrollment Withdrawn ↩️',
  '{{shop_name}} withdrew from "{{event_name}}"',

  '["event_name", "event_id", "shop_name", "shop_id", "vendor_name", "currency", "event_banner_url", "event_banner_display"]',
  '["event_name", "event_id", "shop_name"]',

  3, '{"in_app", "email"}',
  -- ✅ FIX: absolute URL
  'https://www.sheconomy.in/admin/sales-events/{{event_id}}',
  'View Event'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 3.  Vendor: enrollment accepted by admin
-- ─────────────────────────────────────────────────────────────────────────────
(
  'vendor_enrollment_accepted',
  'marketplace', 'transactional',

  'Your shop is in! Enrollment for "{{event_name}}" accepted ✅',
  'Congratulations! Your shop "{{shop_name}}" has been accepted to participate in the sale event "{{event_name}}" running from {{start_date}} to {{end_date}}. Get your listings ready!',

  '✅ You''re In! Enrollment Accepted — {{event_name}}',
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="padding:0;font-size:0;line-height:0;"><img src="{{event_banner_url}}" alt="{{event_name}}" width="600" style="display:{{event_banner_display}};width:100%;max-width:600px;border:none;" /></td></tr>
<tr><td style="background:linear-gradient(90deg,#10b981,#059669);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;"><p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#059669;text-transform:uppercase;letter-spacing:1.5px;">Great News &bull; Enrollment Confirmed</p><h2 style="margin:0 0 6px;font-size:30px;font-weight:800;color:#111827;line-height:1.2;">You''re in, {{vendor_name}}! ✅</h2><p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Your shop <strong style="color:#374151;">{{shop_name}}</strong> has been <strong style="color:#059669;">accepted</strong> to participate in the sale event <strong style="color:#111827;">{{event_name}}</strong>. Customers will see your discounted offers during the event period.</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border-radius:12px;border:1px solid #bbf7d0;margin-bottom:24px;"><tr><td style="padding:18px 22px;"><p style="margin:0 0 12px;font-size:11px;font-weight:700;color:#065f46;text-transform:uppercase;letter-spacing:0.8px;">Event Details</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Event</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{event_name}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Starts</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{start_date}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Ends</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{end_date}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Currency</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{currency}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#dcfce7;color:#16a34a;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Accepted</span></td></tr></table></td></tr></table><p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">Head to your enrollments dashboard to review the event offers and set up discounts for your listings.</p></td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#10b981 0%,#059669 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(16,185,129,0.40);letter-spacing:0.3px;">View My Enrollments</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

  '🎉 Congrats! {{shop_name}} accepted for "{{event_name}}" ({{start_date}} – {{end_date}}). See: {{action_url}}',
  'Enrollment Accepted ✅',
  'Your shop {{shop_name}} is accepted for "{{event_name}}"!',

  '["event_name", "event_id", "event_slug", "shop_name", "shop_id", "vendor_name", "start_date", "end_date", "enrollment_id", "currency", "event_banner_url", "event_banner_display"]',
  '["event_name", "event_id", "shop_name", "start_date", "end_date"]',

  1, '{"in_app", "email", "push"}',
  -- ✅ FIX: absolute URL
  'https://www.sheconomy.in/vendor/sales-events/enrolled',
  'View My Enrollments'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 4.  Vendor: enrollment rejected by admin
-- ─────────────────────────────────────────────────────────────────────────────
(
  'vendor_enrollment_rejected',
  'marketplace', 'transactional',

  'Enrollment for "{{event_name}}" was not approved ❌',
  'Unfortunately, your shop "{{shop_name}}" was not approved to join the sale event "{{event_name}}". You can discover other active events and apply again.',

  '❌ Enrollment Update — {{event_name}}',
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="padding:0;font-size:0;line-height:0;"><img src="{{event_banner_url}}" alt="{{event_name}}" width="600" style="display:{{event_banner_display}};width:100%;max-width:600px;border:none;" /></td></tr>
<tr><td style="background:linear-gradient(90deg,#ef4444,#dc2626);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;"><p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#dc2626;text-transform:uppercase;letter-spacing:1.5px;">Enrollment Update</p><h2 style="margin:0 0 16px;font-size:26px;font-weight:800;color:#111827;line-height:1.2;">Enrollment Not Approved</h2><p style="margin:0 0 20px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{vendor_name}}</strong>, we''re sorry — your shop <strong style="color:#374151;">{{shop_name}}</strong> was not approved for the sale event <strong style="color:#111827;">{{event_name}}</strong> at this time.</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border-radius:12px;border:1px solid #fecaca;margin-bottom:24px;"><tr><td style="padding:18px 22px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Event</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{event_name}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Shop</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{shop_name}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Currency</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{currency}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#fee2e2;color:#dc2626;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Not Approved</span></td></tr></table></td></tr></table><p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">Don''t be discouraged! Browse other active events on Sheconomy and apply again for future opportunities.</p></td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#7c3aed 0%,#ec4899 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(124,58,237,0.35);letter-spacing:0.3px;">Browse Sale Events</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

  'Your enrollment for "{{event_name}}" was not approved. Browse more events: {{action_url}}',
  'Enrollment Not Approved ❌',
  '"{{event_name}}" enrollment was not approved for {{shop_name}}',

  '["event_name", "event_id", "shop_name", "shop_id", "vendor_name", "enrollment_id", "currency", "event_banner_url", "event_banner_display"]',
  '["event_name", "event_id", "shop_name"]',

  2, '{"in_app", "email", "push"}',
  -- ✅ FIX: absolute URL
  'https://www.sheconomy.in/vendor/sales-events',
  'Browse Sale Events'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 5.  Vendor: event they are enrolled in goes ACTIVE
-- ─────────────────────────────────────────────────────────────────────────────
(
  'sale_event_now_live',
  'marketplace', 'transactional',

  '"{{event_name}}" is now LIVE! 🚀',
  'The sale event "{{event_name}}" has just gone live! Your shop "{{shop_name}}" is participating. The event runs until {{end_date}} — make sure your offers are ready for customers.',

  '🚀 {{event_name}} is Now LIVE!',
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="padding:0;font-size:0;line-height:0;"><img src="{{event_banner_url}}" alt="{{event_name}}" width="600" style="display:{{event_banner_display}};width:100%;max-width:600px;border:none;" /></td></tr>
<tr><td style="background:linear-gradient(90deg,#7c3aed,#ec4899);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;"><p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:1.5px;">Event Alert &bull; Now Live</p><h2 style="margin:0 0 10px;font-size:30px;font-weight:800;color:#111827;line-height:1.2;">"{{event_name}}" is LIVE! 🚀</h2><p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{vendor_name}}</strong>, the sale event is now active and your shop <strong style="color:#374151;">{{shop_name}}</strong> is live and visible to customers. Make sure your discounted offers are set up!</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf5ff;border-radius:12px;border:1px solid #ede9fe;margin-bottom:24px;"><tr><td style="padding:18px 22px;"><p style="margin:0 0 12px;font-size:11px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:0.8px;">Event Info</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Event</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{event_name}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Your Shop</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{shop_name}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Event Ends</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{end_date}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Currency</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{currency}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#ede9fe;color:#7c3aed;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Live Now</span></td></tr></table></td></tr></table></td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#7c3aed 0%,#ec4899 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(124,58,237,0.40);letter-spacing:0.3px;">View My Enrollments</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

  '"{{event_name}}" is LIVE! Your shop {{shop_name}} is participating until {{end_date}}.',
  'Event Live! 🚀',
  '"{{event_name}}" is now live — your shop is in!',

  '["event_name", "event_id", "event_slug", "shop_name", "shop_id", "vendor_name", "end_date", "currency", "event_banner_url", "event_banner_display"]',
  '["event_name", "event_id", "shop_name", "end_date"]',

  1, '{"in_app", "email", "push"}',
  -- ✅ FIX: absolute URL
  'https://www.sheconomy.in/vendor/sales-events/enrolled',
  'View My Enrollments'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 6.  Vendor: event they are enrolled in has EXPIRED
-- ─────────────────────────────────────────────────────────────────────────────
(
  'sale_event_now_expired',
  'marketplace', 'transactional',

  '"{{event_name}}" has ended 🏁',
  'The sale event "{{event_name}}" has now ended. Thank you for participating with your shop "{{shop_name}}"! All event discounts have been deactivated automatically.',

  '🏁 Sale Event Ended — {{event_name}}',
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="padding:0;font-size:0;line-height:0;"><img src="{{event_banner_url}}" alt="{{event_name}}" width="600" style="display:{{event_banner_display}};width:100%;max-width:600px;border:none;" /></td></tr>
<tr><td style="background:linear-gradient(90deg,#94a3b8,#64748b);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;"><p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:1.5px;">Event Ended &bull; Thank You</p><h2 style="margin:0 0 16px;font-size:26px;font-weight:800;color:#111827;line-height:1.2;">"{{event_name}}" has wrapped up 🏁</h2><p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{vendor_name}}</strong>, thank you for participating in this sale event with <strong style="color:#374151;">{{shop_name}}</strong>! All event discounts have been deactivated automatically.</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:24px;"><tr><td style="padding:18px 22px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Event</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{event_name}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Your Shop</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{shop_name}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Currency</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{currency}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#f1f5f9;color:#64748b;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Ended</span></td></tr></table></td></tr></table><p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">Keep an eye out for future sale events on Sheconomy — new opportunities are always coming!</p></td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#7c3aed 0%,#ec4899 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(124,58,237,0.35);letter-spacing:0.3px;">Browse Events</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

  '"{{event_name}}" has ended. Event discounts for {{shop_name}} are now deactivated.',
  'Event Ended 🏁',
  '"{{event_name}}" has ended — thanks for participating!',

  '["event_name", "event_id", "shop_name", "shop_id", "vendor_name", "currency", "event_banner_url", "event_banner_display"]',
  '["event_name", "event_id", "shop_name"]',

  3, '{"in_app", "email"}',
  -- ✅ FIX: absolute URL
  'https://www.sheconomy.in/vendor/sales-events',
  'Browse Events'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 7.  Vendor: admin created a new offer on an event they are enrolled in
-- ─────────────────────────────────────────────────────────────────────────────
(
  'sale_event_offer_created',
  'marketplace', 'transactional',

  'New deal added to "{{event_name}}"! 🎁',
  'A new offer "{{offer_name}}" ({{discount_label}}) has been added to {{event_name}}. As an enrolled vendor, your shop {{shop_name}} is eligible. Log in to attach your products.',

  '🎁 New Offer on {{event_name}} — {{offer_name}}',
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="padding:0;font-size:0;line-height:0;"><img src="{{event_banner_url}}" alt="{{event_name}}" width="600" style="display:{{event_banner_display}};width:100%;max-width:600px;border:none;" /></td></tr>
<tr><td style="background:linear-gradient(90deg,#ec4899,#8b5cf6);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;"><p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#ec4899;text-transform:uppercase;letter-spacing:1.5px;">New Offer Available &bull; Action May Be Needed</p><h2 style="margin:0 0 16px;font-size:26px;font-weight:800;color:#111827;line-height:1.2;">New deal added to "{{event_name}}"! 🎁</h2><p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{vendor_name}}</strong>, a new offer has just been created for the sale event your shop <strong style="color:#374151;">{{shop_name}}</strong> is enrolled in. <strong style="color:#ec4899;">You may need to attach your products to this offer</strong> to participate in the discount.</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fdf4ff;border-radius:12px;border:1px solid #f0abfc;margin-bottom:16px;"><tr><td style="padding:18px 22px;"><p style="margin:0 0 12px;font-size:11px;font-weight:700;color:#86198f;text-transform:uppercase;letter-spacing:0.8px;">Offer Details</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Offer Name</td><td style="font-size:14px;color:#111827;font-weight:700;padding:5px 0;">{{offer_name}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Discount</td><td style="font-size:14px;padding:5px 0;"><span style="background:#fae8ff;color:#a21caf;padding:2px 12px;border-radius:20px;font-size:13px;font-weight:700;">{{discount_label}}</span></td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Applies To</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;text-transform:capitalize;">{{applies_to}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Event</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{event_name}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Currency</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{currency}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Event Dates</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{start_date}} &rarr; {{end_date}}</td></tr></table></td></tr></table><p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">Log in to your enrollments dashboard to review this offer and attach the relevant products or categories from your shop.</p></td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#ec4899 0%,#8b5cf6 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(236,72,153,0.40);letter-spacing:0.3px;">View My Enrollments</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

  'New offer "{{offer_name}}" ({{discount_label}}) added to {{event_name}}. View your enrollments: {{action_url}}',
  'New Offer Added 🎁',
  'New deal: {{offer_name}} ({{discount_label}}) on "{{event_name}}"',

  '["event_name", "event_id", "event_slug", "offer_name", "discount_label", "discount_type", "discount_value", "applies_to", "currency", "shop_name", "shop_id", "vendor_name", "start_date", "end_date", "event_banner_url", "event_banner_display"]',
  '["event_name", "event_id", "offer_name", "discount_label"]',

  2, '{"in_app", "email", "push"}',
  -- ✅ FIX: absolute URL
  'https://www.sheconomy.in/vendor/sales-events/enrolled',
  'View My Enrollments'
);


-- =====================================================================================
-- 3.  TRIGGER FUNCTION — vendor_event_enrollments
-- =====================================================================================

CREATE OR REPLACE FUNCTION notify_sale_event_enrollment_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_event         RECORD;
    v_shop          RECORD;
    v_vendor        RECORD;
    v_variables     JSONB;
    v_admin         RECORD;
    v_enrollment_id UUID;
    v_event_id      UUID;
    v_shop_id       UUID;
BEGIN
    -- ── Determine the row we are working with ──────────────────────────────
    IF TG_OP = 'DELETE' THEN
        v_enrollment_id := OLD.id;
        v_event_id      := OLD.event_id;
        v_shop_id       := OLD.shop_id;
    ELSE
        v_enrollment_id := NEW.id;
        v_event_id      := NEW.event_id;
        v_shop_id       := NEW.shop_id;
    END IF;

    -- ── Fetch shared context: event, shop, vendor profile ─────────────────
    SELECT id, event_name, event_slug, start_date, end_date, status, banner_image
    INTO v_event
    FROM sale_events
    WHERE id = v_event_id;

    IF NOT FOUND THEN RETURN COALESCE(NEW, OLD); END IF;

    SELECT s.id, s.shop_name, s.user_id
    INTO v_shop
    FROM shops s
    WHERE s.id = v_shop_id;

    IF NOT FOUND THEN RETURN COALESCE(NEW, OLD); END IF;

    SELECT p.id, p.full_name
    INTO v_vendor
    FROM profiles p
    WHERE p.id = v_shop.user_id;

    -- ══════════════════════════════════════════════════════════════════════
    -- CASE 1: INSERT — vendor just enrolled (pending)
    -- ══════════════════════════════════════════════════════════════════════
    IF TG_OP = 'INSERT' THEN

        v_variables := jsonb_build_object(
            'event_name',           v_event.event_name,
            'event_id',             v_event.id,
            'event_slug',           COALESCE(v_event.event_slug, ''),
            'shop_name',            v_shop.shop_name,
            'shop_id',              v_shop.id,
            'vendor_name',          COALESCE(v_vendor.full_name, 'A vendor'),
            'enrollment_id',        NEW.id,
            'event_banner_url',     COALESCE(v_event.banner_image, ''),
            'event_banner_display', CASE WHEN v_event.banner_image IS NOT NULL AND v_event.banner_image != '' THEN 'block' ELSE 'none' END
        );

        FOR v_admin IN SELECT id FROM profiles WHERE role = 'A'
        LOOP
            CONTINUE WHEN EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'sale_event_enrollment_request'
                  AND recipient_id = v_admin.id
                  AND context_id   = NEW.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            );
            PERFORM create_smart_notification(
                'sale_event_enrollment_request',
                v_admin.id,
                v_variables,
                'sale_event_enrollment',
                NEW.id,
                'sale_event',
                NEW.event_id
            );
        END LOOP;

    -- ══════════════════════════════════════════════════════════════════════
    -- CASE 2: DELETE — vendor withdrew enrollment
    -- ══════════════════════════════════════════════════════════════════════
    ELSIF TG_OP = 'DELETE' THEN

        v_variables := jsonb_build_object(
            'event_name',           v_event.event_name,
            'event_id',             v_event.id,
            'event_slug',           COALESCE(v_event.event_slug, ''),
            'shop_name',            v_shop.shop_name,
            'shop_id',              v_shop.id,
            'vendor_name',          COALESCE(v_vendor.full_name, 'A vendor'),
            'event_banner_url',     COALESCE(v_event.banner_image, ''),
            'event_banner_display', CASE WHEN v_event.banner_image IS NOT NULL AND v_event.banner_image != '' THEN 'block' ELSE 'none' END
        );

        FOR v_admin IN SELECT id FROM profiles WHERE role = 'A'
        LOOP
            CONTINUE WHEN EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'sale_event_enrollment_withdrawn'
                  AND recipient_id = v_admin.id
                  AND context_id   = OLD.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            );
            PERFORM create_smart_notification(
                'sale_event_enrollment_withdrawn',
                v_admin.id,
                v_variables,
                'sale_event',
                OLD.event_id,
                NULL,
                NULL
            );
        END LOOP;

    -- ══════════════════════════════════════════════════════════════════════
    -- CASE 3: UPDATE — enrollment_status changed by admin
    -- ══════════════════════════════════════════════════════════════════════
    ELSIF TG_OP = 'UPDATE'
        AND OLD.enrollment_status IS DISTINCT FROM NEW.enrollment_status
    THEN

        IF NEW.enrollment_status = 'accepted' THEN

            v_variables := jsonb_build_object(
                'event_name',           v_event.event_name,
                'event_id',             v_event.id,
                'event_slug',           COALESCE(v_event.event_slug, ''),
                'shop_name',            v_shop.shop_name,
                'shop_id',              v_shop.id,
                'vendor_name',          COALESCE(v_vendor.full_name, 'Vendor'),
                'enrollment_id',        NEW.id,
                'start_date',           to_char(v_event.start_date, 'Mon DD, YYYY'),
                'end_date',             to_char(v_event.end_date,   'Mon DD, YYYY'),
                'event_banner_url',     COALESCE(v_event.banner_image, ''),
                'event_banner_display', CASE WHEN v_event.banner_image IS NOT NULL AND v_event.banner_image != '' THEN 'block' ELSE 'none' END
            );

            IF NOT EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'vendor_enrollment_accepted'
                  AND recipient_id = v_shop.user_id
                  AND context_id   = NEW.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            ) THEN
                PERFORM create_smart_notification(
                    'vendor_enrollment_accepted',
                    v_shop.user_id,
                    v_variables,
                    'sale_event_enrollment',
                    NEW.id,
                    'sale_event',
                    NEW.event_id
                );
            END IF;

        ELSIF NEW.enrollment_status = 'rejected' THEN

            v_variables := jsonb_build_object(
                'event_name',           v_event.event_name,
                'event_id',             v_event.id,
                'shop_name',            v_shop.shop_name,
                'shop_id',              v_shop.id,
                'vendor_name',          COALESCE(v_vendor.full_name, 'Vendor'),
                'enrollment_id',        NEW.id,
                'event_banner_url',     COALESCE(v_event.banner_image, ''),
                'event_banner_display', CASE WHEN v_event.banner_image IS NOT NULL AND v_event.banner_image != '' THEN 'block' ELSE 'none' END
            );

            IF NOT EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'vendor_enrollment_rejected'
                  AND recipient_id = v_shop.user_id
                  AND context_id   = NEW.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            ) THEN
                PERFORM create_smart_notification(
                    'vendor_enrollment_rejected',
                    v_shop.user_id,
                    v_variables,
                    'sale_event_enrollment',
                    NEW.id,
                    'sale_event',
                    NEW.event_id
                );
            END IF;

        END IF;
    END IF;

    RETURN COALESCE(NEW, OLD);

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_sale_event_enrollment_change] %: %', SQLERRM, SQLSTATE;
    RETURN COALESCE(NEW, OLD);
END;
$$;


-- =====================================================================================
-- 4.  TRIGGER FUNCTION — sale_events (status change)
-- =====================================================================================

CREATE OR REPLACE FUNCTION notify_sale_event_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_enrollment  RECORD;
    v_shop        RECORD;
    v_vendor      RECORD;
    v_variables   JSONB;
    v_template    VARCHAR(100);
BEGIN
    IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
        RETURN NEW;
    END IF;

    IF NEW.status = 'active' THEN
        v_template := 'sale_event_now_live';
    ELSIF NEW.status = 'expired' THEN
        v_template := 'sale_event_now_expired';
    ELSE
        RETURN NEW;
    END IF;

    FOR v_enrollment IN
        SELECT vee.id AS enrollment_id, vee.shop_id
        FROM vendor_event_enrollments vee
        WHERE vee.event_id          = NEW.id
          AND vee.enrollment_status = 'accepted'
    LOOP
        SELECT s.id, s.shop_name, s.user_id
        INTO v_shop
        FROM shops s
        WHERE s.id = v_enrollment.shop_id;

        CONTINUE WHEN NOT FOUND;

        SELECT p.id, p.full_name
        INTO v_vendor
        FROM profiles p
        WHERE p.id = v_shop.user_id;

        v_variables := jsonb_build_object(
            'event_name',           NEW.event_name,
            'event_id',             NEW.id,
            'event_slug',           COALESCE(NEW.event_slug, ''),
            'shop_name',            v_shop.shop_name,
            'shop_id',              v_shop.id,
            'vendor_name',          COALESCE(v_vendor.full_name, 'Vendor'),
            'start_date',           to_char(NEW.start_date, 'Mon DD, YYYY'),
            'end_date',             to_char(NEW.end_date,   'Mon DD, YYYY'),
            'event_banner_url',     COALESCE(NEW.banner_image, ''),
            'event_banner_display', CASE WHEN NEW.banner_image IS NOT NULL AND NEW.banner_image != '' THEN 'block' ELSE 'none' END
        );

        IF NOT EXISTS (
            SELECT 1 FROM notifications
            WHERE type         = v_template
              AND recipient_id = v_shop.user_id
              AND context_id   = NEW.id
              AND created_at   > NOW() - INTERVAL '2 minutes'
        ) THEN
            PERFORM create_smart_notification(
                v_template,
                v_shop.user_id,
                v_variables,
                'sale_event',
                NEW.id,
                NULL,
                NULL
            );
        END IF;
    END LOOP;

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_sale_event_status_change] %: %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;


-- =====================================================================================
-- 5.  TRIGGER FUNCTION — event_offers (offer created)
-- =====================================================================================
--
--  Three bugs fixed vs v2:
--
--  BUG 1 — Wrong discount_type value in label builder
--    v2 checked for 'flat' but event_offers CHECK constraint only allows
--    'percentage' or 'fixed'. Fixed: now checks 'fixed' → '₹X off'.
--
--  BUG 2 — Dedup check keyed on context_id = NEW.event_id (too broad)
--    If two offers were created for the same event within 2 minutes,
--    the second offer would be silently skipped for every vendor.
--    Fixed: dedup now checks context_id = NEW.id (the offer's own UUID).
--
--  BUG 3 — create_smart_notification context args used event_id for context
--    The context was stored as context_id = NEW.event_id. After the fix,
--    both the dedup check and the create call use NEW.id (offer UUID) so
--    each offer generates its own distinct notification per vendor.
--
-- =====================================================================================

CREATE OR REPLACE FUNCTION notify_sale_event_offer_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_event          RECORD;
    v_shop           RECORD;
    v_vendor         RECORD;
    v_variables      JSONB;
    v_enrollment     RECORD;
    v_discount_label TEXT;
BEGIN
    SELECT id, event_name, event_slug, start_date, end_date, status, banner_image
    INTO v_event
    FROM sale_events
    WHERE id = NEW.event_id;

    IF NOT FOUND THEN RETURN NEW; END IF;

    -- ✅ FIX 1: 'fixed' (not 'flat') matches the event_offers CHECK constraint
    v_discount_label := CASE
        WHEN NEW.discount_type = 'percentage' THEN NEW.discount_value::TEXT || '% off'
        WHEN NEW.discount_type = 'fixed'      THEN '₹' || NEW.discount_value::TEXT || ' off'
        ELSE NEW.discount_value::TEXT || ' off'
    END;

    FOR v_enrollment IN
        SELECT vee.shop_id
        FROM vendor_event_enrollments vee
        WHERE vee.event_id          = NEW.event_id
          AND vee.enrollment_status = 'accepted'
    LOOP
        SELECT s.id, s.shop_name, s.user_id
        INTO v_shop
        FROM shops s
        WHERE s.id = v_enrollment.shop_id;

        CONTINUE WHEN NOT FOUND;

        SELECT p.full_name
        INTO v_vendor
        FROM profiles p
        WHERE p.id = v_shop.user_id;

        v_variables := jsonb_build_object(
            'event_name',           v_event.event_name,
            'event_id',             v_event.id,
            'event_slug',           COALESCE(v_event.event_slug, ''),
            'offer_name',           NEW.offer_name,
            'discount_label',       v_discount_label,
            'discount_type',        COALESCE(NEW.discount_type, ''),
            'discount_value',       NEW.discount_value::TEXT,
            'applies_to',           COALESCE(NEW.applies_to, 'all'),
            'shop_name',            v_shop.shop_name,
            'shop_id',              v_shop.id,
            'vendor_name',          COALESCE(v_vendor.full_name, 'Vendor'),
            'start_date',           to_char(v_event.start_date, 'Mon DD, YYYY'),
            'end_date',             to_char(v_event.end_date,   'Mon DD, YYYY'),
            'event_banner_url',     COALESCE(v_event.banner_image, ''),
            'event_banner_display', CASE WHEN v_event.banner_image IS NOT NULL AND v_event.banner_image != '' THEN 'block' ELSE 'none' END
        );

        -- ✅ FIX 2 & 3: dedup and context both key on NEW.id (offer UUID),
        --   not NEW.event_id — so each distinct offer gets its own notification
        IF NOT EXISTS (
            SELECT 1 FROM notifications
            WHERE type         = 'sale_event_offer_created'
              AND recipient_id = v_shop.user_id
              AND context_id   = NEW.id          -- offer UUID, not event UUID
              AND created_at   > NOW() - INTERVAL '2 minutes'
        ) THEN
            PERFORM create_smart_notification(
                'sale_event_offer_created',
                v_shop.user_id,
                v_variables,
                'sale_event',
                NEW.id,                          -- offer UUID as primary context
                'sale_event',
                NEW.event_id                     -- event UUID as secondary context
            );
        END IF;
    END LOOP;

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_sale_event_offer_created] %: %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;


-- =====================================================================================
-- 6.  REGISTER TRIGGERS
-- =====================================================================================

DROP TRIGGER IF EXISTS trigger_sale_event_enrollment_change ON vendor_event_enrollments;
CREATE TRIGGER trigger_sale_event_enrollment_change
    AFTER INSERT OR UPDATE OR DELETE
    ON vendor_event_enrollments
    FOR EACH ROW
    EXECUTE FUNCTION notify_sale_event_enrollment_change();

DROP TRIGGER IF EXISTS trigger_sale_event_status_change ON sale_events;
CREATE TRIGGER trigger_sale_event_status_change
    AFTER UPDATE OF status
    ON sale_events
    FOR EACH ROW
    EXECUTE FUNCTION notify_sale_event_status_change();

DROP TRIGGER IF EXISTS trigger_sale_event_offer_created ON event_offers;
CREATE TRIGGER trigger_sale_event_offer_created
    AFTER INSERT
    ON event_offers
    FOR EACH ROW
    EXECUTE FUNCTION notify_sale_event_offer_created();


-- =====================================================================================
-- 7.  COMMENTS
-- =====================================================================================

COMMENT ON FUNCTION notify_sale_event_enrollment_change() IS
  'Fires on INSERT/UPDATE/DELETE of vendor_event_enrollments.
   INSERT → all admins notified of new enrollment request.
   DELETE → all admins notified of withdrawal.
   UPDATE  → vendor notified when admin accepts or rejects.
   v3: action URLs are absolute (https://www.sheconomy.in/…).';

COMMENT ON FUNCTION notify_sale_event_status_change() IS
  'Fires AFTER UPDATE OF status on sale_events.
   active  → notifies all accepted enrolled vendors that the event is live.
   expired → notifies all accepted enrolled vendors that the event has ended.
   v3: action URLs are absolute (https://www.sheconomy.in/…).';

COMMENT ON FUNCTION notify_sale_event_offer_created() IS
  'Fires AFTER INSERT on event_offers.
   Notifies all accepted enrolled vendors that a new offer has been created.
   v3 fixes:
     1. discount_type label: checks ''fixed'' (was ''flat'') to match DB constraint.
     2. Dedup check keys on offer UUID (NEW.id) not event UUID — each offer
        correctly fires its own notification even within the 2-minute window.
     3. create_smart_notification primary context is now the offer UUID.';




-- =====================================================================================
--  SALE EVENT ANNOUNCEMENT NOTIFICATION
-- =====================================================================================
--  Adds a new notification: when a sale event status → 'active',
--  notify ALL vendors (every shop owner) so they can discover and enroll.
--
--  This is separate from the existing 'sale_event_now_live' notification which
--  only goes to vendors already ACCEPTED into the event.
--
--  Flow:
--    Event goes ACTIVE
--      → 'sale_event_announcement'  → ALL vendors (discover & enroll)
--      → 'sale_event_now_live'      → accepted enrolled vendors (existing, unchanged)
--
--  Author: Bhavesh Sharma
--  Date: 2026-03-10
--  Version: 1.0
-- =====================================================================================


-- =====================================================================================
-- 1.  NOTIFICATION TEMPLATE
-- =====================================================================================

DELETE FROM notification_templates
WHERE template_key = 'sale_event_announcement';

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
  'sale_event_announcement',
  'marketplace', 'marketing',

  '🎉 New Sale Event: "{{event_name}}" is now LIVE!',
  'Sheconomy has just launched a new sale event "{{event_name}}" running from {{start_date}} to {{end_date}}. Enroll your shop now to participate and offer exclusive deals to customers!',

  '🎉 New Sale Event Live — {{event_name}} | Join Now!',

  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">

<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;">
<p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p>
<p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p>
</td></tr>

<tr><td style="padding:0;font-size:0;line-height:0;"><img src="{{event_banner_url}}" alt="{{event_name}}" width="600" style="display:{{event_banner_display}};width:100%;max-width:600px;border:none;" /></td></tr>

<tr><td style="background:linear-gradient(90deg,#7c3aed,#ec4899);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>

<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:1.5px;">New Opportunity &bull; Sale Event Live</p>
<h2 style="margin:0 0 10px;font-size:30px;font-weight:800;color:#111827;line-height:1.2;">🎉 "{{event_name}}" is Live!</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{vendor_name}}</strong>, Sheconomy has just launched a new sale event! Enroll your shop <strong style="color:#374151;">{{shop_name}}</strong> now to participate and offer exclusive deals to thousands of customers on the platform.</p>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf5ff;border-radius:12px;border:1px solid #ede9fe;margin-bottom:24px;">
<tr><td style="padding:18px 22px;">
<p style="margin:0 0 12px;font-size:11px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:0.8px;">Event Details</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Event</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{event_name}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Starts</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{start_date}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Ends</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{end_date}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#ede9fe;color:#7c3aed;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Live Now</span></td></tr>
</table>
</td></tr></table>

<p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">Enroll your shop to get featured in this sale event and boost your visibility to customers actively looking for deals.</p>
</td></tr>

<tr><td style="padding:0 40px 32px;text-align:center;">
<a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#7c3aed 0%,#ec4899 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(124,58,237,0.40);letter-spacing:0.3px;">Enroll My Shop Now</a>
</td></tr>

<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;">
<p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p>
<p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p>
<a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a>
</td></tr>

</table></td></tr></table></body></html>',

  '🎉 New sale event "{{event_name}}" is LIVE on Sheconomy ({{start_date}} – {{end_date}})! Enroll now: {{action_url}}',

  'New Sale Event 🎉',
  '"{{event_name}}" is live — enroll your shop now!',

  '["event_name", "event_id", "event_slug", "shop_name", "shop_id", "vendor_name", "start_date", "end_date", "event_banner_url", "event_banner_display"]',
  '["event_name", "event_id", "start_date", "end_date"]',

  1, '{"in_app", "email", "push"}',
  'https://www.sheconomy.in/vendor/sales-events',
  'Enroll My Shop Now'
);


-- =====================================================================================
-- 2.  UPDATE TRIGGER FUNCTION — sale_events (status change)
-- =====================================================================================
--
--  Extended to handle two separate notification flows when status → 'active':
--
--    A) 'sale_event_announcement'  → ALL vendors (every shop owner)
--       So they can discover the event and enroll
--
--    B) 'sale_event_now_live'      → Only accepted enrolled vendors (unchanged)
--       So participating vendors know the event has started
--
--  When status → 'expired':
--    Only 'sale_event_now_expired' → accepted enrolled vendors (unchanged)
--
-- =====================================================================================

CREATE OR REPLACE FUNCTION notify_sale_event_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_enrollment  RECORD;
    v_shop        RECORD;
    v_vendor      RECORD;
    v_variables   JSONB;
    v_template    VARCHAR(100);
    v_all_vendor  RECORD;  -- for looping all vendors on announcement
BEGIN
    -- Only react when status actually changes
    IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
        RETURN NEW;
    END IF;

    -- ══════════════════════════════════════════════════════════════════════
    -- ACTIVE: two separate blasts
    -- ══════════════════════════════════════════════════════════════════════
    IF NEW.status = 'active' THEN

        -- ── A) Announce to ALL vendors so they can discover & enroll ──────
        FOR v_all_vendor IN
            SELECT
                s.id        AS shop_id,
                s.shop_name,
                s.user_id,
                p.full_name AS vendor_name
            FROM shops s
            JOIN profiles p ON p.id = s.user_id
            WHERE p.role = 'V'          -- only vendor-role users
              AND s.user_id IS NOT NULL
        LOOP
            v_variables := jsonb_build_object(
                'event_name',           NEW.event_name,
                'event_id',             NEW.id,
                'event_slug',           COALESCE(NEW.event_slug, ''),
                'shop_name',            v_all_vendor.shop_name,
                'shop_id',              v_all_vendor.shop_id,
                'vendor_name',          COALESCE(v_all_vendor.vendor_name, 'Vendor'),
                'start_date',           to_char(NEW.start_date, 'Mon DD, YYYY'),
                'end_date',             to_char(NEW.end_date,   'Mon DD, YYYY'),
                'event_banner_url',     COALESCE(NEW.banner_image, ''),
                'event_banner_display', CASE
                    WHEN NEW.banner_image IS NOT NULL AND NEW.banner_image != ''
                    THEN 'block' ELSE 'none'
                END
            );

            IF NOT EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'sale_event_announcement'
                  AND recipient_id = v_all_vendor.user_id
                  AND context_id   = NEW.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            ) THEN
                PERFORM create_smart_notification(
                    'sale_event_announcement'::VARCHAR,
                    v_all_vendor.user_id,
                    v_variables,
                    'sale_event'::VARCHAR,
                    NEW.id,
                    NULL::VARCHAR,
                    NULL::UUID,
                    NULL::INTEGER,
                    NULL::TIMESTAMPTZ,
                    'trigger'::VARCHAR
                );
            END IF;
        END LOOP;

        -- ── B) Notify accepted enrolled vendors that the event is now live ─
        FOR v_enrollment IN
            SELECT vee.id AS enrollment_id, vee.shop_id
            FROM vendor_event_enrollments vee
            WHERE vee.event_id          = NEW.id
              AND vee.enrollment_status = 'accepted'
        LOOP
            SELECT s.id, s.shop_name, s.user_id
            INTO v_shop
            FROM shops s
            WHERE s.id = v_enrollment.shop_id;

            CONTINUE WHEN NOT FOUND;

            SELECT p.id, p.full_name
            INTO v_vendor
            FROM profiles p
            WHERE p.id = v_shop.user_id;

            v_variables := jsonb_build_object(
                'event_name',           NEW.event_name,
                'event_id',             NEW.id,
                'event_slug',           COALESCE(NEW.event_slug, ''),
                'shop_name',            v_shop.shop_name,
                'shop_id',              v_shop.id,
                'vendor_name',          COALESCE(v_vendor.full_name, 'Vendor'),
                'start_date',           to_char(NEW.start_date, 'Mon DD, YYYY'),
                'end_date',             to_char(NEW.end_date,   'Mon DD, YYYY'),
                'event_banner_url',     COALESCE(NEW.banner_image, ''),
                'event_banner_display', CASE
                    WHEN NEW.banner_image IS NOT NULL AND NEW.banner_image != ''
                    THEN 'block' ELSE 'none'
                END
            );

            IF NOT EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'sale_event_now_live'
                  AND recipient_id = v_shop.user_id
                  AND context_id   = NEW.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            ) THEN
                PERFORM create_smart_notification(
                    'sale_event_now_live'::VARCHAR,
                    v_shop.user_id,
                    v_variables,
                    'sale_event'::VARCHAR,
                    NEW.id,
                    NULL::VARCHAR,
                    NULL::UUID,
                    NULL::INTEGER,
                    NULL::TIMESTAMPTZ,
                    'trigger'::VARCHAR
                );
            END IF;
        END LOOP;

    -- ══════════════════════════════════════════════════════════════════════
    -- EXPIRED: notify only accepted enrolled vendors (unchanged)
    -- ══════════════════════════════════════════════════════════════════════
    ELSIF NEW.status = 'expired' THEN

        FOR v_enrollment IN
            SELECT vee.id AS enrollment_id, vee.shop_id
            FROM vendor_event_enrollments vee
            WHERE vee.event_id          = NEW.id
              AND vee.enrollment_status = 'accepted'
        LOOP
            SELECT s.id, s.shop_name, s.user_id
            INTO v_shop
            FROM shops s
            WHERE s.id = v_enrollment.shop_id;

            CONTINUE WHEN NOT FOUND;

            SELECT p.id, p.full_name
            INTO v_vendor
            FROM profiles p
            WHERE p.id = v_shop.user_id;

            v_variables := jsonb_build_object(
                'event_name',           NEW.event_name,
                'event_id',             NEW.id,
                'event_slug',           COALESCE(NEW.event_slug, ''),
                'shop_name',            v_shop.shop_name,
                'shop_id',              v_shop.id,
                'vendor_name',          COALESCE(v_vendor.full_name, 'Vendor'),
                'start_date',           to_char(NEW.start_date, 'Mon DD, YYYY'),
                'end_date',             to_char(NEW.end_date,   'Mon DD, YYYY'),
                'event_banner_url',     COALESCE(NEW.banner_image, ''),
                'event_banner_display', CASE
                    WHEN NEW.banner_image IS NOT NULL AND NEW.banner_image != ''
                    THEN 'block' ELSE 'none'
                END
            );

            IF NOT EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'sale_event_now_expired'
                  AND recipient_id = v_shop.user_id
                  AND context_id   = NEW.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            ) THEN
                PERFORM create_smart_notification(
                    'sale_event_now_expired'::VARCHAR,
                    v_shop.user_id,
                    v_variables,
                    'sale_event'::VARCHAR,
                    NEW.id,
                    NULL::VARCHAR,
                    NULL::UUID,
                    NULL::INTEGER,
                    NULL::TIMESTAMPTZ,
                    'trigger'::VARCHAR
                );
            END IF;
        END LOOP;

    END IF;  -- status check

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_sale_event_status_change] %: %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;


-- =====================================================================================
-- 3.  RE-REGISTER TRIGGER (no change needed — function is already attached)
-- =====================================================================================

-- Trigger already exists from previous migration:
--   trigger_sale_event_status_change AFTER UPDATE OF status ON sale_events
-- No DROP/CREATE needed since we just replaced the function body above.
-- But included here for safety in case of fresh installs:

DROP TRIGGER IF EXISTS trigger_sale_event_status_change ON sale_events;
CREATE TRIGGER trigger_sale_event_status_change
    AFTER UPDATE OF status
    ON sale_events
    FOR EACH ROW
    EXECUTE FUNCTION notify_sale_event_status_change();


-- =====================================================================================
-- 4.  COMMENT
-- =====================================================================================

COMMENT ON FUNCTION notify_sale_event_status_change() IS
  'Fires AFTER UPDATE OF status on sale_events.
   active  → (A) sale_event_announcement to ALL vendors (discover & enroll)
              (B) sale_event_now_live to accepted enrolled vendors (event started)
   expired → sale_event_now_expired to accepted enrolled vendors only.
   All action URLs are absolute (https://www.sheconomy.in/…) for OneSignal.';



-- =====================================================================================
--  FIX: notify_sale_event_status_change
--
--  Root cause: trigger was AFTER UPDATE OF status only.
--  When a sale_event is inserted directly with status='active' (no draft→active
--  transition ever happens), the trigger never fires.
--
--  Fix 1: Change trigger to AFTER INSERT OR UPDATE OF status
--  Fix 2: Handle TG_OP = 'INSERT' inside the function
--  Fix 3: Backfill 'Happy Sales' which already missed the notification
-- =====================================================================================


-- =====================================================================================
-- 1.  REPLACE FUNCTION
-- =====================================================================================

CREATE OR REPLACE FUNCTION notify_sale_event_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_enrollment   RECORD;
    v_shop         RECORD;
    v_vendor       RECORD;
    v_variables    JSONB;
    v_all_vendor   RECORD;
    v_new_status   VARCHAR(20);
BEGIN
    IF TG_OP = 'INSERT' THEN
        v_new_status := NEW.status;
        -- Only care about direct-active inserts, ignore drafts
        IF v_new_status != 'active' THEN
            RETURN NEW;
        END IF;

    ELSIF TG_OP = 'UPDATE' THEN
        -- Ignore if status didn't actually change
        IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
            RETURN NEW;
        END IF;
        v_new_status := NEW.status;

    ELSE
        RETURN NEW;
    END IF;

    -- ══════════════════════════════════════════════════════════════════════
    -- ACTIVE
    -- ══════════════════════════════════════════════════════════════════════
    IF v_new_status = 'active' THEN

        -- A) Announce to ALL vendors so they can discover and enroll
        FOR v_all_vendor IN
            SELECT s.id AS shop_id, s.shop_name, s.user_id, p.full_name AS vendor_name
            FROM shops s
            JOIN profiles p ON p.id = s.user_id
            WHERE p.role = 'V'
              AND s.user_id IS NOT NULL
        LOOP
            v_variables := jsonb_build_object(
                'event_name',           NEW.event_name,
                'event_id',             NEW.id,
                'event_slug',           COALESCE(NEW.event_slug, ''),
                'shop_name',            v_all_vendor.shop_name,
                'shop_id',              v_all_vendor.shop_id,
                'vendor_name',          COALESCE(v_all_vendor.vendor_name, 'Vendor'),
                'start_date',           to_char(NEW.start_date, 'Mon DD, YYYY'),
                'end_date',             to_char(NEW.end_date,   'Mon DD, YYYY'),
                'event_banner_url',     COALESCE(NEW.banner_image, ''),
                'event_banner_display', CASE WHEN NEW.banner_image IS NOT NULL AND NEW.banner_image != '' THEN 'block' ELSE 'none' END
            );

            IF NOT EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'sale_event_announcement'
                  AND recipient_id = v_all_vendor.user_id
                  AND context_id   = NEW.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            ) THEN
                PERFORM create_smart_notification(
                    'sale_event_announcement'::VARCHAR,
                    v_all_vendor.user_id,
                    v_variables,
                    'sale_event'::VARCHAR,
                    NEW.id,
                    NULL::VARCHAR,
                    NULL::UUID,
                    NULL::INTEGER,
                    NULL::TIMESTAMPTZ,
                    'trigger'::VARCHAR
                );
            END IF;
        END LOOP;

        -- B) Notify accepted enrolled vendors the event is now live
        --    (no-op on INSERT since no enrollments can exist yet)
        FOR v_enrollment IN
            SELECT vee.shop_id
            FROM vendor_event_enrollments vee
            WHERE vee.event_id = NEW.id AND vee.enrollment_status = 'accepted'
        LOOP
            SELECT s.id, s.shop_name, s.user_id INTO v_shop FROM shops s WHERE s.id = v_enrollment.shop_id;
            CONTINUE WHEN NOT FOUND;
            SELECT p.id, p.full_name INTO v_vendor FROM profiles p WHERE p.id = v_shop.user_id;

            v_variables := jsonb_build_object(
                'event_name',           NEW.event_name,
                'event_id',             NEW.id,
                'event_slug',           COALESCE(NEW.event_slug, ''),
                'shop_name',            v_shop.shop_name,
                'shop_id',              v_shop.id,
                'vendor_name',          COALESCE(v_vendor.full_name, 'Vendor'),
                'start_date',           to_char(NEW.start_date, 'Mon DD, YYYY'),
                'end_date',             to_char(NEW.end_date,   'Mon DD, YYYY'),
                'event_banner_url',     COALESCE(NEW.banner_image, ''),
                'event_banner_display', CASE WHEN NEW.banner_image IS NOT NULL AND NEW.banner_image != '' THEN 'block' ELSE 'none' END
            );

            IF NOT EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'sale_event_now_live'
                  AND recipient_id = v_shop.user_id
                  AND context_id   = NEW.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            ) THEN
                PERFORM create_smart_notification(
                    'sale_event_now_live'::VARCHAR,
                    v_shop.user_id, v_variables,
                    'sale_event'::VARCHAR, NEW.id,
                    NULL::VARCHAR, NULL::UUID,
                    NULL::INTEGER, NULL::TIMESTAMPTZ, 'trigger'::VARCHAR
                );
            END IF;
        END LOOP;

    -- ══════════════════════════════════════════════════════════════════════
    -- EXPIRED — notify accepted enrolled vendors only
    -- ══════════════════════════════════════════════════════════════════════
    ELSIF v_new_status = 'expired' THEN

        FOR v_enrollment IN
            SELECT vee.shop_id
            FROM vendor_event_enrollments vee
            WHERE vee.event_id = NEW.id AND vee.enrollment_status = 'accepted'
        LOOP
            SELECT s.id, s.shop_name, s.user_id INTO v_shop FROM shops s WHERE s.id = v_enrollment.shop_id;
            CONTINUE WHEN NOT FOUND;
            SELECT p.id, p.full_name INTO v_vendor FROM profiles p WHERE p.id = v_shop.user_id;

            v_variables := jsonb_build_object(
                'event_name',           NEW.event_name,
                'event_id',             NEW.id,
                'event_slug',           COALESCE(NEW.event_slug, ''),
                'shop_name',            v_shop.shop_name,
                'shop_id',              v_shop.id,
                'vendor_name',          COALESCE(v_vendor.full_name, 'Vendor'),
                'start_date',           to_char(NEW.start_date, 'Mon DD, YYYY'),
                'end_date',             to_char(NEW.end_date,   'Mon DD, YYYY'),
                'event_banner_url',     COALESCE(NEW.banner_image, ''),
                'event_banner_display', CASE WHEN NEW.banner_image IS NOT NULL AND NEW.banner_image != '' THEN 'block' ELSE 'none' END
            );

            IF NOT EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'sale_event_now_expired'
                  AND recipient_id = v_shop.user_id
                  AND context_id   = NEW.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            ) THEN
                PERFORM create_smart_notification(
                    'sale_event_now_expired'::VARCHAR,
                    v_shop.user_id, v_variables,
                    'sale_event'::VARCHAR, NEW.id,
                    NULL::VARCHAR, NULL::UUID,
                    NULL::INTEGER, NULL::TIMESTAMPTZ, 'trigger'::VARCHAR
                );
            END IF;
        END LOOP;

    END IF;

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_sale_event_status_change] %: %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;


-- =====================================================================================
-- 2.  RE-REGISTER TRIGGER
--     ✅ KEY FIX: AFTER INSERT OR UPDATE OF status
--        Previously was only AFTER UPDATE OF status — missed direct active inserts
-- =====================================================================================

DROP TRIGGER IF EXISTS trigger_sale_event_status_change ON sale_events;

CREATE TRIGGER trigger_sale_event_status_change
    AFTER INSERT OR UPDATE OF status
    ON sale_events
    FOR EACH ROW
    EXECUTE FUNCTION notify_sale_event_status_change();


-- =====================================================================================
-- 3.  BACKFILL — 'Happy Sales' was inserted as active and missed notifications
--     Safe to re-run (dedup check prevents duplicates)
-- =====================================================================================

DO $$
DECLARE
    v_event       RECORD;
    v_all_vendor  RECORD;
    v_variables   JSONB;
    v_count       INT := 0;
BEGIN
    SELECT id, event_name, event_slug, start_date, end_date, banner_image
    INTO v_event
    FROM sale_events
    WHERE id = '6bac5124-c0db-4b4f-8f3d-61871bcb6c2c';  -- Happy Sales

    IF NOT FOUND THEN
        RAISE NOTICE 'Happy Sales event not found — skipping backfill';
        RETURN;
    END IF;

    FOR v_all_vendor IN
        SELECT s.id AS shop_id, s.shop_name, s.user_id, p.full_name AS vendor_name
        FROM shops s
        JOIN profiles p ON p.id = s.user_id
        WHERE p.role = 'V'
          AND s.user_id IS NOT NULL
    LOOP
        v_variables := jsonb_build_object(
            'event_name',           v_event.event_name,
            'event_id',             v_event.id,
            'event_slug',           COALESCE(v_event.event_slug, ''),
            'shop_name',            v_all_vendor.shop_name,
            'shop_id',              v_all_vendor.shop_id,
            'vendor_name',          COALESCE(v_all_vendor.vendor_name, 'Vendor'),
            'start_date',           to_char(v_event.start_date, 'Mon DD, YYYY'),
            'end_date',             to_char(v_event.end_date,   'Mon DD, YYYY'),
            'event_banner_url',     COALESCE(v_event.banner_image, ''),
            'event_banner_display', CASE
                WHEN v_event.banner_image IS NOT NULL AND v_event.banner_image != ''
                THEN 'block' ELSE 'none'
            END
        );

        IF NOT EXISTS (
            SELECT 1 FROM notifications
            WHERE type         = 'sale_event_announcement'
              AND recipient_id = v_all_vendor.user_id
              AND context_id   = v_event.id
        ) THEN
            PERFORM create_smart_notification(
                'sale_event_announcement'::VARCHAR,
                v_all_vendor.user_id,
                v_variables,
                'sale_event'::VARCHAR,
                v_event.id,
                NULL::VARCHAR,
                NULL::UUID,
                NULL::INTEGER,
                NULL::TIMESTAMPTZ,
                'trigger'::VARCHAR
            );
            v_count := v_count + 1;
        END IF;
    END LOOP;

    RAISE NOTICE 'Backfill complete — % notifications sent for Happy Sales', v_count;
END;
$$;


COMMENT ON FUNCTION notify_sale_event_status_change() IS
  'Fires AFTER INSERT OR UPDATE OF status on sale_events.
   INSERT with status=active  → sale_event_announcement to ALL vendors.
   UPDATE draft→active        → sale_event_announcement to ALL vendors
                               + sale_event_now_live to accepted enrolled vendors.
   UPDATE →expired            → sale_event_now_expired to accepted enrolled vendors.';