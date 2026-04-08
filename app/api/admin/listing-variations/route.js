import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Helper function to validate listing variation data
function validateVariationData(data, isUpdate = false) {
  const errors = [];

  if (!isUpdate) {
    if (!data.listing_id) {
      errors.push("Listing ID is required");
    }
    if (!data.variation_name || data.variation_name.trim().length < 1) {
      errors.push("Variation name is required");
    }
    if (!data.variation_value || data.variation_value.trim().length < 1) {
      errors.push("Variation value is required");
    }
  }

  return errors;
}

// GET - Fetch listing variations
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page")) || 1;
    const limit = Number(searchParams.get("limit")) || 50;
    const id = searchParams.get("id");
    const listingId = searchParams.get("listing_id");

    // If ID is provided, fetch single variation
    if (id) {
      const { data, error } = await supabaseAdmin
        .from("listing_variations")
        .select(
          `
          *,
          listings:listing_id (
            id,
            title,
            shop_id
          )
        `
        )
        .eq("id", id)
        .single();

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 404,
        });
      }

      return new Response(JSON.stringify({ data }), { status: 200 });
    }

    // Build query
    let query = supabaseAdmin
      .from("listing_variations")
      .select(
        `
        *,
        listings:listing_id (
          id,
          title,
          shop_id
        )
      `,
        { count: "exact" }
      )
      .order("display_order", { ascending: true });

    // Filter by listing_id if provided
    if (listingId) {
      query = query.eq("listing_id", listingId);
    }

    // Pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;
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
      { status: 200 }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}

// POST - Create new listing variation
export async function POST(req) {
  try {
    const body = await req.json();

    // Validate required fields
    const validationErrors = validateVariationData(body, false);
    if (validationErrors.length > 0) {
      return new Response(
        JSON.stringify({
          error: "Validation failed",
          details: validationErrors,
        }),
        { status: 400 }
      );
    }

    // Prepare variation data
    const variationData = {
      listing_id: body.listing_id,
      variation_name: body.variation_name,
      variation_value: body.variation_value,
      price_adjustment: body.price_adjustment || 0,
      stock: body.stock || null,
      sku: body.sku || null,
      weight: body.weight || null,
      display_order: body.display_order || 0,
      is_available: body.is_available !== undefined ? body.is_available : true,
      variation_metadata: body.variation_metadata || {},
    };

    // Insert variation
    const { data, error } = await supabaseAdmin
      .from("listing_variations")
      .insert(variationData)
      .select()
      .single();

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Listing variation created successfully",
        data,
      }),
      { status: 201 }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}

// PUT - Update listing variation
export async function PUT(req) {
  try {
    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return new Response(
        JSON.stringify({ error: "Variation ID is required" }),
        {
          status: 400,
        }
      );
    }

    // Check if variation exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("listing_variations")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(JSON.stringify({ error: "Variation not found" }), {
        status: 404,
      });
    }

    // Validate update data
    const validationErrors = validateVariationData(updateData, true);
    if (validationErrors.length > 0) {
      return new Response(
        JSON.stringify({
          error: "Validation failed",
          details: validationErrors,
        }),
        { status: 400 }
      );
    }

    // Prepare update data
    const variationUpdate = {};
    if (updateData.variation_name !== undefined)
      variationUpdate.variation_name = updateData.variation_name;
    if (updateData.variation_value !== undefined)
      variationUpdate.variation_value = updateData.variation_value;
    if (updateData.price_adjustment !== undefined)
      variationUpdate.price_adjustment = updateData.price_adjustment;
    if (updateData.stock !== undefined)
      variationUpdate.stock = updateData.stock;
    if (updateData.sku !== undefined) variationUpdate.sku = updateData.sku;
    if (updateData.weight !== undefined)
      variationUpdate.weight = updateData.weight;
    if (updateData.display_order !== undefined)
      variationUpdate.display_order = updateData.display_order;
    if (updateData.is_available !== undefined)
      variationUpdate.is_available = updateData.is_available;
    if (updateData.variation_metadata !== undefined)
      variationUpdate.variation_metadata = updateData.variation_metadata;

    // Update variation
    const { data, error } = await supabaseAdmin
      .from("listing_variations")
      .update(variationUpdate)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Listing variation updated successfully",
        data,
      }),
      { status: 200 }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}

// DELETE - Delete listing variation
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return new Response(
        JSON.stringify({ error: "Variation ID is required" }),
        {
          status: 400,
        }
      );
    }

    // Check if variation exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("listing_variations")
      .select("id")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(JSON.stringify({ error: "Variation not found" }), {
        status: 404,
      });
    }

    // Delete variation
    const { error } = await supabaseAdmin
      .from("listing_variations")
      .delete()
      .eq("id", id);

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Listing variation deleted successfully",
      }),
      { status: 200 }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}
