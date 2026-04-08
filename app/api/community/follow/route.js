import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function POST(request) {
  try {
    const { userId, targetUserId } = await request.json()
    
    if (!userId || !targetUserId) {
      return NextResponse.json(
        { error: 'User ID and target user ID are required' },
        { status: 400 }
      )
    }

    if (userId === targetUserId) {
      return NextResponse.json(
        { error: 'Cannot follow yourself' },
        { status: 400 }
      )
    }

    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          get(name) {
            return cookieStore.get(name)?.value
          },
        },
      }
    )

    // Check if already following
    const { data: existingFollow, error: checkError } = await supabase
      .from('follows')
      .select('id')
      .eq('follower_id', userId)
      .eq('following_id', targetUserId)
      .single()

    if (checkError && checkError.code !== 'PGRST116') {
      throw checkError
    }

    if (existingFollow) {
      return NextResponse.json(
        { error: 'Already following this user' },
        { status: 400 }
      )
    }

    // Create follow relationship
    const { data, error } = await supabase
      .from('follows')
      .insert({
        follower_id: userId,
        following_id: targetUserId,
        status: 'active',
        created_at: new Date().toISOString()
      })
      .select()

    if (error) {
      throw error
    }

    // Update follower/following counts manually
    try {
      // First get current counts, then update
      const [targetProfile, userProfile] = await Promise.all([
        supabase.from('profiles').select('follower_count').eq('id', targetUserId).single(),
        supabase.from('profiles').select('following_count').eq('id', userId).single()
      ])
      
      await Promise.all([
        // Increment follower count for target user
        supabase
          .from('profiles')
          .update({ follower_count: (targetProfile.data?.follower_count || 0) + 1 })
          .eq('id', targetUserId),
        // Increment following count for current user  
        supabase
          .from('profiles')
          .update({ following_count: (userProfile.data?.following_count || 0) + 1 })
          .eq('id', userId)
      ])
    } catch (countError) {
      console.log('Count update failed (non-critical):', countError)
    }

    return NextResponse.json({
      success: true,
      message: 'Successfully followed user',
      data
    })

  } catch (error) {
    console.error('Follow API error:', error)
    return NextResponse.json(
      { error: 'Failed to follow user' },
      { status: 500 }
    )
  }
}