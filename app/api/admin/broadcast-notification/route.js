/**
 * =====================================================================================
 * ADMIN BROADCAST NOTIFICATION API ENDPOINT
 * =====================================================================================
 * API endpoint for admins to send broadcast notifications to all users
 * Author: Bhavesh Sharma
 * Date: 2025-09-30
 * =====================================================================================
 */

import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin.js";
import { requireServerAuth } from "@/lib/supabase-server";
import {
  createBroadcastNotification,
  createUserNotification,
  canSendBroadcastNotifications,
  NOTIFICATION_TYPES,
} from "@/lib/services/notification-helpers.js";
import { getNotificationService } from "@/lib/services/server/notification/NotificationService.js";

export async function POST(request) {
  try {
    // Try cookie-based session first (server-side). If not available, fall back to Authorization header bearer token.
    let user = null;
    try {
      user = await requireServerAuth();
    } catch (e) {
      // no cookie session, try header token next
    }

    if (!user) {
      const authHeader = request.headers.get("authorization");
      if (!authHeader) {
        return NextResponse.json(
          { error: "Authorization required" },
          { status: 401 }
        );
      }

      // Extract the token from "Bearer <token>"
      const token = authHeader.replace("Bearer ", "");

      // Verify the user using the token
      const {
        data: { user: tokenUser },
        error: authError,
      } = await supabaseAdmin.auth.getUser(token);

      if (authError || !tokenUser) {
        return NextResponse.json(
          { error: "Invalid or expired token" },
          { status: 401 }
        );
      }

      user = tokenUser;
    }

    // Get user profile to check role
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("role, full_name")
      .eq("id", user.id)
      .single();

    if (profileError) {
      return NextResponse.json(
        { error: "Failed to fetch user profile" },
        { status: 500 }
      );
    }

    // Check if user has permission to send broadcast notifications
    if (!canSendBroadcastNotifications(user, profile)) {
      return NextResponse.json(
        {
          error:
            "Insufficient permissions. Only admins can send broadcast notifications.",
        },
        { status: 403 }
      );
    }

    // Parse the request body
    const body = await request.json();
    const {
      title,
      message,
      recipient_id = null,
      type = NOTIFICATION_TYPES.SYSTEM_ANNOUNCEMENT,
      category = "system",
      priority = 2,
      data = {},
      action_url = null,
      image_url = null,
      channels = ["in_app"],
    } = body;

    // Validate required fields
    if (!title || !message) {
      return NextResponse.json(
        { error: "Title and message are required" },
        { status: 400 }
      );
    }

    // Validate priority
    if (priority < 1 || priority > 4) {
      return NextResponse.json(
        { error: "Priority must be between 1 (urgent) and 4 (low)" },
        { status: 400 }
      );
    }

    let notification = null;

    if (recipient_id) {
      // Create a notification for a single user (test recipient)
      notification = await createUserNotification({
        recipient_id,
        title,
        message,
        type,
        category,
        priority,
        data,
        action_url,
        image_url,
        channels,
        created_by: user.id,
      });
    } else {
      // Create the broadcast notification (audience_type: broadcast)
      notification = await createBroadcastNotification({
        title,
        message,
        type,
        category,
        priority,
        data,
        action_url,
        image_url,
        channels,
        created_by: user.id,
      });
    }

    // Optionally send directly via NotificationService (bypass waiting for realtime DB trigger)
    // Use `direct: true` in the request body to force immediate in-app broadcast
    if (body.direct) {
      try {
        const notificationService = getNotificationService();

        const realtimePayload = {
          id: notification.id,
          type: notification.type,
          title: notification.title,
          message: notification.message,
          data: notification.data || {},
          action_url: notification.action_url,
          image_url: notification.image_url,
          priority: notification.priority,
          context_type: notification.context_type,
          context_id: notification.context_id,
          category: notification.category,
          platform: notification.platform,
          created_at: notification.created_at,
          recipient_id: notification.recipient_id || null,
        };

        // If this is a single-recipient notification, call handleInAppNotification
        if (recipient_id && channels.includes("in_app")) {
          await notificationService.handleInAppNotification(realtimePayload);
        } else if (!recipient_id && channels.includes("in_app")) {
          // Broadcast
          await notificationService.handleBroadcastNotification(
            realtimePayload
          );
        }
      } catch (err) {
        console.error("❌ Direct broadcast failed:", err);
        // continue - the created notification will still be processed by the realtime listener
      }
    }

    console.log(
      `📢 Admin ${profile.full_name} (${user.id}) created broadcast notification: ${notification.id}`
    );

    return NextResponse.json({
      success: true,
      notification: {
        id: notification.id,
        title: notification.title,
        message: notification.message,
        type: notification.type,
        created_at: notification.created_at,
      },
      message: "Broadcast notification sent successfully",
    });
  } catch (error) {
    console.error("❌ Error in broadcast notification API:", error);

    return NextResponse.json(
      {
        error: "Internal server error",
        details:
          process.env.NODE_ENV === "development" ? error.message : undefined,
      },
      { status: 500 }
    );
  }
}

// GET endpoint to check if current user can send broadcast notifications
export async function GET(request) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json({ canSendBroadcast: false });
    }

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json({ canSendBroadcast: false });
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError) {
      return NextResponse.json({ canSendBroadcast: false });
    }

    const canSend = canSendBroadcastNotifications(user, profile);

    return NextResponse.json({
      canSendBroadcast: canSend,
      userRole: profile.role,
    });
  } catch (error) {
    console.error("❌ Error checking broadcast permissions:", error);
    return NextResponse.json({ canSendBroadcast: false });
  }
}
