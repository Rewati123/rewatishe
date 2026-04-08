import { NextResponse } from "next/server";

/**
 * Maps AfterShip error codes to user-friendly messages
 */
const getErrorMessage = (errorCode, defaultMessage, trackingData = null) => {
  const errorMap = {
    4003: `Tracking already exists. This tracking number (${trackingData?.tracking_number}) is already being monitored.`,
    4004: "Invalid tracking number format. Please check the tracking number and try again.",
    4005: "Courier not supported. Please select a different courier.",
    4006: "Invalid courier slug. Please verify the courier selection.",
    4007: "Tracking number not found with this courier. Please verify the tracking number and courier.",
    4008: "Too many requests. Please try again later.",
    4009: "Invalid API key. Please contact support.",
    4010: "Account suspended. Please contact support.",
    4011: "Tracking limit exceeded. Please upgrade your plan or delete some trackings.",
    4012: "Invalid request format. Please check your input data.",
    4013: "Tracking number already exists in your account.",
    4014: "Invalid tracking number length.",
    4015: "Tracking number contains invalid characters.",
    4016: "Courier service temporarily unavailable. Please try again later.",
    4017: "Rate limit exceeded. Please try again in a few minutes.",
    4018: "Invalid request parameters.",
    4019: "Tracking number format not supported by this courier.",
    4020: "Courier API temporarily unavailable.",
    5000: "Internal server error. Please try again later.",
    5001: "Service temporarily unavailable. Please try again later.",
    5002: "Database connection error. Please try again later.",
    5003: "External service error. Please try again later.",
  };

  return errorMap[errorCode] || defaultMessage || "An unexpected error occurred. Please try again.";
};

/**
 * Creates a new tracking entry in AfterShip
 * @param {Request} request - The incoming request object
 * @returns {NextResponse} API response with tracking data
 */
export async function POST(request) {
  try {
    const body = await request.json();
    console.log("Received tracking data:", body);
    const { tracking, order } = body;

    // Validate with nested structure
    if (!tracking?.courier_slug || !tracking?.tracking_number) {
      return NextResponse.json(
        { 
          success: false,
          data: null,
          error: "Missing required fields: courier slug and tracking number are required",
          metadata: { 
            timestamp: new Date().toISOString(),
            error_type: "validation_error"
          }
        },
        { status: 400 }
      );
    }
    // Validate tracking number format (basic validation)
    const trackingNumber = tracking.tracking_number.toString().trim();
    if (trackingNumber.length < 8 || trackingNumber.length > 40) {
      return NextResponse.json(
        { 
          success: false,
          data: null,
          error: "Invalid tracking number: must be between 8 and 40 characters",
          metadata: { 
            timestamp: new Date().toISOString(),
            error_type: "validation_error"
          }
        },
        { status: 400 }
      );
    }

    // Use nested values
    const aftershipPayload = {
      slug: tracking.courier_slug,
      tracking_number: trackingNumber,
      title: tracking.title || trackingNumber,
      order_id: order?.id || null,
      customer_name: order?.customer?.name || "",
      customer_email: order?.customer?.email || "",
      order_number: order?.order_number || null,
      language: "en",
      note: order?.customer_notes || "",
      custom_fields: {
          internal_order_id: order?.order_id || null,
          customer_name: order?.customer?.name,
          customer_phone: order?.customer?.phone,
          total_amount: order?.total_amount,
          currency: order?.currency,
          created_at: order?.created_at,
          shipping_city: order?.shipping_address?.city,
          shipping_state: order?.shipping_address?.state,
          shipping_country: order?.shipping_address?.country,
          shipping_postal_code: order?.shipping_address?.postal_code,
          shipping_address: `${order?.shipping_address?.address_line_1} ${order?.shipping_address?.address_line_2 || ''}`.trim(),
          variation_size: order?.variation_details?.size,
          variation_color: order?.variation_details?.color,
          variation_material: order?.variation_details?.material
        },
       customers: [{
          name: order?.customer?.name,
          email: order?.customer?.email,
          phone_number: order?.customer?.phone ? `+${order.customer.phone}` : null
        }]
    };

    console.log("AfterShip payload:", aftershipPayload);

    const response = await fetch(
      "https://api.aftership.com/tracking/2025-04/trackings",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "as-api-key": process.env.AFTERSHIP_API_KEY,
        },
        body: JSON.stringify(aftershipPayload),
      }
    );

    const result = await response.json();
    // Log the full response data
    console.log("AfterShip API response:", result);

    if (!response.ok) {
      const errorCode = result.meta?.code;
      const errorMessage = getErrorMessage(errorCode, result.message, aftershipPayload);
      
      // Special handling for "already exists" case
      if (errorCode === 4003) {
        return NextResponse.json(
          {
            success: false,
            data: result.data || null, // Include existing tracking data if available
            error: errorMessage,
            metadata: {
              timestamp: new Date().toISOString(),
              error_type: "duplicate_tracking",
              error_code: errorCode,
              existing_tracking_id: result.data?.id,
              aftership_error: result,
            },
          },
          { status: 409 } // Use 409 Conflict for duplicate resources
        );
      }

      // Handle rate limiting
      if (errorCode === 4008 || errorCode === 4017) {
        return NextResponse.json(
          {
            success: false,
            data: null,
            error: errorMessage,
            metadata: {
              timestamp: new Date().toISOString(),
              error_type: "rate_limit",
              error_code: errorCode,
              retry_after: response.headers.get('Retry-After') || '60',
              aftership_error: result,
            },
          },
          { status: 429 } // Use 429 Too Many Requests for rate limiting
        );
      }

      // Handle authentication errors
      if (errorCode === 4009 || errorCode === 4010) {
        return NextResponse.json(
          {
            success: false,
            data: null,
            error: errorMessage,
            metadata: {
              timestamp: new Date().toISOString(),
              error_type: "authentication_error",
              error_code: errorCode,
              aftership_error: result,
            },
          },
          { status: 401 } // Use 401 Unauthorized for auth errors
        );
      }

      // Handle quota exceeded
      if (errorCode === 4011) {
        return NextResponse.json(
          {
            success: false,
            data: null,
            error: errorMessage,
            metadata: {
              timestamp: new Date().toISOString(),
              error_type: "quota_exceeded",
              error_code: errorCode,
              aftership_error: result,
            },
          },
          { status: 402 } // Use 402 Payment Required for quota issues
        );
      }

      // General error handling
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: errorMessage,
          metadata: {
            timestamp: new Date().toISOString(),
            error_type: "aftership_error",
            error_code: errorCode,
            aftership_error: result,
          },
        },
        { status: response.status }
      );
    }

    console.log("AfterShip tracking created successfully:", result.data);
    return NextResponse.json({
      success: true,
      data: result.data,
      error: null,
      metadata: {
        timestamp: new Date().toISOString(),
        aftership_code: result.meta?.code,
        message: "Tracking created successfully"
      },
    });
  } catch (error) {
    console.error("AfterShip API Error:", error);
    
    // Handle different types of errors
    let errorMessage = "Internal server error";
    let errorType = "server_error";
    
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      errorMessage = "Unable to connect to tracking service. Please check your internet connection and try again.";
      errorType = "network_error";
    } else if (error.name === 'SyntaxError') {
      errorMessage = "Invalid request format. Please check your input data.";
      errorType = "parse_error";
    } else if (error.message.includes('timeout')) {
      errorMessage = "Request timeout. Please try again later.";
      errorType = "timeout_error";
    }

    return NextResponse.json(
      {
        success: false,
        data: null,
        error: errorMessage,
        metadata: { 
          timestamp: new Date().toISOString(),
          error_type: errorType,
          error_details: process.env.NODE_ENV === 'development' ? error.message : undefined
        },
      },
      { status: 500 }
    );
  }
}

/**
 * Retrieves all tracking entries
 * @param {Request} request - The incoming request object
 * @returns {NextResponse} API response with tracking list
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get("limit") || "10";
    const cursor = searchParams.get("cursor") || "";

    // Validate limit
    const limitNum = parseInt(limit);
    if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: "Invalid limit: must be between 1 and 100",
          metadata: { 
            timestamp: new Date().toISOString(),
            error_type: "validation_error"
          }
        },
        { status: 400 }
      );
    }

    const url = new URL("https://api.aftership.com/tracking/2025-04/trackings");
    url.searchParams.append("limit", limitNum.toString());
    if (cursor) url.searchParams.append("cursor", cursor);

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "as-api-key": process.env.AFTERSHIP_API_KEY,
      },
    });

    const result = await response.json();

    if (!response.ok) {
      const errorCode = result.meta?.code;
      const errorMessage = getErrorMessage(errorCode, result.message);
      
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: errorMessage,
          metadata: { 
            timestamp: new Date().toISOString(),
            error_type: "aftership_error",
            error_code: errorCode,
            aftership_error: result
          },
        },
        { status: response.status }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.data,
      error: null,
      metadata: { 
        timestamp: new Date().toISOString(),
        total_count: result.data?.trackings?.length || 0,
        has_more: result.data?.has_more || false,
        cursor: result.data?.cursor || null
      },
    });
  } catch (error) {
    console.error("AfterShip API Error:", error);
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: "Unable to fetch tracking data. Please try again later.",
        metadata: { 
          timestamp: new Date().toISOString(),
          error_type: "server_error",
          error_details: process.env.NODE_ENV === 'development' ? error.message : undefined
        },
      },
      { status: 500 }
    );
  }
}