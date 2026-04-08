import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

export async function POST(request) {
  try {
    const { postId, reactionType } = await request.json()
    
    if (!postId) {
      return NextResponse.json({ error: 'Post ID is required' }, { status: 400 })
    }

    const supabase = await createServerSupabaseClient()
    
    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!reactionType) {
      // Remove reaction
      const { error: deleteError } = await supabase
        .from('post_reactions')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', user.id)

      if (deleteError) {
        console.error('Error removing reaction:', deleteError)
        return NextResponse.json({ error: 'Failed to remove reaction' }, { status: 500 })
      }

      return NextResponse.json({ success: true, reaction: null })
    }

    // Upsert reaction (insert or update)
    const { data, error } = await supabase
      .from('post_reactions')
      .upsert({
        post_id: postId,
        user_id: user.id,
        reaction_type: reactionType,
        created_at: new Date().toISOString()
      }, {
        onConflict: 'post_id,user_id'
      })
      .select()

    if (error) {
      console.error('Error saving reaction:', error)
      return NextResponse.json({ error: 'Failed to save reaction' }, { status: 500 })
    }

    // Get updated reaction counts
    const { data: reactionCounts, error: countsError } = await supabase
      .from('post_reactions')
      .select('reaction_type')
      .eq('post_id', postId)

    if (countsError) {
      console.error('Error fetching reaction counts:', countsError)
    }

    // Calculate counts by reaction type
    const counts = {}
    reactionCounts?.forEach(reaction => {
      counts[reaction.reaction_type] = (counts[reaction.reaction_type] || 0) + 1
    })

    return NextResponse.json({ 
      success: true, 
      reaction: data?.[0] || { reaction_type: reactionType },
      counts 
    })

  } catch (error) {
    console.error('Reaction API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const postId = searchParams.get('postId')
    
    if (!postId) {
      return NextResponse.json({ error: 'Post ID is required' }, { status: 400 })
    }

    const supabase = await createServerSupabaseClient()
    
    // Get reactions with user details
    const { data: reactions, error } = await supabase
      .from('post_reactions')
      .select(`
        *,
        profiles!inner(
          id,
          full_name,
          username,
          avatar_url,
          headline
        )
      `)
      .eq('post_id', postId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching reactions:', error)
      return NextResponse.json({ error: 'Failed to fetch reactions' }, { status: 500 })
    }

    // Format reactions for response
    const formattedReactions = reactions.map(reaction => ({
      id: reaction.id,
      reaction_type: reaction.reaction_type,
      created_at: reaction.created_at,
      user: {
        id: reaction.profiles.id,
        full_name: reaction.profiles.full_name,
        username: reaction.profiles.username,
        avatar_url: reaction.profiles.avatar_url,
        headline: reaction.profiles.headline
      }
    }))

    // Calculate counts
    const counts = {}
    reactions.forEach(reaction => {
      counts[reaction.reaction_type] = (counts[reaction.reaction_type] || 0) + 1
    })

    return NextResponse.json({
      reactions: formattedReactions,
      counts,
      total: reactions.length
    })

  } catch (error) {
    console.error('Get reactions API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}