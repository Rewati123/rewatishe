import { NextResponse } from "next/server";

/**
 * Stripe OAuth Start Route
 * Redirects user to Stripe OAuth authorization page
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
    const clientId = process.env.STRIPE_CLIENT_ID;
    const redirectUri = process.env.STRIPE_REDIRECT_URI;

    if (!clientId || !redirectUri) {
      console.error("Missing Stripe OAuth configuration");
      return NextResponse.json(
        { error: "OAuth not configured for Stripe" },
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

    // Build Stripe OAuth URL
    const stripeOAuthUrl = new URL(
      "https://connect.stripe.com/oauth/authorize"
    );
    stripeOAuthUrl.searchParams.set("client_id", clientId);
    stripeOAuthUrl.searchParams.set("redirect_uri", redirectUri);
    stripeOAuthUrl.searchParams.set("response_type", "code");
    stripeOAuthUrl.searchParams.set("state", state);
    stripeOAuthUrl.searchParams.set("scope", "read_write"); // Adjust scope as needed

    console.log("🔗 Redirecting to Stripe OAuth:", stripeOAuthUrl.toString());

    // Redirect to Stripe OAuth
    return NextResponse.redirect(stripeOAuthUrl.toString());
  } catch (error) {
    console.error("❌ Stripe OAuth start error:", error);
    return NextResponse.json(
      { error: "Failed to initiate Stripe OAuth" },
      { status: 500 }
    );
  }
}
