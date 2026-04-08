import { supabaseAdmin } from "@/lib/supabase-admin.js";
import { NextResponse } from "next/server";

// GET - Fetch shops with pagination or single shop by ID
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page")) || 1;
    const limit = Number(searchParams.get("limit")) || 10;
    const id = searchParams.get("id");
    const search = searchParams.get("search");

    // If ID is provided, fetch single shop
    if (id) {
      const { data, error } = await supabaseAdmin
        .from("shops")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 404,
        });
      }

      return new Response(JSON.stringify({ data }), { status: 200 });
    }

    // Fetch paginated list
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabaseAdmin
      .from("shops")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false });

    // Apply search filter if provided
    if (search && search.trim()) {
      const searchTerm = search.trim();
      query = query.or(
        `shop_name.ilike.%${searchTerm}%,shop_email.ilike.%${searchTerm}%,shop_description.ilike.%${searchTerm}%`,
      );
    }

    // Apply pagination
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
      });
    }

    return new Response(
      JSON.stringify({
        data,
        page,
        limit,
        total: count,
        totalPages: Math.ceil(count / limit),
      }),
      { status: 200 },
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}

// PUT - Update shop
export async function PUT(request) {
  try {
    const body = await request.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Shop ID is required" },
        { status: 400 },
      );
    }

    // Check if shop exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("shops")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    // Prepare update data
    const shopUpdate = {};

    if (updateData.shop_name !== undefined)
      shopUpdate.shop_name = updateData.shop_name;
    if (updateData.shop_description !== undefined)
      shopUpdate.shop_description = updateData.shop_description;
    if (updateData.logo_url !== undefined)
      shopUpdate.logo_url = updateData.logo_url;
    if (updateData.website_url !== undefined)
      shopUpdate.website_url = updateData.website_url;
    if (updateData.shop_phone_number !== undefined)
      shopUpdate.shop_phone_number = updateData.shop_phone_number;
    if (updateData.shop_email !== undefined)
      shopUpdate.shop_email = updateData.shop_email;
    if (updateData.shop_currency !== undefined)
      shopUpdate.shop_currency = updateData.shop_currency;
    if (updateData.is_active !== undefined)
      shopUpdate.is_active = updateData.is_active;
    if (updateData.verified !== undefined)
      shopUpdate.verified = updateData.verified;
    if (updateData.shop_categories !== undefined)
      shopUpdate.shop_categories = updateData.shop_categories;
    if (updateData.shop_hours !== undefined)
      shopUpdate.shop_hours = updateData.shop_hours;
    if (updateData.social_links !== undefined)
      shopUpdate.social_links = updateData.social_links;

    // SEO fields
    if (updateData.seo_title !== undefined)
      shopUpdate.seo_title = updateData.seo_title;
    if (updateData.seo_description !== undefined)
      shopUpdate.seo_description = updateData.seo_description;
    if (updateData.seo_keywords !== undefined)
      shopUpdate.seo_keywords = updateData.seo_keywords;
    if (updateData.meta_title !== undefined)
      shopUpdate.meta_title = updateData.meta_title;
    if (updateData.meta_description !== undefined)
      shopUpdate.meta_description = updateData.meta_description;
    if (updateData.open_graph_title !== undefined)
      shopUpdate.open_graph_title = updateData.open_graph_title;
    if (updateData.open_graph_description !== undefined)
      shopUpdate.open_graph_description = updateData.open_graph_description;
    if (updateData.open_graph_image !== undefined)
      shopUpdate.open_graph_image = updateData.open_graph_image;
    if (updateData.twitter_card_type !== undefined)
      shopUpdate.twitter_card_type = updateData.twitter_card_type;
    if (updateData.twitter_title !== undefined)
      shopUpdate.twitter_title = updateData.twitter_title;
    if (updateData.twitter_description !== undefined)
      shopUpdate.twitter_description = updateData.twitter_description;
    if (updateData.twitter_image !== undefined)
      shopUpdate.twitter_image = updateData.twitter_image;
    if (updateData.canonical_url !== undefined)
      shopUpdate.canonical_url = updateData.canonical_url;
    if (updateData.robots_index !== undefined)
      shopUpdate.robots_index = updateData.robots_index;
    if (updateData.robots_follow !== undefined)
      shopUpdate.robots_follow = updateData.robots_follow;
    if (updateData.seo_priority !== undefined)
      shopUpdate.seo_priority = updateData.seo_priority;

    // Update shop
    const { data, error } = await supabaseAdmin
      .from("shops")
      .update(shopUpdate)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      {
        success: true,
        message: "Shop updated successfully",
        data,
      },
      { status: 200 },
    );
  } catch (err) {
    console.error("Update shop error:", err);
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }
}

// DELETE - Permanently delete shop
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Shop ID is required" },
        { status: 400 },
      );
    }

    // Check if shop exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("shops")
      .select("id, shop_name")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    // Delete shop (CASCADE will handle related records)
    const { error } = await supabaseAdmin.from("shops").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      {
        success: true,
        message: `Shop "${existing.shop_name}" deleted successfully`,
      },
      { status: 200 },
    );
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// 🗑️ PATCH - Soft Delete Shop (Admin)
export async function PATCH(request) {
  try {
    const body = await request.json();
    const { id } = body;
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    // 🛠️ Update shop status
    const { data, error } = await supabaseAdmin
      .from("shops")
      .update({
        is_active: false,
        verified: false,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Supabase delete error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      {
        success: true,
        message: "Shop deactivated successfully",
        shop: data,
      },
      { status: 200 },
    );
  } catch (err) {
    console.error("Delete shop error:", err);
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }
}
