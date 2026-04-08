import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

/**
 * GET /api/posts/[id]/comments
 * Fetch comments for a specific post
 */
export async function GET(request, { params }) {
  try {
    const { id: postId } = await params
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')

    if (!postId) {
      return NextResponse.json(
        { success: false, error: 'Post ID is required' },
        { status: 400 }
      )
    }

    const supabase = await createServerSupabaseClient()

    // Fetch all comments for the post
    const { data: allComments, error: commentsError } = await supabase
      .from('comments')
      .select(`
        id,
        content,
        user_id,
        post_id,
        parent_comment_id,
        created_at,
        updated_at
      `)
      .eq('post_id', postId)
      .order('created_at', { ascending: true })

    if (commentsError) {
      console.error('Error fetching comments:', commentsError)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch comments', details: commentsError.message },
        { status: 500 }
      )
    }

    if (!allComments || allComments.length === 0) {
      return NextResponse.json({ 
        success: true, 
        data: [], 
        hasMore: false 
      })
    }

    // Paginate top-level only; include their replies in the payload
    const topLevel = allComments.filter(c => c.parent_comment_id == null)
    const page = topLevel.slice(offset, offset + limit)

    const pageIds = new Set(page.map(c => c.id))
    const replies = allComments.filter(c => c.parent_comment_id && pageIds.has(c.parent_comment_id))
    const involved = [...page, ...replies]

    // Get profiles for involved users
    const userIds = [...new Set(involved.map(c => c.user_id))]
    
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, full_name, username, avatar_url')
      .in('id', userIds)

    if (profilesError) {
      console.error('Error fetching profiles:', profilesError)
      // Continue without profiles - don't fail the entire request
    }

    // Create a map of user profiles
    const profileMap = {}
    if (profiles) {
      profiles.forEach(profile => {
        profileMap[profile.id] = {
          id: profile.id,
          full_name: profile.full_name || 'Unknown User',
          username: profile.username || profile.id.slice(0, 8),
          avatar_url: profile.avatar_url || '/placeholder.svg'
        }
      })
    }

    // Get likes for these comments (if likes table exists)
    let commentLikes = {}
    try {
      const commentIds = involved.map(c => c.id)
      const { data: likes } = await supabase
        .from('comment_likes')
        .select('comment_id, user_id')
        .in('comment_id', commentIds)

      if (likes) {
        likes.forEach(like => {
          if (!commentLikes[like.comment_id]) {
            commentLikes[like.comment_id] = []
          }
          commentLikes[like.comment_id].push(like.user_id)
        })
      }
    } catch (error) {
      // Likes table might not exist yet, continue without it
      console.log('Comment likes table not available:', error.message)
    }

    // Format comments with user profiles and like data
    const formattedComments = involved.map(comment => ({
      ...comment,
      likes_count: commentLikes[comment.id]?.length || 0,
      replies_count: involved.filter(c => c.parent_comment_id === comment.id).length,
      user: profileMap[comment.user_id] || {
        id: comment.user_id,
        full_name: 'Unknown User',
        username: comment.user_id.slice(0, 8),
        avatar_url: '/placeholder.svg'
      },
      likes: commentLikes[comment.id] || [],
      liked_by_current_user: false // TODO: Add current user context
    }))

    // Organize comments hierarchically
    const topLevelComments = formattedComments
      .filter(c => c.parent_comment_id == null)
      .slice(offset, offset + limit)

    const commentsWithReplies = topLevelComments.map(comment => ({
      ...comment,
      replies: formattedComments
        .filter(c => c.parent_comment_id === comment.id)
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    }))

    const hasMore = topLevel.length > offset + limit

    return NextResponse.json({
      success: true,
      data: commentsWithReplies,
      hasMore,
      total: topLevel.length
    })

  } catch (error) {
    console.error('Comments API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/posts/[id]/comments
 * Create a new comment for a post
 */
export async function POST(request, { params }) {
  try {
    const { id: postId } = params
    const body = await request.json()
    const { content, parent_comment_id = null } = body

    if (!postId || !content) {
      return NextResponse.json(
        { success: false, error: 'Post ID and content are required' },
        { status: 400 }
      )
    }

    const supabase = await createServerSupabaseClient()

    // Get current user (you might need to implement proper auth here)
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Create the comment
    const { data: comment, error: insertError } = await supabase
      .from('comments')
      .insert({
        content,
        user_id: user.id,
        post_id: postId,
        parent_comment_id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select(`
        id,
        content,
        user_id,
        post_id,
        parent_comment_id,
        created_at,
        updated_at
      `)
      .single()

    if (insertError) {
      console.error('Error creating comment:', insertError)
      return NextResponse.json(
        { success: false, error: 'Failed to create comment' },
        { status: 500 }
      )
    }

    // Get user profile for the response
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, full_name, username, avatar_url')
      .eq('id', user.id)
      .single()

    const formattedComment = {
      ...comment,
      likes_count: 0,
      replies_count: 0,
      user: profile || {
        id: user.id,
        full_name: user.email?.split('@')[0] || 'User',
        username: user.id.slice(0, 8),
        avatar_url: '/placeholder.svg'
      },
      likes: [],
      liked_by_current_user: false,
      replies: []
    }

    return NextResponse.json({
      success: true,
      data: formattedComment
    })

  } catch (error) {
    console.error('Create comment API error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}