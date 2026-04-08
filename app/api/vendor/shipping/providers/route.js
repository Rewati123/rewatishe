/**
 * API Route: Get Shipping Providers
 * GET /api/vendor/shipping/providers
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

    console.log("🏪 [Providers] Shop lookup:", {
      shopId: shop?.id,
      userId: user.id,
      error: shopError?.message,
    });

    if (shopError || !shop) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    // Get all shipping providers
    const { data: providers, error: providersError } = await supabase
      .from("shipping_providers")
      .select("*")
      .eq("shop_id", shop.id)
      .order("priority", { ascending: true });

    if (providersError) {
      console.error("Error fetching providers:", providersError);
      return NextResponse.json(
        { error: "Failed to fetch providers" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      providers: providers || [],
    });
  } catch (error) {
    console.error("Fetch providers error:", error);
    return NextResponse.json(
      { error: "Failed to fetch providers" },
      { status: 500 },
    );
  }
}
