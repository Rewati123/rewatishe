/**
 * =====================================================================================
 * NOTIFICATION SERVICE API ROUTE
 * =====================================================================================
 * Provides endpoints to initialize, monitor, and control the notification service
 * =====================================================================================
 */

import { NextResponse } from "next/server";
import {
  getNotificationService,
  initializeNotificationService,
} from "../../../lib/services/server/notification/NotificationService.js";
import { supabaseAdmin } from "../../../lib/supabase-admin.js";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");

    const service = getNotificationService();

    switch (action) {
      case "health":
        return NextResponse.json({
          success: true,
          status: service.getHealthStatus(),
          timestamp: new Date().toISOString(),
        });

      case "initialize":
        await initializeNotificationService();
        return NextResponse.json({
          success: true,
          message: "Notification service initialized",
          status: service.getHealthStatus(),
        });

      case "retry-queue":
        await service.processRetryQueue();
        return NextResponse.json({
          success: true,
          message: "Retry queue processed",
          retryQueueSize: service.retryQueue.size,
        });

      default:
        return NextResponse.json({
          success: true,
          service: "Notification Service API",
          endpoints: {
            "GET ?action=health": "Get service health status",
            "GET ?action=initialize": "Initialize/restart the service",
            "GET ?action=retry-queue": "Process retry queue manually",
          },
          currentStatus: service.getHealthStatus(),
        });
    }
  } catch (error) {
    console.error("Notification Service API Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { action } = body;

    const service = getNotificationService();

    switch (action) {
      case "manual-delivery":
        // Manually trigger delivery for a specific notification
        const { notificationId } = body;
        if (!notificationId) {
          return NextResponse.json(
            { success: false, error: "notificationId is required" },
            { status: 400 }
          );
        }

        // Fetch notification from database
        const { data: notification, error: dbError } = await supabaseAdmin
          .from("notifications")
          .select("*")
          .eq("id", notificationId)
          .single();

        if (dbError || !notification) {
          return NextResponse.json(
            { success: false, error: "Notification not found" },
            { status: 404 }
          );
        }

        // Trigger delivery
        await service.callEdgeFunction(notification);

        return NextResponse.json({
          success: true,
          message: "Manual delivery triggered",
          notificationId: notificationId,
        });

      default:
        return NextResponse.json(
          { success: false, error: "Invalid action" },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error("Notification Service API POST Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
