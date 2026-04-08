/**
 * API Route: Send Phone OTP via Twilio
 * POST /api/otp/send-phone
 */

import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  getServerSession,
} from "@/lib/supabase-server";
import twilio from "twilio";

const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

/**
 * Generate a 6-digit OTP code
 */
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Send Phone OTP
 * @route POST /api/otp/send-phone
 * @body { phoneNumber: string }
 */
export async function POST(request) {
  try {
    const { phoneNumber } = await request.json();

    // Validate phone number format
    if (!phoneNumber || !phoneNumber.match(/^\+[1-9]\d{1,14}$/)) {
      return NextResponse.json(
        {
          error:
            "Invalid phone number format. Use E.164 format (e.g., +919876543210)",
        },
        { status: 400 }
      );
    }

    // Get server-side Supabase client for API routes
    const supabase = await createServerSupabaseClient();

    // Retrieve session; require session for sending OTP
    const { session, error: sessionError } = await getServerSession();
    if (sessionError || !session) {
      console.error("API route auth error:", sessionError);
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const user = session.user;

    // Check if user already has a verified phone number
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("phone, phone_verified")
      .eq("id", user.id)
      .single();

    if (profileError && profileError.code !== "PGRST116") {
      console.error("Profile fetch error:", profileError);
      return NextResponse.json(
        { error: "Failed to verify user profile" },
        { status: 500 }
      );
    }

    // If user already has a verified phone, don't allow changes
    if (profile?.phone && profile?.phone_verified) {
      return NextResponse.json(
        { error: "Phone number is already verified and cannot be changed" },
        { status: 400 }
      );
    }

    // Check for recent OTP requests (rate limiting - 1 request per 60 seconds)
    const { data: recentOTP } = await supabase
      .from("phone_otp")
      .select("created_at")
      .eq("user_id", user.id)
      .eq("phone_number", phoneNumber)
      .gte("created_at", new Date(Date.now() - 60000).toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (recentOTP) {
      const timeLeft =
        60 -
        Math.floor(
          (Date.now() - new Date(recentOTP.created_at).getTime()) / 1000
        );
      return NextResponse.json(
        {
          error: `Please wait ${timeLeft} seconds before requesting a new OTP`,
        },
        { status: 429 }
      );
    }

    // Generate OTP
    const otpCode = generateOTP();

    // Store OTP in database
    const { error: insertError } = await supabase.from("phone_otp").insert({
      phone_number: phoneNumber,
      otp_code: otpCode,
      user_id: user.id,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(), // 10 minutes
    });

    if (insertError) {
      console.error("OTP insert error:", insertError);
      return NextResponse.json(
        { error: "Failed to generate OTP" },
        { status: 500 }
      );
    }

    // Send OTP via Twilio
    try {
      await twilioClient.messages.create({
        body: `Your Sheconomy verification code is: ${otpCode}. Valid for 10 minutes.`,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: phoneNumber,
      });

      return NextResponse.json({
        success: true,
        message: "OTP sent successfully",
      });
    } catch (twilioError) {
      console.error("Twilio error:", twilioError);

      // Clean up the OTP record if SMS failed
      await supabase
        .from("phone_otp")
        .delete()
        .eq("user_id", user.id)
        .eq("phone_number", phoneNumber)
        .eq("otp_code", otpCode);

      return NextResponse.json(
        {
          error:
            "Failed to send OTP. Please check the phone number and try again.",
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Send phone OTP error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
