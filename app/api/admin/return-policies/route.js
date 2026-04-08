import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Helper function to validate return policy data
function validateReturnPolicyData(data, isUpdate = false) {
  const errors = [];

  if (!isUpdate) {
    if (!data.shop_id) {
      errors.push("Shop ID is required");
    }
    if (!data.policy_name || data.policy_name.trim().length < 2) {
      errors.push("Policy name must be at least 2 characters long");
    }
    if (
      data.return_window_days === undefined ||
      data.return_window_days === null
    ) {
      errors.push("Return window days is required");
    }
  }

  if (data.return_window_days !== undefined && data.return_window_days < 0) {
    errors.push("Return window days must be >= 0");
  }

  if (
    data.return_shipping_paid_by &&
    !["buyer", "seller", "shared"].includes(data.return_shipping_paid_by)
  ) {
    errors.push(
      "Return shipping paid by must be one of: buyer, seller, shared"
    );
  }

  return errors;
}

// GET - Fetch return policies
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page")) || 1;
    const limit = Number(searchParams.get("limit")) || 50;
    const id = searchParams.get("id");
    const shopId = searchParams.get("shop_id");
    const isDefault = searchParams.get("is_default");

    // If ID is provided, fetch single policy
    if (id) {
      const { data, error } = await supabaseAdmin
        .from("return_policies")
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
      .from("return_policies")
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

// POST - Create new return policy
export async function POST(req) {
  try {
    const body = await req.json();

    // Validate required fields
    const validationErrors = validateReturnPolicyData(body, false);
    if (validationErrors.length > 0) {
      return new Response(
        JSON.stringify({
          error: "Validation failed",
          details: validationErrors,
        }),
        { status: 400 }
      );
    }

    // Prepare policy data
    const policyData = {
      shop_id: body.shop_id,
      policy_name: body.policy_name,
      is_default: body.is_default || false,
      return_window_days: body.return_window_days,
      accepts_returns:
        body.accepts_returns !== undefined ? body.accepts_returns : true,
      accepts_exchanges:
        body.accepts_exchanges !== undefined ? body.accepts_exchanges : true,
      accepts_refunds:
        body.accepts_refunds !== undefined ? body.accepts_refunds : true,
      condition_description: body.condition_description || null,
      return_shipping_paid_by: body.return_shipping_paid_by || "buyer",
      policy_details: body.policy_details || null,
      is_active: body.is_active !== undefined ? body.is_active : true,
    };

    // If setting as default, unset other default policies for this shop
    if (policyData.is_default) {
      await supabaseAdmin
        .from("return_policies")
        .update({ is_default: false })
        .eq("shop_id", body.shop_id);
    }

    // Insert policy
    const { data, error } = await supabaseAdmin
      .from("return_policies")
      .insert(policyData)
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
        message: "Return policy created successfully",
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

// PUT - Update return policy
export async function PUT(req) {
  try {
    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return new Response(JSON.stringify({ error: "Policy ID is required" }), {
        status: 400,
      });
    }

    // Check if policy exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("return_policies")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(
        JSON.stringify({ error: "Return policy not found" }),
        {
          status: 404,
        }
      );
    }

    // Validate update data
    const validationErrors = validateReturnPolicyData(updateData, true);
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
    const policyUpdate = {};
    if (updateData.policy_name !== undefined)
      policyUpdate.policy_name = updateData.policy_name;
    if (updateData.is_default !== undefined)
      policyUpdate.is_default = updateData.is_default;
    if (updateData.return_window_days !== undefined)
      policyUpdate.return_window_days = updateData.return_window_days;
    if (updateData.accepts_returns !== undefined)
      policyUpdate.accepts_returns = updateData.accepts_returns;
    if (updateData.accepts_exchanges !== undefined)
      policyUpdate.accepts_exchanges = updateData.accepts_exchanges;
    if (updateData.accepts_refunds !== undefined)
      policyUpdate.accepts_refunds = updateData.accepts_refunds;
    if (updateData.condition_description !== undefined)
      policyUpdate.condition_description = updateData.condition_description;
    if (updateData.return_shipping_paid_by !== undefined)
      policyUpdate.return_shipping_paid_by = updateData.return_shipping_paid_by;
    if (updateData.policy_details !== undefined)
      policyUpdate.policy_details = updateData.policy_details;
    if (updateData.is_active !== undefined)
      policyUpdate.is_active = updateData.is_active;

    // If setting as default, unset other default policies for this shop
    if (policyUpdate.is_default) {
      await supabaseAdmin
        .from("return_policies")
        .update({ is_default: false })
        .eq("shop_id", existing.shop_id)
        .neq("id", id);
    }

    // Update policy
    const { data, error } = await supabaseAdmin
      .from("return_policies")
      .update(policyUpdate)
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
        message: "Return policy updated successfully",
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

// DELETE - Delete return policy
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return new Response(JSON.stringify({ error: "Policy ID is required" }), {
        status: 400,
      });
    }

    // Check if policy exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("return_policies")
      .select("id, policy_name")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(
        JSON.stringify({ error: "Return policy not found" }),
        {
          status: 404,
        }
      );
    }

    // Delete policy
    const { error } = await supabaseAdmin
      .from("return_policies")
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
        message: `Return policy "${existing.policy_name}" deleted successfully`,
      }),
      { status: 200 }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}
