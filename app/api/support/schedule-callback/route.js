import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function POST(request) {
  try {
    const { userId, phone, preferredTime, department } = await request.json()

    if (!userId || !phone || !preferredTime) {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields: userId, phone, preferredTime'
      }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('support_callbacks')
      .insert([{
        user_id: userId,
        phone_number: phone,
        preferred_time: preferredTime,
        department,
        status: 'scheduled',
        created_at: new Date().toISOString()
      }])
      .select()

    if (error) throw error

    return NextResponse.json({
      success: true,
      message: 'Callback scheduled successfully',
      data: data?.[0] || null
    }, { status: 200 })
  } catch (error) {
    console.error('Callback scheduling error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to schedule callback'
      },
      { status: 200 }
    )
  }
}
