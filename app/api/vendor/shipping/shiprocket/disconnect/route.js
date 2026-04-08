/**
 * API Route: Disconnect Shiprocket Account
 * DELETE /api/vendor/shipping/shiprocket/disconnect
 */

import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export async function POST(request) {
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

    console.log("🏪 [Shiprocket Disconnect] Shop lookup:", {
      shopId: shop?.id,
      userId: user.id,
      error: shopError?.message,
    });

    if (shopError || !shop) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    // Update Shiprocket config
    const { error: updateError } = await supabase
      .from("shiprocket_config")
      .update({
        is_connected: false,
        api_token: null,
        token_expiry: null,
      })
      .eq("shop_id", shop.id);

    if (updateError) {
      console.error("Error disconnecting Shiprocket:", updateError);
      return NextResponse.json(
        { error: "Failed to disconnect" },
        { status: 500 },
      );
    }

    // Deactivate shipping provider
    await supabase
      .from("shipping_providers")
      .update({ is_active: false })
      .eq("shop_id", shop.id)
      .eq("provider_type", "shiprocket");
    // Create notification for disconnection
    try {
      await supabase.rpc("create_notification_from_template", {
        p_template_key: "shiprocket_disconnected",
        p_recipient_id: user.id,
        p_variables: {},
        p_context_type: "shipping",
        p_context_id: shop.id,
      });
    } catch (notifError) {
      console.error("Notification error:", notifError);
      // Continue anyway
    }
    return NextResponse.json({
      success: true,
      message: "Shiprocket disconnected successfully",
    });
  } catch (error) {
    console.error("Shiprocket disconnect error:", error);
    return NextResponse.json(
      { error: "Failed to disconnect Shiprocket" },
      { status: 500 },
    );
  }
}
