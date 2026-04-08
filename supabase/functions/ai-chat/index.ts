import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface AIRequest {
  sessionId?: string;
  message: string;
  model?: string;
  systemPrompt?: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Get environment variables
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY')
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    if (!openaiApiKey) {
      throw new Error('OpenAI API key not configured')
    }

    // Initialize Supabase client
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get user from JWT
    const authHeader = req.headers.get('Authorization')!
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Parse request body
    const { sessionId, message, model = 'gpt-3.5-turbo', systemPrompt }: AIRequest = await req.json()

    if (!message?.trim()) {
      return new Response(
        JSON.stringify({ error: 'Message is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get or create session
    let session
    if (sessionId) {
      // Get existing session
      const { data: existingSession, error: sessionError } = await supabase
        .from('ai_sessions')
        .select('*')
        .eq('id', sessionId)
        .eq('user_id', user.id)
        .single()

      if (sessionError || !existingSession) {
        return new Response(
          JSON.stringify({ error: 'Session not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      session = existingSession
    } else {
      // Create new session
      const { data: newSession, error: createError } = await supabase
        .from('ai_sessions')
        .insert({
          user_id: user.id,
          title: message.slice(0, 50) + (message.length > 50 ? '...' : ''),
          model,
          system_prompt: systemPrompt || 'You are a helpful AI assistant designed to help women entrepreneurs and business owners. Provide supportive, practical advice while being encouraging and empowering.'
        })
        .select()
        .single()

      if (createError || !newSession) {
        throw new Error('Failed to create session')
      }
      session = newSession
    }

    // Save user message
    const { error: userMessageError } = await supabase
      .from('ai_messages')
      .insert({
        session_id: session.id,
        role: 'user',
        content: message
      })

    if (userMessageError) {
      throw new Error('Failed to save user message')
    }

    // Get conversation history
    const { data: messageHistory, error: historyError } = await supabase
      .from('ai_messages')
      .select('role, content')
      .eq('session_id', session.id)
      .order('created_at', { ascending: true })

    if (historyError) {
      throw new Error('Failed to get message history')
    }

    // Prepare messages for OpenAI
    const messages: ChatMessage[] = [
      { role: 'system', content: session.system_prompt },
      ...messageHistory.map(msg => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content
      }))
    ]

    // Call OpenAI API
    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: 1000,
        temperature: 0.7,
        stream: false
      }),
    })

    if (!openaiResponse.ok) {
      const errorData = await openaiResponse.json()
      throw new Error(`OpenAI API error: ${errorData.error?.message || 'Unknown error'}`)
    }

    const aiResponse = await openaiResponse.json()
    const assistantMessage = aiResponse.choices[0]?.message?.content

    if (!assistantMessage) {
      throw new Error('No response from AI')
    }

    // Calculate tokens and cost (rough estimate)
    const promptTokens = aiResponse.usage?.prompt_tokens || 0
    const completionTokens = aiResponse.usage?.completion_tokens || 0
    const totalTokens = aiResponse.usage?.total_tokens || promptTokens + completionTokens

    // Cost calculation for GPT-3.5-turbo (as of 2024)
    const inputCost = (promptTokens / 1000) * 0.0015 // $0.0015 per 1K input tokens
    const outputCost = (completionTokens / 1000) * 0.002 // $0.002 per 1K output tokens
    const totalCost = inputCost + outputCost

    // Save assistant message
    const { data: savedMessage, error: saveError } = await supabase
      .from('ai_messages')
      .insert({
        session_id: session.id,
        role: 'assistant',
        content: assistantMessage,
        tokens: totalTokens,
        cost: totalCost,
        metadata: {
          model,
          prompt_tokens: promptTokens,
          completion_tokens: completionTokens,
          finish_reason: aiResponse.choices[0]?.finish_reason
        }
      })
      .select()
      .single()

    if (saveError) {
      throw new Error('Failed to save assistant message')
    }

    // Return response
    return new Response(
      JSON.stringify({
        sessionId: session.id,
        message: savedMessage,
        usage: {
          prompt_tokens: promptTokens,
          completion_tokens: completionTokens,
          total_tokens: totalTokens,
          cost: totalCost
        }
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )

  } catch (error) {
    console.error('AI Chat Error:', error)
    
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Internal server error'
      }),
      { 
        status: 500, 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )
  }
})
