// app/api/tracking/[id]/route.js
import { NextResponse } from 'next/server';

/**
 * Maps AfterShip error codes to user-friendly messages
 */
const getErrorMessage = (errorCode, defaultMessage, trackingId = null) => {
  const errorMap = {
    4001: `Tracking not found. The tracking ID "${trackingId}" does not exist.`,
    4002: "Invalid tracking ID format. Please check the tracking ID and try again.",
    4003: "Tracking already exists.",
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
 * Validates tracking ID format
 */
const validateTrackingId = (id) => {
  if (!id || typeof id !== 'string') {
    return { valid: false, error: "Tracking ID is required" };
  }
  
  if (id.length < 8 || id.length > 50) {
    return { valid: false, error: "Invalid tracking ID format" };
  }
  
  // Check for valid characters (alphanumeric and common special characters)
  const validPattern = /^[a-zA-Z0-9\-_]+$/;
  if (!validPattern.test(id)) {
    return { valid: false, error: "Tracking ID contains invalid characters" };
  }
  
  return { valid: true };
};

/**
 * Retrieves a specific tracking entry by ID
 * @param {Request} request - The incoming request object
 * @param {Object} context - Route context containing params
 * @returns {NextResponse} API response with tracking details
 */
export async function GET(request, { params }) {
  try {
    const { id } = await params;

    // Validate tracking ID
    const validation = validateTrackingId(id);
    if (!validation.valid) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: validation.error,
          metadata: { 
            timestamp: new Date().toISOString(),
            error_type: "validation_error"
          }
        },
        { status: 400 }
      );
    }

    const response = await fetch(`https://api.aftership.com/tracking/2025-04/trackings/${id}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'as-api-key': process.env.AFTERSHIP_API_KEY
      }
    });

    const result = await response.json();

    if (!response.ok) {
      const errorCode = result.meta?.code;
      const errorMessage = getErrorMessage(errorCode, result.message, id);
      
      // Handle not found specifically
      if (errorCode === 4001 || response.status === 404) {
        return NextResponse.json(
          {
            success: false,
            data: null,
            error: errorMessage,
            metadata: { 
              timestamp: new Date().toISOString(),
              error_type: "not_found",
              error_code: errorCode,
              tracking_id: id
            }
          },
          { status: 404 }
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
              tracking_id: id
            },
          },
          { status: 429 }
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
              tracking_id: id
            },
          },
          { status: 401 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          data: null,
          error: errorMessage,
          metadata: { 
            timestamp: new Date().toISOString(),
            error_type: "aftership_error",
            error_code: errorCode,
            tracking_id: id,
            aftership_error: result
          }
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
        aftership_code: result.meta?.code,
        tracking_id: id
      }
    });

  } catch (error) {
    console.error('AfterShip API Error:', error);
    
    let errorMessage = "Unable to fetch tracking details. Please try again later.";
    let errorType = "server_error";
    
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      errorMessage = "Unable to connect to tracking service. Please check your internet connection and try again.";
      errorType = "network_error";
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
          tracking_id: params?.id,
          error_details: process.env.NODE_ENV === 'development' ? error.message : undefined
        }
      },
      { status: 500 }
    );
  }
}

/**
 * Updates a specific tracking entry
 * @param {Request} request - The incoming request object
 * @param {Object} context - Route context containing params
 * @returns {NextResponse} API response with updated tracking data
 */
export async function PUT(request, { params }) {
  try {
    const { id } = params;
    const body = await request.json();

    // Validate tracking ID
    const validation = validateTrackingId(id);
    if (!validation.valid) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: validation.error,
          metadata: { 
            timestamp: new Date().toISOString(),
            error_type: "validation_error"
          }
        },
        { status: 400 }
      );
    }

    // Validate request body
    if (!body || Object.keys(body).length === 0) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: "Request body is required for update",
          metadata: { 
            timestamp: new Date().toISOString(),
            error_type: "validation_error"
          }
        },
        { status: 400 }
      );
    }

    const response = await fetch(`https://api.aftership.com/tracking/2025-04/trackings/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'as-api-key': process.env.AFTERSHIP_API_KEY
      },
      body: JSON.stringify(body)
    });

    const result = await response.json();

    if (!response.ok) {
      const errorCode = result.meta?.code;
      const errorMessage = getErrorMessage(errorCode, result.message, id);
      
      // Handle not found specifically
      if (errorCode === 4001 || response.status === 404) {
        return NextResponse.json(
          {
            success: false,
            data: null,
            error: errorMessage,
            metadata: { 
              timestamp: new Date().toISOString(),
              error_type: "not_found",
              error_code: errorCode,
              tracking_id: id
            }
          },
          { status: 404 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          data: null,
          error: errorMessage,
          metadata: { 
            timestamp: new Date().toISOString(),
            error_type: "aftership_error",
            error_code: errorCode,
            tracking_id: id,
            aftership_error: result
          }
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
        aftership_code: result.meta?.code,
        tracking_id: id,
        message: "Tracking updated successfully"
      }
    });

  } catch (error) {
    console.error('AfterShip API Error:', error);
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: "Unable to update tracking. Please try again later.",
        metadata: { 
          timestamp: new Date().toISOString(),
          error_type: "server_error",
          tracking_id: params?.id,
          error_details: process.env.NODE_ENV === 'development' ? error.message : undefined
        }
      },
      { status: 500 }
    );
  }
}

/**
 * Deletes a specific tracking entry
 * @param {Request} request - The incoming request object
 * @param {Object} context - Route context containing params
 * @returns {NextResponse} API response confirming deletion
 */
export async function DELETE(request, { params }) {
  try {
    const { id } = params;

    // Validate tracking ID
    const validation = validateTrackingId(id);
    if (!validation.valid) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: validation.error,
          metadata: { 
            timestamp: new Date().toISOString(),
            error_type: "validation_error"
          }
        },
        { status: 400 }
      );
    }

    const response = await fetch(`https://api.aftership.com/tracking/2025-04/trackings/${id}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'as-api-key': process.env.AFTERSHIP_API_KEY
      }
    });

    if (!response.ok) {
      const result = await response.json();
      const errorCode = result.meta?.code;
      const errorMessage = getErrorMessage(errorCode, result.message, id);
      
      // Handle not found specifically
      if (errorCode === 4001 || response.status === 404) {
        return NextResponse.json(
          {
            success: false,
            data: null,
            error: errorMessage,
            metadata: { 
              timestamp: new Date().toISOString(),
              error_type: "not_found",
              error_code: errorCode,
              tracking_id: id
            }
          },
          { status: 404 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          data: null,
          error: errorMessage,
          metadata: { 
            timestamp: new Date().toISOString(),
            error_type: "aftership_error",
            error_code: errorCode,
            tracking_id: id,
            aftership_error: result
          }
        },
        { status: response.status }
      );
    }

    return NextResponse.json({
      success: true,
      data: { message: 'Tracking deleted successfully', tracking_id: id },
      error: null,
      metadata: { 
        timestamp: new Date().toISOString(),
        tracking_id: id
      }
    });

  } catch (error) {
    console.error('AfterShip API Error:', error);
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: "Unable to delete tracking. Please try again later.",
        metadata: { 
          timestamp: new Date().toISOString(),
          error_type: "server_error",
          tracking_id: params?.id,
          error_details: process.env.NODE_ENV === 'development' ? error.message : undefined
        }
      },
      { status: 500 }
    );
  }
}