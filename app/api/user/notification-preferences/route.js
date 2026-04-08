/**
 * API Route: Update User Notification Preferences
 * Updates user notification preferences for various channels including push notifications
 */

import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function PATCH(request) {
  try {
    const body = await request.json();
    const { userId, preferences } = body;

    if (!userId || !preferences) {
      return NextResponse.json(
        { error: "Missing userId or preferences" },
        { status: 400 }
      );
    }

    // Create Supabase client - await cookies() in Next.js 15
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              );
            } catch {
              // Handle errors in middleware/server components
            }
          },
        },
      }
    );

    // Get current user to verify authorization
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify user is updating their own preferences
    if (user.id !== userId) {
      return NextResponse.json(
        { error: "Forbidden: Can only update your own preferences" },
        { status: 403 }
      );
    }

    // Update user profile with notification preferences
    const { data, error } = await supabase
      .from("profiles")
      .update({
        notification_preferences: preferences,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)
      .select();

    if (error) {
      console.error("Failed to update notification preferences:", error);
      return NextResponse.json(
        { error: "Failed to update preferences" },
        { status: 500 }
      );
    }

    console.log("✅ Notification preferences updated for user:", userId);

    return NextResponse.json({
      success: true,
      message: "Notification preferences updated successfully",
      data: data[0],
    });
  } catch (error) {
    console.error("Error updating notification preferences:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
