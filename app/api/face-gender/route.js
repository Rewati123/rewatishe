// Clean Face++ Gender Verification API
// No database operations, no user_id required
// Just image verification and gender detection

export async function POST(request) {
  const requestId = Math.random().toString(36).substring(2, 15)
  
  console.log('🔥 FACE++ GENDER VERIFICATION API CALLED:', {
    requestId,
    timestamp: new Date().toISOString(),
    method: 'POST',
    url: '/api/verify-gender'
  })

  try {
    const requestBody = await request.json()
    const { image } = requestBody

    console.log('📋 REQUEST VALIDATION:', {
      requestId,
      hasImage: !!image,
      imageSize: image?.length,
      timestamp: new Date().toISOString()
    })

    // Validate image is present
    if (!image) {
      console.error('❌ VALIDATION FAILED - MISSING IMAGE:', {
        hasImage: !!image,
        timestamp: new Date().toISOString()
      })
      return Response.json(
        { error: 'Image is required' },
        { status: 400 }
      )
    }

    // Validate image format
    if (!image.startsWith('data:image/')) {
      console.error('❌ VALIDATION FAILED - INVALID IMAGE FORMAT')
      return Response.json(
        { error: 'Invalid image format. Please provide a valid base64 image.' },
        { status: 400 }
      )
    }

    // Face++ API configuration
    const FACEPP_API_KEY = process.env.FACEPP_API_KEY
    const FACEPP_API_SECRET = process.env.FACEPP_API_SECRET

    console.log('🔑 FACE++ API CREDENTIALS CHECK:', {
      hasApiKey: !!FACEPP_API_KEY,
      hasApiSecret: !!FACEPP_API_SECRET,
      apiKeyLength: FACEPP_API_KEY?.length,
      timestamp: new Date().toISOString()
    })

    if (!FACEPP_API_KEY || !FACEPP_API_SECRET) {
      console.error('❌ FACE++ API CREDENTIALS NOT CONFIGURED')
      return Response.json(
        { error: 'Face++ API credentials not configured' },
        { status: 500 }
      )
    }

    // Convert base64 to buffer for Face++ API
    const base64Data = image.replace(/^data:image\/[a-z]+;base64,/, '')
    const imageBuffer = Buffer.from(base64Data, 'base64')

    console.log('🖼️ IMAGE PROCESSING:', {
      originalImageSize: image.length,
      base64DataSize: base64Data.length,
      imageBufferSize: imageBuffer.length,
      imageFormat: image.split(';')[0]?.split(':')[1],
      timestamp: new Date().toISOString()
    })

    // Validate image size (should be reasonable)
    if (imageBuffer.length < 1000) {
      return Response.json(
        { error: 'Image too small. Please provide a clear photo.' },
        { status: 400 }
      )
    }

    if (imageBuffer.length > 10 * 1024 * 1024) { // 10MB limit
      return Response.json(
        { error: 'Image too large. Please provide an image smaller than 10MB.' },
        { status: 400 }
      )
    }

    console.log('📤 SENDING TO FACE++ API:', {
      api_endpoint: 'https://api-us.faceplusplus.com/facepp/v3/detect',
      return_attributes: 'gender',
      image_size: base64Data.length,
      timestamp: new Date().toISOString()
    })

    // Call Face++ API with retry logic
    let faceppResponse = null
    const maxRetries = 2

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const attemptNumber = attempt + 1
      
      // Create FormData for Face++ API
      const formData = new FormData()
      formData.append('api_key', FACEPP_API_KEY)
      formData.append('api_secret', FACEPP_API_SECRET)
      formData.append('return_attributes', 'gender')
      formData.append('image_base64', base64Data)

      try {
        console.log('📞 FACE++ API ATTEMPT:', {
          requestId,
          attempt: attemptNumber,
          maxAttempts: maxRetries + 1,
          endpoint: 'https://api-us.faceplusplus.com/facepp/v3/detect',
          timestamp: new Date().toISOString()
        })

        const response = await fetch('https://api-us.faceplusplus.com/facepp/v3/detect', {
          method: 'POST',
          body: formData,
          signal: AbortSignal.timeout(15000) // 15 second timeout
        })

        console.log('📞 FACE++ API RESPONSE RECEIVED:', {
          requestId,
          attempt: attemptNumber,
          status: response.status,
          statusText: response.statusText,
          ok: response.ok,
          timestamp: new Date().toISOString()
        })

        if (!response.ok) {
          const errorText = await response.text()
          let errorData = null
          
          try {
            errorData = JSON.parse(errorText)
          } catch (e) {
            errorData = { error_message: errorText }
          }

          console.error('❌ FACE++ API ERROR:', {
            requestId,
            attempt: attemptNumber,
            status: response.status,
            statusText: response.statusText,
            errorMessage: errorData?.error_message,
            errorCode: errorData?.error_code,
            timestamp: new Date().toISOString()
          })

          // Retry on server errors or rate limits
          const shouldRetry = response.status >= 500 || response.status === 429
          
          if (shouldRetry && attempt < maxRetries) {
            const delay = Math.min(1000 * Math.pow(2, attempt), 3000)
            console.log('⏳ RETRYING FACE++ AFTER FAILURE:', {
              requestId,
              attempt: attemptNumber,
              nextAttemptInMs: delay,
              timestamp: new Date().toISOString()
            })
            await new Promise(resolve => setTimeout(resolve, delay))
            continue
          }

          // Final failure
          return Response.json(
            {
              error: errorData?.error_message || 'Face verification service error',
              code: errorData?.error_code || 'FACEPP_API_ERROR',
              requestId
            },
            { status: response.status >= 500 ? 503 : 400 }
          )
        }

        faceppResponse = response
        break

      } catch (fetchError) {
        const isTimeout = fetchError.name === 'TimeoutError'
        const willRetry = attempt < maxRetries

        console.error('❌ FACE++ API FETCH ERROR:', {
          requestId,
          attempt: attemptNumber,
          error: fetchError.message,
          isTimeout,
          willRetry,
          timestamp: new Date().toISOString()
        })

        if (!willRetry) {
          console.error('❌ FACE++ API ALL ATTEMPTS FAILED:', {
            requestId,
            totalAttempts: attemptNumber,
            finalError: fetchError.message,
            timestamp: new Date().toISOString()
          })
          return Response.json(
            {
              error: 'Face++ API is temporarily unavailable. Please try again.',
              code: 'FACEPP_API_UNAVAILABLE',
              requestId
            },
            { status: 503 }
          )
        }

        const delay = Math.min(1000 * Math.pow(2, attempt), 3000)
        await new Promise(resolve => setTimeout(resolve, delay))
      }
    }

    if (!faceppResponse) {
      console.error('❌ FACE++ API RESPONSE MISSING AFTER RETRIES:', { requestId })
      return Response.json(
        {
          error: 'Unexpected error contacting Face++ API',
          code: 'FACEPP_API_NO_RESPONSE',
          requestId
        },
        { status: 502 }
      )
    }

    // Parse Face++ response
    const faceppData = await faceppResponse.json()
    
    console.log('🔍 FACE++ API RESPONSE DATA:', {
      requestId,
      facesDetected: faceppData.faces?.length || 0,
      requestId: faceppData.request_id,
      timeUsed: faceppData.time_used,
      timestamp: new Date().toISOString()
    })

    console.log('🧩 DETAILED FACE++ ANALYSIS:', {
      fullResponse: JSON.stringify(faceppData, null, 2),
      timestamp: new Date().toISOString()
    })

    // Validate face detection
    if (!faceppData.faces || faceppData.faces.length === 0) {
      console.warn('⚠️ NO FACE DETECTED:', { requestId })
      return Response.json(
        { 
          success: false,
          error: 'No face detected in the image. Please ensure your face is clearly visible and well-lit.',
          code: 'NO_FACE_DETECTED'
        },
        { status: 400 }
      )
    }

    // Check for multiple faces
    if (faceppData.faces.length > 1) {
      console.warn('⚠️ MULTIPLE FACES DETECTED:', { 
        requestId,
        faceCount: faceppData.faces.length 
      })
      return Response.json(
        { 
          success: false,
          error: 'Multiple faces detected. Please ensure only your face is visible.',
          code: 'MULTIPLE_FACES_DETECTED'
        },
        { status: 400 }
      )
    }

    const face = faceppData.faces[0]
    
    // Validate gender attributes are present
    if (!face.attributes || !face.attributes.gender) {
      console.error('❌ GENDER ATTRIBUTES MISSING:', { requestId })
      return Response.json(
        { 
          success: false,
          error: 'Unable to detect gender from the image. Please try with better lighting.',
          code: 'GENDER_DETECTION_FAILED'
        },
        { status: 400 }
      )
    }

    // Extract gender information
    const detectedGender = face.attributes.gender.value
    const genderConfidence = face.attributes.gender.confidence
    const isFemale = detectedGender.toLowerCase() === 'female'

    console.log('🎯 GENDER DETECTION RESULTS:', {
      requestId,
      detectedGender,
      genderConfidence,
      isFemale,
      timestamp: new Date().toISOString()
    })

    // Validate gender confidence (if provided by Face++)
    if (genderConfidence !== undefined) {
      const minConfidence = isFemale ? 85 : 70
      
      if (genderConfidence < minConfidence) {
        console.warn('⚠️ LOW GENDER CONFIDENCE:', {
          requestId,
          confidence: genderConfidence,
          required: minConfidence,
          detected: detectedGender
        })
        return Response.json(
          { 
            success: false,
            error: `Gender detection confidence too low (${genderConfidence.toFixed(1)}%). Please try with a clearer image.`,
            code: 'LOW_CONFIDENCE',
            details: {
              confidence: genderConfidence,
              required: minConfidence,
              detected: detectedGender
            }
          },
          { status: 400 }
        )
      }
    }

    // Additional validation for female detection
    if (isFemale) {
      // Check face size for reliable detection
      const faceRect = face.face_rectangle
      const faceArea = faceRect.width * faceRect.height
      
      console.log('📏 FACE SIZE VALIDATION:', {
        requestId,
        width: faceRect.width,
        height: faceRect.height,
        area: faceArea,
        minArea: 10000
      })
      
      if (faceArea < 10000) {
        console.warn('⚠️ FACE TOO SMALL:', {
          requestId,
          faceArea,
          minArea: 10000
        })
        return Response.json(
          { 
            success: false,
            error: 'Face too small for reliable verification. Please move closer to the camera.',
            code: 'FACE_TOO_SMALL'
          },
          { status: 400 }
        )
      }
    }

    // Generate verification token
    const verificationToken = `verify_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    // Prepare response message
    let message = ''
    let accessLevel = ''
    
    if (isFemale) {
      message = '✅ Female verification successful! Welcome to Sheconomy.'
      accessLevel = 'full'
    } else {
      message = '⚠️ Male detected. This platform is exclusively for women entrepreneurs.'
      accessLevel = 'limited'
    }

    // Success response
    const successResponse = {
      success: true,
      gender: detectedGender,
      genderValue: detectedGender.toLowerCase(), // "female" or "male"
      isFemale: isFemale,
      confidence: genderConfidence || null,
      message: message,
      accessLevel: accessLevel,
      verificationToken: verificationToken,
      faceDetails: {
        faceRectangle: face.face_rectangle,
        faceToken: face.face_token
      },
      verification: {
        timestamp: new Date().toISOString(),
        requestId: faceppData.request_id,
        provider: 'Face++'
      }
    }

    console.log('✅ VERIFICATION COMPLETED SUCCESSFULLY:', {
      requestId,
      gender: detectedGender,
      isFemale,
      accessLevel,
      verificationToken,
      timestamp: new Date().toISOString()
    })

    return Response.json(successResponse)

  } catch (error) {
    console.error('💥 GENDER VERIFICATION CRITICAL ERROR:', {
      requestId: requestId || 'unknown',
      error: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    })
    
    return Response.json(
      { 
        success: false,
        error: 'Internal server error during verification. Please try again.',
        code: 'INTERNAL_ERROR',
        requestId: requestId || 'unknown',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}