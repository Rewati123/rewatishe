// app/api/oauth/paypal/start/route.js
import { NextResponse } from "next/server";
import fetch from "node-fetch";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const shopId = searchParams.get("shop_id");
    const host = request.headers.get("host");
    const protocol = request.headers.get("x-forwarded-proto") || "http";
    const baseUrl = `${protocol}://${host}`;

    if (!shopId) {
      return NextResponse.json(
        { error: "Missing shop_id parameter" },
        { status: 400 }
      );
    }

    // Construct callback URL - must be HTTPS in production
    const returnUrl = new URL("/api/oauth/paypal/callback", baseUrl);
    returnUrl.searchParams.set("shop_id", shopId);

    const env = process.env.PAYPAL_ENVIRONMENT || "sandbox";
    const apiBase =
      env === "live"
        ? "https://api-m.paypal.com"
        : "https://api-m.sandbox.paypal.com";

    // Get platform access token
    const tokenRes = await fetch(`${apiBase}/v1/oauth2/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${Buffer.from(
          `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
        ).toString("base64")}`,
      },
      body: "grant_type=client_credentials",
    });

    if (!tokenRes.ok) {
      const error = await tokenRes.text();
      throw new Error(`Token fetch failed: ${error}`);
    }

    const { access_token } = await tokenRes.json();

    // Prepare partner referral payload
    const referralPayload = {
      tracking_id: shopId,
      operations: [
        {
          operation: "API_INTEGRATION",
          api_integration_preference: {
            rest_api_integration: {
              integration_method: "PAYPAL",
              integration_type: "THIRD_PARTY",
              third_party_details: {
                features: ["PAYMENT", "REFUND", "PARTNER_FEE"],
              },
            },
          },
        },
      ],
      products: ["PPCP"],
      partner_config_override: {
        return_url: returnUrl.toString(),
        // Only include partner_logo_url if you have a valid, absolute HTTPS URL
        ...(process.env.PAYPAL_PARTNER_LOGO_URL
          ? {
              partner_logo_url: process.env.PAYPAL_PARTNER_LOGO_URL,
            }
          : {}),
      },
      legal_consents: [
        {
          type: "SHARE_DATA_CONSENT",
          granted: true,
        },
      ],
    };

    console.log(
      "Sending referral payload:",
      JSON.stringify(referralPayload, null, 2)
    );

    // Generate partner referral
    const referralRes = await fetch(
      `${apiBase}/v2/customer/partner-referrals`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${access_token}`,
        },
        body: JSON.stringify(referralPayload),
      }
    );

    if (!referralRes.ok) {
      const error = await referralRes.json();
      console.error("PayPal referral error details:", error);
      throw new Error(
        `Referral creation failed: ${error.message || "Unknown error"}`
      );
    }

    const { links } = await referralRes.json();
    const actionUrl = links.find((l) => l.rel === "action_url")?.href;

    if (!actionUrl) {
      throw new Error("No action URL returned from PayPal");
    }

    return NextResponse.redirect(actionUrl);
  } catch (err) {
    console.error("PayPal onboarding error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to initiate PayPal onboarding" },
      { status: 500 }
    );
  }
}
