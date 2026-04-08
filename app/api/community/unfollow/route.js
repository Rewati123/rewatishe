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

    // Check if following exists
    const { data: existingFollow, error: checkError } = await supabase
      .from('follows')
      .select('id')
      .eq('follower_id', userId)
      .eq('following_id', targetUserId)
      .single()

    if (checkError) {
      if (checkError.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Not following this user' },
          { status: 400 }
        )
      }
      throw checkError
    }

    // Remove follow relationship
    const { error } = await supabase
      .from('follows')
      .delete()
      .eq('follower_id', userId)
      .eq('following_id', targetUserId)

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
        // Decrement follower count for target user (prevent negative)
        supabase
          .from('profiles')
          .update({ follower_count: Math.max((targetProfile.data?.follower_count || 0) - 1, 0) })
          .eq('id', targetUserId),
        // Decrement following count for current user (prevent negative)
        supabase
          .from('profiles')
          .update({ following_count: Math.max((userProfile.data?.following_count || 0) - 1, 0) })
          .eq('id', userId)
      ])
    } catch (countError) {
      console.log('Count update failed (non-critical):', countError)
    }

    return NextResponse.json({
      success: true,
      message: 'Successfully unfollowed user'
    })

  } catch (error) {
    console.error('Unfollow API error:', error)
    return NextResponse.json(
      { error: 'Failed to unfollow user' },
      { status: 500 }
    )
  }
}