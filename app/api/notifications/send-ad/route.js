import { NextResponse } from "next/server";

/**
 * API endpoint to send advertisements to guest users
 * This endpoint uses OneSignal REST API to send targeted notifications
 */
export async function POST(request) {
  try {
    const { target_segment, filters, notification } = await request.json();

    const oneSignalAppId = process.env.ONESIGNAL_APP_ID;
    const oneSignalApiKey = process.env.ONESIGNAL_REST_API_KEY;

    if (!oneSignalAppId || !oneSignalApiKey) {
      throw new Error("OneSignal configuration missing");
    }

    // Prepare OneSignal notification payload
    const oneSignalPayload = {
      app_id: oneSignalAppId,
      filters: filters || [
        { field: "tag", key: "user_type", relation: "=", value: "guest" },
      ],
      headings: notification.headings,
      contents: notification.contents,
      url: notification.url,
      data: notification.data,
    };

    // Add image if provided
    if (notification.big_picture) {
      oneSignalPayload.big_picture = notification.big_picture;
      oneSignalPayload.chrome_web_image = notification.big_picture;
    }

    // Send notification via OneSignal REST API
    const oneSignalResponse = await fetch(
      "https://onesignal.com/api/v1/notifications",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${oneSignalApiKey}`,
        },
        body: JSON.stringify(oneSignalPayload),
      }
    );

    if (!oneSignalResponse.ok) {
      const errorData = await oneSignalResponse.text();
      throw new Error(`OneSignal API error: ${errorData}`);
    }

    const result = await oneSignalResponse.json();

    // Log successful advertisement send
    console.log("📢 Advertisement sent to guest users:", {
      notification_id: result.id,
      recipients: result.recipients,
      target_segment,
    });

    return NextResponse.json({
      success: true,
      notification_id: result.id,
      recipients: result.recipients,
      message: "Advertisement sent successfully to guest users",
    });
  } catch (error) {
    console.error("❌ Error sending advertisement to guest users:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to send advertisement",
      },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint to get advertisement analytics
 */
export async function GET(request) {
  try {
    // This could return analytics about sent advertisements
    // For now, return basic stats
    return NextResponse.json({
      success: true,
      stats: {
        guest_users_targeted: "Available via OneSignal dashboard",
        advertisement_delivery_rate: "Check OneSignal analytics",
        engagement_metrics: "Available in OneSignal reports",
      },
    });
  } catch (error) {
    console.error("❌ Error getting advertisement analytics:", error);
    return NextResponse.json(
      { success: false, error: "Failed to get analytics" },
      { status: 500 }
    );
  }
}
