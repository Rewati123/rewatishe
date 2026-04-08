// app/api/tracking/sync/route.js
import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

/**
 * Maps AfterShip tracking status to our delivery_status_enum
 */
const mapTrackingStatusToDeliveryStatus = (aftershipStatus) => {
  const statusMap = {
    Pending: "pending",
    InfoReceived: "ready_to_ship",
    InTransit: "in_transit",
    OutForDelivery: "out_for_delivery",
    AttemptFail: "failed_delivery",
    Delivered: "delivered",
    Exception: "failed_delivery",
    Expired: "lost",
    Failed: "failed_delivery",
    Return: "returned_to_sender",
  };

  const mappedStatus = statusMap[aftershipStatus] || "pending";
  console.log(
    `🗂️ Status mapping: AfterShip '${aftershipStatus}' → Our '${mappedStatus}'`
  );

  return mappedStatus;
};

/**
 * Extract location information from tracking checkpoints
 */
const extractLocationInfo = (checkpoints) => {
  if (!checkpoints || !Array.isArray(checkpoints) || checkpoints.length === 0) {
    return null;
  }

  // Get the most recent checkpoint
  const latestCheckpoint = checkpoints[checkpoints.length - 1];

  return {
    location: latestCheckpoint.location || "",
    message: latestCheckpoint.message || "",
    timestamp: latestCheckpoint.checkpoint_time || new Date().toISOString(),
  };
};

/**
 * Fetch tracking data from AfterShip API
 */
const fetchTrackingData = async (trackingNumber) => {
  console.log(
    `🌐 Making AfterShip API request for tracking: ${trackingNumber}`
  );
  try {
    const response = await fetch(
      `https://api.aftership.com/tracking/2025-04/trackings/${trackingNumber}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "as-api-key": process.env.AFTERSHIP_API_KEY,
        },
      }
    );

    console.log(
      `📡 AfterShip API response status for ${trackingNumber}: ${response.status}`
    );

    if (!response.ok) {
      console.error(`❌ Failed to fetch tracking for ${trackingNumber}:`, {
        status: response.status,
        statusText: response.statusText,
      });

      // Try to get error details
      try {
        const errorData = await response.json();
        console.error(
          `❌ AfterShip error details for ${trackingNumber}:`,
          errorData
        );
      } catch (e) {
        console.error(
          `❌ Could not parse error response for ${trackingNumber}`
        );
      }

      return null;
    }

    const result = await response.json();
    console.log(
      `📡 AfterShip raw response for ${trackingNumber}:`,
      JSON.stringify(result, null, 2)
    );

    if (!result.data) {
      console.error(`❌ No data in AfterShip response for ${trackingNumber}`);
      return null;
    }

    return result.data;
  } catch (error) {
    console.error(`❌ Error fetching tracking for ${trackingNumber}:`, error);
    return null;
  }
};

/**
 * Update order_delivery record with tracking data
 */
const updateDeliveryRecord = async (supabase, deliveryRecord, trackingData) => {
  try {
    const deliveryStatus = mapTrackingStatusToDeliveryStatus(trackingData.tag);
    const locationInfo = extractLocationInfo(trackingData.checkpoints);

    // Prepare update data
    const updateData = {
      delivery_status: deliveryStatus,
      updated_at: new Date().toISOString(),
      delivery_metadata: {
        ...deliveryRecord.delivery_metadata,
        aftership_data: {
          tag: trackingData.tag,
          subtag: trackingData.subtag,
          last_updated: trackingData.updated_at,
          expected_delivery: trackingData.expected_delivery,
          checkpoints_count: trackingData.checkpoints?.length || 0,
          latest_location: locationInfo,
          sync_timestamp: new Date().toISOString(),
        },
      },
    };

    console.log(
      `📝 Update payload for delivery record ${deliveryRecord.id}:`,
      JSON.stringify(updateData, null, 2)
    );
    console.log(
      `🔗 Mapped delivery status for ${deliveryRecord.tracking_number}:`,
      deliveryStatus
    );

    // Add status-specific timestamps
    switch (deliveryStatus) {
      case "ready_to_ship":
        if (!deliveryRecord.shipped_at) {
          updateData.shipped_at = new Date().toISOString();
        }
        break;
      case "delivered":
        if (!deliveryRecord.delivered_at) {
          updateData.delivered_at = new Date().toISOString();
          updateData.actual_delivery_date = new Date()
            .toISOString()
            .split("T")[0];
        }
        break;
    }

    // Update expected delivery date if available
    if (trackingData.expected_delivery) {
      updateData.estimated_delivery_date =
        trackingData.expected_delivery.split("T")[0];
    }

    const { data, error } = await supabase
      .from("order_delivery")
      .update(updateData)
      .eq("id", deliveryRecord.id)
      .select()
      .single();

    if (error) {
      console.error(
        `❌ Failed to update delivery record ${deliveryRecord.id}:`,
        error
      );
      return false;
    }

    console.log(
      `✅ Updated delivery record ${deliveryRecord.id} with status: ${deliveryStatus}`
    );
    return true;
  } catch (error) {
    console.error(
      `❌ Error updating delivery record ${deliveryRecord.id}:`,
      error
    );
    return false;
  }
};

/**
 * Sync all tracking data with AfterShip
 */
export async function POST(request) {
  const startTime = Date.now();
  console.log("🔄 Starting tracking sync process...");

  try {
    // Parse request body for manual updates
    let requestBody = {};
    try {
      requestBody = await request.json();
    } catch (e) {
      // No body or invalid JSON, continue with full sync
    }

    const { tracking_number: manualTrackingNumber, manual = false } =
      requestBody;

    // Verify API key
    if (!process.env.AFTERSHIP_API_KEY) {
      return NextResponse.json(
        {
          success: false,
          error: "AfterShip API key not configured",
          metadata: { timestamp: new Date().toISOString() },
        },
        { status: 500 }
      );
    }

    // Get server-side Supabase client
    const supabase = await createServerSupabaseClient();

    // Build query based on manual vs auto sync
    let query = supabase
      .from("order_delivery")
      .select(
        `
        id,
        tracking_number,
        delivery_status,
        shipped_at,
        delivered_at,
        actual_delivery_date,
        estimated_delivery_date,
        delivery_metadata,
        updated_at
      `
      )
      .not("tracking_number", "is", null)
      .neq("tracking_number", "");

    // If manual update for specific tracking number
    if (manual && manualTrackingNumber) {
      console.log(
        `🎯 Manual sync for tracking number: ${manualTrackingNumber}`
      );
      query = query.eq("tracking_number", manualTrackingNumber);
    } else {
      // Auto sync - exclude completed deliveries
      query = query.not(
        "delivery_status",
        "in",
        `(delivered,cancelled,returned_to_sender)`
      );
    }

    query = query.order("updated_at", { ascending: true });

    // Fetch all delivery records with tracking numbers that need updates
    const { data: deliveryRecords, error: fetchError } = await query;

    console.log(
      `📋 Query executed - fetching delivery records with tracking numbers`
    );
    console.log(`📋 Query filters applied:`, {
      tracking_number_not_null: true,
      tracking_number_not_empty: true,
      excluded_statuses: ["delivered", "cancelled", "returned_to_sender"],
      order_by: "updated_at ASC",
    });

    if (fetchError) {
      console.error("❌ Failed to fetch delivery records:", fetchError);
      console.error("❌ Query details:", {
        table: "order_delivery",
        filters: {
          tracking_number_not_null: true,
          tracking_number_not_empty: true,
          exclude_statuses: ["delivered", "cancelled", "returned_to_sender"],
        },
      });
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch delivery records",
          metadata: {
            timestamp: new Date().toISOString(),
            database_error: fetchError.message,
          },
        },
        { status: 500 }
      );
    }

    if (!deliveryRecords || deliveryRecords.length === 0) {
      console.log("ℹ️ No delivery records found for tracking sync");
      console.log("📊 This could mean:");
      console.log("  - No orders have tracking numbers yet");
      console.log(
        "  - All tracked orders are already in final status (delivered/cancelled/returned)"
      );
      console.log("  - Database connection issues");
      return NextResponse.json({
        success: true,
        data: {
          message: "No delivery records to sync",
          processed: 0,
          updated: 0,
          errors: 0,
        },
        metadata: {
          timestamp: new Date().toISOString(),
          duration_ms: Date.now() - startTime,
        },
      });
    }

    console.log(`📦 Found ${deliveryRecords.length} delivery records to sync`);
    console.log(
      `📋 Delivery records to process:`,
      deliveryRecords.map((record) => ({
        id: record.id,
        tracking_number: record.tracking_number,
        current_status: record.delivery_status,
        last_updated: record.updated_at,
      }))
    );

    let processed = 0;
    let updated = 0;
    let errors = 0;
    const errorDetails = [];

    // Process each delivery record
    for (const deliveryRecord of deliveryRecords) {
      try {
        processed++;
        console.log(
          `🔍 Processing tracking: ${deliveryRecord.tracking_number} (delivery_id: ${deliveryRecord.id}, ${processed}/${deliveryRecords.length})`
        );

        // Fetch tracking data from AfterShip
        console.log(
          `🌐 Fetching tracking data from AfterShip for: ${deliveryRecord.tracking_number}`
        );
        const trackingData = await fetchTrackingData(
          deliveryRecord.tracking_number
        );

        if (!trackingData) {
          console.error(
            `❌ No tracking data received for: ${deliveryRecord.tracking_number}`
          );
          errors++;
          errorDetails.push({
            tracking_number: deliveryRecord.tracking_number,
            delivery_id: deliveryRecord.id,
            error: "Failed to fetch tracking data from AfterShip",
          });
          continue;
        }

        console.log(
          `📦 AfterShip tracking data received for ${deliveryRecord.tracking_number}:`,
          {
            tag: trackingData.tag,
            subtag: trackingData.subtag,
            checkpoints_count: trackingData.checkpoints?.length || 0,
            last_updated: trackingData.updated_at,
            expected_delivery: trackingData.expected_delivery,
          }
        );

        // Check if the tracking data has been updated since our last sync
        const lastSyncTime =
          deliveryRecord.delivery_metadata?.aftership_data?.sync_timestamp;
        const trackingLastUpdated = trackingData.updated_at;

        console.log(
          `🔄 Sync timestamp check for ${deliveryRecord.tracking_number}:`,
          {
            last_sync_time: lastSyncTime,
            tracking_last_updated: trackingLastUpdated,
            needs_update:
              !lastSyncTime ||
              !trackingLastUpdated ||
              new Date(trackingLastUpdated) > new Date(lastSyncTime),
          }
        );

        if (
          lastSyncTime &&
          trackingLastUpdated &&
          new Date(trackingLastUpdated) <= new Date(lastSyncTime)
        ) {
          console.log(
            `⏭️ Skipping ${deliveryRecord.tracking_number} - no new updates since ${lastSyncTime}`
          );
          continue;
        }

        // Update the delivery record
        console.log(
          `💾 Attempting to update delivery record ${deliveryRecord.id} with new tracking data...`
        );
        const updateSuccess = await updateDeliveryRecord(
          supabase,
          deliveryRecord,
          trackingData
        );

        if (updateSuccess) {
          updated++;
          console.log(
            `✅ Successfully updated delivery record ${deliveryRecord.id} for tracking ${deliveryRecord.tracking_number}`
          );
        } else {
          errors++;
          console.error(
            `❌ Failed to update delivery record ${deliveryRecord.id} for tracking ${deliveryRecord.tracking_number}`
          );
          errorDetails.push({
            tracking_number: deliveryRecord.tracking_number,
            delivery_id: deliveryRecord.id,
            error: "Failed to update delivery record",
          });
        }

        // Add small delay to avoid rate limiting
        await new Promise((resolve) => setTimeout(resolve, 100));
      } catch (error) {
        errors++;
        errorDetails.push({
          tracking_number: deliveryRecord.tracking_number,
          delivery_id: deliveryRecord.id,
          error: error.message,
        });
        console.error(
          `❌ Error processing ${deliveryRecord.tracking_number}:`,
          error
        );
      }
    }

    const duration = Date.now() - startTime;
    console.log(
      `✅ Tracking sync completed in ${duration}ms - Processed: ${processed}, Updated: ${updated}, Errors: ${errors}`
    );

    return NextResponse.json({
      success: true,
      data: {
        message: "Tracking sync completed",
        processed,
        updated,
        errors,
        error_details: errorDetails.length > 0 ? errorDetails : undefined,
      },
      metadata: {
        timestamp: new Date().toISOString(),
        duration_ms: duration,
      },
    });
  } catch (error) {
    console.error("❌ Tracking sync failed:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Tracking sync failed",
        details: error.message,
        metadata: {
          timestamp: new Date().toISOString(),
          duration_ms: Date.now() - startTime,
        },
      },
      { status: 500 }
    );
  }
}

/**
 * GET method for checking sync status and manual trigger
 */
export async function GET(request) {
  try {
    const supabase = await createServerSupabaseClient();

    // Get statistics about trackable deliveries
    const { data: stats, error } = await supabase
      .from("order_delivery")
      .select("delivery_status, tracking_number, updated_at")
      .not("tracking_number", "is", null)
      .neq("tracking_number", "");

    if (error) {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch delivery statistics",
          metadata: { timestamp: new Date().toISOString() },
        },
        { status: 500 }
      );
    }

    const statusCounts = stats.reduce((acc, record) => {
      acc[record.delivery_status] = (acc[record.delivery_status] || 0) + 1;
      return acc;
    }, {});

    const activeTracking = stats.filter(
      (record) =>
        !["delivered", "cancelled", "returned_to_sender"].includes(
          record.delivery_status
        )
    ).length;

    return NextResponse.json({
      success: true,
      data: {
        total_trackable: stats.length,
        active_tracking: activeTracking,
        status_breakdown: statusCounts,
        last_updated:
          stats.length > 0
            ? Math.max(...stats.map((s) => new Date(s.updated_at).getTime()))
            : null,
      },
      metadata: { timestamp: new Date().toISOString() },
    });
  } catch (error) {
    console.error("❌ Failed to get tracking sync status:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to get sync status",
        details: error.message,
        metadata: { timestamp: new Date().toISOString() },
      },
      { status: 500 }
    );
  }
}
