import { supabaseAdmin } from "@/lib/supabase-admin.js";

// GET - Fetch all products for a specific shop
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const shop_id = searchParams.get("shop_id");

    if (!shop_id) {
      return new Response(JSON.stringify({ error: "Shop ID is required" }), {
        status: 400,
      });
    }

    // Fetch all products for the shop
    const { data, error } = await supabaseAdmin
      .from("listings")
      .select("*")
      .eq("shop_id", shop_id)
      .order("created_at", { ascending: false });

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
      });
    }

    return new Response(
      JSON.stringify({
        data,
        total: data?.length || 0,
      }),
      { status: 200 }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}
