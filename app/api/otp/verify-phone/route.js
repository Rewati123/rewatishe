/**
 * API Route: Verify Phone OTP
 * POST /api/otp/verify-phone
 */

import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  getServerUser,
} from "@/lib/supabase-server";

/**
 * Verify Phone OTP
 * @route POST /api/otp/verify-phone
 * @body { phoneNumber: string, otpCode: string }
 */
export async function POST(request) {
  try {
    const { phoneNumber, otpCode } = await request.json();

    // Validate input
    if (!phoneNumber || !otpCode) {
      return NextResponse.json(
        { error: "Phone number and OTP code are required" },
        { status: 400 }
      );
    }

    if (!otpCode.match(/^\d{6}$/)) {
      return NextResponse.json(
        { error: "Invalid OTP code format" },
        { status: 400 }
      );
    }

    // Get authenticated user
    const { user, error: authError } = await getServerUser();
    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const supabase = await createServerSupabaseClient();

    // Fetch the OTP record
    const { data: otpRecord, error: otpError } = await supabase
      .from("phone_otp")
      .select("*")
      .eq("user_id", user.id)
      .eq("phone_number", phoneNumber)
      .eq("verified", false)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (otpError || !otpRecord) {
      return NextResponse.json(
        { error: "No OTP found for this phone number" },
        { status: 404 }
      );
    }

    // Check if OTP has expired
    if (new Date(otpRecord.expires_at) < new Date()) {
      return NextResponse.json(
        { error: "OTP has expired. Please request a new one." },
        { status: 400 }
      );
    }

    // Check max attempts
    if (otpRecord.attempts >= 5) {
      return NextResponse.json(
        {
          error:
            "Maximum verification attempts exceeded. Please request a new OTP.",
        },
        { status: 400 }
      );
    }

    // Verify OTP code
    if (otpRecord.otp_code !== otpCode) {
      // Increment attempts
      await supabase
        .from("phone_otp")
        .update({ attempts: otpRecord.attempts + 1 })
        .eq("id", otpRecord.id);

      return NextResponse.json(
        {
          error: "Invalid OTP code",
          attemptsLeft: 5 - (otpRecord.attempts + 1),
        },
        { status: 400 }
      );
    }

    // OTP is valid - Update user profile
    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        phone: phoneNumber,
        phone_verified: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (updateError) {
      console.error("Profile update error:", updateError);
      return NextResponse.json(
        { error: "Failed to update phone number" },
        { status: 500 }
      );
    }

    // Mark OTP as verified
    await supabase
      .from("phone_otp")
      .update({ verified: true })
      .eq("id", otpRecord.id);

    return NextResponse.json({
      success: true,
      message: "Phone number verified successfully",
    });
  } catch (error) {
    console.error("Verify phone OTP error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
