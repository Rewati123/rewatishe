import { supabaseAdmin } from "@/lib/supabase-admin.js";
import {
  generateUniqueSku,
  normalizeSku,
} from "@/lib/utils/sku-utils.js";

// Helper function to validate listing data
function validateListingData(data, isUpdate = false) {
  const errors = [];

  // Required fields for creation
  if (!isUpdate) {
    if (!data.title || data.title.trim().length < 3) {
      errors.push("Title must be at least 3 characters long");
    }
    if (!data.shop_id) {
      errors.push("Shop ID is required");
    }
    if (
      !data.listing_type ||
      !["physical", "digital", "service"].includes(data.listing_type)
    ) {
      errors.push(
        "Valid listing type is required (physical, digital, or service)",
      );
    }
    if (data.price === undefined || data.price < 0) {
      errors.push("Valid price is required (must be >= 0)");
    }
  }

  // Type-specific validation
  if (data.listing_type === "digital") {
    if (!data.digital_file_url) {
      errors.push("Digital file URL is required for digital products");
    }
    if (!data.digital_file_type) {
      errors.push("Digital file type is required for digital products");
    }
  }

  if (data.listing_type === "physical") {
    if (data.stock === undefined || data.stock === null) {
      errors.push("Stock is required for physical products");
    }
  }

  if (data.listing_type === "service") {
    if (!data.booking_duration_minutes) {
      errors.push("Booking duration is required for services");
    }
    if (data.is_online && !data.meeting_url) {
      errors.push("Meeting URL is required for online services");
    }
    if (!data.is_online && !data.location_id) {
      errors.push("Location is required for offline services");
    }
  }

  return errors;
}

// GET - Fetch products with pagination
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page")) || 1;
    const limit = Number(searchParams.get("limit")) || 10;
    const id = searchParams.get("id");

    // If ID is provided, fetch single product
    if (id) {
      const { data, error } = await supabaseAdmin
        .from("listings")
        .select(
          `
                    *,
                    shops:shop_id (
                        id,
                        shop_name,
                        slug,
                        shop_currency
                    )
                `,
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

    // Fetch paginated list
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    // Get search and filter parameters
    const searchTerm = searchParams.get("search");
    const listingType = searchParams.get("listing_type");
    const status = searchParams.get("status");
    const shopId = searchParams.get("shop_id");

    // Build query
    let query = supabaseAdmin.from("listings").select(
      `
                *,
                shops:shop_id (
                    id,
                    shop_name,
                    slug,
                    shop_currency
                )
            `,
      { count: "exact" },
    );

    // Apply filters
    if (searchTerm) {
      query = query.or(
        `title.ilike.%${searchTerm}%,sku.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`,
      );
    }
    if (listingType) {
      query = query.eq("listing_type", listingType);
    }
    if (status) {
      query = query.eq("listing_status", status);
    }
    if (shopId) {
      query = query.eq("shop_id", shopId);
    }

    const { data, error, count } = await query
      .order("created_at", { ascending: false })
      .range(from, to);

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

// POST - Create new listing
export async function POST(req) {
  try {
    const body = await req.json();

    // Validate required fields
    const validationErrors = validateListingData(body, false);
    if (validationErrors.length > 0) {
      return new Response(
        JSON.stringify({
          error: "Validation failed",
          details: validationErrors,
        }),
        { status: 400 },
      );
    }

    // Prepare listing data
    const listingData = {
      shop_id: body.shop_id,
      title: body.title,
      description: body.description || null,
      listing_type: body.listing_type,
      price: body.price,
      quantity: body.quantity || 1,
      is_featured: body.is_featured || false,
      is_active: body.is_active !== undefined ? body.is_active : true,
      listing_status: body.listing_status || "draft",
      meta_title: body.meta_title || null,
      meta_description: body.meta_description || null,
      tags: body.tags || null,
      category: body.category || null,
      listing_metadata: body.listing_metadata || {},
    };

    // Add type-specific fields
    if (body.listing_type === "digital") {
      listingData.digital_file_url = body.digital_file_url;
      listingData.digital_file_size = body.digital_file_size || null;
      listingData.digital_file_type = body.digital_file_type;
      listingData.download_limit = body.download_limit || null;
    }

    if (body.listing_type === "physical") {
      listingData.stock = body.stock;
      listingData.weight = body.weight || null;
      listingData.dimensions = body.dimensions || {};
      listingData.shipping_required =
        body.shipping_required !== undefined ? body.shipping_required : true;

      const normalizedSku = normalizeSku(body.sku);
      listingData.sku =
        normalizedSku ||
        (await generateUniqueSku({
          supabaseClient: supabaseAdmin,
          minLength: 8,
          maxLength: 12,
        }));
    }

    if (body.listing_type === "service") {
      listingData.is_online = body.is_online || false;
      listingData.booking_duration_minutes = body.booking_duration_minutes;
      listingData.location_id = body.location_id || null;
      listingData.meeting_url = body.meeting_url || null;
      listingData.max_attendees = body.max_attendees || 1;
      listingData.requires_approval = body.requires_approval || false;
    }

    // Set published_at if status is active
    if (listingData.listing_status === "active" && !body.published_at) {
      listingData.published_at = new Date().toISOString();
    }

    // Insert listing
    const { data, error } = await supabaseAdmin
      .from("listings")
      .insert(listingData)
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
        message: "Listing created successfully",
        data,
      }),
      { status: 201 },
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}

// PUT/PATCH - Update listing
export async function PUT(req) {
  try {
    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return new Response(JSON.stringify({ error: "Listing ID is required" }), {
        status: 400,
      });
    }

    // Normalize incoming fields:
    // 1. Accept "status" as an alias for "listing_status"
    if (
      updateData.status !== undefined &&
      updateData.listing_status === undefined
    ) {
      updateData.listing_status = updateData.status;
    }
    delete updateData.status;

    // 2. Convert empty strings to null for non-string / optional fields
    const nullableFields = [
      "description",
      "sku",
      "weight",
      "dimensions",
      "meta_title",
      "meta_description",
    ];
    for (const field of nullableFields) {
      if (updateData[field] === "") {
        updateData[field] = null;
      }
    }

    // 3. Parse dimensions: if it came in as a JSON string, convert to object; null stays null
    if (
      updateData.dimensions !== null &&
      updateData.dimensions !== undefined &&
      typeof updateData.dimensions === "string"
    ) {
      try {
        updateData.dimensions = JSON.parse(updateData.dimensions);
      } catch {
        updateData.dimensions = null;
      }
    }

    // 4. Coerce category to integer if it looks like a numeric string
    if (
      updateData.category !== undefined &&
      updateData.category !== null &&
      !isNaN(Number(updateData.category))
    ) {
      updateData.category = Number(updateData.category);
    }

    // Check if listing exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("listings")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(JSON.stringify({ error: "Listing not found" }), {
        status: 404,
      });
    }

    // Validate update data
    const validationErrors = validateListingData(updateData, true);
    if (validationErrors.length > 0) {
      return new Response(
        JSON.stringify({
          error: "Validation failed",
          details: validationErrors,
        }),
        { status: 400 },
      );
    }

    // Prepare update data (only include fields that are provided)
    const listingUpdate = {};

    // Basic fields
    if (updateData.title !== undefined) listingUpdate.title = updateData.title;
    if (updateData.slug !== undefined) listingUpdate.slug = updateData.slug;
    if (updateData.description !== undefined)
      listingUpdate.description = updateData.description;
    if (updateData.listing_type !== undefined)
      listingUpdate.listing_type = updateData.listing_type;
    if (updateData.price !== undefined) listingUpdate.price = updateData.price;
    if (updateData.quantity !== undefined)
      listingUpdate.quantity = updateData.quantity;
    if (updateData.is_featured !== undefined)
      listingUpdate.is_featured = updateData.is_featured;
    if (updateData.is_active !== undefined)
      listingUpdate.is_active = updateData.is_active;
    if (updateData.listing_status !== undefined)
      listingUpdate.listing_status = updateData.listing_status;
    if (updateData.meta_title !== undefined)
      listingUpdate.meta_title = updateData.meta_title;
    if (updateData.meta_description !== undefined)
      listingUpdate.meta_description = updateData.meta_description;
    if (updateData.tags !== undefined) listingUpdate.tags = updateData.tags;
    if (updateData.category !== undefined)
      listingUpdate.category = updateData.category;
    if (updateData.listing_metadata !== undefined)
      listingUpdate.listing_metadata = updateData.listing_metadata;

    // Type-specific fields
    const listingType = updateData.listing_type || existing.listing_type;

    if (listingType === "digital") {
      if (updateData.digital_file_url !== undefined)
        listingUpdate.digital_file_url = updateData.digital_file_url;
      if (updateData.digital_file_size !== undefined)
        listingUpdate.digital_file_size = updateData.digital_file_size;
      if (updateData.digital_file_type !== undefined)
        listingUpdate.digital_file_type = updateData.digital_file_type;
      if (updateData.download_limit !== undefined)
        listingUpdate.download_limit = updateData.download_limit;
    }

    if (listingType === "physical") {
      if (updateData.stock !== undefined)
        listingUpdate.stock = updateData.stock;
      if (updateData.sku !== undefined) listingUpdate.sku = updateData.sku;
      if (updateData.weight !== undefined)
        listingUpdate.weight = updateData.weight;
      if (updateData.dimensions !== undefined)
        listingUpdate.dimensions = updateData.dimensions;
      if (updateData.shipping_required !== undefined)
        listingUpdate.shipping_required = updateData.shipping_required;
    }

    if (listingType === "service") {
      if (updateData.is_online !== undefined)
        listingUpdate.is_online = updateData.is_online;
      if (updateData.booking_duration_minutes !== undefined)
        listingUpdate.booking_duration_minutes =
          updateData.booking_duration_minutes;
      if (updateData.location_id !== undefined)
        listingUpdate.location_id = updateData.location_id;
      if (updateData.meeting_url !== undefined)
        listingUpdate.meeting_url = updateData.meeting_url;
      if (updateData.max_attendees !== undefined)
        listingUpdate.max_attendees = updateData.max_attendees;
      if (updateData.requires_approval !== undefined)
        listingUpdate.requires_approval = updateData.requires_approval;
    }

    // Set published_at if status changes to active
    if (listingUpdate.listing_status === "active" && !existing.published_at) {
      listingUpdate.published_at = new Date().toISOString();
    }

    // Update listing
    const { data, error } = await supabaseAdmin
      .from("listings")
      .update(listingUpdate)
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
        message: "Listing updated successfully",
        data,
      }),
      { status: 200 },
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}

// DELETE - Delete listing
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return new Response(JSON.stringify({ error: "Listing ID is required" }), {
        status: 400,
      });
    }

    // Check if listing exists
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("listings")
      .select("id, title")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return new Response(JSON.stringify({ error: "Listing not found" }), {
        status: 404,
      });
    }

    // Delete listing (CASCADE will handle related records)
    const { error } = await supabaseAdmin
      .from("listings")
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
        message: `Listing "${existing.title}" deleted successfully`,
      }),
      { status: 200 },
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}
