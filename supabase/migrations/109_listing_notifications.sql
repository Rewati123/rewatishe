-- =====================================================================================
--  LISTING NOTIFICATION SYSTEM
-- =====================================================================================
--  Notification templates and database triggers for the Listings feature.
--
--  Events covered
--  ─────────────────────────────────────────────────────────────────────────────
--  1.  Vendor publishes a listing (shop IS verified)       → notify Vendor (live)
--  2.  Vendor publishes a listing (shop NOT verified)      → notify Vendor (warning)
--  3.  Listing goes out of stock (physical, stock → 0)     → notify Vendor
--  4.  Listing status → "sold_out"                         → notify Vendor
--  5.  Listing status → "paused"                           → notify Vendor
--  6.  Listing status → "archived"                         → notify Vendor
--
--  Trigger source
--  ─────────────────────────────────────────────────────────────────────────────
--  Table   : public.listings
--  Function: notify_listing_change()
--  Trigger : trigger_listing_change
--            AFTER INSERT OR UPDATE OF listing_status, is_active, stock
--
--  Shop fields passed into every notification
--  ─────────────────────────────────────────────────────────────────────────────
--  shop_name     — shops.shop_name
--  shop_slug     — shops.slug
--  shop_verified — derived from shops.verified ('Verified ✓' | 'Not Verified')
--  currency      — derived from shops.shop_currency via currency_symbol()
--
--  Unverified-shop branch
--  ─────────────────────────────────────────────────────────────────────────────
--  When a vendor publishes/re-activates a listing and shops.verified = false,
--  the trigger fires 'listing_published_shop_unverified' instead of
--  'listing_published'. The email clearly explains the listing is saved but
--  hidden from all customers and drives the vendor to complete verification.
--
--  Action URLs (absolute — required by OneSignal click-tracking redirect)
--  ─────────────────────────────────────────────────────────────────────────────
--  Vendor listing detail  : https://www.sheconomy.in/vendor/listings/{{listing_id}}
--  Vendor listings list   : https://www.sheconomy.in/vendor/listings
--  Vendor verify shop     : https://www.sheconomy.in/vendor/settings/verification
--
--  Depends on:
--    069_create_unified_notification_system.sql  (tables, create_smart_notification)
--    072_create_notification_triggers_system.sql  (create_smart_notification function)
--
--  Author: Bhavesh Sharma
--  Date: 2026-03-27
--  Version: 2.0 — real shop details + unverified-shop branch
-- =====================================================================================


-- =====================================================================================
-- 1.  CONTEXT TYPE
-- =====================================================================================

INSERT INTO notification_contexts (context_type, platform, display_name, description, schema_definition)
VALUES (
  'listing',
  'marketplace',
  'Listing',
  'Product, digital, or service listing on the marketplace',
  '{"properties": {
      "listing_id":     {"type": "string"},
      "listing_title":  {"type": "string"},
      "listing_slug":   {"type": "string"},
      "listing_type":   {"type": "string"},
      "listing_status": {"type": "string"},
      "shop_id":        {"type": "string"},
      "shop_slug":      {"type": "string"},
      "shop_verified":  {"type": "string"}
  }}'
)
ON CONFLICT (context_type) DO UPDATE SET
    display_name      = EXCLUDED.display_name,
    description       = EXCLUDED.description,
    schema_definition = EXCLUDED.schema_definition,
    updated_at        = NOW();


-- =====================================================================================
-- 2.  NOTIFICATION TEMPLATES
-- =====================================================================================

DELETE FROM notification_templates
WHERE template_key IN (
  'listing_published',
  'listing_published_shop_unverified',
  'listing_out_of_stock',
  'listing_sold_out',
  'listing_paused',
  'listing_archived'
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
-- 1.  Vendor: listing published — shop IS verified
-- ─────────────────────────────────────────────────────────────────────────────
(
  'listing_published',
  'marketplace', 'transactional',

  '"{{listing_title}}" is now live! 🎉',
  'Your {{listing_type}} listing "{{listing_title}}" has been published and is now visible to customers on {{shop_name}}.',

  '🎉 Your Listing is Live — {{listing_title}}',
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#10b981,#059669);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#059669;text-transform:uppercase;letter-spacing:1.5px;">Listing Live &bull; Published Successfully</p>
<h2 style="margin:0 0 10px;font-size:28px;font-weight:800;color:#111827;line-height:1.2;">Your listing is live! 🎉</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{vendor_name}}</strong>, your {{listing_type}} listing <strong style="color:#111827;">{{listing_title}}</strong> is now live on <strong style="color:#374151;">{{shop_name}}</strong> and visible to customers across Sheconomy.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border-radius:12px;border:1px solid #bbf7d0;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<p style="margin:0 0 12px;font-size:11px;font-weight:700;color:#065f46;text-transform:uppercase;letter-spacing:0.8px;">Listing Details</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Title</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{listing_title}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Type</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;text-transform:capitalize;">{{listing_type}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Shop</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{shop_name}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Price</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{currency}}{{listing_price}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Shop</td><td style="font-size:14px;padding:5px 0;"><span style="background:#dcfce7;color:#16a34a;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">{{shop_verified}}</span></td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#dcfce7;color:#16a34a;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Live</span></td></tr>
</table>
</td></tr></table>
<p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">Customers can now discover and purchase this listing. Share it to boost your first sales!</p>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#10b981 0%,#059669 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(16,185,129,0.40);letter-spacing:0.3px;">View Listing</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

  '🎉 Your listing "{{listing_title}}" is now live on {{shop_name}}. View it: {{action_url}}',
  'Listing Live! 🎉',
  '"{{listing_title}}" is now live on {{shop_name}}!',

  '["listing_id","listing_title","listing_type","listing_slug","listing_price","shop_name","shop_id","shop_slug","shop_verified","vendor_name","currency"]',
  '["listing_id","listing_title","listing_type","shop_name"]',

  2, '{"in_app","email","push"}',
  'https://www.sheconomy.in/vendor/listings/{{listing_id}}',
  'View Listing'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 2.  Vendor: listing published — shop NOT verified (listing saved but hidden)
-- ─────────────────────────────────────────────────────────────────────────────
(
  'listing_published_shop_unverified',
  'marketplace', 'transactional',

  'Listing saved — but your shop is not verified yet 🔒',
  'Your listing "{{listing_title}}" has been saved to {{shop_name}}, but it is hidden from all customers because your shop is not yet verified. Complete verification to go live.',

  '🔒 Action Needed: Verify Your Shop to Publish "{{listing_title}}"',
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#f59e0b,#d97706);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#d97706;text-transform:uppercase;letter-spacing:1.5px;">Action Needed &bull; Shop Not Verified</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">Listing saved, but customers can''t see it yet 🔒</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{vendor_name}}</strong>, your listing <strong style="color:#111827;">{{listing_title}}</strong> has been saved to <strong style="color:#374151;">{{shop_name}}</strong>. However, <strong style="color:#d97706;">your shop is not verified yet</strong>, so this listing is hidden from all customers on the marketplace.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fefce8;border-radius:12px;border:1px solid #fef08a;margin-bottom:20px;"><tr><td style="padding:18px 22px;">
<p style="margin:0 0 12px;font-size:11px;font-weight:700;color:#92400e;text-transform:uppercase;letter-spacing:0.8px;">Listing Details</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Title</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{listing_title}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Type</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;text-transform:capitalize;">{{listing_type}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Shop</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{shop_name}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Price</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{currency}}{{listing_price}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Shop Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#fef3c7;color:#d97706;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Not Verified</span></td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Listing Visible</td><td style="font-size:14px;padding:5px 0;"><span style="background:#fee2e2;color:#dc2626;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Hidden from customers</span></td></tr>
</table>
</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff7ed;border-radius:12px;border:1px solid #fed7aa;margin-bottom:24px;"><tr><td style="padding:16px 22px;">
<p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#c2410c;">What you need to do</p>
<p style="margin:0 0 6px;font-size:13px;color:#78716c;line-height:1.6;">1. Complete shop verification by submitting the required documents.</p>
<p style="margin:0 0 6px;font-size:13px;color:#78716c;line-height:1.6;">2. Once verified, this listing and all your other listings automatically become visible — no extra steps needed.</p>
<p style="margin:0;font-size:13px;color:#78716c;line-height:1.6;">3. Verification typically takes 1–2 business days after submission.</p>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(245,158,11,0.40);letter-spacing:0.3px;">Verify My Shop</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

  '⚠️ "{{listing_title}}" saved but hidden — {{shop_name}} is not verified. Verify now: {{action_url}}',
  'Listing Saved — Verify Shop 🔒',
  '"{{listing_title}}" saved but hidden — verify {{shop_name}} to go live',

  '["listing_id","listing_title","listing_type","listing_slug","listing_price","shop_name","shop_id","shop_slug","shop_verified","vendor_name","currency"]',
  '["listing_id","listing_title","listing_type","shop_name"]',

  1, '{"in_app","email","push"}',
  'https://www.sheconomy.in/vendor/settings/verification',
  'Verify My Shop'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 3.  Vendor: physical listing stock drops to zero
-- ─────────────────────────────────────────────────────────────────────────────
(
  'listing_out_of_stock',
  'marketplace', 'transactional',

  '"{{listing_title}}" is out of stock ⚠️',
  'Your listing "{{listing_title}}" in {{shop_name}} has run out of stock and has been automatically hidden from the marketplace. Restock to restore visibility.',

  '⚠️ Out of Stock — {{listing_title}}',
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#f59e0b,#d97706);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#d97706;text-transform:uppercase;letter-spacing:1.5px;">Inventory Alert &bull; Action Needed</p>
<h2 style="margin:0 0 16px;font-size:26px;font-weight:800;color:#111827;line-height:1.2;">Out of stock ⚠️</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{vendor_name}}</strong>, your listing <strong style="color:#111827;">{{listing_title}}</strong> in <strong style="color:#374151;">{{shop_name}}</strong> has run out of stock and has been automatically hidden from customer searches. Update your inventory to restore visibility.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fefce8;border-radius:12px;border:1px solid #fef08a;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<p style="margin:0 0 12px;font-size:11px;font-weight:700;color:#92400e;text-transform:uppercase;letter-spacing:0.8px;">Listing Details</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Title</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{listing_title}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Shop</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{shop_name}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Shop Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#dcfce7;color:#16a34a;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">{{shop_verified}}</span></td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Current Stock</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">0 units</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#fef3c7;color:#d97706;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Out of Stock</span></td></tr>
</table>
</td></tr></table>
<p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">Head to your listings dashboard to update the stock quantity and make this listing visible again.</p>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(245,158,11,0.40);letter-spacing:0.3px;">Update Stock</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

  '⚠️ "{{listing_title}}" is out of stock and hidden from customers. Restock: {{action_url}}',
  'Out of Stock ⚠️',
  '"{{listing_title}}" is out of stock — restock to stay visible',

  '["listing_id","listing_title","listing_type","listing_slug","shop_name","shop_id","shop_slug","shop_verified","vendor_name","currency"]',
  '["listing_id","listing_title","shop_name"]',

  1, '{"in_app","email","push"}',
  'https://www.sheconomy.in/vendor/listings/{{listing_id}}',
  'Update Stock'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 4.  Vendor: listing status → sold_out
-- ─────────────────────────────────────────────────────────────────────────────
(
  'listing_sold_out',
  'marketplace', 'transactional',

  '"{{listing_title}}" marked as sold out 🏷️',
  'Your listing "{{listing_title}}" in {{shop_name}} has been marked as sold out and is no longer visible to new customers.',

  '🏷️ Listing Sold Out — {{listing_title}}',
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#8b5cf6,#7c3aed);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:1.5px;">Listing Update &bull; Sold Out</p>
<h2 style="margin:0 0 16px;font-size:26px;font-weight:800;color:#111827;line-height:1.2;">"{{listing_title}}" is sold out 🏷️</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{vendor_name}}</strong>, your listing <strong style="color:#111827;">{{listing_title}}</strong> in <strong style="color:#374151;">{{shop_name}}</strong> has been marked as sold out. New customers will not see it in search results.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf5ff;border-radius:12px;border:1px solid #ede9fe;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Title</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{listing_title}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Type</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;text-transform:capitalize;">{{listing_type}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Shop</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{shop_name}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Shop Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#dcfce7;color:#16a34a;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">{{shop_verified}}</span></td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Price</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{currency}}{{listing_price}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#ede9fe;color:#7c3aed;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Sold Out</span></td></tr>
</table>
</td></tr></table>
<p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">When you have new stock available, re-activate this listing from your dashboard to start selling again.</p>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#7c3aed 0%,#ec4899 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(124,58,237,0.35);letter-spacing:0.3px;">Manage Listing</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

  '"{{listing_title}}" is sold out and no longer visible to customers. Manage it: {{action_url}}',
  'Listing Sold Out 🏷️',
  '"{{listing_title}}" is sold out in {{shop_name}}',

  '["listing_id","listing_title","listing_type","listing_slug","listing_price","shop_name","shop_id","shop_slug","shop_verified","vendor_name","currency"]',
  '["listing_id","listing_title","listing_type","shop_name"]',

  3, '{"in_app","email"}',
  'https://www.sheconomy.in/vendor/listings/{{listing_id}}',
  'Manage Listing'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 5.  Vendor: listing status → paused
-- ─────────────────────────────────────────────────────────────────────────────
(
  'listing_paused',
  'marketplace', 'transactional',

  '"{{listing_title}}" has been paused ⏸️',
  'Your listing "{{listing_title}}" in {{shop_name}} has been paused and is temporarily hidden from customers.',

  '⏸️ Listing Paused — {{listing_title}}',
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#6b7280,#9ca3af);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:1.5px;">Listing Update &bull; Paused</p>
<h2 style="margin:0 0 16px;font-size:26px;font-weight:800;color:#111827;line-height:1.2;">"{{listing_title}}" is paused ⏸️</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{vendor_name}}</strong>, your listing <strong style="color:#111827;">{{listing_title}}</strong> in <strong style="color:#374151;">{{shop_name}}</strong> is now paused and temporarily hidden from the marketplace.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border-radius:12px;border:1px solid #e5e7eb;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Title</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{listing_title}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Shop</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{shop_name}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Shop Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#dcfce7;color:#16a34a;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">{{shop_verified}}</span></td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#f3f4f6;color:#6b7280;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Paused</span></td></tr>
</table>
</td></tr></table>
<p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">You can resume this listing from your dashboard whenever you are ready to sell again.</p>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#7c3aed 0%,#ec4899 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(124,58,237,0.35);letter-spacing:0.3px;">Manage Listing</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

  '"{{listing_title}}" has been paused and is hidden from customers. Manage it: {{action_url}}',
  'Listing Paused ⏸️',
  '"{{listing_title}}" is now paused in {{shop_name}}',

  '["listing_id","listing_title","listing_type","listing_slug","shop_name","shop_id","shop_slug","shop_verified","vendor_name","currency"]',
  '["listing_id","listing_title","shop_name"]',

  4, '{"in_app","email"}',
  'https://www.sheconomy.in/vendor/listings/{{listing_id}}',
  'Manage Listing'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 6.  Vendor: listing status → archived
-- ─────────────────────────────────────────────────────────────────────────────
(
  'listing_archived',
  'marketplace', 'transactional',

  '"{{listing_title}}" has been archived 📦',
  'Your listing "{{listing_title}}" in {{shop_name}} has been archived and is no longer visible on the marketplace.',

  '📦 Listing Archived — {{listing_title}}',
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#94a3b8,#64748b);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:1.5px;">Listing Update &bull; Archived</p>
<h2 style="margin:0 0 16px;font-size:26px;font-weight:800;color:#111827;line-height:1.2;">"{{listing_title}}" archived 📦</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{vendor_name}}</strong>, your listing <strong style="color:#111827;">{{listing_title}}</strong> in <strong style="color:#374151;">{{shop_name}}</strong> has been archived. It is no longer visible to customers and is stored in your archives for reference.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Title</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{listing_title}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Shop</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{shop_name}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Shop Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#dcfce7;color:#16a34a;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">{{shop_verified}}</span></td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Status</td><td style="font-size:14px;padding:5px 0;"><span style="background:#f1f5f9;color:#64748b;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:700;">Archived</span></td></tr>
</table>
</td></tr></table>
<p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">You can view your archived listings at any time from your dashboard. To sell a similar product again, create a new listing.</p>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#7c3aed 0%,#ec4899 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(124,58,237,0.35);letter-spacing:0.3px;">View My Listings</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

  '"{{listing_title}}" has been archived and is no longer visible. View your listings: {{action_url}}',
  'Listing Archived 📦',
  '"{{listing_title}}" archived in {{shop_name}}',

  '["listing_id","listing_title","listing_type","listing_slug","shop_name","shop_id","shop_slug","shop_verified","vendor_name","currency"]',
  '["listing_id","listing_title","shop_name"]',

  4, '{"in_app","email"}',
  'https://www.sheconomy.in/vendor/listings',
  'View My Listings'
);


-- =====================================================================================
-- 3.  HELPER — ISO currency code → display symbol
-- =====================================================================================
--
--  Covers the currencies most relevant to Sheconomy's vendor base.
--  Falls back to the ISO code + space for unmapped currencies so the
--  notification price field always renders something sensible.
--
-- =====================================================================================

CREATE OR REPLACE FUNCTION public.currency_symbol(p_iso_code VARCHAR(3))
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
    RETURN CASE UPPER(COALESCE(p_iso_code, 'INR'))
        WHEN 'INR' THEN '₹'
        WHEN 'USD' THEN '$'
        WHEN 'EUR' THEN '€'
        WHEN 'GBP' THEN '£'
        WHEN 'AED' THEN 'AED '
        WHEN 'SGD' THEN 'S$'
        WHEN 'AUD' THEN 'A$'
        WHEN 'CAD' THEN 'C$'
        WHEN 'JPY' THEN '¥'
        WHEN 'CNY' THEN '¥'
        ELSE UPPER(COALESCE(p_iso_code, 'INR')) || ' '
    END;
END;
$$;

GRANT EXECUTE ON FUNCTION public.currency_symbol(VARCHAR) TO authenticated;

COMMENT ON FUNCTION public.currency_symbol(VARCHAR) IS
  'Converts a 3-letter ISO currency code (from shops.shop_currency) to its
   display symbol for use in notification templates.
   Falls back to the ISO code + space for any unmapped currency.
   IMMUTABLE — safe to call inside trigger functions.';


-- =====================================================================================
-- 4.  TRIGGER FUNCTION — public.listings
-- =====================================================================================
--
--  Reads the following shop fields on EVERY invocation:
--    shops.shop_name     → variable: shop_name
--    shops.slug          → variable: shop_slug
--    shops.verified      → variable: shop_verified (text label)
--    shops.is_active     → used for publish-branch logic check
--    shops.shop_currency → variable: currency (via currency_symbol())
--
--  Publish branch (INSERT active, UPDATE →active, is_active flip):
--    verified shop   → 'listing_published'                 customers can see it
--    unverified shop → 'listing_published_shop_unverified'  saved, hidden, CTA to verify
--
--  Deduplication strategy: Business logic based, follows 073_enhanced_order_notification_system pattern
--    - Trigger fires only on relevant column changes (listing_status, is_active, stock)
--    - Business logic checks ensure notifications only on actual state transitions
--    - No hardcoded time-window checks (reliable and maintainable)
--
-- =====================================================================================

CREATE OR REPLACE FUNCTION notify_listing_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_shop          RECORD;
    v_vendor        RECORD;
    v_variables     JSONB;
    v_template      VARCHAR(100);
    v_listing_type  listing_type_enum;
    v_new_status    listing_status_enum;
    v_old_status    listing_status_enum;
    v_new_stock     INTEGER;
    v_old_stock     INTEGER;
    v_new_active    BOOLEAN;
    v_old_active    BOOLEAN;
    v_currency_sym  TEXT;
    v_shop_verified TEXT;
BEGIN
    -- ── Resolve working values ────────────────────────────────────────────
    v_listing_type := NEW.listing_type;
    v_new_status   := NEW.listing_status;
    v_new_stock    := NEW.stock;
    v_new_active   := NEW.is_active;

    IF TG_OP = 'UPDATE' THEN
        v_old_status := OLD.listing_status;
        v_old_stock  := OLD.stock;
        v_old_active := OLD.is_active;
    ELSE
        -- INSERT: no prior state
        v_old_status := NULL;
        v_old_stock  := NULL;
        v_old_active := false;
    END IF;

    -- ── Fetch shop — all fields required by notification variables ────────
    SELECT
        s.id,
        s.shop_name,
        s.user_id,
        s.verified,
        s.is_active     AS shop_is_active,
        s.shop_currency,
        COALESCE(s.slug, '') AS shop_slug
    INTO v_shop
    FROM public.shops s
    WHERE s.id = NEW.shop_id;

    IF NOT FOUND THEN RETURN NEW; END IF;

    -- ── Fetch vendor profile ──────────────────────────────────────────────
    SELECT p.id, p.full_name
    INTO v_vendor
    FROM public.profiles p
    WHERE p.id = v_shop.user_id;

    IF NOT FOUND THEN RETURN NEW; END IF;

    -- ── Derive display values ─────────────────────────────────────────────
    v_currency_sym := public.currency_symbol(v_shop.shop_currency);

    -- Human-readable verified label rendered inside the email detail table.
    -- The unverified template overrides this with its own hard-coded badge,
    -- but the variable is still passed so both templates share the same
    -- variables object.
    v_shop_verified := CASE
        WHEN v_shop.verified = true THEN 'Verified ✓'
        ELSE 'Not Verified'
    END;

    -- ── Shared variables — passed to every notification ───────────────────
    v_variables := jsonb_build_object(
        'listing_id',    NEW.id,
        'listing_title', NEW.title,
        'listing_type',  NEW.listing_type::TEXT,
        'listing_slug',  COALESCE(NEW.slug, ''),
        'listing_price', COALESCE(NEW.price::TEXT, '0'),
        'shop_name',     v_shop.shop_name,
        'shop_id',       v_shop.id,
        'shop_slug',     v_shop.shop_slug,
        'shop_verified', v_shop_verified,
        'vendor_name',   COALESCE(v_vendor.full_name, 'Vendor'),
        'currency',      v_currency_sym
    );

    -- ══════════════════════════════════════════════════════════════════════
    -- CASE 1: INSERT — listing created directly as active
    -- ══════════════════════════════════════════════════════════════════════
    IF TG_OP = 'INSERT'
        AND v_new_status = 'active'
        AND v_new_active = true
    THEN
        v_template := CASE
            WHEN v_shop.verified = true THEN 'listing_published'
            ELSE 'listing_published_shop_unverified'
        END;

        -- Create notification directly - INSERT trigger fires only once per row
        PERFORM create_smart_notification(
            v_template::VARCHAR,
            v_shop.user_id,
            v_variables,
            'listing'::VARCHAR,
            NEW.id,
            'shop'::VARCHAR,
            NEW.shop_id,
            NULL::INTEGER,
            NULL::TIMESTAMPTZ,
            'trigger'::VARCHAR
        );

        RETURN NEW;
    END IF;

    -- ══════════════════════════════════════════════════════════════════════
    -- CASE 2: UPDATE
    -- ══════════════════════════════════════════════════════════════════════
    IF TG_OP = 'UPDATE' THEN

        -- ── 2a. Physical listing stock dropped to zero ────────────────────
        --       Guard: was stocked (> 0 or NULL treated as stocked) → now 0.
        --       Allow fall-through so a simultaneous status change also fires.
        IF v_listing_type = 'physical'
            AND v_new_stock = 0
            AND (v_old_stock IS NULL OR v_old_stock > 0)
        THEN
            -- Stock change detected - trigger fires only when condition transitions
            PERFORM create_smart_notification(
                'listing_out_of_stock'::VARCHAR,
                v_shop.user_id,
                v_variables,
                'listing'::VARCHAR,
                NEW.id,
                'shop'::VARCHAR,
                NEW.shop_id,
                NULL::INTEGER,
                NULL::TIMESTAMPTZ,
                'trigger'::VARCHAR
            );
        END IF;

        -- ── 2b. listing_status changed ────────────────────────────────────
        IF v_new_status IS DISTINCT FROM v_old_status THEN

            IF v_new_status = 'active' THEN
                -- Only notify if the listing is actually visible to customers.
                -- If is_active = false the listing is still dark; skip until
                -- is_active is also flipped (caught in case 2c below).
                IF v_new_active = true THEN
                    v_template := CASE
                        WHEN v_shop.verified = true THEN 'listing_published'
                        ELSE 'listing_published_shop_unverified'
                    END;

                    -- Status transition detected - trigger fires only when status changes
                    PERFORM create_smart_notification(
                        v_template::VARCHAR,
                        v_shop.user_id,
                        v_variables,
                        'listing'::VARCHAR,
                        NEW.id,
                        'shop'::VARCHAR,
                        NEW.shop_id,
                        NULL::INTEGER,
                        NULL::TIMESTAMPTZ,
                        'trigger'::VARCHAR
                    );
                END IF;

            ELSIF v_new_status IN ('sold_out', 'paused', 'archived') THEN
                v_template := CASE v_new_status
                    WHEN 'sold_out' THEN 'listing_sold_out'
                    WHEN 'paused'   THEN 'listing_paused'
                    WHEN 'archived' THEN 'listing_archived'
                END;

                -- Status transition detected - trigger fires only when status changes
                PERFORM create_smart_notification(
                    v_template::VARCHAR,
                    v_shop.user_id,
                    v_variables,
                    'listing'::VARCHAR,
                    NEW.id,
                    'shop'::VARCHAR,
                    NEW.shop_id,
                    NULL::INTEGER,
                    NULL::TIMESTAMPTZ,
                    'trigger'::VARCHAR
                );

            -- 'draft' → no notification (vendor is still editing)
            END IF;

        END IF; -- status changed

        -- ── 2c. is_active flipped false → true (status already = active) ─
        --       Pattern: admin or owner re-enables a listing by toggling
        --       is_active without touching listing_status.
        IF v_new_active = true
            AND v_old_active = false
            AND v_new_status = 'active'
        THEN
            v_template := CASE
                WHEN v_shop.verified = true THEN 'listing_published'
                ELSE 'listing_published_shop_unverified'
            END;

            -- is_active toggle detected - trigger fires only when flag changes
            PERFORM create_smart_notification(
                v_template::VARCHAR,
                v_shop.user_id,
                v_variables,
                'listing'::VARCHAR,
                NEW.id,
                'shop'::VARCHAR,
                NEW.shop_id,
                NULL::INTEGER,
                NULL::TIMESTAMPTZ,
                'trigger'::VARCHAR
            );
        END IF;

    END IF; -- UPDATE block

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_listing_change] %: %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;


-- =====================================================================================
-- 5.  REGISTER TRIGGER
-- =====================================================================================
--
--  Column-level OF clause: only fires when listing_status, is_active, or stock
--  change. Title edits, description saves, image updates, SEO changes, price
--  edits, metadata changes — all silently excluded. Zero overhead on those paths.
--
-- =====================================================================================

DROP TRIGGER IF EXISTS trigger_listing_change ON public.listings;

CREATE TRIGGER trigger_listing_change
    AFTER INSERT OR UPDATE OF listing_status, is_active, stock
    ON public.listings
    FOR EACH ROW
    EXECUTE FUNCTION notify_listing_change();


-- =====================================================================================
-- 6.  COMMENTS
-- =====================================================================================

COMMENT ON FUNCTION notify_listing_change() IS
  'Fires AFTER INSERT OR UPDATE OF listing_status, is_active, stock ON public.listings.

   Shop fields read on every invocation (from public.shops):
     shop_name     → variable: shop_name
     slug          → variable: shop_slug
     verified      → variable: shop_verified (''Verified ✓'' | ''Not Verified'')
     shop_currency → variable: currency  (ISO code → symbol via currency_symbol())

   Publish branch — fires on INSERT (status=active), UPDATE (→active), or
   is_active flip (false→true while status=active):
     verified shop   → listing_published               (listing is live)
     unverified shop → listing_published_shop_unverified (saved but hidden,
                        CTA drives vendor to /vendor/settings/verification)

   Other status transitions (UPDATE only):
     sold_out → listing_sold_out
     paused   → listing_paused
     archived → listing_archived
     draft    → no notification (vendor is still editing)

   Stock transition (physical listings only):
     stock > 0 → 0 → listing_out_of_stock

   Deduplication: Inherent via trigger conditions - only fires when relevant columns
   (listing_status, is_active, stock) change, and business logic checks ensure
   notifications are sent only on actual state transitions.
   All action URLs absolute (https://www.sheconomy.in/…) for OneSignal.';