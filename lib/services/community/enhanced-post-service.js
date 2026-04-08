"use client"

import { supabase } from "@/lib/supabase"
import { toast } from "sonner"

export const enhancedPostService = {
  // ============================================
  // CREATE POST (Your existing code - no changes)
  // ============================================
  async createPost(postData) {
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser()
      const user = authData?.user
      if (authError || !user) throw new Error('User not authenticated')

      // Upload media files if any
      let mediaUrls = []
      if (postData.media && postData.media.length > 0) {
        mediaUrls = await this.uploadMedia(postData.media)
      }

      // Prepare post data using existing schema
      const post = {
        user_id: user.id,
        content: postData.content,
        post_type: postData.post_type || 'post',
        visibility: postData.privacy || 'public',
        event_location: postData.location || null,
        media_urls: mediaUrls,
        celebration_data: postData.celebration_data || null,
        product_data: postData.product_data || null,
        service_data: postData.service_data || null,
        created_at: new Date().toISOString()
      }

      // Handle event data using existing events table
      if (postData.post_type === 'event' && postData.event_data) {
        post.event_title = postData.event_data.title
        post.event_description = postData.event_data.description
        post.event_location = postData.event_data.location
        post.event_start_time = postData.event_data.date + 'T' + (postData.event_data.time || '00:00')
        post.event_rsvp_enabled = true
      }

      const { data: postDataResult, error } = await supabase
        .from('posts')
        .insert([post])
        .select('*')
        .single()

      if (error) throw error

      // Handle poll creation using existing polls table
      if (postData.post_type === 'poll' && postData.poll_data) {
        await this.createPollForPost(postDataResult.id, postData.poll_data)
      }

      return { success: true, data: postDataResult }
    } catch (error) {
      console.error('Error creating post:', error)
      return { success: false, error: error.message }
    }
  },

  // ============================================
  // UPLOAD MEDIA (Your existing code - no changes)
  // ============================================
  async uploadMedia(mediaFiles) {
    const uploadPromises = mediaFiles.map(async (media) => {
      const fileExt = media.file.name.split('.').pop()
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
      const filePath = `posts/${fileName}`

      const { data, error } = await supabase.storage
        .from('post-media')
        .upload(filePath, media.file)

      if (error) throw error

      const { data: { publicUrl } } = supabase.storage
        .from('post-media')
        .getPublicUrl(filePath)

      return {
        type: media.type,
        url: publicUrl,
        filename: fileName
      }
    })

    return await Promise.all(uploadPromises)
  },

  // ============================================
  // GET POSTS WITH USER PROFILES (FIXED - removed shop_name)
  // ============================================
  async getPosts(filters = {}) {
    try {
      console.log('📊 Fetching posts with filters:', filters)

      // ✅ FIXED: Only select columns that exist in profiles table
      let query = supabase
        .from('posts')
        .select(`
          *,
          profiles:user_id (
            id,
            full_name,
            username,
            avatar_url,
            headline,
            bio,
            is_verified,
            gender,
            follower_count,
            following_count,
            connections_count,
            occupation,
            location,
            website_url
         
          )
        `)
        .eq('is_deleted', false)
        .order('created_at', { ascending: false })

      // Apply filters
      if (filters.post_type) {
        query = query.eq('post_type', filters.post_type)
      }
      
      if (filters.user_id) {
        query = query.eq('user_id', filters.user_id)
      }
      
      if (filters.visibility) {
        query = query.eq('visibility', filters.visibility)
      }

      if (filters.limit) {
        query = query.limit(filters.limit)
      }

      const { data: posts, error } = await query

      if (error) {
        console.error('❌ Posts query error:', error)
        throw error
      }

      if (!posts || posts.length === 0) {
        console.log('📭 No posts found')
        return { success: true, data: [] }
      }

      console.log(`✅ Fetched ${posts.length} posts with profiles`)

      // Get current user for reactions
      const { data: authData } = await supabase.auth.getUser()
      const currentUserId = authData?.user?.id

      // Enhance posts with additional data
      const enhancedPosts = await Promise.all(
        posts.map(async (post) => {
          const enhanced = { ...post }
          
          // Add poll results if it's a poll
          if (post.post_type === 'poll') {
            enhanced.poll_results = await this.getPollResults(post.id)
            enhanced.user_vote = await this.getUserPollVote(post.id)
          }

          // Add event attendance if it's an event
          if (post.post_type === 'event') {
            enhanced.event_attendance = await this.getEventAttendance(post.id)
            enhanced.user_attendance = await this.getUserEventStatus(post.id)
          }

          // Add inquiry count for products
          if (post.post_type === 'product') {
            enhanced.inquiry_count = await this.getProductInquiryCount(post.id)
          }

          // Add booking count for services
          if (post.post_type === 'service') {
            enhanced.booking_count = await this.getServiceBookingCount(post.id)
          }

          return enhanced
        })
      )

      // Process the posts with additional formatting
      const processedPosts = await this.processPostData(enhancedPosts, currentUserId)

      return { success: true, data: processedPosts }

    } catch (error) {
      console.error('❌ Error fetching posts:', error)
      return { success: false, error: error.message, data: [] }
    }
  },

  // ============================================
  // GET SINGLE POST BY ID (CRITICAL FIX - removed shop_name)
  // ============================================
  async getPostById(postId) {
    try {
      console.log('🔍 Fetching post by ID:', postId)

      if (!postId) {
        return { success: false, error: 'Post ID is required' }
      }

      const { data: authData, error: authError } = await supabase.auth.getUser()
      const user = authData?.user

      // ✅ FIXED: Only select columns that exist in profiles table
      let query = supabase
        .from('posts')
        .select(`
          *,
          profiles:user_id (
            id,
            full_name,
            username,
            avatar_url,
            headline,
            bio,
            is_verified,
            gender,
            follower_count,
            following_count,
            connections_count,
            is_online,
            last_seen,
            cover_url,
            location,
            occupation,
            website_url,
            instagram_url,
            linkedin_url,
            twitter_url,
            facebook_url,
            created_at
         
          )
        `)
        .eq('id', postId)
        .eq('is_deleted', false)
        
      // If user is not authenticated, only show public posts
      if (!user) {
        query = query.eq('visibility', 'public')
      }
      
      const { data: post, error } = await query.single()

      if (error) {
        console.error('❌ Post fetch error:', error)
        if (error.code === 'PGRST116') {
          return { success: false, error: 'Post not found' }
        }
        return { success: false, error: error.message }
      }

      if (!post) {
        return { success: false, error: 'Post not found' }
      }

      console.log('✅ Post fetched with profile:', {
        postId: post.id,
        userId: post.user_id,
        userName: post.profiles?.full_name,
        userAvatar: post.profiles?.avatar_url,
        isVerified: post.profiles?.is_verified,
        gender: post.profiles?.gender
      })

      // Fetch reactions
      const { data: reactions, error: reactionsError } = await supabase
        .from('post_reactions')
        .select('id, reaction_type, user_id')
        .eq('post_id', postId)

      if (reactionsError) {
        console.warn('⚠️ Could not fetch reactions:', reactionsError.message)
      }

      // Fetch comments
      const { data: comments, error: commentsError } = await supabase
        .from('comments')
        .select(`
          id,
          content,
          created_at,
          user_id
        `)
        .eq('post_id', postId)
        .eq('is_deleted', false)
        .order('created_at', { ascending: true })

      if (commentsError) {
        console.warn('⚠️ Could not fetch comments:', commentsError.message)
      }

      // Fetch polls
      const { data: polls, error: pollsError } = await supabase
        .from('polls')
        .select(`
          id,
          question,
          poll_options (
            id,
            option_text,
            poll_votes (
              id,
              user_id
            )
          )
        `)
        .eq('post_id', postId)

      if (pollsError) {
        console.warn('⚠️ Could not fetch polls:', pollsError.message)
      }

      // Add data to post
      post.post_reactions = reactions || []
      post.polls = polls || []

      // Fetch comment authors with profiles
      if (comments && comments.length > 0) {
        const commentUserIds = [...new Set(comments.map(comment => comment.user_id))]
        
        const { data: commentProfiles } = await supabase
          .from('profiles')
          .select('id, full_name, username, avatar_url, headline, is_verified')
          .in('id', commentUserIds)

        const commentProfilesMap = {}
        if (commentProfiles) {
          commentProfiles.forEach(profile => {
            commentProfilesMap[profile.id] = profile
          })
        }

        post.comments = comments.map(comment => ({
          ...comment,
          profiles: commentProfilesMap[comment.user_id] || {
            id: comment.user_id,
            full_name: 'Anonymous',
            username: 'anonymous',
            avatar_url: null
          }
        }))
      } else {
        post.comments = []
      }

      // Process single post
      const processedPosts = await this.processPostData([post], user?.id)
      
      return { 
        success: true, 
        data: processedPosts[0] || null 
      }

    } catch (error) {
      console.error('❌ Error in getPostById:', error)
      return { success: false, error: error?.message || 'Unknown error occurred' }
    }
  },

  // ============================================
  // CREATE POLL FOR POST (Your existing code - no changes)
  // ============================================
  async createPollForPost(postId, pollData) {
    try {
      // Create poll record
      const { data: poll, error: pollError } = await supabase
        .from('polls')
        .insert([{
          post_id: postId,
          question: pollData.question || 'Poll',
          duration: `${pollData.duration_days}days`,
          expires_at: new Date(Date.now() + (pollData.duration_days * 24 * 60 * 60 * 1000)).toISOString()
        }])
        .select('*')
        .single()

      if (pollError) throw pollError

      // Create poll options
      const options = pollData.options.map((option, index) => ({
        poll_id: poll.id,
        option_text: option,
        position: index
      }))

      const { error: optionsError } = await supabase
        .from('poll_options')
        .insert(options)

      if (optionsError) throw optionsError

      return { success: true }
    } catch (error) {
      console.error('Error creating poll:', error)
      return { success: false, error: error.message }
    }
  },

  // ============================================
  // POLL VOTING (Your existing code - no changes)
  // ============================================
  async votePoll(postId, optionId) {
    try {
      const { user } = await supabase.auth.getUser()
      if (!user?.user) throw new Error('User not authenticated')

      // Get poll ID from post
      const { data: poll } = await supabase
        .from('polls')
        .select('id')
        .eq('post_id', postId)
        .single()

      if (!poll) throw new Error('Poll not found')

      // Check if user already voted
      const { data: existingVote } = await supabase
        .from('poll_votes')
        .select('id')
        .eq('poll_id', poll.id)
        .eq('user_id', user.user.id)
        .single()

      if (existingVote) {
        // Update existing vote
        const { error } = await supabase
          .from('poll_votes')
          .update({ option_id: optionId })
          .eq('id', existingVote.id)

        if (error) throw error
      } else {
        // Create new vote
        const { error } = await supabase
          .from('poll_votes')
          .insert([{
            poll_id: poll.id,
            option_id: optionId,
            user_id: user.user.id
          }])

        if (error) throw error
      }

      return { success: true }
    } catch (error) {
      console.error('Error voting on poll:', error)
      return { success: false, error: error.message }
    }
  },

  // ============================================
  // GET POLL RESULTS (Your existing code - no changes)
  // ============================================
  async getPollResults(postId) {
    try {
      const { data, error } = await supabase
        .rpc('get_poll_results_from_existing', { poll_post_id: postId })

      if (error) throw error
      return data || []
    } catch (error) {
      console.error('Error getting poll results:', error)
      return []
    }
  },

  // ============================================
  // GET USER POLL VOTE (Your existing code - no changes)
  // ============================================
  async getUserPollVote(postId) {
    try {
      const { user } = await supabase.auth.getUser()
      if (!user?.user) return null

      // Get poll ID first
      const { data: poll } = await supabase
        .from('polls')
        .select('id')
        .eq('post_id', postId)
        .single()

      if (!poll) return null

      const { data, error } = await supabase
        .from('poll_votes')
        .select('option_id')
        .eq('poll_id', poll.id)
        .eq('user_id', user.user.id)
        .single()

      if (error && error.code !== 'PGRST116') throw error
      return data?.option_id ?? null
    } catch (error) {
      console.error('Error getting user poll vote:', error)
      return null
    }
  },

  // ============================================
  // EVENT FUNCTIONS (Your existing code - no changes)
  // ============================================
  async updateEventStatus(postId, status) {
    try {
      const { user } = await supabase.auth.getUser()
      if (!user?.user) throw new Error('User not authenticated')

      // Get event ID from post
      const { data: event } = await supabase
        .from('events')
        .select('id')
        .eq('post_id', postId)
        .single()

      if (!event) {
        // Create event record if it doesn't exist
        const { data: post } = await supabase
          .from('posts')
          .select('event_title, event_description, event_location, event_start_time, user_id')
          .eq('id', postId)
          .single()

        if (post) {
          const { data: newEvent, error: eventError } = await supabase
            .from('events')
            .insert([{
              organizer_id: post.user_id,
              title: post.event_title || 'Event',
              description: post.event_description,
              location: post.event_location,
              start_time: post.event_start_time
            }])
            .select('id')
            .single()

          if (eventError) throw eventError
          event = newEvent
        }
      }

      const { error } = await supabase
        .from('event_registrations')
        .upsert([{
          event_id: event.id,
          post_id: postId,
          user_id: user.user.id,
          status: status
        }])

      if (error) throw error
      return { success: true }
    } catch (error) {
      console.error('Error updating event status:', error)
      return { success: false, error: error.message }
    }
  },

  async getEventAttendance(postId) {
    try {
      const { data, error } = await supabase
        .rpc('get_event_attendance_from_existing', { event_post_id: postId })

      if (error) throw error
      return data || []
    } catch (error) {
      console.error('Error getting event attendance:', error)
      return []
    }
  },

  async getUserEventStatus(postId) {
    try {
      const { user } = await supabase.auth.getUser()
      if (!user?.user) return null

      const { data, error } = await supabase
        .from('event_registrations')
        .select('status')
        .eq('post_id', postId)
        .eq('user_id', user.user.id)
        .single()

      if (error && error.code !== 'PGRST116') throw error
      return data?.status ?? null
    } catch (error) {
      console.error('Error getting user event status:', error)
      return null
    }
  },

  // ============================================
  // PRODUCT FUNCTIONS (Your existing code - no changes)
  // ============================================
  async createProductInquiry(postId, inquiryData) {
    try {
      const { user } = await supabase.auth.getUser()
      if (!user?.user) throw new Error('User not authenticated')

      const { error } = await supabase
        .from('product_inquiries')
        .insert([{
          post_id: postId,
          user_id: user.user.id,
          message: inquiryData.message,
          contact_info: inquiryData.contact_info || {}
        }])

      if (error) throw error
      return { success: true }
    } catch (error) {
      console.error('Error creating product inquiry:', error)
      return { success: false, error: error.message }
    }
  },

  async getProductInquiryCount(postId) {
    try {
      const { count, error } = await supabase
        .from('product_inquiries')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', postId)

      if (error) throw error
      return count || 0
    } catch (error) {
      console.error('Error getting product inquiry count:', error)
      return 0
    }
  },

  // ============================================
  // SERVICE FUNCTIONS (Your existing code - no changes)
  // ============================================
  async createServiceBooking(postId, bookingData) {
    try {
      const { user } = await supabase.auth.getUser()
      if (!user?.user) throw new Error('User not authenticated')

      const { error } = await supabase
        .from('service_bookings')
        .insert([{
          post_id: postId,
          user_id: user.user.id,
          preferred_date: bookingData.preferred_date,
          preferred_time: bookingData.preferred_time,
          message: bookingData.message,
          contact_info: bookingData.contact_info || {}
        }])

      if (error) throw error
      return { success: true }
    } catch (error) {
      console.error('Error creating service booking:', error)
      return { success: false, error: error.message }
    }
  },

  async getServiceBookingCount(postId) {
    try {
      const { count, error } = await supabase
        .from('service_bookings')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', postId)

      if (error) throw error
      return count || 0
    } catch (error) {
      console.error('Error getting service booking count:', error)
      return 0
    }
  },

  // ============================================
  // GET USER INQUIRIES (Your existing code - no changes)
  // ============================================
  async getUserInquiries() {
    try {
      const { user } = await supabase.auth.getUser()
      if (!user?.user) throw new Error('User not authenticated')

      const { data: inquiries, error } = await supabase
        .from('product_inquiries')
        .select('*')
        .eq('user_id', user.user.id)
        .order('created_at', { ascending: false })

      if (error) throw error

      if (!inquiries || inquiries.length === 0) {
        return { success: true, data: [] }
      }

      const postIds = [...new Set(inquiries.map(inquiry => inquiry.post_id))]
      
      const { data: posts } = await supabase
        .from('posts')
        .select(`
          id, 
          content, 
          product_data, 
          user_id,
          profiles:user_id (
            id,
            full_name,
            username,
            avatar_url
          )
        `)
        .in('id', postIds)

      const postsMap = {}
      if (posts) {
        posts.forEach(post => {
          postsMap[post.id] = post
        })
      }

      const enhancedInquiries = inquiries.map(inquiry => ({
        ...inquiry,
        posts: postsMap[inquiry.post_id] || null
      }))

      return { success: true, data: enhancedInquiries }
    } catch (error) {
      console.error('Error getting user inquiries:', error)
      return { success: false, error: error.message }
    }
  },

  // ============================================
  // GET USER BOOKINGS (Your existing code - no changes)
  // ============================================
  async getUserBookings() {
    try {
      const { user } = await supabase.auth.getUser()
      if (!user?.user) throw new Error('User not authenticated')

      const { data: bookings, error } = await supabase
        .from('service_bookings')
        .select('*')
        .eq('user_id', user.user.id)
        .order('created_at', { ascending: false })

      if (error) throw error

      if (!bookings || bookings.length === 0) {
        return { success: true, data: [] }
      }

      const postIds = [...new Set(bookings.map(booking => booking.post_id))]
      
      const { data: posts } = await supabase
        .from('posts')
        .select(`
          id, 
          content, 
          service_data, 
          user_id,
          profiles:user_id (
            id,
            full_name,
            username,
            avatar_url
          )
        `)
        .in('id', postIds)

      const postsMap = {}
      if (posts) {
        posts.forEach(post => {
          postsMap[post.id] = post
        })
      }

      const enhancedBookings = bookings.map(booking => ({
        ...booking,
        posts: postsMap[booking.post_id] || null
      }))

      return { success: true, data: enhancedBookings }
    } catch (error) {
      console.error('Error getting user bookings:', error)
      return { success: false, error: error.message }
    }
  },

  // ============================================
  // PROCESS POST DATA (Helper function - UPDATED)
  // ============================================
  async processPostData(posts, currentUserId) {
    return posts.map(post => {
      // Calculate reaction counts
      const reactionCounts = {}
      const reactions = post.post_reactions || []
      reactions.forEach(reaction => {
        reactionCounts[reaction.reaction_type] = (reactionCounts[reaction.reaction_type] || 0) + 1
      })

      // Get user's reaction
      const userReaction = currentUserId 
        ? reactions.find(r => r.user_id === currentUserId)?.reaction_type || null
        : null

      // Process poll data if exists
      let pollData = null
      if (post.polls && post.polls.length > 0) {
        const poll = post.polls[0]
        const options = poll.poll_options || []
        const totalVotes = options.reduce((sum, option) => sum + (option.poll_votes?.length || 0), 0)
        
        pollData = {
          id: poll.id,
          question: poll.question,
          options: options.map(option => ({
            id: option.id,
            text: option.option_text,
            votes: option.poll_votes?.length || 0,
            percentage: totalVotes > 0 ? Math.round(((option.poll_votes?.length || 0) / totalVotes) * 100) : 0,
            voted: currentUserId ? option.poll_votes?.some(vote => vote.user_id === currentUserId) : false
          })),
          totalVotes,
          hasVoted: currentUserId ? options.some(option => 
            option.poll_votes?.some(vote => vote.user_id === currentUserId)
          ) : false
        }
      }

      // Create author object with only existing profile fields
      const author = post.profiles ? {
        id: post.profiles.id,
        full_name: post.profiles.full_name || 'Anonymous User',
        username: post.profiles.username || 'anonymous',
        avatar_url: post.profiles.avatar_url,
        headline: post.profiles.headline,
        bio: post.profiles.bio,
        is_verified: post.profiles.is_verified || false,
        gender: post.profiles.gender,
        follower_count: post.profiles.follower_count || 0,
        following_count: post.profiles.following_count || 0,
        connections_count: post.profiles.connections_count || 0,
        is_online: post.profiles.is_online || false,
        location: post.profiles.location,
        occupation: post.profiles.occupation,
        website_url: post.profiles.website_url
        // ❌ Removed shop_name
      } : {
        id: post.user_id,
        full_name: 'Anonymous User',
        username: 'anonymous',
        avatar_url: null,
        is_verified: false
      }

      return {
        ...post,
        author: author,
        reactionCounts,
        userReaction,
        poll: pollData,
        stats: {
          reactions: Object.values(reactionCounts).reduce((sum, count) => sum + count, 0),
          comments: post.comments?.length || 0
        }
      }
    })
  }
}