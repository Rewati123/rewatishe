import { supabaseAdmin } from "@/lib/supabase-admin.js";

export async function GET(req, { params }) {
    try {
        const { category_id } = await params;
        const { data, error } = await supabaseAdmin
            .from("categories")
            .select("*")
            .eq("category_id", category_id);

        if (error) {
            return new Response(JSON.stringify({ error: error.message }), {
                status: 404,
            });
        }

        return new Response(JSON.stringify({ data }), {
            status: 200,
        });
    } catch (err) {
        return new Response(JSON.stringify({ error: err.message }), {
            status: 500,
        });
    }
}
