import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import crypto from "crypto";

export async function POST(request) {
  const supabase = createServerSupabaseClient();

  try {
    const body = await request.text();
    const signature = request.headers.get("x-cashfree-signature");

    // Verify webhook signature (Cashfree uses HMAC-SHA256)
    const computedSignature = crypto
      .createHmac("sha256", process.env.CASHFREE_WEBHOOK_SECRET || "")
      .update(body)
      .digest("base64");

    if (signature !== computedSignature) {
      console.error("Invalid webhook signature");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    let webhookData;
    try {
      if (!body || body.trim() === '') {
        throw new Error('Empty request body');
      }
      webhookData = JSON.parse(body);
    } catch (error) {
      console.error('Failed to parse webhook body:', error);
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    console.log("Cashfree webhook received:", webhookData);

    // Log webhook for debugging
    await supabase.from("payment_webhooks").insert({
      shop_id: null, // Will be filled based on merchant_id lookup
      provider: "cashfree",
      webhook_id: webhookData.cf_payment_id || webhookData.order_id,
      event_type: webhookData.type || "payment_status",
      payload: webhookData,
      signature: signature,
      processed: false,
    });

    // Process different webhook types
    switch (webhookData.type) {
      case "PAYMENT_SUCCESS":
        await handlePaymentSuccess(supabase, webhookData);
        break;
      case "PAYMENT_FAILED":
        await handlePaymentFailure(supabase, webhookData);
        break;
      case "PAYMENT_PENDING":
        await handlePaymentPending(supabase, webhookData);
        break;
      default:
        console.log("Unknown webhook type:", webhookData.type);
    }

    return NextResponse.json({ status: "success" });
  } catch (error) {
    console.error("Cashfree webhook error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}

async function handlePaymentSuccess(supabase, webhookData) {
  try {
    // Update order payment status
    const { error } = await supabase
      .from("order_payments")
      .update({
        payment_status: "completed",
        transaction_id: webhookData.cf_payment_id,
        gateway_transaction_id: webhookData.cf_payment_id,
        processed_at: new Date(),
        payment_metadata: {
          ...webhookData,
          webhook_processed_at: new Date(),
        },
      })
      .eq("transaction_id", webhookData.order_id);

    if (error) {
      console.error("Failed to update payment status:", error);
    }

    // Log payment event
    await supabase.from("payment_logs").insert({
      shop_id: null, // To be filled
      event_type: "success",
      status: "completed",
      provider: "cashfree",
      transaction_id: webhookData.cf_payment_id,
      amount: webhookData.order_amount,
      currency: webhookData.order_currency || "INR",
      payload: webhookData,
    });
  } catch (error) {
    console.error("Error handling payment success:", error);
  }
}

async function handlePaymentFailure(supabase, webhookData) {
  try {
    // Update order payment status
    const { error } = await supabase
      .from("order_payments")
      .update({
        payment_status: "failed",
        transaction_id: webhookData.cf_payment_id,
        failure_reason: webhookData.payment_message,
        failure_code: webhookData.error_code,
        processed_at: new Date(),
        payment_metadata: {
          ...webhookData,
          webhook_processed_at: new Date(),
        },
      })
      .eq("transaction_id", webhookData.order_id);

    if (error) {
      console.error("Failed to update payment status:", error);
    }

    // Log payment event
    await supabase.from("payment_logs").insert({
      shop_id: null, // To be filled
      event_type: "failure",
      status: "failed",
      provider: "cashfree",
      transaction_id: webhookData.cf_payment_id,
      amount: webhookData.order_amount,
      currency: webhookData.order_currency || "INR",
      payload: webhookData,
      error_code: webhookData.error_code,
      error_message: webhookData.payment_message,
    });
  } catch (error) {
    console.error("Error handling payment failure:", error);
  }
}

async function handlePaymentPending(supabase, webhookData) {
  try {
    // Update order payment status
    const { error } = await supabase
      .from("order_payments")
      .update({
        payment_status: "processing",
        transaction_id: webhookData.cf_payment_id,
        processed_at: new Date(),
        payment_metadata: {
          ...webhookData,
          webhook_processed_at: new Date(),
        },
      })
      .eq("transaction_id", webhookData.order_id);

    if (error) {
      console.error("Failed to update payment status:", error);
    }

    // Log payment event
    await supabase.from("payment_logs").insert({
      shop_id: null, // To be filled
      event_type: "webhook",
      status: "processing",
      provider: "cashfree",
      transaction_id: webhookData.cf_payment_id,
      amount: webhookData.order_amount,
      currency: webhookData.order_currency || "INR",
      payload: webhookData,
    });
  } catch (error) {
    console.error("Error handling payment pending:", error);
  }
}
