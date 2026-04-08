import { supabaseAdmin } from "@/lib/supabase-admin.js";
import { NextResponse } from "next/server";

//  profile fetching
export async function GET(req) {
    try {
        const { searchParams } = new URL(req.url);
        const page = Number(searchParams.get("page")) || 1;
        const limit = Number(searchParams.get("limit")) || 10;
        const from = (page - 1) * limit;
        const to = from + limit - 1;
        const { data, error, count } = await supabaseAdmin
            .from("profiles")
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


/*  POST create user  */
export async function POST(request) {
    try {
        const { display_name, email, phone } = await request.json();

        if (!display_name || !email || !phone) {
            return NextResponse.json(
                { error: "Missing required fields" },
                { status: 400 }
            );
        }

        // 1️⃣ Create user in Supabase Auth
        const { data: authData, error: authError } =
            await supabaseAdmin.auth.admin.createUser({
                email,
                email_confirm: true,
            });

        if (authError) {
            return NextResponse.json(
                { error: authError.message },
                { status: 400 }
            );
        }

        // 2️⃣ Insert into Users table AND return inserted row
        const { data: userData, error: dbError } = await supabaseAdmin
            .from("Users")
            .insert({
                "Display name": display_name,
                Email: email,
                Phone: phone,
            })
            .select()
            .single();


        return NextResponse.json(
            {
                message: "User created successfully",
                user: userData,
                authUser: {
                    id: authData.user.id,
                    email: authData.user.email,
                },
            },
            { status: 201 }
        );
    } catch (err) {
        return NextResponse.json(
            { error: err.message },
            { status: 500 }
        );
    }
}




