import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Helper function to validate listing tag data
function validateTagData(data, isUpdate = false) {
  const errors = [];

  if (!isUpdate) {
    if (!data.listing_id) {
      errors.push("Listing ID is required");
    }
    if (!data.tag_name || data.tag_name.trim().length < 2) {
      errors.push("Tag name must be at least 2 characters long");
    }
  }

  return errors;
}

// GET - Fetch listing tags
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page")) || 1;
    const limit = Number(searchParams.get("limit")) || 50;
    const id = searchParams.get("id");
    const listingId = searchParams.get("listing_id");

    // If ID is provided, fetch single tag
    if (id) {
      const { data, error } = await supabaseAdmin
        .from("listing_tags")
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
      .from("listing_tags")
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
      .order("created_at", { ascending: false });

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

// POST - Create new listing tag
export async function POST(req) {
  try {
    const body = await req.json();

    // Validate required fields
    const validationErrors = validateTagData(body, false);
    if (validationErrors.length > 0) {
      return new Response(
        JSON.stringify({
          error: "Validation failed",
          details: validationErrors,
        }),
        { status: 400 }
      );
    }

    // Prepare tag data
    const tagData = {
      listing_id: body.listing_id,
      tag_name: body.tag_name.trim().toLowerCase(),
    };

    // Insert tag
    const { data, error } = await supabaseAdmin
      .from("listing_tags")
      .insert(tagData)
      .select()
      .single();

    if (error) {
      // Handle unique constraint violation
      if (error.code === "23505") {
        return new Response(
          JSON.stringify({
            error: "This tag already exists for this listing",
          }),
          { status: 409 }
        );
      }
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Listing tag created successfully",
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

// PUT - Update listing tag
export async function PUT(req) {
  try {
    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return new Response(JSON.stringify({ error: "Tag ID is required" }), {
        status: 400,
      });
    }

    // Check if tag exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("listing_tags")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(JSON.stringify({ error: "Tag not found" }), {
        status: 404,
      });
    }

    // Validate update data
    const validationErrors = validateTagData(updateData, true);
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
    const tagUpdate = {};
    if (updateData.tag_name !== undefined) {
      tagUpdate.tag_name = updateData.tag_name.trim().toLowerCase();
    }

    // Update tag
    const { data, error } = await supabaseAdmin
      .from("listing_tags")
      .update(tagUpdate)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      // Handle unique constraint violation
      if (error.code === "23505") {
        return new Response(
          JSON.stringify({
            error: "This tag already exists for this listing",
          }),
          { status: 409 }
        );
      }
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Listing tag updated successfully",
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

// DELETE - Delete listing tag
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return new Response(JSON.stringify({ error: "Tag ID is required" }), {
        status: 400,
      });
    }

    // Check if tag exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("listing_tags")
      .select("id, tag_name")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(JSON.stringify({ error: "Tag not found" }), {
        status: 404,
      });
    }

    // Delete tag
    const { error } = await supabaseAdmin
      .from("listing_tags")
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
        message: `Tag "${existing.tag_name}" deleted successfully`,
      }),
      { status: 200 }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}
