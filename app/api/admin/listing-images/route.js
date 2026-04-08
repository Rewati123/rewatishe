import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Helper function to validate listing image data
function validateImageData(data, isUpdate = false) {
  const errors = [];

  if (!isUpdate) {
    if (!data.listing_id) {
      errors.push("Listing ID is required");
    }
    if (!data.image_url || !data.image_url.match(/^https?:\/\//)) {
      errors.push("Valid image URL is required");
    }
  }

  if (data.display_order !== undefined && data.display_order < 0) {
    errors.push("Display order must be >= 0");
  }

  return errors;
}

// GET - Fetch listing images
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page")) || 1;
    const limit = Number(searchParams.get("limit")) || 50;
    const id = searchParams.get("id");
    const listingId = searchParams.get("listing_id");

    // If ID is provided, fetch single image
    if (id) {
      const { data, error } = await supabaseAdmin
        .from("listing_images")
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
      .from("listing_images")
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

// POST - Create new listing image
export async function POST(req) {
  try {
    const body = await req.json();

    // Validate required fields
    const validationErrors = validateImageData(body, false);
    if (validationErrors.length > 0) {
      return new Response(
        JSON.stringify({
          error: "Validation failed",
          details: validationErrors,
        }),
        { status: 400 }
      );
    }

    // Prepare image data
    const imageData = {
      listing_id: body.listing_id,
      image_url: body.image_url,
      alt_text: body.alt_text || null,
      display_order: body.display_order || 0,
      is_primary: body.is_primary || false,
      file_size: body.file_size || null,
      width: body.width || null,
      height: body.height || null,
      image_type: body.image_type || null,
    };

    // If setting as primary, unset other primary images for this listing
    if (imageData.is_primary) {
      await supabaseAdmin
        .from("listing_images")
        .update({ is_primary: false })
        .eq("listing_id", body.listing_id);
    }

    // Insert image
    const { data, error } = await supabaseAdmin
      .from("listing_images")
      .insert(imageData)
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
        message: "Listing image created successfully",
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

// PUT - Update listing image
export async function PUT(req) {
  try {
    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return new Response(JSON.stringify({ error: "Image ID is required" }), {
        status: 400,
      });
    }

    // Check if image exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("listing_images")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(JSON.stringify({ error: "Image not found" }), {
        status: 404,
      });
    }

    // Validate update data
    const validationErrors = validateImageData(updateData, true);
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
    const imageUpdate = {};
    if (updateData.image_url !== undefined)
      imageUpdate.image_url = updateData.image_url;
    if (updateData.alt_text !== undefined)
      imageUpdate.alt_text = updateData.alt_text;
    if (updateData.display_order !== undefined)
      imageUpdate.display_order = updateData.display_order;
    if (updateData.is_primary !== undefined)
      imageUpdate.is_primary = updateData.is_primary;
    if (updateData.file_size !== undefined)
      imageUpdate.file_size = updateData.file_size;
    if (updateData.width !== undefined) imageUpdate.width = updateData.width;
    if (updateData.height !== undefined) imageUpdate.height = updateData.height;
    if (updateData.image_type !== undefined)
      imageUpdate.image_type = updateData.image_type;

    // If setting as primary, unset other primary images for this listing
    if (imageUpdate.is_primary) {
      await supabaseAdmin
        .from("listing_images")
        .update({ is_primary: false })
        .eq("listing_id", existing.listing_id)
        .neq("id", id);
    }

    // Update image
    const { data, error } = await supabaseAdmin
      .from("listing_images")
      .update(imageUpdate)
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
        message: "Listing image updated successfully",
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

// DELETE - Delete listing image
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return new Response(JSON.stringify({ error: "Image ID is required" }), {
        status: 400,
      });
    }

    // Check if image exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("listing_images")
      .select("id")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(JSON.stringify({ error: "Image not found" }), {
        status: 404,
      });
    }

    // Delete image
    const { error } = await supabaseAdmin
      .from("listing_images")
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
        message: "Listing image deleted successfully",
      }),
      { status: 200 }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}
