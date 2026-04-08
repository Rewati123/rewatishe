import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Helper function to validate listing attribute data
function validateAttributeData(data, isUpdate = false) {
  const errors = [];

  if (!isUpdate) {
    if (!data.listing_id) {
      errors.push("Listing ID is required");
    }
    if (!data.attribute_name || data.attribute_name.trim().length < 1) {
      errors.push("Attribute name is required");
    }
    if (!data.attribute_value) {
      errors.push("Attribute value is required");
    }
  }

  if (
    data.attribute_type &&
    !["text", "number", "boolean", "date", "url"].includes(data.attribute_type)
  ) {
    errors.push(
      "Attribute type must be one of: text, number, boolean, date, url"
    );
  }

  return errors;
}

// GET - Fetch listing attributes
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page")) || 1;
    const limit = Number(searchParams.get("limit")) || 50;
    const id = searchParams.get("id");
    const listingId = searchParams.get("listing_id");
    const filterable = searchParams.get("filterable");

    // If ID is provided, fetch single attribute
    if (id) {
      const { data, error } = await supabaseAdmin
        .from("listing_attributes")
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
      .from("listing_attributes")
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

    // Filter by filterable if provided
    if (filterable !== null && filterable !== undefined) {
      query = query.eq("is_filterable", filterable === "true");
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

// POST - Create new listing attribute
export async function POST(req) {
  try {
    const body = await req.json();

    // Validate required fields
    const validationErrors = validateAttributeData(body, false);
    if (validationErrors.length > 0) {
      return new Response(
        JSON.stringify({
          error: "Validation failed",
          details: validationErrors,
        }),
        { status: 400 }
      );
    }

    // Prepare attribute data
    const attributeData = {
      listing_id: body.listing_id,
      attribute_name: body.attribute_name,
      attribute_value: body.attribute_value,
      attribute_type: body.attribute_type || "text",
      display_order: body.display_order || 0,
      is_filterable: body.is_filterable || false,
    };

    // Insert attribute
    const { data, error } = await supabaseAdmin
      .from("listing_attributes")
      .insert(attributeData)
      .select()
      .single();

    if (error) {
      // Handle unique constraint violation
      if (error.code === "23505") {
        return new Response(
          JSON.stringify({
            error: "This attribute already exists for this listing",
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
        message: "Listing attribute created successfully",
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

// PUT - Update listing attribute
export async function PUT(req) {
  try {
    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return new Response(
        JSON.stringify({ error: "Attribute ID is required" }),
        {
          status: 400,
        }
      );
    }

    // Check if attribute exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("listing_attributes")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(JSON.stringify({ error: "Attribute not found" }), {
        status: 404,
      });
    }

    // Validate update data
    const validationErrors = validateAttributeData(updateData, true);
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
    const attributeUpdate = {};
    if (updateData.attribute_name !== undefined)
      attributeUpdate.attribute_name = updateData.attribute_name;
    if (updateData.attribute_value !== undefined)
      attributeUpdate.attribute_value = updateData.attribute_value;
    if (updateData.attribute_type !== undefined)
      attributeUpdate.attribute_type = updateData.attribute_type;
    if (updateData.display_order !== undefined)
      attributeUpdate.display_order = updateData.display_order;
    if (updateData.is_filterable !== undefined)
      attributeUpdate.is_filterable = updateData.is_filterable;

    // Update attribute
    const { data, error } = await supabaseAdmin
      .from("listing_attributes")
      .update(attributeUpdate)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      // Handle unique constraint violation
      if (error.code === "23505") {
        return new Response(
          JSON.stringify({
            error: "This attribute already exists for this listing",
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
        message: "Listing attribute updated successfully",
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

// DELETE - Delete listing attribute
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return new Response(
        JSON.stringify({ error: "Attribute ID is required" }),
        {
          status: 400,
        }
      );
    }

    // Check if attribute exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("listing_attributes")
      .select("id, attribute_name")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(JSON.stringify({ error: "Attribute not found" }), {
        status: 404,
      });
    }

    // Delete attribute
    const { error } = await supabaseAdmin
      .from("listing_attributes")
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
        message: `Attribute "${existing.attribute_name}" deleted successfully`,
      }),
      { status: 200 }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}
