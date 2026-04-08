/**
 * API Route: Send Email OTP via OneSignal
 * POST /api/otp/send-email
 */

import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  getServerSession,
} from "@/lib/supabase-server";

const ONESIGNAL_APP_ID =
  process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID ||
  "d43662df-5e0b-46eb-9ee1-258220fc7e4b";
const ONESIGNAL_REST_API_KEY = process.env.ONESIGNAL_REST_API_KEY;

/**
 * Generate a 6-digit OTP code
 */
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Send email via OneSignal
 */
async function sendOneSignalEmail(email, otpCode) {
  const payload = {
    app_id: ONESIGNAL_APP_ID,
    include_email_tokens: [email],
    email_subject: "Verify Your Email - Sheconomy",
    email_body: `
      <html>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">Sheconomy</h1>
          </div>
          <div style="background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px;">
            <h2 style="color: #1f2937; margin-top: 0;">Verify Your Email Address</h2>
            <p style="color: #4b5563; font-size: 16px;">Please use the following verification code to complete your registration:</p>
            <div style="background: white; border: 2px solid #667eea; border-radius: 8px; padding: 20px; text-align: center; margin: 30px 0;">
              <h1 style="color: #667eea; font-size: 42px; letter-spacing: 8px; margin: 0;">${otpCode}</h1>
            </div>
            <p style="color: #6b7280; font-size: 14px;">This code will expire in 10 minutes.</p>
            <p style="color: #6b7280; font-size: 14px;">If you didn't request this code, please ignore this email.</p>
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
            <p style="color: #9ca3af; font-size: 12px; text-align: center;">
              © ${new Date().getFullYear()} Sheconomy. All rights reserved.
            </p>
          </div>
        </body>
      </html>
    `,
  };

  const response = await fetch("https://onesignal.com/api/v1/notifications", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${ONESIGNAL_REST_API_KEY}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OneSignal API error: ${error}`);
  }

  return await response.json();
}

/**
 * Send Email OTP
 * @route POST /api/otp/send-email
 * @body { email: string }
 */
export async function POST(request) {
  try {
    const { email } = await request.json();

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();

    // Retrieve session; require session for sending OTP
    const { session, error: sessionError } = await getServerSession();
    if (sessionError || !session) {
      console.error("Server auth error:", sessionError);
      return NextResponse.json(
        { error: "Auth session missing" },
        { status: 401 }
      );
    }

    const user = session.user;

    // Check if user already has a verified email
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("email, email_verified")
      .eq("id", user.id)
      .single();

    if (profileError && profileError.code !== "PGRST116") {
      console.error("Profile fetch error:", profileError);
      return NextResponse.json(
        { error: "Failed to verify user profile" },
        { status: 500 }
      );
    }

    // If user already has a verified email, don't allow changes
    if (profile?.email && profile?.email_verified) {
      return NextResponse.json(
        { error: "Email is already verified and cannot be changed" },
        { status: 400 }
      );
    }

    // Check for recent OTP requests (rate limiting - 1 request per 60 seconds)
    const { data: recentOTP } = await supabase
      .from("email_otp")
      .select("created_at")
      .eq("email", email)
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
    const { error: insertError } = await supabase.from("email_otp").insert({
      email: email,
      otp_code: otpCode,
      user_id: user?.id || null,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(), // 10 minutes
    });

    if (insertError) {
      console.error("OTP insert error:", insertError);
      return NextResponse.json(
        { error: "Failed to generate OTP" },
        { status: 500 }
      );
    }

    // Send OTP via OneSignal
    try {
      await sendOneSignalEmail(email, otpCode);

      return NextResponse.json({
        success: true,
        message: "OTP sent successfully to your email",
      });
    } catch (oneSignalError) {
      console.error("OneSignal error:", oneSignalError);

      // Clean up the OTP record if email failed
      await supabase
        .from("email_otp")
        .delete()
        .eq("user_id", user.id)
        .eq("email", email)
        .eq("otp_code", otpCode);

      return NextResponse.json(
        { error: "Failed to send OTP email. Please try again." },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Send email OTP error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
