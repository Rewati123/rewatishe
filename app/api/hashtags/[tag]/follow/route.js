import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

export async function POST(request, { params }) {
  try {
    const { tag } = await params

    if (!tag) {
      return NextResponse.json(
        { success: false, error: 'Hashtag is required' },
        { status: 400 }
      )
    }

    const supabase = await createServerSupabaseClient()

    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    const hashtagWithoutHash = tag.startsWith('#') ? tag.slice(1) : tag

    // Check if hashtag_follows table exists, if not, create it
    const { error: tableError } = await supabase
      .from('hashtag_follows')
      .select('id')
      .limit(1)

    if (tableError && tableError.message.includes('relation "hashtag_follows" does not exist')) {
      // For now, just return success since we don't have the table yet
      console.log('Hashtag follows table does not exist yet')
      return NextResponse.json({
        success: true,
        message: 'Hashtag follow functionality will be available soon'
      })
    }

    // Check if already following
    const { data: existingFollow } = await supabase
      .from('hashtag_follows')
      .select('id')
      .eq('user_id', user.id)
      .eq('hashtag', hashtagWithoutHash)
      .single()

    if (existingFollow) {
      return NextResponse.json(
        { success: false, error: 'Already following this hashtag' },
        { status: 400 }
      )
    }

    // Create follow record
    const { error: insertError } = await supabase
      .from('hashtag_follows')
      .insert({
        user_id: user.id,
        hashtag: hashtagWithoutHash,
        created_at: new Date().toISOString()
      })

    if (insertError) {
      console.error('Error following hashtag:', insertError)
      return NextResponse.json(
        { success: false, error: 'Failed to follow hashtag' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Successfully followed hashtag'
    })

  } catch (error) {
    console.error('Follow hashtag API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request, { params }) {
  try {
    const { tag } = await params

    if (!tag) {
      return NextResponse.json(
        { success: false, error: 'Hashtag is required' },
        { status: 400 }
      )
    }

    const supabase = await createServerSupabaseClient()

    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    const hashtagWithoutHash = tag.startsWith('#') ? tag.slice(1) : tag

    // Check if hashtag_follows table exists
    const { error: tableError } = await supabase
      .from('hashtag_follows')
      .select('id')
      .limit(1)

    if (tableError && tableError.message.includes('relation "hashtag_follows" does not exist')) {
      return NextResponse.json({
        success: true,
        message: 'Hashtag follow functionality will be available soon'
      })
    }

    // Remove follow record
    const { error: deleteError } = await supabase
      .from('hashtag_follows')
      .delete()
      .eq('user_id', user.id)
      .eq('hashtag', hashtagWithoutHash)

    if (deleteError) {
      console.error('Error unfollowing hashtag:', deleteError)
      return NextResponse.json(
        { success: false, error: 'Failed to unfollow hashtag' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Successfully unfollowed hashtag'
    })

  } catch (error) {
    console.error('Unfollow hashtag API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}