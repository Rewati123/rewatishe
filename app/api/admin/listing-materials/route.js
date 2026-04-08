import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Helper function to validate listing material data
function validateMaterialData(data, isUpdate = false) {
  const errors = [];

  if (!isUpdate) {
    if (!data.listing_id) {
      errors.push("Listing ID is required");
    }
    if (!data.material_name || data.material_name.trim().length < 2) {
      errors.push("Material name must be at least 2 characters long");
    }
  }

  if (
    data.percentage !== undefined &&
    data.percentage !== null &&
    (data.percentage < 0 || data.percentage > 100)
  ) {
    errors.push("Percentage must be between 0 and 100");
  }

  return errors;
}

// GET - Fetch listing materials
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page")) || 1;
    const limit = Number(searchParams.get("limit")) || 50;
    const id = searchParams.get("id");
    const listingId = searchParams.get("listing_id");
    const sustainable = searchParams.get("sustainable");

    // If ID is provided, fetch single material
    if (id) {
      const { data, error } = await supabaseAdmin
        .from("listing_materials")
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
      .from("listing_materials")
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
      .order("is_primary", { ascending: false })
      .order("created_at", { ascending: true });

    // Filter by listing_id if provided
    if (listingId) {
      query = query.eq("listing_id", listingId);
    }

    // Filter by sustainable if provided
    if (sustainable !== null && sustainable !== undefined) {
      query = query.eq("is_sustainable", sustainable === "true");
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

// POST - Create new listing material
export async function POST(req) {
  try {
    const body = await req.json();

    // Validate required fields
    const validationErrors = validateMaterialData(body, false);
    if (validationErrors.length > 0) {
      return new Response(
        JSON.stringify({
          error: "Validation failed",
          details: validationErrors,
        }),
        { status: 400 }
      );
    }

    // Prepare material data
    const materialData = {
      listing_id: body.listing_id,
      material_name: body.material_name,
      percentage: body.percentage || null,
      is_primary: body.is_primary || false,
      is_sustainable: body.is_sustainable || false,
      certification: body.certification || null,
    };

    // Insert material
    const { data, error } = await supabaseAdmin
      .from("listing_materials")
      .insert(materialData)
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
        message: "Listing material created successfully",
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

// PUT - Update listing material
export async function PUT(req) {
  try {
    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return new Response(
        JSON.stringify({ error: "Material ID is required" }),
        {
          status: 400,
        }
      );
    }

    // Check if material exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("listing_materials")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(JSON.stringify({ error: "Material not found" }), {
        status: 404,
      });
    }

    // Validate update data
    const validationErrors = validateMaterialData(updateData, true);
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
    const materialUpdate = {};
    if (updateData.material_name !== undefined)
      materialUpdate.material_name = updateData.material_name;
    if (updateData.percentage !== undefined)
      materialUpdate.percentage = updateData.percentage;
    if (updateData.is_primary !== undefined)
      materialUpdate.is_primary = updateData.is_primary;
    if (updateData.is_sustainable !== undefined)
      materialUpdate.is_sustainable = updateData.is_sustainable;
    if (updateData.certification !== undefined)
      materialUpdate.certification = updateData.certification;

    // Update material
    const { data, error } = await supabaseAdmin
      .from("listing_materials")
      .update(materialUpdate)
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
        message: "Listing material updated successfully",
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

// DELETE - Delete listing material
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return new Response(
        JSON.stringify({ error: "Material ID is required" }),
        {
          status: 400,
        }
      );
    }

    // Check if material exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("listing_materials")
      .select("id, material_name")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(JSON.stringify({ error: "Material not found" }), {
        status: 404,
      });
    }

    // Delete material
    const { error } = await supabaseAdmin
      .from("listing_materials")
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
        message: `Material "${existing.material_name}" deleted successfully`,
      }),
      { status: 200 }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}
