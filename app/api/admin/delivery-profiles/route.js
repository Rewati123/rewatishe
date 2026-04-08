import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Helper function to validate delivery profile data
function validateDeliveryProfileData(data, isUpdate = false) {
  const errors = [];

  if (!isUpdate) {
    if (!data.shop_id) {
      errors.push("Shop ID is required");
    }
    if (!data.profile_name || data.profile_name.trim().length < 2) {
      errors.push("Profile name must be at least 2 characters long");
    }
  }

  if (
    data.processing_time_min !== undefined &&
    data.processing_time_max !== undefined &&
    data.processing_time_min > data.processing_time_max
  ) {
    errors.push(
      "Minimum processing time cannot exceed maximum processing time"
    );
  }

  if (
    data.free_shipping_threshold !== undefined &&
    data.free_shipping_threshold !== null &&
    data.free_shipping_threshold <= 0
  ) {
    errors.push("Free shipping threshold must be greater than 0");
  }

  return errors;
}

// GET - Fetch delivery profiles
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page")) || 1;
    const limit = Number(searchParams.get("limit")) || 50;
    const id = searchParams.get("id");
    const shopId = searchParams.get("shop_id");
    const isDefault = searchParams.get("is_default");

    // If ID is provided, fetch single profile
    if (id) {
      const { data, error } = await supabaseAdmin
        .from("delivery_profiles")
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
      .from("delivery_profiles")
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
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });

    // Filter by shop_id if provided
    if (shopId) {
      query = query.eq("shop_id", shopId);
    }

    // Filter by is_default if provided
    if (isDefault !== null && isDefault !== undefined) {
      query = query.eq("is_default", isDefault === "true");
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

// POST - Create new delivery profile
export async function POST(req) {
  try {
    const body = await req.json();

    // Validate required fields
    const validationErrors = validateDeliveryProfileData(body, false);
    if (validationErrors.length > 0) {
      return new Response(
        JSON.stringify({
          error: "Validation failed",
          details: validationErrors,
        }),
        { status: 400 }
      );
    }

    // Prepare profile data
    const profileData = {
      shop_id: body.shop_id,
      profile_name: body.profile_name,
      is_default: body.is_default || false,
      shipping_zones: body.shipping_zones || [],
      processing_time_min: body.processing_time_min || 1,
      processing_time_max: body.processing_time_max || 3,
      free_shipping_threshold: body.free_shipping_threshold || null,
      delivery_metadata: body.delivery_metadata || {},
      is_active: body.is_active !== undefined ? body.is_active : true,
    };

    // If setting as default, unset other default profiles for this shop
    if (profileData.is_default) {
      await supabaseAdmin
        .from("delivery_profiles")
        .update({ is_default: false })
        .eq("shop_id", body.shop_id);
    }

    // Insert profile
    const { data, error } = await supabaseAdmin
      .from("delivery_profiles")
      .insert(profileData)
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
        message: "Delivery profile created successfully",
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

// PUT - Update delivery profile
export async function PUT(req) {
  try {
    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return new Response(JSON.stringify({ error: "Profile ID is required" }), {
        status: 400,
      });
    }

    // Check if profile exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("delivery_profiles")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(
        JSON.stringify({ error: "Delivery profile not found" }),
        {
          status: 404,
        }
      );
    }

    // Validate update data
    const validationErrors = validateDeliveryProfileData(updateData, true);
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
    const profileUpdate = {};
    if (updateData.profile_name !== undefined)
      profileUpdate.profile_name = updateData.profile_name;
    if (updateData.is_default !== undefined)
      profileUpdate.is_default = updateData.is_default;
    if (updateData.shipping_zones !== undefined)
      profileUpdate.shipping_zones = updateData.shipping_zones;
    if (updateData.processing_time_min !== undefined)
      profileUpdate.processing_time_min = updateData.processing_time_min;
    if (updateData.processing_time_max !== undefined)
      profileUpdate.processing_time_max = updateData.processing_time_max;
    if (updateData.free_shipping_threshold !== undefined)
      profileUpdate.free_shipping_threshold =
        updateData.free_shipping_threshold;
    if (updateData.delivery_metadata !== undefined)
      profileUpdate.delivery_metadata = updateData.delivery_metadata;
    if (updateData.is_active !== undefined)
      profileUpdate.is_active = updateData.is_active;

    // If setting as default, unset other default profiles for this shop
    if (profileUpdate.is_default) {
      await supabaseAdmin
        .from("delivery_profiles")
        .update({ is_default: false })
        .eq("shop_id", existing.shop_id)
        .neq("id", id);
    }

    // Update profile
    const { data, error } = await supabaseAdmin
      .from("delivery_profiles")
      .update(profileUpdate)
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
        message: "Delivery profile updated successfully",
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

// DELETE - Delete delivery profile
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return new Response(JSON.stringify({ error: "Profile ID is required" }), {
        status: 400,
      });
    }

    // Check if profile exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("delivery_profiles")
      .select("id, profile_name")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(
        JSON.stringify({ error: "Delivery profile not found" }),
        {
          status: 404,
        }
      );
    }

    // Delete profile
    const { error } = await supabaseAdmin
      .from("delivery_profiles")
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
        message: `Delivery profile "${existing.profile_name}" deleted successfully`,
      }),
      { status: 200 }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}
