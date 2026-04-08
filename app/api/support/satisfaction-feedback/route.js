import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function POST(request) {
  try {
    const { userId, rating, feedback, department } = await request.json()

    if (!userId || typeof rating !== 'number') {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields: userId, rating'
      }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('support_satisfaction')
      .insert([{
        user_id: userId,
        rating,
        feedback,
        department,
        created_at: new Date().toISOString()
      }])
      .select()

    if (error) throw error

    return NextResponse.json({
      success: true,
      message: 'Feedback recorded successfully',
      data: data?.[0] || null
    }, { status: 200 })
  } catch (error) {
    console.error('Feedback error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to save feedback'
      },
      { status: 200 }
    )
  }
}
