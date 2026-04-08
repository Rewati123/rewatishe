import { NextResponse } from "next/server";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const shopId = searchParams.get("shop_id");
    const returnUrl = searchParams.get("return_url") || "/vendor/dashboard";

    // Validate required parameters
    if (!shopId) {
      return NextResponse.json(
        { error: "Shop ID is required" },
        { status: 400 }
      );
    }

    // Validate environment variables
    const clientId = process.env.CASHFREE_CLIENT_ID;
    const clientSecret = process.env.CASHFREE_CLIENT_SECRET;
    const redirectUri = process.env.CASHFREE_REDIRECT_URI;
    const env = process.env.CASHFREE_ENV || "sandbox"; // 'sandbox' or 'production'

    if (!clientId || !clientSecret || !redirectUri) {
      console.error("Missing Cashfree OAuth configuration");
      return NextResponse.json(
        { error: "Payment gateway not configured" },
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

    // Build Cashfree OAuth URL
    const baseUrl =
      env === "production"
        ? "https://api.cashfree.com"
        : "https://sandbox.cashfree.com";

    const cashfreeOAuthUrl = new URL(`${baseUrl}/pg/oauth/authorize`);
    cashfreeOAuthUrl.searchParams.set("client_id", clientId);
    cashfreeOAuthUrl.searchParams.set("redirect_uri", redirectUri);
    cashfreeOAuthUrl.searchParams.set("response_type", "code");
    cashfreeOAuthUrl.searchParams.set("state", state);
    cashfreeOAuthUrl.searchParams.set("scope", "settlements"); // Required for vendor payouts

    console.log("Redirecting to Cashfree OAuth:", cashfreeOAuthUrl.toString());

    // Redirect to Cashfree OAuth
    return NextResponse.redirect(cashfreeOAuthUrl.toString());
  } catch (error) {
    console.error("Cashfree OAuth start error:", error);
    return NextResponse.json(
      { error: "Failed to initiate payment gateway connection" },
      { status: 500 }
    );
  }
}
