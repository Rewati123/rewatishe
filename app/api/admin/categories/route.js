import { supabaseAdmin } from "@/lib/supabase-admin.js";



export async function GET(req) {
    try {
        const { searchParams } = new URL(req.url);
        const page = Number(searchParams.get("page")) || 1;
        const limit = Number(searchParams.get("limit")) || 10;
        const from = (page - 1) * limit;
        const to = from + limit - 1;
        const { data, error, count } = await supabaseAdmin
            .from("categories")
            .select("*", { count: "exact" })
            .range(from, to);
        if (error) {
            return new Response(
                JSON.stringify({ error: error.message }),
                { status: 500 }
            );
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
        return new Response(
            JSON.stringify({ error: err.message }),
            { status: 500 }
        );
    }
}



/** Upload image to Supabase storage and return public URL
 */
export async function uploadImageToSupabase({
    file,          // File | Blob | Buffer
    folder = "",   // e.g. "categories/icons"
    fileName,      // e.g. "icon.png"
    contentType,   // e.g. "image/png"
}) {
    console.log("called uploadImageToSupabase")
    const path = `${folder}/${Date.now()}-${fileName}`;

    const { error } = await supabaseAdmin.storage
        .from("listing-images")
        .upload(path, file, {
            contentType,
            upsert: false,
        });
    if (error) {
        throw new Error(error.message);
    }

    const { data } = supabaseAdmin.storage
        .from("listing-images")
        .getPublicUrl(path);

    return data.publicUrl;
}


/* =======================
   POST: Create Category
======================= */
export async function POST(req) {
    try {
        const body = await req.json();

        const {
            category,
            description = null,
            parent_id = null,

            seo_name = null,
            seo_path = null,
            meta_keywords = null,
            meta_description = null,
            page_title = null,

            lang_code = "en",
            status = "A",

            main_pair = {},
            category_meta = {},

            position = 0,
        } = body;

        /* 🔒 Required validation */
        if (!category || category.trim().length === 0) {
            return new Response(
                JSON.stringify({ error: "Category name is required" }),
                { status: 400 }
            );
        }

        /* 🧠 Optional hierarchy handling */
        let level = 0;
        let id_path = null;

        if (parent_id) {
            const { data: parent, error: parentError } = await supabaseAdmin
                .from("categories")
                .select("id_path, level")
                .eq("category_id", parent_id)
                .single();

            if (parentError || !parent) {
                return new Response(
                    JSON.stringify({ error: "Invalid parent category" }),
                    { status: 400 }
                );
            }

            level = parent.level + 1;
            id_path = parent.id_path
                ? `${parent.id_path}/${parent_id}`
                : parent_id;
        }

        /* 🧾 Insert category */
        const { data, error } = await supabaseAdmin
            .from("categories")
            .insert([
                {
                    category,
                    description,
                    parent_id,

                    level,
                    id_path,
                    position,

                    seo_name,
                    seo_path,
                    meta_keywords,
                    meta_description,
                    page_title,

                    lang_code,
                    status,

                    main_pair,
                    category_meta,
                },
            ])
            .select()
            .single();

        if (error) {
            return new Response(JSON.stringify({ error: error.message }), {
                status: 500,
            });
        }

        return new Response(
            JSON.stringify({
                message: "Category created successfully",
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


/* =======================
   PUT: Update Category
======================= */
export async function PUT(req) {
    try {
        const body = await req.json();

        const {
            category_id,          // ✅ required — identifies which row to update
            category,
            description,
            parent_id,
            seo_name,
            seo_path,
            meta_keywords,
            meta_description,
            page_title,
            status,
            position,
            category_image_url,
        } = body;

        if (!category_id) {
            return new Response(
                JSON.stringify({ error: "category_id is required" }),
                { status: 400 }
            );
        }

        if (!category || category.trim().length === 0) {
            return new Response(
                JSON.stringify({ error: "Category name is required" }),
                { status: 400 }
            );
        }

        // Build only the fields that were actually sent
        const updates = {};
        if (category !== undefined)           updates.category = category;
        if (description !== undefined)        updates.description = description;
        if (parent_id !== undefined)          updates.parent_id = parent_id || null;
        if (seo_name !== undefined)           updates.seo_name = seo_name;
        if (seo_path !== undefined)           updates.seo_path = seo_path;
        if (meta_keywords !== undefined)      updates.meta_keywords = meta_keywords;
        if (meta_description !== undefined)   updates.meta_description = meta_description;
        if (page_title !== undefined)         updates.page_title = page_title;
        if (status !== undefined)             updates.status = status;
        if (position !== undefined)           updates.position = position;
        if (category_image_url !== undefined) updates.category_image_url = category_image_url;

        const { data, error } = await supabaseAdmin
            .from("categories")
            .update(updates)
            .eq("category_id", category_id)
            .select()
            .single();

        if (error) {
            return new Response(JSON.stringify({ error: error.message }), {
                status: 500,
            });
        }

        return new Response(
            JSON.stringify({
                message: "Category updated successfully",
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



