import { getSupabaseClient } from "@/lib/supabase-client-manager"
import { useRepostStore } from "@/stores/community/repost-store"
import { getCachedUrlPreview, isVideoUrl as checkIsVideoUrl } from "@/lib/utils/url-preview-utils";
/**
 * Feed Service - Handles all feed-related operations
 * Manages posts, reactions, comments, and feed data
 */
class FeedService {
  constructor() {
    this.supabase = getSupabaseClient('FeedService')
    this.isAvailable = true
  }
  async savePostFeedback(postId, reasons) {
    const { error } = await this.supabase.from("post_feedback").insert({
      post_id: postId,
      reasons,
    })
    if (error) throw new Error("Failed to save feedback")
  }


 /**
   * Get link preview data
   * @param {string} url - URL to get preview for
   * @returns {Promise<Object>}
   */
// Enhanced video URL detection
isYouTubeUrl(url) {
  if (!url) return false;
  const lowerUrl = url.toLowerCase();
  return lowerUrl.includes('youtube.com/watch') || lowerUrl.includes('youtu.be/') || lowerUrl.includes('youtube.com/shorts');
}

isVimeoUrl(url) {
  if (!url) return false;
  const lowerUrl = url.toLowerCase();
  return lowerUrl.includes('vimeo.com/');
}

isVideoUrl(url) {
  if (!url) return false;
  
  const lowerUrl = url.toLowerCase();
  
  // Check for video platforms
  const videoPlatforms = [
    'youtube.com/watch',
    'youtu.be/',
    'youtube.com/shorts',
    'vimeo.com/',
    'dailymotion.com/',
    'twitch.tv/',
    'facebook.com/watch',
    'instagram.com/p/',
    'instagram.com/reel/'
  ];
  
  const isVideoPlatform = videoPlatforms.some(platform => lowerUrl.includes(platform));
  
  // Check for video file extensions
  const videoExtensions = ['.mp4', '.webm', '.ogg', '.mov', '.avi', '.wmv', '.m3u8', '.mkv', '.flv', '.3gp'];
  const hasVideoExtension = videoExtensions.some(ext => {
    return lowerUrl.includes(ext) || lowerUrl.endsWith(ext) || lowerUrl.includes(ext + '?');
  });
  
  return isVideoPlatform || hasVideoExtension;
}

// Extract YouTube video ID
extractYouTubeId(url) {
  const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[7].length === 11) ? match[7] : false;
}

// Extract Vimeo video ID
extractVimeoId(url) {
  const regExp = /(?:vimeo)\.com.*(?:videos|video|channels|)\/([\d]+)/i;
  const match = url.match(regExp);
  return match ? match[1] : false;
}

// Generate video embed URL
getVideoEmbedUrl(url) {
  if (this.isYouTubeUrl(url)) {
    const videoId = this.extractYouTubeId(url);
    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
  }
  
  if (this.isVimeoUrl(url)) {
    const videoId = this.extractVimeoId(url);
    return videoId ? `https://player.vimeo.com/video/${videoId}` : null;
  }
  
  return null;
}

// Generate video thumbnail URL
getVideoThumbnail(url) {
  if (this.isYouTubeUrl(url)) {
    const videoId = this.extractYouTubeId(url);
    return videoId ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` : null;
  }
  
  if (this.isVimeoUrl(url)) {
    // Vimeo thumbnails require API call, fallback to basic preview
    return null;
  }
  
  return null;
}

// In your feed-service.js
// Now find the getLinkPreview method and REPLACE it with this:
async getLinkPreview(url) {
  console.log('🔍 Fetching link preview for URL:', url);
  
  if (!this.checkAvailability()) {
    throw new Error("Feed service not available");
  }

  try {
    // First validate the URL
    new URL(url);
    
    const domain = new URL(url).hostname.replace('www.', '');
    
    // Check if this is a video URL using your existing method
    const isVideo = this.isVideoUrl(url);
    const embedUrl = isVideo ? this.getVideoEmbedUrl(url) : null;
    const videoThumbnail = isVideo ? this.getVideoThumbnail(url) : null;
    
    // For video URLs, return video-specific data
    if (isVideo) {
      // Use your existing video detection
      let embedType = 'Video';
      if (this.isYouTubeUrl(url)) embedType = 'YouTube';
      if (this.isVimeoUrl(url)) embedType = 'Vimeo';
      
      return {
        success: true,
        data: {
          url,
          title: `Video from ${domain}`,
          description: 'Click to play video',
          image: videoThumbnail,
          domain,
          type: 'video',
          embedUrl,
          embedType
        }
      };
    }
    
    // For normal links, use your existing instant-link-preview utility
    const instantPreview = getCachedUrlPreview(url);
    
    console.log('✅ Generated instant preview:', instantPreview);
    
    if (instantPreview) {
      return {
        success: true,
        data: {
          url: instantPreview.url,
          title: instantPreview.title || domain,
          description: instantPreview.description || '',
          image: instantPreview.image || null,
          domain: instantPreview.domain || domain,
          type: instantPreview.type || 'link',
          embedUrl: instantPreview.embedUrl || null,
          embedType: instantPreview.embedType || null
        }
      };
    }
    
    // Fallback if instant preview fails
    return {
      success: true,
      data: {
        url,
        title: domain,
        description: '',
        image: `https://www.google.com/s2/favicons?domain=${domain}&sz=64`,
        domain,
        type: 'link'
      }
    };
    
  } catch (error) {
    console.error("Get link preview error:", error);
    // Return basic info even if there's an error
    try {
      const domain = new URL(url).hostname.replace('www.', '');
      return {
        success: true,
        data: {
          url,
          title: domain,
          description: '',
          image: `https://www.google.com/s2/favicons?domain=${domain}&sz=64`,
          domain,
          type: 'link'
        }
      };
    } catch (urlError) {
      return {
        success: false,
        error: 'Invalid URL'
      };
    }
  }
}



  /**
   * Check if service is available
   * @returns {boolean}
   */
  checkAvailability() {
    return this.isAvailable && this.supabase
  }

  // ==================== POST OPERATIONS ====================

  /**
   * Create a new post
   * @param {Object} postData - Post data
   * @param {string} postData.content - Post content
   * @param {string} [postData.imageUrl] - Optional image URL
   * @param {string} [postData.videoUrl]
   * @param {string} [postData.visibility] - Post visibility
   * @returns {Promise<Object>}
   */

async createPost({ content, imageUrls = [], videoUrls = [], visibility = "public", linkPreview = null }) {
  if (!this.checkAvailability()) {
    throw new Error("Feed service not available")
  }

  try {
    const { data: user } = await this.supabase.auth.getUser()
    if (!user?.user) {
      throw new Error("User not authenticated")
    }

    // Format link preview properly for storage
    let formattedLinkPreview = null;
    if (linkPreview && linkPreview.url) {
      formattedLinkPreview = {
        url: linkPreview.url,
        title: linkPreview.title || '',
        description: linkPreview.description || '',
        image: linkPreview.image || null,
        domain: linkPreview.domain || '',
        type: linkPreview.type || 'link',
        embedUrl: linkPreview.embedUrl || null,
        embedType: linkPreview.embedType || null
      };
      
      console.log('📝 Storing link preview:', formattedLinkPreview);
    }

    // Create the post
    const { data: post, error: postError } = await this.supabase
      .from("posts")
      .insert({
        user_id: user.user.id,
        content: content.trim(),
        image_urls: imageUrls.length > 0 ? imageUrls : null,
        video_urls: videoUrls.length > 0 ? videoUrls : null,
        link_preview_data: formattedLinkPreview,
        visibility,
      })
      .select()
      .single()

    if (postError) throw postError

    // Get user profile
    const { data: profile } = await this.supabase
      .from("profiles")
      .select("full_name, avatar_url, headline")
      .eq("id", user.user.id)
      .single()

    const postWithProfile = {
      ...post,
      profiles: profile,
    }

    return {
      success: true,
      data: this.formatPostData(postWithProfile),
    }
  } catch (error) {
    console.error("Create post error:", error)
    return {
      success: false,
      error: error.message,
    }
  }
}
  /**
   * Get feed posts
   * @param {Object} options - Feed options
   * @param {number} [options.limit] - Number of posts to fetch
   * @param {number} [options.offset] - Offset for pagination
   * @param {string} [options.sortBy] - Sort order (recent/top)
   * @returns {Promise<Object>}
   */
async getFeedPosts({ limit = 20, offset = 0, sortBy = "recent" } = {}) {
  if (!this.checkAvailability()) {
    throw new Error("Feed service not available");
  }

  try {
    const { data: user } = await this.supabase.auth.getUser();
    const userId = user?.user?.id;

    // Get posts with polls, profiles, and listing information
    let query = this.supabase
      .from("posts")
      .select(`
        *,
        poll: polls(
          *,
          poll_options(*)
        ),
        profiles(*),
        listing: listings(
          id,
          title,
          description,
          price,
          listing_type,
          listing_status,
          slug,
          average_rating,
          total_reviews,
          booking_duration_minutes,
          is_online,
          requires_approval,
          listing_images(image_url, is_primary),
          shops(
            id,
            shop_name,
            logo_url,
            verified
          )
        )
      `)
      .eq("visibility", "public")
      .range(offset, offset + limit - 1);

    if (sortBy === "recent") {
      query = query.order("created_at", { ascending: false });
    }

    const { data: posts, error: postsError } = await query;
    if (postsError) throw postsError;

    if (!posts || posts.length === 0) {
      return {
        success: true,
        data: [],
        hasMore: false,
      };
    }

    // Safe function to clean string data
    const cleanString = (str) => {
      if (!str || typeof str !== 'string') return str;
      return str
        .replace(/[\u0000-\u001F\u007F-\u009F]/g, '') // Remove control characters
        .replace(/\r/g, '') // Remove carriage returns
        .replace(/\n/g, ' ') // Replace newlines with spaces
        .trim();
    };

    // Safe function to parse JSONB data
    const safeParseJsonb = (data) => {
      if (!data) return null;
      
      // If it's already an object, return it
      if (typeof data === 'object' && data !== null) {
        return data;
      }
      
      // If it's a string, try to parse it
      if (typeof data === 'string') {
        try {
          // Clean the string first
          const cleaned = cleanString(data);
          return JSON.parse(cleaned);
        } catch (e) {
          console.error('Failed to parse JSONB data:', e);
          return null;
        }
      }
      
      return null;
    };

    // Clean and validate posts data
    const cleanedPosts = posts.map(post => {
      // Clean content
      if (post.content) {
        post.content = cleanString(post.content);
      }
      
      // Clean link_preview_data
      if (post.link_preview_data) {
        post.link_preview_data = safeParseJsonb(post.link_preview_data);
      }
      
      // Clean celebration_data
      if (post.celebration_data) {
        post.celebration_data = safeParseJsonb(post.celebration_data);
      }
      
      // Clean product_data
      if (post.product_data) {
        post.product_data = safeParseJsonb(post.product_data);
      }
      
      // Clean service_data
      if (post.service_data) {
        post.service_data = safeParseJsonb(post.service_data);
      }
      
      // Clean metadata
      if (post.metadata) {
        post.metadata = safeParseJsonb(post.metadata);
      }
      
      // Clean audio_tracks
      if (post.audio_tracks) {
        post.audio_tracks = safeParseJsonb(post.audio_tracks);
      }
      
      return post;
    });

    // Rest of your existing code...
    // Prefetch follow status for authors
    let followingSet = new Set();
    try {
      if (userId) {
        const authorIds = [...new Set(cleanedPosts.map(p => p.user_id).filter(Boolean))];
        if (authorIds.length > 0) {
          const { data: followRows } = await this.supabase
            .from('follows')
            .select('following_id, status')
            .eq('follower_id', userId)
            .in('following_id', authorIds);
          (followRows || []).forEach(r => {
            if ((r.status || 'active') === 'active') followingSet.add(r.following_id);
          });
        }
      }
    } catch (error) {
      console.error('Error fetching follow status:', error);
    }

    // Get user votes for all polls
    let userVotes = {};
    if (userId) {
      const pollIds = cleanedPosts.filter(p => p.poll).map(p => p.poll.id);
      if (pollIds.length > 0) {
        try {
          const { data: votes } = await this.supabase
            .from('poll_votes')
            .select('poll_id, option_id')
            .eq('user_id', userId)
            .in('poll_id', pollIds);
          
          votes?.forEach(vote => {
            userVotes[vote.poll_id] = vote.option_id;
          });
        } catch (error) {
          console.error('Error fetching poll votes:', error);
        }
      }
    }
    
    const postIds = cleanedPosts.map(post => post.id);

    // Load initial repost status for all posts at once
    if (userId) {
      try {
        useRepostStore.getState().loadInitialRepostStatus(postIds);
      } catch (error) {
        console.error('Error loading repost status:', error);
      }
    }

    // Aggregate reactions, comments, and reposts
    let reactionCountsByPost = {};
    let reactionCountsByType = {};
    let userReactionMap = {};
    let commentCountsByPost = {};
    let repostCountsByPost = {};

    if (postIds.length > 0) {
      try {
        // Fetch reactions
        const { data: reactions } = await this.supabase
          .from('post_reactions')
          .select('post_id, user_id, reaction_type')
          .in('post_id', postIds);

        if (Array.isArray(reactions)) {
          reactions.forEach(r => {
            reactionCountsByPost[r.post_id] = (reactionCountsByPost[r.post_id] || 0) + 1;
            if (!reactionCountsByType[r.post_id]) reactionCountsByType[r.post_id] = {};
            reactionCountsByType[r.post_id][r.reaction_type] = (reactionCountsByType[r.post_id][r.reaction_type] || 0) + 1;
            if (r.user_id === userId && !userReactionMap[r.post_id]) {
              userReactionMap[r.post_id] = r.reaction_type;
            }
          });
        }
      } catch (error) {
        console.error('Error fetching reactions:', error);
      }

      try {
        // Fetch comments
        const { data: comments } = await this.supabase
          .from('comments')
          .select('post_id')
          .in('post_id', postIds);

        if (Array.isArray(comments)) {
          comments.forEach(c => {
            commentCountsByPost[c.post_id] = (commentCountsByPost[c.post_id] || 0) + 1;
          });
        }
      } catch (error) {
        console.error('Error fetching comments:', error);
      }

      try {
        // Fetch reposts
        const { data: reposts } = await this.supabase
          .from('reposts')
          .select('original_post_id')
          .in('original_post_id', postIds);

        if (Array.isArray(reposts)) {
          reposts.forEach(r => {
            repostCountsByPost[r.original_post_id] = (repostCountsByPost[r.original_post_id] || 0) + 1;
          });
        }
      } catch (error) {
        console.error('Error fetching reposts:', error);
      }
    }

    // Update repost store with fetched counts
    if (userId && Object.keys(repostCountsByPost).length > 0) {
      try {
        useRepostStore.getState().setRepostCounts(repostCountsByPost);
      } catch (error) {
        console.error('Error updating repost store:', error);
      }
    }

    // Format the posts with aggregated stats
    const formattedPosts = cleanedPosts.map(post => {
      const postWithAggregates = {
        ...post,
        reactionCount: reactionCountsByPost[post.id] || 0,
        commentCount: commentCountsByPost[post.id] || 0,
        repostCount: repostCountsByPost[post.id] || 0,
        userReaction: userReactionMap[post.id] || null,
        reactionCounts: reactionCountsByType[post.id] || {},
        following: userId ? followingSet.has(post.user_id) : false,
      };

      const postWithVote = {
        ...postWithAggregates,
        poll: post.poll ? {
          ...post.poll,
          user_vote: userVotes[post.poll.id] ? { option_id: userVotes[post.poll.id] } : null
        } : null
      };
      
      return this.formatPostData(postWithVote, userId);
    });

    return {
      success: true,
      data: formattedPosts,
      hasMore: cleanedPosts.length === limit,
    };
  } catch (error) {
    console.error("Get feed posts error:", error);
    return {
      success: false,
      error: error.message,
      data: [],
    };
  }
}

  /**
   * Get single post by ID
   * @param {string} postId - Post ID
   * @returns {Promise<Object>}
   */

async voteInPoll(pollId, optionId) {
  if (!this.checkAvailability()) {
    throw new Error("Feed service not available");
  }

  try {
    const { data: user } = await this.supabase.auth.getUser();
    if (!user?.user) {
      throw new Error("User not authenticated");
    }

    // First get the poll to check its status
    const { data: poll, error: pollError } = await this.supabase
      .from('polls')
      .select('*')
      .eq('id', pollId)
      .single();

    if (pollError || !poll) {
      throw new Error("Poll not found");
    }

    // Check if poll is expired
    const now = new Date();
    const expiresAt = new Date(poll.expires_at);
    if (now > expiresAt) {
      throw new Error("This poll has expired");
    }

    // Check if user already voted
    const { data: existingVote } = await this.supabase
      .from('poll_votes')
      .select('option_id')
      .eq('poll_id', pollId)
      .eq('user_id', user.user.id)
      .single();

    if (existingVote) {
      const updatedPoll = await this.getPollDetails(pollId);
      return {
        success: true,
        data: updatedPoll.data,
        message: "You have already voted in this poll"
      };
    }

    // Record the vote
    const { error: voteError } = await this.supabase.from('poll_votes').insert({
      poll_id: pollId,
      option_id: optionId,
      user_id: user.user.id
    });

    if (voteError) throw voteError;

    // Update option vote count
    const { error: updateError } = await this.supabase.rpc('increment_poll_option_votes', {
      option_id: optionId
    });

    if (updateError) throw updateError;

    // Get updated poll data
    const updatedPoll = await this.getPollDetails(pollId);
    return {
      success: true,
      data: updatedPoll.data
    };
  } catch (error) {
    console.error("Vote in poll error:", error);
    return {
      success: false,
      error: error.message
    };
  }
}

async getPost(postId) {
  if (!this.checkAvailability()) {
    throw new Error("Feed service not available");
  }

  try {
    const { data: post, error } = await this.supabase
      .from("posts")
      .select(`
        *,
        poll: polls(
          *,
          poll_options(*)
        ),
        profiles(*)
      `)
      .eq("id", postId)
      .single();

    if (error || !post) {
      console.error("Post fetch failed:", {
        postId,
        error,
        dataReturned: post
      });
      throw new Error(error?.message || "Post not found");
    }

    return {
      success: true,
      data: this.formatPostData(post)
    };
  } catch (error) {
    console.error("Get post error:", {
      message: error.message,
      stack: error.stack
    });
    return {
      success: false,
      error: error.message
    };
  }
}

// Add these methods to your FeedService class

/**
 * Get voters for a specific poll option
 * @param {string} pollId - Poll ID
 * @param {string} optionId - Option ID
 * @returns {Promise<Array>} - Array of voter objects
 */
async getPollOptionVoters(pollId, optionId) {
  if (!this.checkAvailability()) {
    throw new Error("Feed service not available");
  }

  try {
    const { data: voters, error } = await this.supabase
      .from('poll_votes')
      .select(`
        *,
        profiles:user_id (id, full_name, username, avatar_url)
      `)
      .eq('poll_id', pollId)
      .eq('option_id', optionId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return {
      success: true,
      voters: voters.map(vote => ({
        id: vote.user_id,
        name: vote.profiles?.full_name || 'Anonymous',
        username: vote.profiles?.username || '',
        avatar: vote.profiles?.avatar_url || null,
        votedAt: vote.created_at
      }))
    };
  } catch (error) {
    console.error("Error fetching poll option voters:", error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get all voters for a poll (across all options)
 * @param {string} pollId - Poll ID
 * @returns {Promise<Array>} - Array of voter objects with their chosen option
 */
async getPollAllVoters(pollId) {
  if (!this.checkAvailability()) {
    throw new Error("Feed service not available");
  }

  try {
    // First get the poll options to map option IDs to text
    const { data: options } = await this.supabase
      .from('poll_options')
      .select('id, option_text')
      .eq('poll_id', pollId);

    const optionMap = {};
    options?.forEach(option => {
      optionMap[option.id] = option.option_text;
    });

    // Then get all votes with user profiles
    const { data: votes, error } = await this.supabase
      .from('poll_votes')
      .select(`
        *,
        profiles:user_id (id, full_name, username, avatar_url)
      `)
      .eq('poll_id', pollId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return {
      success: true,
      voters: votes.map(vote => ({
        id: vote.user_id,
        name: vote.profiles?.full_name || 'Anonymous',
        username: vote.profiles?.username || '',
        avatar: vote.profiles?.avatar_url || null,
        optionId: vote.option_id,
        optionText: optionMap[vote.option_id] || `Option ${vote.option_id}`,
        votedAt: vote.created_at
      }))
    };
  } catch (error) {
    console.error("Error fetching all poll voters:", error);
    return {
      success: false,
      error: error.message
    };
  }
}



  /**
   * Update post
   * @param {string} postId - Post ID
   * @param {Object} updates - Updates to apply
   * @returns {Promise<Object>}
   */
  async updatePost(postId, updates) {
    if (!this.checkAvailability()) {
      throw new Error("Feed service not available")
    }

    try {
      const { data, error } = await this.supabase
        .from("posts")
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq("id", postId)
        .select()
        .single()

      if (error) throw error

      return {
        success: true,
        data,
      }
    } catch (error) {
      console.error("Update post error:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * Delete post
   * @param {string} postId - Post ID
   * @returns {Promise<Object>}
   */
  async deletePost(postId) {
    if (!this.checkAvailability()) {
      throw new Error("Feed service not available")
    }

    try {
      const { error } = await this.supabase.from("posts").delete().eq("id", postId)

      if (error) throw error

      return {
        success: true,
      }
    } catch (error) {
      console.error("Delete post error:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }


/**
 * Delete post
 * @param {string} postId - Post ID
 * @returns {Promise<Object>}
 */
async deletePost(postId) {
  if (!this.checkAvailability()) {
    throw new Error("Feed service not available")
  }

  try {
    const { error } = await this.supabase.from("posts").delete().eq("id", postId)

    if (error) throw error

    return {
      success: true,
    }
  } catch (error) {
    console.error("Delete post error:", error)
    return {
      success: false,
      error: error.message,
    }
  }
}




  // ==================== REPORT OPERATIONS ====================

  /**
   * Report a post
   * @param {string} postId
   * @param {string} reason
   * @param {string|null} description
   */
  async reportPost(postId, reason, description = null) {
    if (!this.checkAvailability()) {
      throw new Error("Feed service not available")
    }
    try {
      const { data: user } = await this.supabase.auth.getUser()
      if (!user?.user) throw new Error("User not authenticated")
      const { error } = await this.supabase.from("post_reports").insert({
        post_id: postId,
        reporter_id: user.user.id,
        reason,
        description,
        status: 'pending'
      })
      if (error) throw error
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  // ==================== REACTION OPERATIONS ====================

  /**
   * Toggle post reaction
   * @param {string} postId - Post ID
   * @param {string} reactionType - Reaction type
   * @returns {Promise<Object>}
   */
  async togglePostReaction(postId, reactionType = "like") {
    if (!this.checkAvailability()) {
      throw new Error("Feed service not available");
    }
  
    try {
      const { data: user } = await this.supabase.auth.getUser();
      if (!user?.user) {
        throw new Error("User not authenticated");
      }
  
      // First check if reaction exists
      const { data: existingReaction, error: fetchError } = await this.supabase
        .from("post_reactions")
        .select("id, reaction_type")
        .eq("post_id", postId)
        .eq("user_id", user.user.id)
        .maybeSingle();
  
      if (fetchError) throw fetchError;
  
      if (existingReaction) {
        if (existingReaction.reaction_type === reactionType) {
          // Remove reaction
          const { error: deleteError } = await this.supabase
            .from("post_reactions")
            .delete()
            .eq("id", existingReaction.id);
  
          if (deleteError) throw deleteError;
  
          return {
            success: true,
            action: "removed",
            reactionType: null,
          };
        } else {
          // Update reaction type
          const { error: updateError } = await this.supabase
            .from("post_reactions")
            .update({ 
              reaction_type: reactionType,
              updated_at: new Date().toISOString()
            })
            .eq("id", existingReaction.id);
  
          if (updateError) throw updateError;
  
          return {
            success: true,
            action: "updated",
            reactionType,
          };
        }
      } else {
        // Add new reaction
        const { error: insertError } = await this.supabase
          .from("post_reactions")
          .insert({
            post_id: postId,
            user_id: user.user.id,
            reaction_type: reactionType,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
  
        if (insertError) throw insertError;
  
        return {
          success: true,
          action: "added",
          reactionType,
        };
      }
    } catch (error) {
      console.error("Toggle post reaction error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get post reactions with user details
   * @param {string} postId - Post ID
   * @returns {Promise<Object>}
   */
  async getPostReactions(postId) {
    if (!this.checkAvailability()) {
      throw new Error("Feed service not available");
    }
  
    try {
      // Get reactions with user profiles in a single query
      const { data: reactions, error } = await this.supabase
        .from("post_reactions")
        .select(`
          *,
          profiles:user_id (full_name, avatar_url, headline)
        `)
        .eq("post_id", postId)
        .order("created_at", { ascending: false });
  
      if (error) throw error;
  
      if (!reactions || reactions.length === 0) {
        return {
          success: true,
          data: {},
          total: 0,
        };
      }
  
      // Group by reaction type
      const groupedReactions = reactions.reduce((acc, reaction) => {
        const type = reaction.reaction_type;
        if (!acc[type]) {
          acc[type] = [];
        }
        acc[type].push({
          userId: reaction.user_id,
          userName: reaction.profiles?.full_name || "Unknown User",
          userAvatar: reaction.profiles?.avatar_url,
          userHeadline: reaction.profiles?.headline,
          createdAt: reaction.created_at,
        });
        return acc;
      }, {});
  
      return {
        success: true,
        data: groupedReactions,
        total: reactions.length,
      };
    } catch (error) {
      console.error("Get post reactions error:", error);
      return {
        success: false,
        error: error.message,
        data: {},
      };
    }
  }

  // ==================== COMMENT OPERATIONS ====================

  /**
   * Add comment to post
   * @param {string} postId - Post ID
   * @param {string} content - Comment content
   * @param {string} [parentCommentId] - Parent comment ID for replies
   * @returns {Promise<Object>}
   */
  async addComment(postId, content, parentCommentId = null) {
    if (!this.checkAvailability()) {
      throw new Error("Feed service not available")
    }

    try {
      const { data: user } = await this.supabase.auth.getUser()
      if (!user?.user) {
        throw new Error("User not authenticated")
      }

      // Create comment
      const { data: comment, error: commentError } = await this.supabase
        .from("comments")
        .insert({
          post_id: postId,
          user_id: user.user.id,
          content: content.trim(),
          parent_comment_id: parentCommentId,
        })
        .select()
        .single()

      if (commentError) throw commentError

      // Get user profile
      const { data: profile } = await this.supabase
        .from("profiles")
        .select("full_name, avatar_url, headline")
        .eq("id", user.user.id)
        .single()

      // Combine data
      const commentWithProfile = {
        ...comment,
        profiles: profile,
      }

      return {
        success: true,
        data: this.formatCommentData(commentWithProfile),
      }
    } catch (error) {
      console.error("Add comment error:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * Get comments for post
   * @param {string} postId - Post ID
   * @param {number} [limit] - Number of comments to fetch
   * @param {number} [offset] - Offset for pagination
   * @returns {Promise<Object>}
   */
  async getPostComments(postId, limit = 20, offset = 0) {
    if (!this.checkAvailability()) {
      throw new Error("Feed service not available")
    }

    try {
      // Fetch all comments for the post
      const { data: allComments, error: commentsError } = await this.supabase
        .from("comments")
        .select("*")
        .eq("post_id", postId)
        .order("created_at", { ascending: true })

      if (commentsError) throw commentsError

      if (!allComments || allComments.length === 0) {
        return { success: true, data: [], hasMore: false }
      }

      // Paginate top-level only; include their replies in the payload
      const topLevel = allComments.filter(c => c.parent_comment_id == null)
      const page = topLevel.slice(offset, offset + limit)

      const pageIds = new Set(page.map(c => c.id))
      const replies = allComments.filter(c => c.parent_comment_id && pageIds.has(c.parent_comment_id))
      const involved = [...page, ...replies]
      const involvedIds = involved.map(c => c.id)

      // Profiles for involved users
      const userIds = [...new Set(involved.map((c) => c.user_id))]
      const profileMap = {}

      if (userIds.length > 0) {
        const { data: profiles, error: profilesError } = await this.supabase
          .from("profiles")
          .select("id, full_name, avatar_url, headline")
          .in("id", userIds)

        if (profilesError) {
          console.warn("Error fetching profiles:", profilesError)
        }

        profiles?.forEach((p) => { profileMap[p.id] = p })
      }

      // Get current user
      const { data: auth } = await this.supabase.auth.getUser()
      const currentUserId = auth?.user?.id || null

      // Likes for involved comments
      const likesByComment = {}
      const userLikedByComment = {}

      if (involvedIds.length > 0) {
        const { data: likes, error: likesError } = await this.supabase
          .from("comment_likes")
          .select("comment_id, user_id")
          .in("comment_id", involvedIds)

        if (likesError) {
          console.warn("Error fetching likes:", likesError)
        }

        ;(likes||[]).forEach(l => {
          likesByComment[l.comment_id] = (likesByComment[l.comment_id] || 0) + 1
          if (currentUserId && l.user_id === currentUserId) userLikedByComment[l.comment_id] = true
        })
      }

      // Build replies map
      const repliesMap = {}
      replies.forEach(r => {
        const rp = { ...r, profiles: profileMap[r.user_id] }
        const formatted = this.formatCommentData(rp, currentUserId)
        formatted.stats.likes = likesByComment[r.id] || 0
        formatted.userLiked = !!userLikedByComment[r.id]
        repliesMap[r.parent_comment_id] = repliesMap[r.parent_comment_id] || []
        repliesMap[r.parent_comment_id].push(formatted)
      })

      // Format page comments and attach replies + stats
      const formattedComments = page.map(c => {
        const cp = { ...c, profiles: profileMap[c.user_id] }
        const fc = this.formatCommentData(cp, currentUserId)
        fc.stats.likes = likesByComment[c.id] || 0
        fc.userLiked = !!userLikedByComment[c.id]
        fc.replies = repliesMap[c.id] || []
        fc.stats.replies = fc.replies.length
        return fc
      })

      return {
        success: true,
        data: formattedComments,
        hasMore: topLevel.length > (offset + limit),
      }
    } catch (error) {
      console.error("Get post comments error:", error)
      return {
        success: false,
        error: error.message,
        data: [],
      }
    }
  }

  /**
   * Toggle comment like
   * @param {string} commentId - Comment ID
   * @returns {Promise<Object>}
   */
  async toggleCommentLike(commentId) {
    if (!this.checkAvailability()) {
      throw new Error("Feed service not available")
    }

    try {
      const { data: user } = await this.supabase.auth.getUser()
      if (!user?.user) {
        throw new Error("User not authenticated")
      }

      // Check if like exists
      const { data: existingLike } = await this.supabase
        .from("comment_likes")
        .select("*")
        .eq("comment_id", commentId)
        .eq("user_id", user.user.id)
        .single()

      if (existingLike) {
        // Remove like
        const { error } = await this.supabase.from("comment_likes").delete().eq("id", existingLike.id)

        if (error) throw error

        return {
          success: true,
          action: "removed",
        }
      } else {
        // Add like
        const { error } = await this.supabase.from("comment_likes").insert({
          comment_id: commentId,
          user_id: user.user.id,
        })

        if (error) throw error

        return {
          success: true,
          action: "added",
        }
      }
    } catch (error) {
      console.error("Toggle comment like error:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * Delete comment
   * @param {string} commentId - Comment ID
   * @returns {Promise<Object>}
   */
  async deleteComment(commentId) {
    if (!this.checkAvailability()) {
      throw new Error("Feed service not available")
    }

    try {
      const { error } = await this.supabase.from("comments").delete().eq("id", commentId)

      if (error) throw error

      return {
        success: true,
      }
    } catch (error) {
      console.error("Delete comment error:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  // ==================== UTILITY METHODS ====================

  /**
   * Upload image for post
   * @param {File} file - Image file
   * @param {string} userId - User ID
   * @returns {Promise<Object>}
   */
  async uploadPostImage(file, userId) {
    if (!this.checkAvailability()) {
      throw new Error("Feed service not available")
    }

    try {
      const fileExt = file.name.split(".").pop()
      const fileName = `${userId}/${Date.now()}.${fileExt}`

      const { data, error } = await this.supabase.storage.from("post-media").upload(fileName, file)

      if (error) throw error

      const {
        data: { publicUrl },
      } = this.supabase.storage.from("post-media").getPublicUrl(fileName)

      return {
        success: true,
        url: publicUrl,
      }
    } catch (error) {
      console.error("Upload post image error:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }



async uploadPostVideo(file, userId) {
    if (!this.checkAvailability()) {
      throw new Error("Feed service not available")
    }

    try {
      const fileExt = file.name.split(".").pop()
      const fileName = `${userId}/${Date.now()}.${fileExt}`

      const { data, error } = await this.supabase.storage.from("post-media").upload(fileName, file)

      if (error) throw error

      const {
        data: { publicUrl },
      } = this.supabase.storage.from("post-media").getPublicUrl(fileName)

      return {
        success: true,
        url: publicUrl,
      }
    } catch (error) {
      console.error("Upload post video error:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }


// ==================== POLL OPERATIONS ====================

/**
 * Create a post with poll
 * @param {Object} postData - Post data with poll
 * @param {string} postData.content - Post content
 * @param {string} postData.question - Poll question
 * @param {string[]} postData.options - Poll options (2-4 items)
 * @param {string} postData.duration - Poll duration (1day, 3days, 1week, 2weeks)
 * @returns {Promise<Object>}
 */
async createPostWithPoll({ content, question, options, duration = '1day' }) {
  if (!this.checkAvailability()) {
    throw new Error("Feed service not available");
  }

  try {
    const { data: user } = await this.supabase.auth.getUser();
    if (!user?.user) {
      throw new Error("User not authenticated");
    }

    // Validate options
    const validOptions = options.filter(opt => opt.trim() !== "");
    if (validOptions.length < 2) {
      throw new Error("Poll must have at least 2 options");
    }

    // Create post with poll
    const { data: post, error } = await this.supabase.rpc('create_post_with_poll', {
      user_id: user.user.id,
      content: content.trim(),
      question,
      options: validOptions,
      duration
    });

    if (error) throw error;

    // Add retry logic for fetching the new post
    let retries = 3;
    while (retries > 0) {
      try {
        const result = await this.getPost(post.id);
        if (result.success) return result;
        retries--;
        await new Promise(resolve => setTimeout(resolve, 300));
      } catch (err) {
        retries--;
        if (retries === 0) throw err;
        await new Promise(resolve => setTimeout(resolve, 300));
      }
    }

    throw new Error("Failed to fetch created post after retries");
  } catch (error) {
    console.error("Create post with poll error:", {
      error: error.message,
      inputParams: { content, question, options, duration }
    });
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Vote in a poll
 * @param {string} pollId - Poll ID
 * @param {string} optionId - Selected option ID
 * @returns {Promise<Object>}
 */
// In your feed-service.js
async voteInPoll(pollId, optionId) {
  if (!this.checkAvailability()) {
    throw new Error("Feed service not available");
  }

  try {
    const { data: user } = await this.supabase.auth.getUser();
    if (!user?.user) {
      throw new Error("User not authenticated");
    }

    // First check if user has already voted
    const { data: existingVote } = await this.supabase
      .from('poll_votes')
      .select('option_id')
      .eq('poll_id', pollId)
      .eq('user_id', user.user.id)
      .single();

    if (existingVote) {
      // User has already voted - return their existing vote
      const updatedPoll = await this.getPollDetails(pollId);
      return {
        success: true,
        data: updatedPoll.data,
        message: "You have already voted in this poll"
      };
    }

    // Check if poll is still active
    const { data: poll } = await this.supabase
      .from('polls')
      .select('*')
      .eq('id', pollId)
      .gt('expires_at', new Date().toISOString())
      .single();

    if (!poll) {
      throw new Error("Poll not found or expired");
    }

    // Record the vote
    const { error } = await this.supabase.from('poll_votes').insert({
      poll_id: pollId,
      option_id: optionId,
      user_id: user.user.id
    });

    if (error) throw error;

    // Update option vote count
    const { error: updateError } = await this.supabase.rpc('increment_poll_option_votes', {
      option_id: optionId
    });

    if (updateError) throw updateError;

    // Get updated poll data
    const updatedPoll = await this.getPollDetails(pollId);
    return {
      success: true,
      data: updatedPoll.data
    };
  } catch (error) {
    console.error("Vote in poll error:", error);
    return {
      success: false,
      error: error.message
    };
  }
}


/**
 * Get poll details
 * @param {string} pollId - Poll ID
 * @returns {Promise<Object>}
 */
async getPollDetails(pollId) {
  if (!this.checkAvailability()) {
    throw new Error("Feed service not available");
  }

  try {
    const { data: user } = await this.supabase.auth.getUser();
    const userId = user?.user?.id;

    // Get poll with options and post data
    const { data: poll, error: pollError } = await this.supabase
      .from('polls')
      .select(`
        *,
        poll_options(*),
        post:posts(*, profiles(*))
      `)
      .eq('id', pollId)
      .single();

    if (pollError) throw pollError;

    // Check if user voted
    let userVote = null;
    if (userId) {
      const { data: vote } = await this.supabase
        .from('poll_votes')
        .select('option_id')
        .eq('poll_id', pollId)
        .eq('user_id', userId)
        .single();

      userVote = vote?.option_id || null;
    }

    // Calculate percentages
    const totalVotes = poll.poll_options.reduce((sum, option) => sum + option.vote_count, 0);
    const optionsWithPercentage = poll.poll_options.map(option => ({
      ...option,
      percentage: totalVotes > 0 ? Math.round((option.vote_count / totalVotes) * 100) : 0
    }));

    // Sort options by position
    optionsWithPercentage.sort((a, b) => a.position - b.position);

    return {
      success: true,
      data: {
        ...poll,
        options: optionsWithPercentage,
        userVote,
        totalVotes,
        isActive: new Date(poll.expires_at) > new Date(),
        isOwner: userId === poll.post.user_id
      }
    };
  } catch (error) {
    console.error("Get poll details error:", error);
    return {
      success: false,
      error: error.message
    };
  }
}

// Helper method to calculate expiration time
calculatePollExpiration(duration) {
  const now = new Date();
  switch(duration) {
    case '1day': return new Date(now.setDate(now.getDate() + 1)).toISOString();
    case '3days': return new Date(now.setDate(now.getDate() + 3)).toISOString();
    case '1week': return new Date(now.setDate(now.getDate() + 7)).toISOString();
    case '2weeks': return new Date(now.setDate(now.getDate() + 14)).toISOString();
    default: return new Date(now.setDate(now.getDate() + 1)).toISOString();
  }
}



  /**
   * Record post view
   * @param {string} postId - Post ID
   * @returns {Promise<void>}
   */
  async recordPostView(postId) {
    if (!this.checkAvailability()) return

    try {
      const { data: user } = await this.supabase.auth.getUser()

      await this.supabase.from("post_views").insert({
        post_id: postId,
        user_id: user?.user?.id || null,
      })
    } catch (error) {
      // Silently fail for post views
    }
  }

  /**
   * Format post data for frontend
   * @param {Object} post - Raw post data
   * @param {string} [userId] - Current user ID
   * @returns {Object}
   * @private
   */

formatPostData(post, userId = null) {
  const profile = post.profiles || {};
  const raw = post || {};

  // Create formatted linkPreview
  let formattedLinkPreview = null;
  const linkPreviewData = raw.link_preview_data || raw.linkPreview;
  
  console.log('🔍 Formatting post data - raw link_preview_data:', linkPreviewData);
  
  if (linkPreviewData && typeof linkPreviewData === 'object') {
    // If linkPreviewData is a string (JSON), parse it
    let parsedData = linkPreviewData;
    if (typeof linkPreviewData === 'string') {
      try {
        parsedData = JSON.parse(linkPreviewData);
      } catch (e) {
        console.error('Error parsing link_preview_data:', e);
      }
    }
    
    formattedLinkPreview = {
      url: parsedData.url || '',
      title: parsedData.title || '',
      description: parsedData.description || '',
      image: parsedData.image || null,
      domain: parsedData.domain || '',
      type: parsedData.type || 'link',
      embedUrl: parsedData.embedUrl || null,
      embedType: parsedData.embedType || null
    };
    
    // If no image, try to get favicon
    if (!formattedLinkPreview.image && formattedLinkPreview.domain) {
      formattedLinkPreview.image = `https://www.google.com/s2/favicons?domain=${formattedLinkPreview.domain}&sz=64`;
    }
    
    console.log('✅ Formatted linkPreview:', formattedLinkPreview);
  }

  // Normalized camelCase fields
  const camel = {
    id: raw.id,
    userId: raw.user_id,
    content: raw.content,
    post_type: raw.post_type,
    listing_id: raw.listing_id,
    listing: raw.listing,
    imageUrls: raw.image_urls || raw.imageUrls || [],
    videoUrls: raw.video_urls || raw.videoUrls || [],
    linkPreview: formattedLinkPreview,  // Use formatted link preview
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
    author: {
      name: profile.full_name || "Unknown User",
      avatar: profile.avatar_url,
      headline: profile.headline,
    },
    following: Boolean(raw.following),
    stats: {
      reactions: raw.reactionCount || 0,
      comments: raw.commentCount || 0,
      reposts: raw.repostCount || 0,
      shares: raw.repostCount || 0,
      views: 0,
    },
    userReaction: raw.userReaction || null,
    isOwner: userId === raw.user_id,
    mediaType: (raw.video_urls?.length > 0 ? 'video' : (raw.image_urls?.length > 0 ? 'image' : null)),
    hasMedia: ((raw.image_urls?.length || 0) > 0) || ((raw.video_urls?.length || 0) > 0)
  };

  // Merge raw DB shape with normalized camelCase
  const formatted = { ...raw, ...camel };
  
  // Ensure snake_case duplicates exist
  if (!formatted.image_urls) formatted.image_urls = camel.imageUrls;
  if (!formatted.video_urls) formatted.video_urls = camel.videoUrls;
  if (!formatted.link_preview_data) formatted.link_preview_data = camel.linkPreview;
  if (!formatted.created_at) formatted.created_at = camel.createdAt;
  if (!formatted.updated_at) formatted.updated_at = camel.updatedAt;

  // Poll handling code (keep your existing code)
  if (raw.poll) {
    try {
      const totalVotes = raw.poll.poll_options?.reduce((sum, option) => {
        return sum + (option.vote_count || 0);
      }, 0) || 0;

      const expiresAt = raw.poll.expires_at ? new Date(raw.poll.expires_at) : null;
      const now = new Date();
      const isActive = !!(expiresAt && now < expiresAt);

      const options = (raw.poll.poll_options || [])
        .map(option => ({
          id: option.id,
          text: option.option_text || `Option ${option.position}`,
          votes: option.vote_count || 0,
          position: option.position || 0,
          percentage: totalVotes > 0 ? Math.round((option.vote_count / totalVotes) * 100) : 0
        }))
        .sort((a, b) => a.position - b.position);

      formatted.poll = {
        id: raw.poll.id,
        question: raw.poll.question || "Poll",
        duration: raw.poll.duration || '1day',
        expiresAt: expiresAt?.toISOString() || null,
        isActive,
        options,
        totalVotes,
        userVote: raw.poll.user_vote?.option_id || null,
        hasVoted: !!raw.poll.user_vote?.option_id,
        isOwner: userId === raw.user_id,
        _rawExpiresAt: raw.poll.expires_at,
        _now: now.toISOString()
      };
    } catch (error) {
      console.error('Error formatting poll data:', error);
      formatted.poll = null;
    }
  }

  return formatted;
}


  /**
   * Format comment data for frontend
   * @param {Object} comment - Raw comment data
   * @param {string} [userId] - Current user ID
   * @returns {Object}
   * @private
   */
  formatCommentData(comment, userId = null) {
    return {
      id: comment.id,
      postId: comment.post_id,
      userId: comment.user_id,
      parentCommentId: comment.parent_comment_id,
      content: comment.content,
      createdAt: comment.created_at,
      updatedAt: comment.updated_at,
      author: {
        name: comment.profiles?.full_name || "Unknown User",
        avatar: comment.profiles?.avatar_url,
        headline: comment.profiles?.headline,
      },
      stats: {
        likes: 0,
        replies: 0,
      },
      userLiked: false,
      isOwner: userId === comment.user_id,
      replies: [],
    }
  }
}









// Create singleton instance
const feedService = new FeedService()

export default feedService
