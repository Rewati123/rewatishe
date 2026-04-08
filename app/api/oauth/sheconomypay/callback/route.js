import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { paymentAccountService } from "@/lib/services/shared/payment-account-service";

/**
 * SheconomyPay OAuth Callback Route
 * Handles the callback from SheconomyPay OAuth and stores the access token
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
      console.error("❌ SheconomyPay OAuth error:", error);
      return NextResponse.redirect(
        "/vendor/settings/payments?error=oauth_denied",
      );
    }

    if (!code || !state) {
      console.error("❌ Missing code or state in SheconomyPay callback");
      return NextResponse.redirect(
        "/vendor/settings/payments?error=invalid_callback",
      );
    }

    // Decode and validate state
    let stateData;
    try {
      stateData = JSON.parse(Buffer.from(state, "base64").toString());
    } catch (err) {
      console.error("❌ Invalid state parameter:", err);
      return NextResponse.redirect(
        "/vendor/settings/payments?error=invalid_state",
      );
    }

    const { shopId, returnUrl, timestamp } = stateData;

    // Check if state is not too old (10 minutes max)
    if (Date.now() - timestamp > 10 * 60 * 1000) {
      console.error("❌ State parameter expired");
      return NextResponse.redirect(
        "/vendor/settings/payments?error=expired_request",
      );
    }

    // Exchange code for access token
    const tokenUrl =
      process.env.SHECONOMYPAY_TOKEN_URL ||
      "https://auth.sheconomypay.com/token";
    const tokenResponse = await fetch(tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${Buffer.from(
          `${process.env.SHECONOMYPAY_CLIENT_ID}:${process.env.SHECONOMYPAY_CLIENT_SECRET}`,
        ).toString("base64")}`,
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: code,
        redirect_uri: process.env.SHECONOMYPAY_REDIRECT_URI,
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text();
      console.error("❌ Failed to exchange code for token:", errorData);
      return NextResponse.redirect(
        "/vendor/settings/payments?error=token_exchange_failed",
      );
    }

    const tokenData = await tokenResponse.json();
    const { access_token, refresh_token, expires_in, merchant_id } = tokenData;

    if (!access_token) {
      console.error("❌ No access token received from SheconomyPay");
      return NextResponse.redirect(
        "/vendor/settings/payments?error=no_access_token",
      );
    }

    // Get account info from SheconomyPay
    let accountInfo = { merchant_id };
    try {
      const apiUrl =
        process.env.SHECONOMYPAY_API_URL || "https://api.sheconomypay.com";
      const accountResponse = await fetch(`${apiUrl}/v1/merchant/profile`, {
        headers: {
          Authorization: `Bearer ${access_token}`,
          "Content-Type": "application/json",
        },
      });

      if (accountResponse.ok) {
        const accountData = await accountResponse.json();
        accountInfo = {
          merchant_id: accountData.id || merchant_id,
          account_name: accountData.business_name || accountData.name,
          email: accountData.email,
          phone: accountData.phone,
          business_type: accountData.business_type,
          currency: accountData.default_currency || "INR",
        };
      }
    } catch (err) {
      console.warn("⚠️ Could not fetch account info:", err.message);
    }

    // Save payment account using service
    const result = await paymentAccountService.connectPaymentAccount(
      shopId,
      "sheconomypay",
      merchant_id || access_token.substring(0, 20), // Use merchant_id or token prefix as account_id
      {
        accessToken: access_token,
        refreshToken: refresh_token,
        expiresAt: expires_in
          ? new Date(Date.now() + expires_in * 1000).toISOString()
          : null,
        metadata: accountInfo,
      },
    );

    if (!result.success) {
      console.error("❌ Failed to save payment account:", result.error);
      return NextResponse.redirect(
        "/vendor/settings/payments?error=save_failed",
      );
    }

    console.log(
      "✅ SheconomyPay OAuth completed successfully for shop:",
      shopId,
    );

    // Redirect back to the return URL with success
    const redirectUrl = new URL(returnUrl, request.url);
    redirectUrl.searchParams.set("success", "sheconomypay_connected");

    return NextResponse.redirect(redirectUrl.toString());
  } catch (error) {
    console.error("❌ SheconomyPay OAuth callback error:", error);
    return NextResponse.redirect(
      "/vendor/settings/payments?error=unexpected_error",
    );
  }
}
