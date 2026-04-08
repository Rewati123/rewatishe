import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(request, { params }) {
  try {
    console.log('🔍 HASHTAG API CALLED')
    
    // Get tag from params
    const { tag } = await params
    console.log('Tag:', tag)
    
    if (!tag) {
      return NextResponse.json({
        success: true,
        posts: [],
        stats: {
          totalPosts: 0,
          trending: false,
          description: 'No hashtag specified',
          followers: 0
        }
      })
    }
    
    // Decode tag
    const decodedTag = decodeURIComponent(tag)
    const hashtagWithoutHash = decodedTag.startsWith('#') ? decodedTag.slice(1) : decodedTag
    const hashtagWithHash = `#${hashtagWithoutHash}`
    
    console.log('Processing:', { decodedTag, hashtagWithoutHash, hashtagWithHash })
    
    // Check Supabase credentials
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    
    if (!supabaseUrl || !supabaseKey) {
      console.error('❌ Missing Supabase credentials')
      return NextResponse.json({
        success: true,
        posts: [],
        stats: {
          totalPosts: 0,
          trending: false,
          description: `Posts tagged with #${hashtagWithoutHash}`,
          followers: 0
        }
      })
    }
    
    try {
      // Create Supabase client
      const supabase = createClient(supabaseUrl, supabaseKey)
      
      // Try to fetch posts
      console.log(`🔎 Searching for: ${hashtagWithHash}`)
      
      const { data: posts, error: postsError } = await supabase
        .from('posts')
        .select('*')
        .ilike('content', `%${hashtagWithHash}%`)
        .order('created_at', { ascending: false })
        .limit(20)
      
      if (postsError) {
        console.error('❌ Posts query error:', postsError.message)
        console.log('📝 Returning empty results due to query error')
        
        // Return empty but successful response
        return NextResponse.json({
          success: true,
          posts: [],
          stats: {
            totalPosts: 0,
            trending: false,
            description: `Posts tagged with #${hashtagWithoutHash}`,
            followers: 0
          }
        })
      }
      
      console.log(`✅ Found ${posts?.length || 0} posts`)
      
      // If no posts found
      if (!posts || posts.length === 0) {
        return NextResponse.json({
          success: true,
          posts: [],
          stats: {
            totalPosts: 0,
            trending: false,
            description: `Posts tagged with #${hashtagWithoutHash}`,
            followers: 0
          }
        })
      }
      
      // Get user profiles
      const userIds = [...new Set(posts.map(post => post.user_id))]
      let profiles = []
      
      try {
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('*')
          .in('id', userIds)
        
        if (!profilesError) {
          profiles = profilesData || []
        }
      } catch (profileError) {
        console.log('⚠️ Could not fetch profiles:', profileError.message)
      }
      
      // Create profile map
      const profileMap = {}
      profiles.forEach(profile => {
        profileMap[profile.id] = profile
      })
      
      // Format posts
      const formattedPosts = posts.map(post => ({
        id: post.id || `post-${Math.random()}`,
        content: post.content || '',
        user_id: post.user_id || 'unknown',
        created_at: post.created_at || new Date().toISOString(),
        updated_at: post.updated_at || new Date().toISOString(),
        media_urls: post.media_urls || [],
        tags: post.tags || [],
        likes_count: post.likes_count || 0,
        comments_count: post.comments_count || 0,
        shares_count: post.shares_count || 0,
        post_type: post.post_type || 'text',
        visibility: post.visibility || 'public',
        user: profileMap[post.user_id] ? {
          id: profileMap[post.user_id].id,
          full_name: profileMap[post.user_id].full_name || 'User',
          username: profileMap[post.user_id].username || `user_${post.user_id.slice(0, 6)}`,
          avatar_url: profileMap[post.user_id].avatar_url || '/placeholder.svg',
          occupation: profileMap[post.user_id].occupation || '',
          location: profileMap[post.user_id].location || ''
        } : {
          id: post.user_id || 'unknown',
          full_name: 'Anonymous User',
          username: `user_${(post.user_id || 'unknown').slice(0, 6)}`,
          avatar_url: '/placeholder.svg',
          occupation: '',
          location: ''
        }
      }))
      
      // Get total count
      let totalPosts = 0
      try {
        const { count } = await supabase
          .from('posts')
          .select('*', { count: 'exact', head: true })
          .ilike('content', `%${hashtagWithHash}%`)
        
        totalPosts = count || 0
      } catch (countError) {
        console.log('⚠️ Could not get count:', countError.message)
        totalPosts = posts.length
      }
      
      // Create stats
      const stats = {
        totalPosts,
        trending: totalPosts > 10,
        description: `Posts tagged with #${hashtagWithoutHash}`,
        followers: Math.floor(totalPosts * 0.5)
      }
      
      console.log('✅ Returning successful response')
      
      return NextResponse.json({
        success: true,
        posts: formattedPosts,
        stats,
        hasMore: false
      })
      
    } catch (supabaseError) {
      console.error('❌ Supabase operation failed:', supabaseError.message)
      
      // Return empty but successful response
      return NextResponse.json({
        success: true,
        posts: [],
        stats: {
          totalPosts: 0,
          trending: false,
          description: `Posts tagged with #${hashtagWithoutHash}`,
          followers: 0
        }
      })
    }
    
  } catch (error) {
    console.error('💥 HASHTAG API CRASH:', error)
    
    // Get tag safely for description
    let hashtagWithoutHash = 'unknown'
    try {
      const { tag } = await params
      const decodedTag = decodeURIComponent(tag)
      hashtagWithoutHash = decodedTag.startsWith('#') ? decodedTag.slice(1) : decodedTag
    } catch (e) {
      console.error('Could not get tag:', e)
    }
    
    // Always return success with empty data
    return NextResponse.json({
      success: true,
      posts: [],
      stats: {
        totalPosts: 0,
        trending: false,
        description: `Posts tagged with #${hashtagWithoutHash}`,
        followers: 0
      }
    })
  }
}