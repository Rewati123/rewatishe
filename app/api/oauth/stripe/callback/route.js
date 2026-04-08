import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import paymentAccountService from "@/lib/services/shared/payment-account-service";

/**
 * Stripe OAuth Callback Route
 * Handles the callback from Stripe OAuth and stores the access token
 */
export async function GET(request) {
  const supabase = await createServerSupabaseClient();

  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const error = searchParams.get("error");

    // Handle OAuth error
    if (error) {
      console.error("❌ Stripe OAuth error:", error);
      return NextResponse.redirect(
        new URL("/vendor/settings?error=oauth_denied", request.url).toString()
      );
    }

    if (!code || !state) {
      console.error("❌ Missing code or state in Stripe callback");
      return NextResponse.redirect(
        new URL(
          "/vendor/settings/payments?error=invalid_callback",
          request.url
        ).toString()
      );
    }

    // Decode and validate state
    let stateData;
    try {
      stateData = JSON.parse(Buffer.from(state, "base64").toString());
    } catch (err) {
      console.error("❌ Invalid state parameter:", err);
      return NextResponse.redirect(
        new URL("/vendor/settings?error=invalid_state", request.url).toString()
      );
    }

    const { shopId, returnUrl, timestamp } = stateData;

    // Check if state is not too old (10 minutes max)
    if (Date.now() - timestamp > 10 * 60 * 1000) {
      console.error("❌ State parameter expired");
      return NextResponse.redirect(
        new URL(
          "/vendor/settings?error=expired_request",
          request.url
        ).toString()
      );
    }

    // Exchange code for access token
    const tokenResponse = await fetch(
      "https://connect.stripe.com/oauth/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code: code,
          client_id: process.env.STRIPE_CLIENT_ID,
          client_secret: process.env.STRIPE_CLIENT_SECRET,
        }),
      }
    );

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text();
      console.error("❌ Failed to exchange code for token:", errorData);
      return NextResponse.redirect(
        new URL(
          "/vendor/settings?error=token_exchange_failed",
          request.url
        ).toString()
      );
    }

    const tokenData = await tokenResponse.json();
    const {
      access_token,
      refresh_token,
      stripe_user_id,
      stripe_publishable_key,
    } = tokenData;

    if (!access_token || !stripe_user_id) {
      console.error("❌ No access token or user ID received from Stripe");
      return NextResponse.redirect(
        new URL(
          "/vendor/settings?error=no_access_token",
          request.url
        ).toString()
      );
    }

    // Get account info from Stripe
    let accountInfo = { account_id: stripe_user_id };
    try {
      const accountResponse = await fetch(
        `https://api.stripe.com/v1/accounts/${stripe_user_id}`,
        {
          headers: {
            Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
        }
      );

      if (accountResponse.ok) {
        const accountData = await accountResponse.json();
        accountInfo = {
          account_id: stripe_user_id,
          account_name:
            accountData.display_name || accountData.business_profile?.name,
          email: accountData.email,
          country: accountData.country,
          business_type: accountData.business_type,
          charges_enabled: accountData.charges_enabled,
          payouts_enabled: accountData.payouts_enabled,
          publishable_key: stripe_publishable_key,
        };
      }
    } catch (err) {
      console.warn("⚠️ Could not fetch account info:", err.message);
    }

    // Save payment account using service
    const result = await paymentAccountService.connectPaymentAccount({
      supabase,
      shopId,
      provider: "stripe",
      accessToken: access_token,
      refreshToken: refresh_token,
      accountInfo,
    });

    if (!result.success) {
      console.error("❌ Failed to save payment account:", result.error);
      return NextResponse.redirect(
        new URL("/vendor/settings?error=save_failed", request.url).toString()
      );
    }

    console.log("✅ Stripe OAuth completed successfully for shop:", shopId);

    // Redirect back to the return URL with success
    const redirectUrl = new URL(returnUrl, request.url);
    redirectUrl.searchParams.set("success", "stripe_connected");

    return NextResponse.redirect(redirectUrl.toString());
  } catch (error) {
    console.error("❌ Stripe OAuth callback error:", error);
    return NextResponse.redirect(
      new URL("/vendor/settings?error=unexpected_error", request.url).toString()
    );
  }
}
