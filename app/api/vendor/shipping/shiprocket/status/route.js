/**
 * API Route: Get Shiprocket Connection Status
 * GET /api/vendor/shipping/shiprocket/status
 */

import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import ShiprocketService from "@/lib/services/shiprocket-service";

export async function GET(request) {
  try {
    const supabase = await createServerSupabaseClient();

    // Verify authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get shop for this user (using user_id not owner_id)
    const { data: shop, error: shopError } = await supabase
      .from("shops")
      .select("id")
      .eq("user_id", user.id)
      .single();

    console.log("🏪 [Shiprocket Status] Shop lookup:", {
      shopId: shop?.id,
      userId: user.id,
      error: shopError?.message,
    });

    if (shopError || !shop) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    // Get Shiprocket config
    const { data: config, error: configError } = await supabase
      .from("shiprocket_config")
      .select("*")
      .eq("shop_id", shop.id)
      .single();

    if (configError || !config) {
      return NextResponse.json({
        connected: false,
        message: "Shiprocket not connected",
      });
    }

    // Verify token is still valid
    const isValid = await ShiprocketService.verifyToken(config.api_token);

    if (!isValid) {
      // Update config to mark as disconnected
      await supabase
        .from("shiprocket_config")
        .update({ is_connected: false })
        .eq("shop_id", shop.id);

      return NextResponse.json({
        connected: false,
        message: "Shiprocket token expired",
        expired: true,
      });
    }

    return NextResponse.json({
      connected: true,
      config: {
        id: config.id,
        email: config.email,
        is_connected: config.is_connected,
        company_id: config.company_id,
        channel_id: config.channel_id,
        pickup_location_id: config.pickup_location_id,
        auto_ship_enabled: config.auto_ship_enabled,
        last_sync_at: config.last_sync_at,
      },
    });
  } catch (error) {
    console.error("Shiprocket status check error:", error);
    return NextResponse.json(
      { error: "Failed to check Shiprocket status" },
      { status: 500 },
    );
  }
}
