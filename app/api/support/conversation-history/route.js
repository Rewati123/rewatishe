import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json({
        success: true,
        conversations: []
      }, { status: 200 })
    }

    const { data, error } = await supabase
      .from('ai_sessions')
      .select('id, title, created_at, ai_messages(content)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20)

    if (error) throw error

    const conversations = (data || []).map(session => ({
      id: session.id,
      topic: session.title || 'Support Chat',
      date: session.created_at,
      messages: session.ai_messages || []
    }))

    return NextResponse.json({
      success: true,
      conversations
    }, { status: 200 })
  } catch (error) {
    console.error('History fetch error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch conversation history',
        conversations: []
      },
      { status: 200 }
    )
  }
}
