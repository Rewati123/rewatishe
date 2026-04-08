/**
 * API Route: Custom Shipping Partner Management
 * POST /api/vendor/shipping/custom/create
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

    console.log("🏪 [Custom Create] Shop lookup:", {
      shopId: shop?.id,
      userId: user.id,
      error: shopError?.message,
    });

    if (shopError || !shop) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    // Get partner data from request
    const partnerData = await request.json();

    const {
      partner_name,
      contact_person,
      phone,
      email,
      website,
      tracking_url_template,
      pickup_address,
      service_areas,
    } = partnerData;

    if (!partner_name) {
      return NextResponse.json(
        { error: "Partner name is required" },
        { status: 400 },
      );
    }

    // First, create or get shipping provider
    const { data: provider, error: providerError } = await supabase
      .from("shipping_providers")
      .insert({
        shop_id: shop.id,
        provider_type: "custom",
        provider_name: partner_name,
        is_active: true,
        is_primary: false,
        priority: 10,
        configuration: {},
      })
      .select()
      .single();

    if (providerError) {
      console.error("Error creating provider:", providerError);
      return NextResponse.json(
        { error: "Failed to create shipping provider" },
        { status: 500 },
      );
    }

    // Create custom partner
    const { data: partner, error: partnerError } = await supabase
      .from("custom_shipping_partners")
      .insert({
        shipping_provider_id: provider.id,
        shop_id: shop.id,
        partner_name,
        contact_person,
        phone,
        email,
        website,
        tracking_url_template,
        pickup_address,
        service_areas: service_areas || [],
        is_verified: false,
      })
      .select()
      .single();

    if (partnerError) {
      console.error("Error creating custom partner:", partnerError);
      return NextResponse.json(
        { error: "Failed to create custom partner" },
        { status: 500 },
      );
    }

    // Create notification for custom partner added
    try {
      await supabase.rpc("create_notification_from_template", {
        p_template_key: "custom_partner_added",
        p_recipient_id: user.id,
        p_variables: {
          partner_name: partner_name,
        },
        p_context_type: "shipping",
        p_context_id: partner.id,
      });
    } catch (notifError) {
      console.error("Notification error:", notifError);
      // Continue anyway
    }

    return NextResponse.json({
      success: true,
      message: "Custom shipping partner created successfully",
      data: {
        provider,
        partner,
      },
    });
  } catch (error) {
    console.error("Create custom partner error:", error);
    return NextResponse.json(
      { error: "Failed to create custom partner" },
      { status: 500 },
    );
  }
}
