import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export async function GET(request) {
  const supabase = createServerSupabaseClient();
  const requestUrl = new URL(request.url);

  try {
    const { searchParams } = requestUrl;
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const error = searchParams.get("error");

    // Handle OAuth errors
    if (error) {
      console.error("Cashfree OAuth error:", error);
      return NextResponse.redirect(
        new URL("/vendor/settings?error=oauth_denied", requestUrl.origin)
      );
    }

    // Validate required parameters
    if (!code || !state) {
      return NextResponse.redirect(
        new URL("/vendor/settings?error=invalid_callback", requestUrl.origin)
      );
    }

    // Decode state
    let stateData;
    try {
      stateData = JSON.parse(Buffer.from(state, "base64").toString());
    } catch (err) {
      console.error("Invalid state parameter:", err);
      return NextResponse.redirect(
        new URL("/vendor/settings?error=invalid_state", requestUrl.origin)
      );
    }

    const { shopId, returnUrl, timestamp } = stateData;

    // Check state expiration (10 minutes)
    if (Date.now() - timestamp > 600000) {
      return NextResponse.redirect(
        new URL("/vendor/settings?error=expired_request", requestUrl.origin)
      );
    }

    // Exchange code for tokens
    const tokenResponse = await fetch(
      `${
        process.env.CASHFREE_ENV === "production"
          ? "https://api.cashfree.com"
          : "https://sandbox.cashfree.com"
      }/api/v2/oauth/token`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-client-id": process.env.CASHFREE_CLIENT_ID,
          "x-client-secret": process.env.CASHFREE_CLIENT_SECRET,
        },
        body: JSON.stringify({
          grant_type: "authorization_code",
          code: code,
        }),
      }
    );

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json();
      console.error("Token exchange failed:", errorData);
      return NextResponse.redirect(
        new URL("/vendor/settings?error=token_failed", requestUrl.origin)
      );
    }

    const { access_token, refresh_token } = await tokenResponse.json();

    // Fetch merchant details using access token
    let merchantId = "cashfree_merchant";
    try {
      const merchantResponse = await fetch(
        `${
          process.env.CASHFREE_ENV === "production"
            ? "https://api.cashfree.com"
            : "https://sandbox.cashfree.com"
        }/api/v2/merchant/details`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${access_token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (merchantResponse.ok) {
        const merchantData = await merchantResponse.json();
        merchantId = merchantData.merchant_id || merchantData.id || merchantId;
      }
    } catch (merchantError) {
      console.warn("Could not fetch merchant details:", merchantError);
      // Continue with default merchant ID
    }

    // Save tokens to database
    const { error: dbError } = await supabase
      .from("shop_payment_accounts")
      .upsert(
        {
          shop_id: shopId,
          provider: "cashfree",
          merchant_id: merchantId,
          access_token,
          refresh_token,
          status: "connected",
          connected_at: new Date(),
          last_sync_at: new Date(),
          metadata: { oauth_connected: true },
        },
        {
          onConflict: "shop_id,provider",
          ignoreDuplicates: false,
        }
      );

    if (dbError) throw dbError;

    // Successful redirect
    const successUrl = new URL(returnUrl, requestUrl.origin);
    successUrl.searchParams.set("payment_connected", "cashfree");
    return NextResponse.redirect(successUrl.toString());
  } catch (error) {
    console.error("Cashfree callback error:", error);
    return NextResponse.redirect(
      new URL("/vendor/settings?error=processing_error", requestUrl.origin)
    );
  }
}
