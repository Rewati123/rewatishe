import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Helper function to validate shop section data
function validateSectionData(data, isUpdate = false) {
  const errors = [];

  if (!isUpdate) {
    if (!data.shop_id) {
      errors.push("Shop ID is required");
    }
    if (!data.section_name || data.section_name.trim().length < 2) {
      errors.push("Section name must be at least 2 characters long");
    }
  }

  if (data.slug && (data.slug.length < 2 || !data.slug.match(/^[a-z0-9-]+$/))) {
    errors.push(
      "Slug must be at least 2 characters and contain only lowercase letters, numbers, and hyphens"
    );
  }

  return errors;
}

// GET - Fetch shop sections
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page")) || 1;
    const limit = Number(searchParams.get("limit")) || 50;
    const id = searchParams.get("id");
    const shopId = searchParams.get("shop_id");
    const isActive = searchParams.get("is_active");

    // If ID is provided, fetch single section
    if (id) {
      const { data, error } = await supabaseAdmin
        .from("shop_sections")
        .select(
          `
          *,
          shops:shop_id (
            id,
            shop_name,
            slug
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
      .from("shop_sections")
      .select(
        `
        *,
        shops:shop_id (
          id,
          shop_name,
          slug
        )
      `,
        { count: "exact" }
      )
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    // Filter by shop_id if provided
    if (shopId) {
      query = query.eq("shop_id", shopId);
    }

    // Filter by is_active if provided
    if (isActive !== null && isActive !== undefined) {
      query = query.eq("is_active", isActive === "true");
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

// POST - Create new shop section
export async function POST(req) {
  try {
    const body = await req.json();

    // Validate required fields
    const validationErrors = validateSectionData(body, false);
    if (validationErrors.length > 0) {
      return new Response(
        JSON.stringify({
          error: "Validation failed",
          details: validationErrors,
        }),
        { status: 400 }
      );
    }

    // Generate slug if not provided
    let slug = body.slug;
    if (!slug && body.section_name) {
      slug = body.section_name
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-");
    }

    // Prepare section data
    const sectionData = {
      shop_id: body.shop_id,
      section_name: body.section_name,
      description: body.description || null,
      display_order: body.display_order || 0,
      is_active: body.is_active !== undefined ? body.is_active : true,
      slug: slug || null,
      section_metadata: body.section_metadata || {},
    };

    // Insert section
    const { data, error } = await supabaseAdmin
      .from("shop_sections")
      .insert(sectionData)
      .select()
      .single();

    if (error) {
      // Handle unique constraint violation
      if (error.code === "23505") {
        return new Response(
          JSON.stringify({
            error: "A section with this name already exists in this shop",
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
        message: "Shop section created successfully",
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

// PUT - Update shop section
export async function PUT(req) {
  try {
    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return new Response(JSON.stringify({ error: "Section ID is required" }), {
        status: 400,
      });
    }

    // Check if section exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("shop_sections")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(JSON.stringify({ error: "Section not found" }), {
        status: 404,
      });
    }

    // Validate update data
    const validationErrors = validateSectionData(updateData, true);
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
    const sectionUpdate = {};
    if (updateData.section_name !== undefined)
      sectionUpdate.section_name = updateData.section_name;
    if (updateData.description !== undefined)
      sectionUpdate.description = updateData.description;
    if (updateData.display_order !== undefined)
      sectionUpdate.display_order = updateData.display_order;
    if (updateData.is_active !== undefined)
      sectionUpdate.is_active = updateData.is_active;
    if (updateData.slug !== undefined) sectionUpdate.slug = updateData.slug;
    if (updateData.section_metadata !== undefined)
      sectionUpdate.section_metadata = updateData.section_metadata;

    // Update section
    const { data, error } = await supabaseAdmin
      .from("shop_sections")
      .update(sectionUpdate)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      // Handle unique constraint violation
      if (error.code === "23505") {
        return new Response(
          JSON.stringify({
            error: "A section with this name already exists in this shop",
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
        message: "Shop section updated successfully",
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

// DELETE - Delete shop section
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return new Response(JSON.stringify({ error: "Section ID is required" }), {
        status: 400,
      });
    }

    // Check if section exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("shop_sections")
      .select("id, section_name")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(JSON.stringify({ error: "Section not found" }), {
        status: 404,
      });
    }

    // Delete section (CASCADE will handle listing_sections junction records)
    const { error } = await supabaseAdmin
      .from("shop_sections")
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
        message: `Section "${existing.section_name}" deleted successfully`,
      }),
      { status: 200 }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}
