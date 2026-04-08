import { supabaseAdmin } from "@/lib/supabase-admin.js";
import { cookies } from "next/headers";

// Get the current user's shop ID
export async function GET(req) {
  try {
    // Try to get session from cookies
    const cookieStore = cookies();

    // Try multiple possible cookie names
    let sessionToken =
      cookieStore.get("sb-access-token")?.value ||
      cookieStore.get("supabase-auth-token")?.value ||
      cookieStore.get("access_token")?.value;

    if (!sessionToken) {
      // Try to get from authorization header as fallback
      const authHeader = req.headers.get("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        sessionToken = authHeader.substring(7);
      }
    }

    if (!sessionToken) {
      return new Response(
        JSON.stringify({
          error: "Not authenticated",
          shop_id: null,
        }),
        { status: 401 }
      );
    }

    // Get user from session
    const {
      data: { user },
      error: userError,
    } = await supabaseAdmin.auth.getUser(sessionToken);

    if (userError || !user) {
      return new Response(
        JSON.stringify({
          error: "Invalid session",
          shop_id: null,
        }),
        { status: 401 }
      );
    }

    // Fetch the user's shop
    const { data: shop, error: shopError } = await supabaseAdmin
      .from("shops")
      .select("id, shop_name, slug, owner_id")
      .eq("owner_id", user.id)
      .maybeSingle(); // Use maybeSingle to avoid error if no shop exists

    if (shopError) {
      console.error("Error fetching shop:", shopError);
      return new Response(
        JSON.stringify({
          error: "Failed to fetch shop",
          shop_id: null,
        }),
        { status: 500 }
      );
    }

    if (!shop) {
      return new Response(
        JSON.stringify({
          shop_id: null,
          message: "No shop found. Please create a shop first to add products.",
          user_id: user.id,
        }),
        { status: 404 }
      );
    }

    return new Response(
      JSON.stringify({
        shop_id: shop.id,
        shop_name: shop.shop_name,
        shop_slug: shop.slug,
      }),
      { status: 200 }
    );
  } catch (err) {
    console.error("Error fetching user shop:", err);
    return new Response(
      JSON.stringify({
        error: err.message,
        shop_id: null,
      }),
      { status: 500 }
    );
  }
}
