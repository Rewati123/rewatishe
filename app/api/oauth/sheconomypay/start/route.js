import { NextResponse } from "next/server";

/**
 * SheconomyPay OAuth Start Route
 * Redirects user to SheconomyPay OAuth authorization page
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
        { status: 400 },
      );
    }

    // Validate environment variables
    const clientId = process.env.SHECONOMYPAY_CLIENT_ID;
    const redirectUri = process.env.SHECONOMYPAY_REDIRECT_URI;

    if (!clientId || !redirectUri) {
      console.error("Missing SheconomyPay OAuth configuration");
      return NextResponse.json(
        { error: "OAuth not configured for SheconomyPay" },
        { status: 500 },
      );
    }

    // Generate state parameter for CSRF protection
    const state = Buffer.from(
      JSON.stringify({
        shopId,
        returnUrl,
        timestamp: Date.now(),
      }),
    ).toString("base64");

    // Build SheconomyPay OAuth URL
    const sheconomyPayOAuthUrl = new URL(
      process.env.SHECONOMYPAY_OAUTH_URL ||
        "https://auth.sheconomypay.com/authorize",
    );
    sheconomyPayOAuthUrl.searchParams.set("client_id", clientId);
    sheconomyPayOAuthUrl.searchParams.set("redirect_uri", redirectUri);
    sheconomyPayOAuthUrl.searchParams.set("response_type", "code");
    sheconomyPayOAuthUrl.searchParams.set("state", state);
    sheconomyPayOAuthUrl.searchParams.set(
      "scope",
      "payments:read payments:write",
    ); // Adjust scope as needed

    console.log(
      "🔗 Redirecting to SheconomyPay OAuth:",
      sheconomyPayOAuthUrl.toString(),
    );

    // Redirect to SheconomyPay OAuth
    return NextResponse.redirect(sheconomyPayOAuthUrl.toString());
  } catch (error) {
    console.error("❌ SheconomyPay OAuth start error:", error);
    return NextResponse.json(
      { error: "Failed to initiate SheconomyPay OAuth" },
      { status: 500 },
    );
  }
}
