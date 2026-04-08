import { NextResponse } from "next/server";

/**
 * Razorpay OAuth Start Route
 * Redirects user to Razorpay OAuth authorization page
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const shopId = searchParams.get("shop_id");
    const returnUrl =
      searchParams.get("return_url") || "/vendor/settings/payments";

    if (!shopId) {
      return NextResponse.json(
        { error: "Shop ID is required" },
        { status: 400 }
      );
    }

    // Validate environment variables
    const clientId = process.env.RAZORPAY_CLIENT_ID;
    const redirectUri = process.env.RAZORPAY_REDIRECT_URI;

    if (!clientId || !redirectUri) {
      console.error("Missing Razorpay OAuth configuration");
      return NextResponse.json(
        { error: "OAuth not configured for Razorpay" },
        { status: 500 }
      );
    }

    // Generate state parameter for CSRF protection
    const state = Buffer.from(
      JSON.stringify({
        shopId,
        returnUrl,
        timestamp: Date.now(),
      })
    ).toString("base64");

    // Build Razorpay OAuth URL
    const razorpayOAuthUrl = new URL("https://auth.razorpay.com/authorize");
    razorpayOAuthUrl.searchParams.set("client_id", clientId);
    razorpayOAuthUrl.searchParams.set("redirect_uri", redirectUri);
    razorpayOAuthUrl.searchParams.set("response_type", "code");
    razorpayOAuthUrl.searchParams.set("state", state);
    razorpayOAuthUrl.searchParams.set("scope", "read_write"); // Adjust scope as needed

    console.log(
      "🔗 Redirecting to Razorpay OAuth:",
      razorpayOAuthUrl.toString()
    );

    // Redirect to Razorpay OAuth
    return NextResponse.redirect(razorpayOAuthUrl.toString());
  } catch (error) {
    console.error("❌ Razorpay OAuth start error:", error);
    return NextResponse.json(
      { error: "Failed to initiate Razorpay OAuth" },
      { status: 500 }
    );
  }
}
