// app/api/oauth/paypal/callback/route.js
import { NextResponse } from "next/server";
import fetch from "node-fetch";

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const host = request.headers.get("host");
    const protocol = request.headers.get("x-forwarded-proto") || "http";
    const baseUrl = `${protocol}://${host}`;

    // Extract parameters
    const shopId = url.searchParams.get("shop_id");
    const merchantId = url.searchParams.get("merchantIdInPayPal");
    const authCode = url.searchParams.get("code");
    const sharedId = url.searchParams.get("sharedId");
    const permissionsGranted = url.searchParams.get("permissionsGranted");
    const accountStatus = url.searchParams.get("accountStatus");

    console.log("PayPal Callback Parameters:", {
      shopId,
      merchantId,
      hasAuthCode: !!authCode,
      hasSharedId: !!sharedId,
      permissionsGranted,
      accountStatus,
    });

    // Validate required parameters
    if (!shopId || !merchantId) {
      throw new Error("Missing required parameters: shopId or merchantId");
    }

    // 1. Store the initial merchant association
    console.log("Storing merchant association", { shopId, merchantId });
    // await storeMerchantAssociation(shopId, merchantId);

    let status = "pending";
    let credentials = null;

    // 2. Handle credential exchange if available (JS flow)
    if (authCode && sharedId) {
      console.log("Exchanging auth code for credentials");
      credentials = await exchangePayPalAuthCode(authCode, sharedId);

      // Store the obtained credentials
      console.log("Storing PayPal credentials", { shopId, merchantId });
      // await storePayPalCredentials(shopId, credentials);

      status = "connected";
    }
    // 3. Handle redirect flow (no immediate credentials)
    else if (
      permissionsGranted === "true" &&
      accountStatus === "BUSINESS_ACCOUNT"
    ) {
      console.log(
        "Onboarding appears complete - fetching credentials via partner API"
      );

      try {
        // Get partner access token
        const partnerToken = await getPartnerAccessToken();

        // Fetch merchant credentials using partner API
        credentials = await getMerchantCredentials(partnerToken, merchantId);

        // Store the obtained credentials
        console.log("Storing PayPal credentials via partner API", {
          shopId,
          merchantId,
        });
        // await storePayPalCredentials(shopId, credentials);

        status = "connected";
      } catch (err) {
        console.error("Failed to fetch credentials via partner API:", err);
        status = "needs_verification";
      }
    }

    // 4. Redirect back to application with status
    const redirectUrl = new URL("/vendor/settings/payments", baseUrl);
    redirectUrl.searchParams.set("shop_id", shopId);
    redirectUrl.searchParams.set("paypal_status", status);
    redirectUrl.searchParams.set("merchant_id", merchantId);

    console.log("Redirecting to:", redirectUrl.toString());
    return NextResponse.redirect(redirectUrl);
  } catch (err) {
    console.error("PayPal callback error:", err);

    const url = new URL(request.url);
    const shopId = url.searchParams.get("shop_id");
    const host = request.headers.get("host");
    const protocol = request.headers.get("x-forwarded-proto") || "http";
    const baseUrl = `${protocol}://${host}`;

    const errorUrl = new URL("/vendor/settings/payments", baseUrl);
    errorUrl.searchParams.set("shop_id", shopId || "unknown");
    errorUrl.searchParams.set(
      "paypal_error",
      err.message || "processing_failed"
    );

    return NextResponse.redirect(errorUrl);
  }
}

// Helper function to get partner access token
async function getPartnerAccessToken() {
  const env = process.env.PAYPAL_ENVIRONMENT || "sandbox";
  const apiBase =
    env === "live"
      ? "https://api-m.paypal.com"
      : "https://api-m.sandbox.paypal.com";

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
    throw new Error(`Partner token fetch failed: ${error}`);
  }

  const tokenData = await tokenRes.json();
  return tokenData.access_token;
}

// Helper function to get merchant credentials via partner API
async function getMerchantCredentials(partnerToken, merchantId) {
  const env = process.env.PAYPAL_ENVIRONMENT || "sandbox";
  const apiBase =
    env === "live"
      ? "https://api-m.paypal.com"
      : "https://api-m.sandbox.paypal.com";

  const partnerMerchantId = process.env.PAYPAL_MERCHANT_ID;

  const url = `${apiBase}/v1/customer/partners/${partnerMerchantId}/merchant-integrations/${merchantId}`;

  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${partnerToken}`,
    },
  });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(`Merchant credentials fetch failed: ${error}`);
  }

  const data = await res.json();

  // Find the OAuth2 credentials in the response
  const oauthIntegration = data.oauth_integrations?.find(
    (integration) => integration.integration_type === "OAUTH2"
  );

  if (!oauthIntegration || !oauthIntegration.oauth_third_party) {
    throw new Error("No OAuth2 credentials found for merchant");
  }

  return {
    clientId: oauthIntegration.oauth_third_party.client_id,
    clientSecret: oauthIntegration.oauth_third_party.client_secret,
  };
}

// Existing function for JS flow
async function exchangePayPalAuthCode(authCode, sharedId) {
  const env = process.env.PAYPAL_ENVIRONMENT || "sandbox";
  const apiBase =
    env === "live"
      ? "https://api-m.paypal.com"
      : "https://api-m.sandbox.paypal.com";

  // 1. Exchange auth code for access token
  const tokenRes = await fetch(`${apiBase}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${sharedId}:`).toString("base64")}`,
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code: authCode,
    }),
  });

  if (!tokenRes.ok) {
    const error = await tokenRes.text();
    throw new Error(`Token exchange failed: ${error}`);
  }

  const tokenData = await tokenRes.json();
  if (!tokenData.access_token) {
    throw new Error("No access token received");
  }

  // 2. Get merchant credentials
  const credentialsRes = await fetch(
    `${apiBase}/v1/customer/partners/${process.env.PAYPAL_MERCHANT_ID}/merchant-integrations/credentials`,
    {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    }
  );

  if (!credentialsRes.ok) {
    const error = await credentialsRes.text();
    throw new Error(`Credentials fetch failed: ${error}`);
  }

  const credentials = await credentialsRes.json();

  return {
    accessToken: tokenData.access_token,
    refreshToken: tokenData.refresh_token,
    expiresIn: tokenData.expires_in,
    clientId: credentials.client_id,
    clientSecret: credentials.client_secret,
    merchantId: credentials.merchant_id,
  };
}
