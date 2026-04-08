/**
 * API Route: Get Custom Shipping Partners
 * GET /api/vendor/shipping/custom/list
 */

import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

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

    console.log("🏪 [Custom List] Shop lookup:", {
      shopId: shop?.id,
      userId: user.id,
      error: shopError?.message,
    });

    if (shopError || !shop) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    // Get all custom partners with provider info
    const { data: partners, error: partnersError } = await supabase
      .from("custom_shipping_partners")
      .select(
        `
        *,
        shipping_providers:shipping_provider_id (
          id,
          provider_name,
          is_active,
          is_primary,
          priority
        )
      `,
      )
      .eq("shop_id", shop.id)
      .order("created_at", { ascending: false });

    if (partnersError) {
      console.error("Error fetching custom partners:", partnersError);
      return NextResponse.json(
        { error: "Failed to fetch custom partners" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      partners: partners || [],
    });
  } catch (error) {
    console.error("Fetch custom partners error:", error);
    return NextResponse.json(
      { error: "Failed to fetch custom partners" },
      { status: 500 },
    );
  }
}
