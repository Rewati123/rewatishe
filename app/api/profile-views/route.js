import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const { viewerId, viewedId } = await request.json()

    if (!viewerId || !viewedId || viewerId === viewedId) {
      return NextResponse.json({ success: false, error: 'Invalid parameters' }, { status: 400 })
    }

    // Insert profile view
    const { error } = await supabase
      .from('profile_views')
      .insert({
        viewer_id: viewerId,
        viewed_id: viewedId,
        viewed_at: new Date().toISOString()
      })

    if (error) {
      console.error('Profile view insert error:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Profile view API error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}