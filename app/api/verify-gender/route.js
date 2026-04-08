import { supabase } from '@/lib/supabase'
import { supabaseAdmin } from '@/lib/supabase-admin'

// In-memory cache for recent verification attempts (prevents duplicate calls)
const verificationCache = new Map()
const CACHE_TTL = 30000 // 30 seconds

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
    const { 
      image, 
      userId, 
      livenessData,
      challengeResults,
      antiSpoofingMetrics 
    } = requestBody

    // Check for recent duplicate requests (prevent spam)
    const imageHash = image ? image.substring(0, 100) : 'no-image' // Use first 100 chars as simple hash
    const cacheKey = `${userId}_${imageHash}`
    const now = Date.now()
    
    if (verificationCache.has(cacheKey)) {
      const cachedEntry = verificationCache.get(cacheKey)
      if (now - cachedEntry.timestamp < CACHE_TTL) {
        console.log('🚫 DUPLICATE REQUEST DETECTED - USING CACHE:', {
          requestId,
          userId,
          imageHashLength: imageHash.length,
          cacheAge: now - cachedEntry.timestamp,
          timestamp: new Date().toISOString()
        })
        return Response.json(cachedEntry.result)
      } else {
        // Remove expired cache entry
        verificationCache.delete(cacheKey)
      }
    }

    console.log('📋 REQUEST VALIDATION:', {
      requestId,
      hasImage: !!image,
      imageSize: image?.length,
      userId,
      hasLivenessData: !!livenessData,
      hasChallengeResults: !!challengeResults,
      hasAntiSpoofingMetrics: !!antiSpoofingMetrics,
      challengeResultsCount: challengeResults?.length,
      timestamp: new Date().toISOString()
    })

    if (!image || !userId) {
      console.error('❌ VALIDATION FAILED - MISSING REQUIRED FIELDS:', {
        hasImage: !!image,
        hasUserId: !!userId,
        timestamp: new Date().toISOString()
      })
      return Response.json(
        { error: 'Image and userId are required' },
        { status: 400 }
      )
    }

    // Validate liveness data is present
    if (!livenessData || !challengeResults || !antiSpoofingMetrics) {
      console.error('❌ VALIDATION FAILED - MISSING LIVENESS DATA:', {
        hasLivenessData: !!livenessData,
        hasChallengeResults: !!challengeResults,
        hasAntiSpoofingMetrics: !!antiSpoofingMetrics,
        timestamp: new Date().toISOString()
      })
      return Response.json(
        { error: 'Liveness verification data is required' },
        { status: 400 }
      )
    }

    console.log('🔍 LIVENESS DATA DETAILS:', {
      livenessData,
      challengeResults,
      antiSpoofingMetrics,
      timestamp: new Date().toISOString()
    })

    // Validate liveness data integrity
    const livenessValidation = validateLivenessData(livenessData, challengeResults, antiSpoofingMetrics)
    console.log('🛡️ LIVENESS VALIDATION RESULT:', {
      isValid: livenessValidation.isValid,
      score: livenessValidation.score,
      reason: livenessValidation.reason,
      timestamp: new Date().toISOString()
    })

    if (!livenessValidation.isValid) {
      console.error('❌ LIVENESS VALIDATION FAILED:', {
        reason: livenessValidation.reason,
        score: livenessValidation.score,
        timestamp: new Date().toISOString()
      })
      return Response.json(
        { error: `Liveness verification failed: ${livenessValidation.reason}` },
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

    // Convert base64 to blob for Face++ API
    const base64Data = image.replace(/^data:image\/[a-z]+;base64,/, '')
    const imageBuffer = Buffer.from(base64Data, 'base64')

    console.log('🖼️ IMAGE PROCESSING:', {
      originalImageSize: image.length,
      base64DataSize: base64Data.length,
      imageBufferSize: imageBuffer.length,
      imageFormat: image.split(';')[0]?.split(':')[1],
      timestamp: new Date().toISOString()
    })

    console.log('📤 SENDING TO FACE++ API:', {
      api_endpoint: 'https://api-us.faceplusplus.com/facepp/v3/detect',
      return_attributes: 'gender,headwear',
      image_size: base64Data.length,
      timestamp: new Date().toISOString()
    })

    // Call Face++ API with timeout and retry logic (handles non-OK responses too)
    let faceppResponse = null
    const maxFaceppRetries = 2

    for (let faceppAttempt = 0; faceppAttempt <= maxFaceppRetries; faceppAttempt++) {
      const attemptNumber = faceppAttempt + 1
      const formData = createFaceppFormData({
        apiKey: FACEPP_API_KEY,
        apiSecret: FACEPP_API_SECRET,
        base64Data
      })

      try {
        console.log('📞 FACE++ API ATTEMPT:', {
          requestId,
          attempt: attemptNumber,
          maxAttempts: maxFaceppRetries + 1,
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
          const errorInfo = await parseFaceppError(response)
          const retryable = shouldRetryFaceppFailure(response.status, errorInfo)

          console.error('❌ FACE++ API ERROR:', {
            requestId,
            attempt: attemptNumber,
            status: response.status,
            statusText: response.statusText,
            retryable,
            ...errorInfo,
            timestamp: new Date().toISOString()
          })

          if (retryable && faceppAttempt < maxFaceppRetries) {
            const delay = Math.min(1000 * Math.pow(2, faceppAttempt), 3000)
            console.log('⏳ RETRYING FACE++ AFTER FAILURE:', {
              requestId,
              attempt: attemptNumber,
              nextAttemptInMs: delay,
              timestamp: new Date().toISOString()
            })
            await new Promise(resolve => setTimeout(resolve, delay))
            continue
          }

          const mappedStatus = mapFaceppStatus(response.status)
          return Response.json(
            {
              error: errorInfo?.errorMessage || 'Face verification service returned an error.',
              code: errorInfo?.errorCode || 'FACEPP_API_ERROR',
              requestId,
              details: errorInfo?.rawBody ? { rawBody: errorInfo.rawBody } : undefined
            },
            { status: mappedStatus }
          )
        }

        faceppResponse = response
        break
      } catch (fetchError) {
        const isTimeout = fetchError.name === 'TimeoutError'
        const willRetry = faceppAttempt < maxFaceppRetries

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
              error: 'Face++ API is temporarily unavailable. Please try again in a few moments.',
              code: 'FACEPP_API_UNAVAILABLE',
              requestId
            },
            { status: 503 }
          )
        }

        const delay = Math.min(1000 * Math.pow(2, faceppAttempt), 3000)
        await new Promise(resolve => setTimeout(resolve, delay))
      }
    }

    if (!faceppResponse) {
      console.error('❌ FACE++ API RESPONSE MISSING AFTER RETRIES:', { requestId })
      return Response.json(
        {
          error: 'Unexpected error contacting Face++ API.',
          code: 'FACEPP_API_NO_RESPONSE',
          requestId
        },
        { status: 502 }
      )
    }

    console.log('📥 FACE++ API RESPONSE STATUS:', {
      status: faceppResponse.status,
      statusText: faceppResponse.statusText,
      ok: faceppResponse.ok,
      timestamp: new Date().toISOString()
    })

    const faceppData = await faceppResponse.json()
    
    console.log('🔍 FACE++ API RESPONSE DATA:', {
      facesDetected: faceppData.faces?.length || 0,
      faceppData,
      timestamp: new Date().toISOString()
    })

    console.log('🧩 DETAILED FACE++ ANALYSIS:', {
      fullResponse: JSON.stringify(faceppData, null, 2),
      requestId: faceppData.request_id,
      timeUsed: faceppData.time_used,
      errorMessage: faceppData.error_message,
      faces: faceppData.faces?.map(face => ({
        faceToken: face.face_token,
        faceRectangle: face.face_rectangle,
        attributes: face.attributes,
        landmarks: !!face.landmarks
      })),
      timestamp: new Date().toISOString()
    })// Check if face was detected
    if (!faceppData.faces || faceppData.faces.length === 0) {
      return Response.json(
        { error: 'No face detected in the image. Please ensure your face is clearly visible and well-lit.' },
        { status: 400 }
      )
    }

    // Check for multiple faces
    if (faceppData.faces.length > 1) {
      return Response.json(
        { error: 'Multiple faces detected. Please ensure only your face is visible in the image.' },
        { status: 400 }
      )
    }

    const face = faceppData.faces[0]
    
    // Check face detection confidence (Face++ doesn't provide this directly, but we can check for attributes)
    if (!face.attributes || !face.attributes.gender) {
      return Response.json(
        { error: 'Unable to detect gender from the image. Please try with better lighting.' },
        { status: 400 }
      )
    }    // Get gender from the first detected face
    const detectedGender = face.attributes.gender.value
    const genderConfidence = face.attributes.gender.confidence
    const isFemaleFacepp = detectedGender.toLowerCase() === 'female'
    
    // Database gender value: true for female, false for male
    const genderForDatabase = isFemaleFacepp

    console.log('🎯 GENDER DETECTION RESULTS:', {
      detectedGender,
      genderConfidence,
      hasConfidence: genderConfidence !== undefined,
      isFemaleFacepp,
      genderForDatabase,
      databaseLogic: isFemaleFacepp ? 'Setting gender=true (female)' : 'Setting gender=false (male)',
      timestamp: new Date().toISOString()
    })

    // Handle cases where Face++ doesn't provide confidence score
    if (genderConfidence === undefined) {
      console.log('⚠️ FACE++ CONFIDENCE NOT PROVIDED - PROCEEDING WITH GENDER DETECTION')
      // If Face++ successfully detected gender but didn't provide confidence,
      // we can proceed as the detection itself indicates reasonable confidence
    } else {
      // Enhanced confidence requirements - 85% for female detection
      const minConfidenceRequired = isFemaleFacepp ? 85 : 70
      
      if (genderConfidence < minConfidenceRequired) {
        return Response.json(
          { 
            error: `Gender detection confidence too low (${genderConfidence}%). Required: ${minConfidenceRequired}%. Please try with a clearer image.`,
            details: {
              confidence: genderConfidence,
              required: minConfidenceRequired,
              detected: detectedGender
            }
          },
          { status: 400 }
        )
      }
    }    // Additional security checks for female verification
    if (isFemaleFacepp) {
      // Ensure face size is adequate for reliable detection
      const faceRect = face.face_rectangle
      const faceArea = faceRect.width * faceRect.height
      if (faceArea < 10000) { // Minimum face area in pixels
        return Response.json(
          { error: 'Face too small for reliable verification. Please move closer to the camera.' },
          { status: 400 }
        )
      }      // Validate anti-spoofing metrics match expectations
      if (!validateImageQuality(antiSpoofingMetrics)) {
        return Response.json(
          { error: 'Image quality validation failed. Please ensure proper lighting and clear visibility.' },
          { status: 400 }
        )
      }
    }

    // Check if user exists first (once, outside retry loop)
    console.log('🔍 CHECKING USER EXISTENCE BEFORE UPDATE:', {
      userId,
      userIdType: typeof userId,
      userIdLength: userId?.length,
      timestamp: new Date().toISOString()
    })

    let { data: existingUser, error: checkError } = await supabaseAdmin
      .from('profiles')
      .select('id, gender, is_verified, username')
      .eq('id', userId)
      .maybeSingle()

    console.log('👤 INITIAL USER CHECK RESULT:', {
      userExists: !!existingUser,
      userId: existingUser?.id,
      checkError: checkError?.message,
      timestamp: new Date().toISOString()
    })

    // If user doesn't exist, try to create profile first
    if (!existingUser && !checkError) {
      console.log('👤 USER PROFILE NOT FOUND, ATTEMPTING TO CREATE:', { userId });
      
      // Get user info from auth.users
      const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.getUserById(userId);
      
      if (authUser?.user && !authError) {
        console.log('✅ AUTH USER FOUND, CREATING PROFILE:', {
          email: authUser.user?.email,
          createdAt: authUser.user?.created_at,
          userMetadata: authUser.user?.user_metadata
        });
        
        // Generate unique username
        const timestamp = Date.now();
        const randomSuffix = Math.random().toString(36).substring(2, 8);
        const username = `user_${timestamp}_${randomSuffix}`;
        
        // Generate referral code
        const referralCode = Math.random().toString(36).substring(2, 10).toUpperCase();
        
        // Try comprehensive profile creation first
        let profileCreated = false
        let newProfile = null
        let createError = null

        try {
          const profileData = {
            id: userId,
            username: username,
            full_name: authUser.user?.user_metadata?.full_name || authUser.user?.user_metadata?.name || '',
            gender: authUser.user?.user_metadata?.gender === 'male' ? false : true,
            role: authUser.user?.user_metadata?.role || 'U',
            is_verified: false,
            email_verified: authUser.user?.email_confirmed_at ? true : false,
            phone_verified: authUser.user?.phone_confirmed_at ? true : false,
            referral_code: referralCode,
            account_status: 'active',
            preferred_currency: 'INR',
            preferred_language: 'en',
            notification_preferences: { email: true, push: true, sms: false },
            privacy_settings: { profile_public: true, show_email: false, show_phone: false },
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }

          console.log('🔨 ATTEMPTING COMPREHENSIVE PROFILE CREATION:', {
            userId,
            username,
            profileDataKeys: Object.keys(profileData),
            timestamp: new Date().toISOString()
          })

          const result = await supabaseAdmin
            .from('profiles')
            .insert(profileData)
            .select()
            .single()
          
          newProfile = result.data
          createError = result.error
          profileCreated = !result.error

        } catch (err) {
          createError = err
          console.error('❌ COMPREHENSIVE PROFILE CREATION EXCEPTION:', err.message)
        }
          
        if (!profileCreated || createError) {
          console.error('❌ COMPREHENSIVE PROFILE CREATION FAILED:', {
            error: createError?.message,
            code: createError?.code,
            details: createError?.details,
            hint: createError?.hint,
            userId,
            timestamp: new Date().toISOString()
          })
          
          // Try minimal profile as fallback
          console.log('🔄 ATTEMPTING MINIMAL PROFILE CREATION...')
          try {
            const { data: minimalProfile, error: minimalError } = await supabaseAdmin
              .from('profiles')
              .insert({
                id: userId,
                username: username,
                gender: true, // Default to female
                role: 'U',
                is_verified: false
              })
              .select()
              .single()
              
            if (minimalError) {
              console.error('❌ MINIMAL PROFILE CREATION ALSO FAILED:', {
                error: minimalError.message,
                code: minimalError.code,
                userId,
                timestamp: new Date().toISOString()
              })
            } else {
              console.log('✅ MINIMAL PROFILE CREATED SUCCESSFULLY:', {
                profileId: minimalProfile?.id,
                username: minimalProfile?.username,
                timestamp: new Date().toISOString()
              })
              existingUser = minimalProfile
              profileCreated = true
            }
          } catch (minimalErr) {
            console.error('❌ MINIMAL PROFILE CREATION EXCEPTION:', {
              error: minimalErr.message,
              userId,
              timestamp: new Date().toISOString()
            })
          }
        } else {
          console.log('✅ COMPREHENSIVE PROFILE CREATED SUCCESSFULLY:', {
            profileId: newProfile?.id,
            username: newProfile?.username,
            timestamp: new Date().toISOString()
          })
          existingUser = newProfile
        }
      } else {
        console.error('❌ AUTH USER NOT FOUND OR ERROR:', { 
          authError: authError?.message,
          userId,
          hasAuthUser: !!authUser?.user 
        });
        
        // Return a better error message
        return Response.json(
          { 
            error: 'Authentication session expired. Please log out and log back in.',
            code: 'AUTH_SESSION_EXPIRED',
            suggestion: 'Please refresh the page and log in again'
          },
          { status: 401 }
        );
      }
    }

    // Double-check the user exists after creation attempt
    if (!existingUser) {
      console.log('🔄 RECHECKING USER AFTER CREATION ATTEMPT...')
      const { data: recheckUser, error: recheckError } = await supabaseAdmin
        .from('profiles')
        .select('id, gender, is_verified, username')
        .eq('id', userId)
        .maybeSingle()
      
      if (recheckUser && !recheckError) {
        console.log('✅ USER FOUND ON RECHECK:', recheckUser)
        existingUser = recheckUser
      } else {
        console.error('❌ USER STILL NOT FOUND ON RECHECK:', { 
          recheckError: recheckError?.message,
          userId 
        })
      }
    }

    console.log('👤 USER EXISTENCE CHECK:', {
      userExists: !!existingUser,
      existingUser,
      checkError: checkError?.message,
      timestamp: new Date().toISOString()
    })

    if (checkError) {
      console.error('❌ DATABASE ERROR WHILE CHECKING USER:', {
        error: checkError.message,
        userId,
        timestamp: new Date().toISOString()
      })
      return Response.json(
        { error: 'Database error while verifying user. Please try again.' },
        { status: 500 }
      )
    }

    if (!existingUser) {
      console.error('❌ USER STILL NOT FOUND AFTER CREATION ATTEMPT:', {
        userId,
        timestamp: new Date().toISOString()
      })
      return Response.json(
        { 
          error: 'Unable to access user profile. This may be due to a database synchronization issue.',
          code: 'PROFILE_ACCESS_FAILED',
          suggestion: 'Please try logging out and logging back in. If the problem persists, contact support.',
          userId: userId
        },
        { status: 404 }
      )
    }

    // Update user profile in database with retry logic (only database operations)
    let updateAttempts = 0
    let updateData = null
    let updateError = null

    while (updateAttempts < 3) {
      try {
        console.log('🔄 DATABASE UPDATE ATTEMPT:', {
          attempt: updateAttempts + 1,
          userId,
          genderValue: genderForDatabase,
          genderLogic: genderForDatabase ? 'female (true)' : 'male (false)',
          timestamp: new Date().toISOString()
        })

        // Perform the update using admin client to bypass RLS
        const { data, error } = await supabaseAdmin
          .from('profiles')
          .update({
            is_verified: true,
            gender: genderForDatabase,
            updated_at: new Date().toISOString()
          })
          .eq('id', userId)
          .select()

        console.log('📊 DATABASE UPDATE RESULT:', {
          success: !error,
          error: error?.message,
          dataReturned: !!data,
          dataLength: data?.length,
          updatedRecord: data?.[0],
          beforeUpdate: existingUser,
          afterUpdate: data?.[0],
          genderChanged: existingUser?.gender !== data?.[0]?.gender,
          timestamp: new Date().toISOString()
        })        
        
        if (error) throw error
        
        if (!data || data.length === 0) {
          throw new Error('Update succeeded but no data returned - this may indicate the user ID is incorrect')
        }

        // Verify the update actually happened by checking the returned data
        const updatedUser = data[0]
        if (updatedUser.gender !== genderForDatabase) {
          throw new Error(`Gender update failed: expected ${genderForDatabase}, got ${updatedUser.gender}`)
        }

        console.log('✅ DATABASE UPDATE VERIFIED:', {
          userId: updatedUser.id,
          genderSet: updatedUser.gender,
          isVerified: updatedUser.is_verified,
          updateSuccessful: true,
          timestamp: new Date().toISOString()
        })
        
        updateData = data
        break
      } catch (err) {
        updateError = err
        updateAttempts++
        
        console.error('❌ DATABASE UPDATE ERROR:', {
          attempt: updateAttempts,
          error: err.message,
          userId,
          timestamp: new Date().toISOString()
        })
        
        if (updateAttempts < 3) {
          // Wait before retry
          await new Promise(resolve => setTimeout(resolve, 1000))
        }
      }
    }

    if (updateError || !updateData) {
      console.error('Database update error after retries:', updateError)
      return Response.json(
        { error: 'Verification successful but failed to update profile. Please contact support.' },
        { status: 500 }
      )
    }    // Prepare response message based on gender
    let message = ''
    let accessLevel = ''
    
    if (isFemaleFacepp) {
      message = '✅ Welcome! You now have full access to the platform.'
      accessLevel = 'full'
    } else {
      message = '⚠️ This platform is built for women, but you may access limited features.'
      accessLevel = 'limited'
    }

    const successResponse = {
      success: true,
      gender: detectedGender,
      isFemale: isFemaleFacepp,
      genderDatabaseValue: genderForDatabase,
      confidence: genderConfidence || 'N/A',
      message,
      accessLevel,
      profile: updateData[0],
      verification: {
        timestamp: new Date().toISOString(),
        livenessScore: livenessValidation.score,
        challengesPassed: challengeResults.length,
        securityLevel: 'high'
      }
    }

    // Cache the successful result
    verificationCache.set(cacheKey, {
      result: successResponse,
      timestamp: now
    })

    // Clean old cache entries
    for (const [key, entry] of verificationCache.entries()) {
      if (now - entry.timestamp > CACHE_TTL) {
        verificationCache.delete(key)
      }
    }

    console.log('✅ VERIFICATION COMPLETED SUCCESSFULLY:', {
      requestId,
      userId,
      gender: detectedGender,
      accessLevel,
      timestamp: new Date().toISOString()
    })

    return Response.json({
      success: true,
      gender: detectedGender,
      isFemale: isFemaleFacepp,
      genderDatabaseValue: genderForDatabase,
      confidence: genderConfidence || 'N/A',
      message,
      accessLevel,
      profile: updateData[0],
      verification: {
        timestamp: new Date().toISOString(),
        livenessScore: livenessValidation.score,
        challengesPassed: challengeResults.length,
        securityLevel: 'high'
      }
    })

  } catch (error) {
    console.error('💥 GENDER VERIFICATION CRITICAL ERROR:', {
      requestId: requestId || 'unknown',
      error: error.message,
      stack: error.stack,
      userId: requestBody?.userId,
      timestamp: new Date().toISOString()
    })
    return Response.json(
      { 
        error: 'Internal server error during verification. Please try again.',
        requestId: requestId || 'unknown',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}

// Liveness data validation function
  function createFaceppFormData({ apiKey, apiSecret, base64Data }) {
    const formData = new FormData()
    formData.append('api_key', apiKey)
    formData.append('api_secret', apiSecret)
    formData.append('return_attributes', 'gender')
    formData.append('image_base64', base64Data)
    return formData
  }

  async function parseFaceppError(response) {
    try {
      const rawBody = await response.text()
      if (!rawBody) {
        return { rawBody: '', errorMessage: undefined, errorCode: undefined }
      }

      try {
        const parsed = JSON.parse(rawBody)
        return {
          rawBody,
          errorMessage: parsed?.error_message || parsed?.message || parsed?.error || undefined,
          errorCode: parsed?.error_code || parsed?.code || undefined
        }
      } catch (parseError) {
        return { rawBody, errorMessage: rawBody, errorCode: undefined }
      }
    } catch (err) {
      return { rawBody: undefined, errorMessage: err.message, errorCode: undefined }
    }
  }

  function shouldRetryFaceppFailure(status, errorInfo = {}) {
    if (status >= 500) return true

    const errorCode = typeof errorInfo.errorCode === 'string'
      ? errorInfo.errorCode
      : typeof errorInfo.errorCode === 'number'
        ? errorInfo.errorCode.toString()
        : undefined

    const errorMessage = (errorInfo.errorMessage || '').toString()

    const retryableCodes = new Set(['1506', '5002', '5003', '202', '203']) // concurrency, rate limit, internal errors
    if (errorCode && retryableCodes.has(errorCode)) {
      return true
    }

    if (/CONCURRENCY|INTERNAL|TIMEOUT|TEMPORARY|SERVER_ERROR/i.test(errorMessage)) {
      return true
    }

    return false
  }

  function mapFaceppStatus(status) {
    if (!status) return 500
    if (status === 401) return 401
    if (status === 403 || status === 429) return status
    if (status >= 500) return 503
    if (status >= 400) return 400
    return 500
  }

  // Liveness data validation function
function validateLivenessData(livenessData, challengeResults, antiSpoofingMetrics) {
  try {
    // CHANGED: Check if required number of challenges were completed (only 1 needed)
    if (!challengeResults || challengeResults.length < 1) {
      return { isValid: false, reason: 'Insufficient liveness challenges completed', score: 0 }
    }

    // Validate each challenge result
    for (const challenge of challengeResults) {
      if (!challenge.type || !challenge.completed || !challenge.confidence) {
        return { isValid: false, reason: 'Invalid challenge data', score: 0 }
      }
      
      if (challenge.confidence < 0.7) {
        return { isValid: false, reason: `Challenge ${challenge.type} confidence too low`, score: 0 }
      }
    }

    // Validate anti-spoofing metrics
    if (!antiSpoofingMetrics.movementDetected || 
        !antiSpoofingMetrics.blinkDetected || 
        antiSpoofingMetrics.faceTrackingFrames < 30) {
      return { isValid: false, reason: 'Anti-spoofing validation failed', score: 0 }
    }

    // Calculate overall liveness score
    const avgChallengeConfidence = challengeResults.reduce((sum, c) => sum + c.confidence, 0) / challengeResults.length
    const movementScore = antiSpoofingMetrics.movementVariance > 0.1 ? 1 : 0.5
    const blinkScore = antiSpoofingMetrics.naturalBlinkPattern ? 1 : 0.7
    const trackingScore = Math.min(antiSpoofingMetrics.faceTrackingFrames / 60, 1)
    
    const overallScore = (avgChallengeConfidence + movementScore + blinkScore + trackingScore) / 4

    if (overallScore < 0.8) {
      return { isValid: false, reason: 'Overall liveness score too low', score: overallScore }
    }

    return { isValid: true, score: overallScore }
  } catch (error) {
    return { isValid: false, reason: 'Liveness data validation error', score: 0 }
  }
}

// Image quality validation function
function validateImageQuality(antiSpoofingMetrics) {
  try {
    // Check lighting conditions
    if (antiSpoofingMetrics.lighting && 
        (antiSpoofingMetrics.lighting < 0.3 || antiSpoofingMetrics.lighting > 0.9)) {
      return false
    }

    // Check image sharpness/quality
    if (antiSpoofingMetrics.imageQuality && antiSpoofingMetrics.imageQuality < 0.6) {
      return false
    }

    // Check for depth variation (indicates 3D face vs flat photo)
    if (antiSpoofingMetrics.depthVariation && antiSpoofingMetrics.depthVariation < 0.05) {
      return false
    }

    return true
  } catch (error) {
    return false
  }
}
