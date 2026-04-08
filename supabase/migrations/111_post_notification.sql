-- =====================================================================================
-- Migration: 097_post_notification
-- Community post notification system
--
-- Events covered:
--   1. post_liked          → someone reacted to your post
--   2. post_commented      → someone commented on your post
--   3. post_reply          → someone replied to your comment
--   4. comment_liked       → someone liked your comment
--   5. post_reposted       → someone reposted your post
--   6. post_mentioned      → someone mentioned you in a post
--   7. comment_mentioned   → someone mentioned you in a comment
--
-- Trigger sources:
--   post_reactions   → AFTER INSERT
--   comments         → AFTER INSERT
--   comment_likes    → AFTER INSERT
--   repost_details   → AFTER INSERT
--   posts            → AFTER INSERT (mentions only)
--
-- Author: Bhavesh Sharma
-- Date: 2026-04-02
-- =====================================================================================


-- =====================================================================================
-- SECTION 1: CONTEXT TYPE
-- =====================================================================================

INSERT INTO notification_contexts (context_type, platform, display_name, description, schema_definition)
VALUES (
    'post', 'community', 'Post',
    'Community post, comment, reaction, or repost notification',
    '{"properties": {
        "post_id":        {"type": "string"},
        "comment_id":     {"type": "string"},
        "reactor_name":   {"type": "string"},
        "post_preview":   {"type": "string"}
    }}'
)
ON CONFLICT (context_type) DO UPDATE SET
    display_name      = EXCLUDED.display_name,
    description       = EXCLUDED.description,
    schema_definition = EXCLUDED.schema_definition,
    updated_at        = NOW();


-- =====================================================================================
-- SECTION 2: TEMPLATES
-- =====================================================================================

DELETE FROM notification_templates WHERE template_key IN (
    'post_liked',
    'post_commented',
    'post_reply',
    'comment_liked',
    'post_reposted',
    'post_mentioned',
    'comment_mentioned'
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
-- 1. post_liked
-- ─────────────────────────────────────────────────────────────────────────────
(
    'post_liked', 'community', 'social',

    '{{reactor_name}} reacted to your post',
    '{{reactor_name}} reacted with {{reaction_type}} to your post: "{{post_preview}}"',

    '👍 {{reactor_name}} reacted to your post on Sheconomy',
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#ec4899,#f43f5e);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#be185d;text-transform:uppercase;letter-spacing:1.5px;">Community &bull; Post Reaction</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">Someone reacted to your post! 👍</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;"><strong style="color:#111827;">{{reactor_name}}</strong> reacted with <strong style="color:#ec4899;">{{reaction_type}}</strong> to your post on Sheconomy Community.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fdf2f8;border-radius:12px;border:1px solid #fbcfe8;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<p style="margin:0 0 12px;font-size:11px;font-weight:700;color:#9d174d;text-transform:uppercase;letter-spacing:0.8px;">Post Preview</p>
<p style="margin:0;font-size:14px;color:#374151;line-height:1.7;font-style:italic;">"{{post_preview}}"</p>
</td></tr></table>
<p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">Visit your post to see all reactions and engage with your community.</p>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#ec4899 0%,#f43f5e 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(236,72,153,0.40);letter-spacing:0.3px;">View Post</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

    '👍 {{reactor_name}} reacted to your post on Sheconomy. View it: {{action_url}}',
    'New reaction on your post',
    '{{reactor_name}} reacted {{reaction_type}} to your post',

    '["reactor_name","reaction_type","post_preview","post_id","reactor_id"]',
    '["reactor_name","reaction_type","post_id"]',
    4, '{"in_app","push"}',
    'https://sheconomy.in/community/post/{{post_id}}',
    'View Post'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. post_commented
-- ─────────────────────────────────────────────────────────────────────────────
(
    'post_commented', 'community', 'social',

    '{{commenter_name}} commented on your post',
    '{{commenter_name}} commented: "{{comment_preview}}"',

    '💬 {{commenter_name}} commented on your post',
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#7c3aed,#a855f7);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:1.5px;">Community &bull; New Comment</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">Someone commented on your post 💬</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;"><strong style="color:#111827;">{{commenter_name}}</strong> left a comment on your post.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf5ff;border-radius:12px;border:1px solid #ede9fe;margin-bottom:16px;"><tr><td style="padding:18px 22px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#6d28d9;text-transform:uppercase;letter-spacing:0.8px;">Their Comment</p>
<p style="margin:0;font-size:14px;color:#374151;line-height:1.7;font-style:italic;">"{{comment_preview}}"</p>
</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border-radius:12px;border:1px solid #e5e7eb;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.8px;">Your Post</p>
<p style="margin:0;font-size:14px;color:#374151;line-height:1.7;font-style:italic;">"{{post_preview}}"</p>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#7c3aed 0%,#ec4899 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(124,58,237,0.35);letter-spacing:0.3px;">View Comment</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

    '💬 {{commenter_name}} commented on your post: "{{comment_preview}}". View: {{action_url}}',
    'New comment on your post',
    '{{commenter_name}}: "{{comment_preview}}"',

    '["commenter_name","commenter_id","comment_preview","post_preview","post_id","comment_id"]',
    '["commenter_name","post_id","comment_id"]',
    3, '{"in_app","email","push"}',
    'https://sheconomy.in/community/post/{{post_id}}?comment={{comment_id}}',
    'View Comment'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. post_reply
-- ─────────────────────────────────────────────────────────────────────────────
(
    'post_reply', 'community', 'social',

    '{{replier_name}} replied to your comment',
    '{{replier_name}} replied: "{{reply_preview}}"',

    '↩️ {{replier_name}} replied to your comment on Sheconomy',
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#8b5cf6,#7c3aed);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:1.5px;">Community &bull; Reply to Comment</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">Someone replied to your comment ↩️</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;"><strong style="color:#111827;">{{replier_name}}</strong> replied to your comment on Sheconomy.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf5ff;border-radius:12px;border:1px solid #ede9fe;margin-bottom:16px;"><tr><td style="padding:18px 22px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#6d28d9;text-transform:uppercase;letter-spacing:0.8px;">Their Reply</p>
<p style="margin:0;font-size:14px;color:#374151;line-height:1.7;font-style:italic;">"{{reply_preview}}"</p>
</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border-radius:12px;border:1px solid #e5e7eb;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.8px;">Your Comment</p>
<p style="margin:0;font-size:14px;color:#374151;line-height:1.7;font-style:italic;">"{{original_comment_preview}}"</p>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#7c3aed 0%,#ec4899 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(124,58,237,0.35);letter-spacing:0.3px;">View Reply</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

    '↩️ {{replier_name}} replied to your comment: "{{reply_preview}}". View: {{action_url}}',
    'New reply to your comment',
    '{{replier_name}} replied: "{{reply_preview}}"',

    '["replier_name","replier_id","reply_preview","original_comment_preview","post_id","comment_id","parent_comment_id"]',
    '["replier_name","post_id","comment_id"]',
    3, '{"in_app","push"}',
    'https://sheconomy.in/community/post/{{post_id}}?comment={{comment_id}}',
    'View Reply'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. comment_liked
-- ─────────────────────────────────────────────────────────────────────────────
(
    'comment_liked', 'community', 'social',

    '{{liker_name}} liked your comment',
    '{{liker_name}} liked your comment: "{{comment_preview}}"',

    '❤️ {{liker_name}} liked your comment on Sheconomy',
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#ec4899,#f43f5e);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#be185d;text-transform:uppercase;letter-spacing:1.5px;">Community &bull; Comment Liked</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">Someone liked your comment ❤️</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;"><strong style="color:#111827;">{{liker_name}}</strong> liked your comment on Sheconomy Community.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fdf2f8;border-radius:12px;border:1px solid #fbcfe8;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#9d174d;text-transform:uppercase;letter-spacing:0.8px;">Your Comment</p>
<p style="margin:0;font-size:14px;color:#374151;line-height:1.7;font-style:italic;">"{{comment_preview}}"</p>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#ec4899 0%,#f43f5e 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(236,72,153,0.40);letter-spacing:0.3px;">View Comment</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

    '❤️ {{liker_name}} liked your comment on Sheconomy. View: {{action_url}}',
    'Someone liked your comment',
    '{{liker_name}} liked your comment',

    '["liker_name","liker_id","comment_preview","post_id","comment_id"]',
    '["liker_name","comment_id","post_id"]',
    4, '{"in_app","push"}',
    'https://sheconomy.in/community/post/{{post_id}}?comment={{comment_id}}',
    'View Comment'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. post_reposted
-- ─────────────────────────────────────────────────────────────────────────────
(
    'post_reposted', 'community', 'social',

    '{{reposter_name}} reposted your post',
    '{{reposter_name}} reposted your post{{repost_comment_text}}',

    '🔁 {{reposter_name}} reposted your post on Sheconomy',
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#10b981,#059669);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#059669;text-transform:uppercase;letter-spacing:1.5px;">Community &bull; Post Reposted</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">Your post was reposted! 🔁</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;"><strong style="color:#111827;">{{reposter_name}}</strong> reposted your post on Sheconomy Community — your content is reaching a wider audience!</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border-radius:12px;border:1px solid #bbf7d0;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<p style="margin:0 0 12px;font-size:11px;font-weight:700;color:#065f46;text-transform:uppercase;letter-spacing:0.8px;">Your Post</p>
<p style="margin:0 0 10px;font-size:14px;color:#374151;line-height:1.7;font-style:italic;">"{{post_preview}}"</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Reposted by</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{reposter_name}}</td></tr>
<tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Their note</td><td style="font-size:14px;color:#111827;padding:5px 0;">{{repost_comment_text}}</td></tr>
</table>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#10b981 0%,#059669 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(16,185,129,0.40);letter-spacing:0.3px;">View Repost</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

    '🔁 {{reposter_name}} reposted your post on Sheconomy. View: {{action_url}}',
    'Your post was reposted!',
    '{{reposter_name}} reposted your post',

    '["reposter_name","reposter_id","post_preview","post_id","repost_id","repost_comment_text"]',
    '["reposter_name","post_id"]',
    3, '{"in_app","email","push"}',
    'https://sheconomy.in/community/post/{{repost_id}}',
    'View Repost'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. post_mentioned
-- ─────────────────────────────────────────────────────────────────────────────
(
    'post_mentioned', 'community', 'social',

    '{{mentioner_name}} mentioned you in a post',
    '{{mentioner_name}} mentioned you in their post: "{{post_preview}}"',

    '📣 {{mentioner_name}} mentioned you in a post on Sheconomy',
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#f59e0b,#d97706);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#d97706;text-transform:uppercase;letter-spacing:1.5px;">Community &bull; You Were Mentioned</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">You were mentioned in a post 📣</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;"><strong style="color:#111827;">{{mentioner_name}}</strong> mentioned you in their post on Sheconomy Community.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fefce8;border-radius:12px;border:1px solid #fef08a;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#92400e;text-transform:uppercase;letter-spacing:0.8px;">Their Post</p>
<p style="margin:0;font-size:14px;color:#374151;line-height:1.7;font-style:italic;">"{{post_preview}}"</p>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(245,158,11,0.40);letter-spacing:0.3px;">View Post</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

    '📣 {{mentioner_name}} mentioned you in a post. View: {{action_url}}',
    'You were mentioned in a post',
    '{{mentioner_name}} mentioned you in a post',

    '["mentioner_name","mentioner_id","post_preview","post_id"]',
    '["mentioner_name","post_id"]',
    3, '{"in_app","email","push"}',
    'https://sheconomy.in/community/post/{{post_id}}',
    'View Post'
),

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. comment_mentioned
-- ─────────────────────────────────────────────────────────────────────────────
(
    'comment_mentioned', 'community', 'social',

    '{{mentioner_name}} mentioned you in a comment',
    '{{mentioner_name}} mentioned you in a comment: "{{comment_preview}}"',

    '📣 {{mentioner_name}} mentioned you in a comment on Sheconomy',
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="background:linear-gradient(90deg,#f59e0b,#d97706);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#d97706;text-transform:uppercase;letter-spacing:1.5px;">Community &bull; You Were Mentioned</p>
<h2 style="margin:0 0 10px;font-size:26px;font-weight:800;color:#111827;line-height:1.3;">You were mentioned in a comment 📣</h2>
<p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;"><strong style="color:#111827;">{{mentioner_name}}</strong> mentioned you in a comment on Sheconomy Community.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fefce8;border-radius:12px;border:1px solid #fef08a;margin-bottom:24px;"><tr><td style="padding:18px 22px;">
<p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#92400e;text-transform:uppercase;letter-spacing:0.8px;">The Comment</p>
<p style="margin:0;font-size:14px;color:#374151;line-height:1.7;font-style:italic;">"{{comment_preview}}"</p>
</td></tr></table>
</td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(245,158,11,0.40);letter-spacing:0.3px;">View Comment</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

    '📣 {{mentioner_name}} mentioned you in a comment. View: {{action_url}}',
    'You were mentioned in a comment',
    '{{mentioner_name}} mentioned you in a comment',

    '["mentioner_name","mentioner_id","comment_preview","post_id","comment_id"]',
    '["mentioner_name","post_id","comment_id"]',
    3, '{"in_app","email","push"}',
    'https://sheconomy.in/community/post/{{post_id}}?comment={{comment_id}}',
    'View Comment'
);


-- =====================================================================================
-- SECTION 3: HELPER — strip HTML tags from post/comment content for previews
-- =====================================================================================

CREATE OR REPLACE FUNCTION strip_html_tags(p_html TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
    -- Remove HTML tags, decode common entities, trim whitespace
    RETURN TRIM(
        REGEXP_REPLACE(
            REPLACE(
                REPLACE(
                    REPLACE(
                        REPLACE(
                            REPLACE(p_html, '&amp;', '&'),
                        '&lt;', '<'),
                    '&gt;', '>'),
                '&#039;', ''''),
            '&quot;', '"'),
        '<[^>]+>', '', 'g')
    );
END;
$$;

COMMENT ON FUNCTION strip_html_tags(TEXT) IS
    'Strips HTML tags and decodes common entities from post/comment content.
     Used to generate clean preview text for notification templates.
     IMMUTABLE — safe to call inside trigger functions.';


-- =====================================================================================
-- SECTION 4: TRIGGER FUNCTION — post_reactions
-- Fires: AFTER INSERT ON post_reactions
-- Notifies: post author when someone reacts to their post
-- Guard: reactor != post author
-- =====================================================================================

DROP TRIGGER IF EXISTS trigger_post_reaction_notification ON post_reactions;
DROP FUNCTION IF EXISTS notify_post_reaction() CASCADE;

CREATE OR REPLACE FUNCTION notify_post_reaction()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_post          RECORD;
    v_reactor_name  TEXT;
    v_post_preview  TEXT;
    v_variables     JSONB;
BEGIN
    -- Fetch post author + content
    SELECT p.user_id, p.content
    INTO v_post
    FROM posts p
    WHERE p.id = NEW.post_id;

    IF NOT FOUND THEN RETURN NEW; END IF;

    -- Guard: don't notify if reacting to own post
    IF v_post.user_id = NEW.user_id THEN RETURN NEW; END IF;

    -- Fetch reactor name
    SELECT full_name INTO v_reactor_name
    FROM profiles WHERE id = NEW.user_id;

    -- Clean post preview (strip HTML, cap at 100 chars)
    v_post_preview := LEFT(strip_html_tags(v_post.content), 100);
    IF LENGTH(strip_html_tags(v_post.content)) > 100 THEN
        v_post_preview := v_post_preview || '...';
    END IF;

    v_variables := jsonb_build_object(
        'reactor_name',   COALESCE(v_reactor_name, 'Someone'),
        'reactor_id',     NEW.user_id,
        'reaction_type',  COALESCE(NEW.reaction_type, 'like'),
        'post_preview',   v_post_preview,
        'post_id',        NEW.post_id
    );

    PERFORM create_smart_notification(
        'post_liked'::VARCHAR,
        v_post.user_id,
        v_variables,
        'post'::VARCHAR,
        NEW.post_id,
        NULL::VARCHAR,
        NULL::UUID,
        4,
        NULL::TIMESTAMPTZ,
        'trigger'::VARCHAR
    );

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_post_reaction] %: %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_post_reaction_notification
    AFTER INSERT ON post_reactions
    FOR EACH ROW
    EXECUTE FUNCTION notify_post_reaction();


-- =====================================================================================
-- SECTION 5: TRIGGER FUNCTION — comments
-- Fires: AFTER INSERT ON comments
-- Handles 3 events:
--   a) post_commented  → notify post author (parent_comment_id IS NULL)
--   b) post_reply      → notify parent comment author (parent_comment_id IS NOT NULL)
--   c) comment_mentioned / post_mentioned → notify anyone in mentions array
-- =====================================================================================

DROP TRIGGER IF EXISTS trigger_comment_notification ON comments;
DROP FUNCTION IF EXISTS notify_comment() CASCADE;

CREATE OR REPLACE FUNCTION notify_comment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_post              RECORD;
    v_parent_comment    RECORD;
    v_commenter_name    TEXT;
    v_comment_preview   TEXT;
    v_post_preview      TEXT;
    v_variables         JSONB;
    v_mentioned_user_id UUID;
    v_mention_name      TEXT;
BEGIN
    -- Fetch post
    SELECT p.user_id, p.content, p.mentions
    INTO v_post
    FROM posts p
    WHERE p.id = NEW.post_id;

    IF NOT FOUND THEN RETURN NEW; END IF;

    -- Fetch commenter name
    SELECT full_name INTO v_commenter_name
    FROM profiles WHERE id = NEW.user_id;

    -- Clean previews
    v_comment_preview := LEFT(strip_html_tags(NEW.content), 100);
    IF LENGTH(strip_html_tags(NEW.content)) > 100 THEN
        v_comment_preview := v_comment_preview || '...';
    END IF;

    v_post_preview := LEFT(strip_html_tags(v_post.content), 100);
    IF LENGTH(strip_html_tags(v_post.content)) > 100 THEN
        v_post_preview := v_post_preview || '...';
    END IF;

    -- ── a) Top-level comment → notify post author ─────────────────────────
    IF NEW.parent_comment_id IS NULL THEN

        -- Guard: commenter != post author
        IF v_post.user_id != NEW.user_id THEN

            v_variables := jsonb_build_object(
                'commenter_name',    COALESCE(v_commenter_name, 'Someone'),
                'commenter_id',      NEW.user_id,
                'comment_preview',   v_comment_preview,
                'post_preview',      v_post_preview,
                'post_id',           NEW.post_id,
                'comment_id',        NEW.id
            );

            PERFORM create_smart_notification(
                'post_commented'::VARCHAR,
                v_post.user_id,
                v_variables,
                'post'::VARCHAR,
                NEW.post_id,
                NULL::VARCHAR,
                NULL::UUID,
                3,
                NULL::TIMESTAMPTZ,
                'trigger'::VARCHAR
            );

        END IF;

    -- ── b) Reply → notify parent comment author ───────────────────────────
    ELSE

        SELECT c.user_id, c.content
        INTO v_parent_comment
        FROM comments c
        WHERE c.id = NEW.parent_comment_id;

        -- Guard: replier != parent comment author
        IF FOUND AND v_parent_comment.user_id != NEW.user_id THEN

            v_variables := jsonb_build_object(
                'replier_name',              COALESCE(v_commenter_name, 'Someone'),
                'replier_id',                NEW.user_id,
                'reply_preview',             v_comment_preview,
                'original_comment_preview',  LEFT(strip_html_tags(v_parent_comment.content), 100),
                'post_id',                   NEW.post_id,
                'comment_id',                NEW.id,
                'parent_comment_id',         NEW.parent_comment_id
            );

            PERFORM create_smart_notification(
                'post_reply'::VARCHAR,
                v_parent_comment.user_id,
                v_variables,
                'post'::VARCHAR,
                NEW.post_id,
                NULL::VARCHAR,
                NULL::UUID,
                3,
                NULL::TIMESTAMPTZ,
                'trigger'::VARCHAR
            );

        END IF;

    END IF;

    -- ── c) Mentions in comment → notify each mentioned user ───────────────
    -- mentions column is UUID[] — loop through and notify each one
    IF NEW.mentions IS NOT NULL AND array_length(NEW.mentions, 1) > 0 THEN

        FOREACH v_mentioned_user_id IN ARRAY NEW.mentions
        LOOP
            -- Guard: don't notify yourself
            IF v_mentioned_user_id = NEW.user_id THEN CONTINUE; END IF;

            SELECT full_name INTO v_mention_name
            FROM profiles WHERE id = v_mentioned_user_id;

            v_variables := jsonb_build_object(
                'mentioner_name',  COALESCE(v_commenter_name, 'Someone'),
                'mentioner_id',    NEW.user_id,
                'comment_preview', v_comment_preview,
                'post_id',         NEW.post_id,
                'comment_id',      NEW.id
            );

            PERFORM create_smart_notification(
                'comment_mentioned'::VARCHAR,
                v_mentioned_user_id,
                v_variables,
                'post'::VARCHAR,
                NEW.post_id,
                NULL::VARCHAR,
                NULL::UUID,
                3,
                NULL::TIMESTAMPTZ,
                'trigger'::VARCHAR
            );

        END LOOP;

    END IF;

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_comment] %: %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_comment_notification
    AFTER INSERT ON comments
    FOR EACH ROW
    EXECUTE FUNCTION notify_comment();


-- =====================================================================================
-- SECTION 6: TRIGGER FUNCTION — comment_likes
-- Fires: AFTER INSERT ON comment_likes
-- Notifies: comment author when someone likes their comment
-- Guard: liker != comment author
-- =====================================================================================

DROP TRIGGER IF EXISTS trigger_comment_like_notification ON comment_likes;
DROP FUNCTION IF EXISTS notify_comment_like() CASCADE;

CREATE OR REPLACE FUNCTION notify_comment_like()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_comment       RECORD;
    v_liker_name    TEXT;
    v_comment_prev  TEXT;
    v_variables     JSONB;
BEGIN
    -- Fetch comment author + content + post_id
    SELECT c.user_id, c.content, c.post_id
    INTO v_comment
    FROM comments c
    WHERE c.id = NEW.comment_id;

    IF NOT FOUND THEN RETURN NEW; END IF;

    -- Guard: don't notify if liking own comment
    IF v_comment.user_id = NEW.user_id THEN RETURN NEW; END IF;

    SELECT full_name INTO v_liker_name
    FROM profiles WHERE id = NEW.user_id;

    v_comment_prev := LEFT(strip_html_tags(v_comment.content), 100);
    IF LENGTH(strip_html_tags(v_comment.content)) > 100 THEN
        v_comment_prev := v_comment_prev || '...';
    END IF;

    v_variables := jsonb_build_object(
        'liker_name',      COALESCE(v_liker_name, 'Someone'),
        'liker_id',        NEW.user_id,
        'comment_preview', v_comment_prev,
        'post_id',         v_comment.post_id,
        'comment_id',      NEW.comment_id
    );

    PERFORM create_smart_notification(
        'comment_liked'::VARCHAR,
        v_comment.user_id,
        v_variables,
        'post'::VARCHAR,
        v_comment.post_id,
        NULL::VARCHAR,
        NULL::UUID,
        4,
        NULL::TIMESTAMPTZ,
        'trigger'::VARCHAR
    );

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_comment_like] %: %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_comment_like_notification
    AFTER INSERT ON comment_likes
    FOR EACH ROW
    EXECUTE FUNCTION notify_comment_like();


-- =====================================================================================
-- SECTION 7: TRIGGER FUNCTION — repost_details
-- Fires: AFTER INSERT ON repost_details
-- Notifies: original post author when someone reposts their post
-- Guard: reposter != original post author
-- =====================================================================================

DROP TRIGGER IF EXISTS trigger_repost_notification ON repost_details;
DROP FUNCTION IF EXISTS notify_repost() CASCADE;

CREATE OR REPLACE FUNCTION notify_repost()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_original_post     RECORD;
    v_reposter_name     TEXT;
    v_post_preview      TEXT;
    v_repost_comment    TEXT;
    v_variables         JSONB;
BEGIN
    -- Fetch original post author + content
    SELECT p.user_id, p.content
    INTO v_original_post
    FROM posts p
    WHERE p.id = NEW.original_post_id;

    IF NOT FOUND THEN RETURN NEW; END IF;

    -- Guard: don't notify if reposting own post
    IF v_original_post.user_id = NEW.user_id THEN RETURN NEW; END IF;

    SELECT full_name INTO v_reposter_name
    FROM profiles WHERE id = NEW.user_id;

    v_post_preview := LEFT(strip_html_tags(v_original_post.content), 100);
    IF LENGTH(strip_html_tags(v_original_post.content)) > 100 THEN
        v_post_preview := v_post_preview || '...';
    END IF;

    -- repost_comment can be empty string — show meaningful fallback
    v_repost_comment := CASE
        WHEN TRIM(COALESCE(NEW.repost_comment, '')) = '' THEN 'No comment added'
        ELSE NEW.repost_comment
    END;

    v_variables := jsonb_build_object(
        'reposter_name',       COALESCE(v_reposter_name, 'Someone'),
        'reposter_id',         NEW.user_id,
        'post_preview',        v_post_preview,
        'post_id',             NEW.original_post_id,
        'repost_id',           NEW.id,
        'repost_comment_text', v_repost_comment
    );

    PERFORM create_smart_notification(
        'post_reposted'::VARCHAR,
        v_original_post.user_id,
        v_variables,
        'post'::VARCHAR,
        NEW.original_post_id,
        NULL::VARCHAR,
        NULL::UUID,
        3,
        NULL::TIMESTAMPTZ,
        'trigger'::VARCHAR
    );

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_repost] %: %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_repost_notification
    AFTER INSERT ON repost_details
    FOR EACH ROW
    EXECUTE FUNCTION notify_repost();


-- =====================================================================================
-- SECTION 8: TRIGGER FUNCTION — posts (mentions only)
-- Fires: AFTER INSERT ON posts
-- Notifies: each user mentioned in the post's mentions[] array
-- Guard: mentioned user != post author
-- =====================================================================================

DROP TRIGGER IF EXISTS trigger_post_mention_notification ON posts;
DROP FUNCTION IF EXISTS notify_post_mention() CASCADE;

CREATE OR REPLACE FUNCTION notify_post_mention()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_mentioned_user_id UUID;
    v_mentioner_name    TEXT;
    v_post_preview      TEXT;
    v_variables         JSONB;
BEGIN
    -- Only proceed if there are mentions
    IF NEW.mentions IS NULL OR array_length(NEW.mentions, 1) IS NULL THEN
        RETURN NEW;
    END IF;

    SELECT full_name INTO v_mentioner_name
    FROM profiles WHERE id = NEW.user_id;

    v_post_preview := LEFT(strip_html_tags(NEW.content), 100);
    IF LENGTH(strip_html_tags(NEW.content)) > 100 THEN
        v_post_preview := v_post_preview || '...';
    END IF;

    FOREACH v_mentioned_user_id IN ARRAY NEW.mentions
    LOOP
        -- Guard: don't notify yourself
        IF v_mentioned_user_id = NEW.user_id THEN CONTINUE; END IF;

        v_variables := jsonb_build_object(
            'mentioner_name', COALESCE(v_mentioner_name, 'Someone'),
            'mentioner_id',   NEW.user_id,
            'post_preview',   v_post_preview,
            'post_id',        NEW.id
        );

        PERFORM create_smart_notification(
            'post_mentioned'::VARCHAR,
            v_mentioned_user_id,
            v_variables,
            'post'::VARCHAR,
            NEW.id,
            NULL::VARCHAR,
            NULL::UUID,
            3,
            NULL::TIMESTAMPTZ,
            'trigger'::VARCHAR
        );

    END LOOP;

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_post_mention] %: %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_post_mention_notification
    AFTER INSERT ON posts
    FOR EACH ROW
    EXECUTE FUNCTION notify_post_mention();


-- =====================================================================================
-- VERIFY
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
WHERE template_key IN (
    'post_liked','post_commented','post_reply',
    'comment_liked','post_reposted',
    'post_mentioned','comment_mentioned'
)
ORDER BY template_key;