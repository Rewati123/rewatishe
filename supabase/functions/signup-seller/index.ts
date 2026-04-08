import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Simple in-memory rate limiting (resets on function restart)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_REQUESTS = 10;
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

// Input validation
function validateInput(data: unknown): { valid: boolean; error?: string; parsed?: {
  full_name: string;
  phone: string | null;
  email: string | null;
  category: string;
  business_name: string | null;
  verification_token: string;
}} {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Invalid request body' };
  }

  const body = data as Record<string, unknown>;
  
  // Required fields
  if (!body.full_name || typeof body.full_name !== 'string' || body.full_name.trim().length < 2) {
    return { valid: false, error: 'Full name is required (minimum 2 characters)' };
  }
  
  if (!body.category || typeof body.category !== 'string') {
    return { valid: false, error: 'Category is required' };
  }
  
  if (!body.verification_token || typeof body.verification_token !== 'string') {
    return { valid: false, error: 'Verification token is required' };
  }
  
  // Either email or phone required
  const email = typeof body.email === 'string' && body.email.trim() ? body.email.trim() : null;
  const phone = typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : null;
  
  if (!email && !phone) {
    return { valid: false, error: 'Either email or phone is required' };
  }
  
  // Email validation
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { valid: false, error: 'Invalid email format' };
  }
  
  // Phone validation (at least 6 digits)
  if (phone && phone.replace(/\D/g, '').length < 6) {
    return { valid: false, error: 'Invalid phone number' };
  }
  
  // Field length limits
  if (body.full_name.length > 100) {
    return { valid: false, error: 'Full name too long (max 100 characters)' };
  }
  
  if (body.business_name && typeof body.business_name === 'string' && body.business_name.length > 200) {
    return { valid: false, error: 'Business name too long (max 200 characters)' };
  }
  
  return {
    valid: true,
    parsed: {
      full_name: body.full_name.trim(),
      phone,
      email,
      category: body.category,
      business_name: typeof body.business_name === 'string' && body.business_name.trim() ? body.business_name.trim() : null,
      verification_token: body.verification_token,
    }
  };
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
        JSON.stringify({ error: 'Too many requests. Please try again later.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse and validate input
    const requestBody = await req.json();
    const validation = validateInput(requestBody);
    
    if (!validation.valid || !validation.parsed) {
      return new Response(
        JSON.stringify({ error: validation.error }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { full_name, phone, email, category, business_name, verification_token } = validation.parsed;

    // Verify the verification token using Deno KV
    const kv = await Deno.openKv();
    const verificationResult = await kv.get(['verification', verification_token]);
    
    if (!verificationResult.value) {
      return new Response(
        JSON.stringify({ error: 'Invalid or expired verification. Please complete gender verification again.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const verificationData = verificationResult.value as { verified: boolean; timestamp: number };
    
    // Check if verification is recent (within 10 minutes)
    const TEN_MINUTES = 10 * 60 * 1000;
    if (Date.now() - verificationData.timestamp > TEN_MINUTES) {
      await kv.delete(['verification', verification_token]);
      return new Response(
        JSON.stringify({ error: 'Verification has expired. Please complete gender verification again.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!verificationData.verified) {
      return new Response(
        JSON.stringify({ error: 'Gender verification was not successful.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Delete verification token (one-time use)
    await kv.delete(['verification', verification_token]);

    // Get external Supabase credentials from secrets
    const externalUrl = Deno.env.get('EXTERNAL_SUPABASE_URL');
    const externalServiceKey = Deno.env.get('EXTERNAL_SUPABASE_SERVICE_KEY');

    if (!externalUrl || !externalServiceKey) {
      return new Response(
        JSON.stringify({ error: 'Service configuration error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create external Supabase client with service role key
    const externalSupabase = createClient(externalUrl, externalServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });

    // Generate username
    const baseUsername = full_name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .substring(0, 20);
    const uniqueUsername = `${baseUsername}${Date.now().toString(36)}`;

    // Generate secure random password
    const randomBytes = new Uint8Array(16);
    crypto.getRandomValues(randomBytes);
    const tempPassword = `Sec${Array.from(randomBytes, b => b.toString(16).padStart(2, '0')).join('').substring(0, 12)}!`;

    // Create user in auth.users
    let userId: string | null = null;
    const signupEmail = email || `${phone?.replace(/\+/g, '')}@phone.sheconomy.in`;

    const { data: authData, error: authError } = await externalSupabase.auth.admin.createUser({
      email: signupEmail,
      password: tempPassword,
      email_confirm: true,
      user_metadata: {
        full_name,
        phone,
      }
    });

    if (authError) {
      // Check if user already exists
      if (authError.message?.includes('already') || authError.message?.includes('exists')) {
        return new Response(
          JSON.stringify({ error: 'An account with this email/phone already exists.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({ error: 'Could not create account. Please try again.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    userId = authData?.user?.id || null;

    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'Account creation failed. Please try again.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Insert profile - server controls role and status
    const { error: profileError } = await externalSupabase
      .from('profiles')
      .insert({
        id: userId,
        full_name,
        username: uniqueUsername,
        phone,
        email,
        gender: true, // Verified as female
        business_name: business_name || null,
        occupation: category,
        account_status: 'pending', // Server-controlled
        is_active: true,
        role: 'V', // Server-controlled vendor role
      });

    if (profileError) {
      // Profile creation failed - log for monitoring but continue
    }

    // Create shop if business name provided
    if (business_name) {
      const { error: shopError } = await externalSupabase
        .from('shops')
        .insert({
          user_id: userId,
          shop_name: business_name,
          shop_categories: [category],
          is_active: true,
          verified: false, // Server-controlled
        });

      if (shopError) {
        // Shop creation failed - log for monitoring but continue
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Application submitted successfully!'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'An unexpected error occurred. Please try again.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
