import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Rate limiting - limit requests per IP
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_REQUESTS = 5;
const RATE_LIMIT_WINDOW_MS = 60000; // 1 minute

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);
  
  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  
  if (record.count >= RATE_LIMIT_REQUESTS) {
    return false;
  }
  
  record.count++;
  return true;
}

// Validate base64 format and size
function validateBase64Image(base64: string): { valid: boolean; error?: string } {
  if (!base64 || typeof base64 !== 'string') {
    return { valid: false, error: 'No image provided' };
  }
  
  // Check size limit (~5MB in base64 is about 6.8MB)
  const MAX_SIZE = 7000000;
  if (base64.length > MAX_SIZE) {
    return { valid: false, error: 'Image too large. Maximum size is 5MB.' };
  }
  
  // Basic base64 format validation
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
    return { valid: false, error: 'Invalid image format' };
  }
  
  return { valid: true };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Rate limiting
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0] || 
                     req.headers.get('cf-connecting-ip') || 
                     'unknown';
    
    if (!checkRateLimit(clientIp)) {
      return new Response(
        JSON.stringify({ error: 'Too many verification attempts. Please wait a minute and try again.', verified: false }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const requestBody = await req.json();
    const { image_base64, session_id } = requestBody;

    // Validate input
    const imageValidation = validateBase64Image(image_base64);
    if (!imageValidation.valid) {
      return new Response(
        JSON.stringify({ error: imageValidation.error, verified: false }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const FACEPP_API_KEY = Deno.env.get('FACEPP_API_KEY');
    const FACEPP_API_SECRET = Deno.env.get('FACEPP_API_SECRET');

    if (!FACEPP_API_KEY || !FACEPP_API_SECRET) {
      return new Response(
        JSON.stringify({ error: 'Service not configured', verified: false }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Detect face and get gender attribute
    const detectFormData = new FormData();
    detectFormData.append('api_key', FACEPP_API_KEY);
    detectFormData.append('api_secret', FACEPP_API_SECRET);
    detectFormData.append('image_base64', image_base64);
    detectFormData.append('return_attributes', 'gender');

    const detectResponse = await fetch('https://api-us.faceplusplus.com/facepp/v3/detect', {
      method: 'POST',
      body: detectFormData,
    });

    const detectData = await detectResponse.json();

    if (detectData.error_message) {
      return new Response(
        JSON.stringify({ 
          error: 'Face detection failed. Please try again.', 
          verified: false
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!detectData.faces || detectData.faces.length === 0) {
      return new Response(
        JSON.stringify({ 
          error: 'No face detected', 
          verified: false,
          message: 'Please ensure your face is clearly visible in the camera'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const face = detectData.faces[0];
    const gender = face.attributes?.gender?.value;

    if (!gender) {
      return new Response(
        JSON.stringify({ 
          error: 'Could not determine gender', 
          verified: false,
          message: 'Gender detection failed. Please try again with better lighting.'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Perform liveness detection
    const livenessFormData = new FormData();
    livenessFormData.append('api_key', FACEPP_API_KEY);
    livenessFormData.append('api_secret', FACEPP_API_SECRET);
    livenessFormData.append('image_base64', image_base64);

    let isLive = true;
    let livenessAvailable = false;
    
    try {
      const livenessResponse = await fetch('https://api-us.faceplusplus.com/faceid/v1/liveness', {
        method: 'POST',
        body: livenessFormData,
      });

      if (livenessResponse.ok) {
        const responseText = await livenessResponse.text();
        try {
          const livenessData = JSON.parse(responseText);
          if (!livenessData.error_message && livenessData.faces && livenessData.faces.length > 0) {
            const livenessScore = livenessData.faces[0]?.liveness?.value || 0;
            isLive = livenessScore > 0.5;
            livenessAvailable = true;
          }
        } catch {
          // Liveness parsing failed, continue with face detection only
        }
      }
    } catch {
      // Liveness check failed, continue with face detection only
    }

    // Verify gender is female and face is live (or liveness unavailable)
    const isFemale = gender.toLowerCase() === 'female';
    const verified = isFemale && (isLive || !livenessAvailable);

    // Generate verification token and store in Deno KV
    let verificationToken: string | null = null;
    
    if (verified) {
      // Generate secure token
      const randomBytes = new Uint8Array(32);
      crypto.getRandomValues(randomBytes);
      verificationToken = Array.from(randomBytes, b => b.toString(16).padStart(2, '0')).join('');
      
      // Store in Deno KV with 10-minute expiration
      const kv = await Deno.openKv();
      await kv.set(
        ['verification', verificationToken], 
        { verified: true, timestamp: Date.now() }, 
        { expireIn: 600000 } // 10 minutes
      );
      
      // Also store with session_id if provided (for mobile QR flow)
      if (session_id && typeof session_id === 'string' && session_id.length < 100) {
        await kv.set(
          ['verification', session_id], 
          { verified: true, timestamp: Date.now() }, 
          { expireIn: 600000 }
        );
      }
    }

    return new Response(
      JSON.stringify({
        verified,
        verification_token: verificationToken,
        message: verified 
          ? 'Gender verification successful! You are eligible to join Sheconomy.' 
          : isFemale 
            ? 'Liveness check failed. Please ensure you are in good lighting and looking directly at the camera.'
            : 'Sheconomy is exclusively for women entrepreneurs. Thank you for your understanding!',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Verification failed', 
        verified: false
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
