/**
 * API Route: Connect Shiprocket Account
 * POST /api/vendor/shipping/shiprocket/connect
 */

import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import ShiprocketService from "@/lib/services/shiprocket-service";

export async function POST(request) {
  try {
    const supabase = await createServerSupabaseClient();

    // Verify authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    console.log("🔐 [Shiprocket Connect] Auth check:", {
      hasUser: !!user,
      userId: user?.id,
      authError: authError?.message,
    });

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get credentials from request
    const body = await request.json();
    const { email, password } = body;

    console.log("📦 [Shiprocket Connect] Request payload:", {
      email,
      hasPassword: !!password,
      passwordLength: password?.length,
    });

    // Get shop for this user (using user_id not owner_id)
    const { data: shop, error: shopError } = await supabase
      .from("shops")
      .select("id, shop_name")
      .eq("user_id", user.id)
      .single();

    console.log("🏪 [Shiprocket Connect] Shop lookup:", {
      shopId: shop?.id,
      shopName: shop?.shop_name,
      userId: user.id,
      error: shopError?.message,
      errorCode: shopError?.code,
    });

    if (shopError || !shop) {
      return NextResponse.json(
        {
          error: "Shop not found",
          details: shopError?.message,
        },
        { status: 404 },
      );
    }

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 },
      );
    }

    // Login to Shiprocket
    console.log("🚀 [Shiprocket Connect] Attempting login...");
    const shiprocketAuth = await ShiprocketService.login(email, password);

    console.log("✅ [Shiprocket Connect] Login response:", {
      hasToken: !!shiprocketAuth.token,
      companyId: shiprocketAuth.company_id,
      email: shiprocketAuth.email,
    });

    if (!shiprocketAuth.token) {
      return NextResponse.json(
        { error: "Failed to authenticate with Shiprocket" },
        { status: 401 },
      );
    }

    // Get additional info (optional - handle errors gracefully)
    console.log(
      "📋 [Shiprocket Connect] Fetching profile, locations, channels...",
    );

    let profile = null;
    let pickupLocations = [];
    let channels = [];

    try {
      const results = await Promise.allSettled([
        ShiprocketService.getProfile(shiprocketAuth.token),
        ShiprocketService.getPickupLocations(shiprocketAuth.token),
        ShiprocketService.getChannels(shiprocketAuth.token),
      ]);

      profile = results[0].status === "fulfilled" ? results[0].value : null;
      pickupLocations =
        results[1].status === "fulfilled" ? results[1].value : [];
      channels = results[2].status === "fulfilled" ? results[2].value : [];

      console.log("📊 [Shiprocket Connect] Additional info fetched:", {
        profileStatus: results[0].status,
        profileError:
          results[0].status === "rejected" ? results[0].reason.message : null,
        pickupStatus: results[1].status,
        pickupCount: pickupLocations?.length || 0,
        channelStatus: results[2].status,
        channelCount: channels?.length || 0,
      });
    } catch (fetchError) {
      console.warn(
        "⚠️ [Shiprocket Connect] Failed to fetch additional info:",
        fetchError.message,
      );
      // Continue anyway - these are optional
    }

    // Store in database (upsert)
    const { data: config, error: configError } = await supabase
      .from("shiprocket_config")
      .upsert(
        {
          shop_id: shop.id,
          email: email,
          api_token: shiprocketAuth.token,
          token_expiry: new Date(
            Date.now() + 10 * 24 * 60 * 60 * 1000,
          ).toISOString(), // 10 days
          company_id: shiprocketAuth.company_id,
          channel_id: channels[0]?.id || null,
          pickup_location_id: pickupLocations[0]?.id || null,
          is_connected: true,
          last_sync_at: new Date().toISOString(),
        },
        {
          onConflict: "shop_id",
        },
      )
      .select()
      .single();

    if (configError) {
      console.error("Error storing Shiprocket config:", configError);
      return NextResponse.json(
        { error: "Failed to save configuration" },
        { status: 500 },
      );
    }

    // Create or update shipping provider
    const { data: provider, error: providerError } = await supabase
      .from("shipping_providers")
      .upsert(
        {
          shop_id: shop.id,
          provider_type: "shiprocket",
          provider_name: "Shiprocket",
          is_active: true,
          is_primary: true,
          priority: 1,
          configuration: {
            company_id: shiprocketAuth.company_id,
            channel_id: channels[0]?.id,
            pickup_location_id: pickupLocations[0]?.id,
          },
        },
        {
          onConflict: "shop_id,provider_name",
        },
      )
      .select()
      .single();

    if (providerError) {
      console.error("Error creating shipping provider:", providerError);
    }
    // Create notification for successful connection
    try {
      const { data: notificationData, error: notificationError } =
        await supabase.rpc("create_notification_from_template", {
          p_template_key: "shiprocket_connected",
          p_recipient_id: user.id,
          p_variables: {
            company_id: shiprocketAuth.company_id?.toString() || "N/A",
            email: email,
          },
          p_context_type: "shipping",
          p_context_id: config.id,
        });

      if (notificationError) {
        console.error("Error creating notification:", notificationError);
        // Don't fail the connection if notification fails
      }
    } catch (notifError) {
      console.error("Notification error:", notifError);
      // Continue anyway
    }

    console.log("🎉 [Shiprocket Connect] Connection successful!", {
      configId: config.id,
      companyId: config.company_id,
      shopId: shop.id,
      providerId: provider?.id,
    });

    return NextResponse.json({
      success: true,
      message: "Shiprocket connected successfully",
      data: {
        config: {
          id: config.id,
          email: config.email,
          is_connected: config.is_connected,
          company_id: config.company_id,
        },
        shiprocket: {
          company_id: shiprocketAuth.company_id,
          email: shiprocketAuth.email,
          first_name: shiprocketAuth.first_name,
          last_name: shiprocketAuth.last_name,
        },
        additional_info: {
          profile_available: !!profile,
          pickup_locations_count: pickupLocations?.length || 0,
          channels_count: channels?.length || 0,
        },
      },
    });
  } catch (error) {
    console.error("Shiprocket connection error:", error);
    return NextResponse.json(
      {
        error: error.message || "Failed to connect Shiprocket account",
        details: error.toString(),
      },
      { status: 500 },
    );
  }
}
