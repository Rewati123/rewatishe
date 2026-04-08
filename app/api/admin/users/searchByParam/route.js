import { supabaseAdmin } from "@/lib/supabase-admin.js";
import { NextResponse } from 'next/server'

export async function GET(req) {
    // C:\Users\Web-Developer\Desktop\sheconomy\sheconomy\app\api\admin\users\searchByParam\route.js
    const { searchParams } = new URL(req.url)
    const query = searchParams.get('query')
    if (!query) {
        return NextResponse.json(
            { message: 'Query param is required', data: [] },
            { status: 400 }
        )
    }

    const { data, error } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .ilike('username', `%${query}%`) // 🔹 contains words
    if (error) {
        return NextResponse.json(
            { message: error.message, data: [] },
            { status: 500 }
        )
    }
    return NextResponse.json(
        { count: data.length, data },
        { status: 200 }
    )
}