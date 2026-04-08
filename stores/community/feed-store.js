import { create } from "zustand"

import feedService from "@/lib/services/community/feed-service"
import { getReactionInfo } from "@/lib/utils/community/feed-utils"

/**
 * Feed Store - Manages feed state and operations
 * Handles posts, reactions, comments, and UI state
 */
const useFeedStore = create((set, get) => ({
  // ==================== STATE ====================

  // Posts state
    hiddenPosts: [],
  posts: [],
  currentPost: null,
  feedLoading: false,
  feedError: null,
  hasMorePosts: true,
  feedPage: 0,
  sortBy: "recent", // 'recent' | 'top'

 linkPreview: null,
  linkPreviewLoading: false,
  linkPreviewError: null,

  pollQuestion: '',
  pollOptions: ['', ''], // Initialize with 2 empty options
  pollDuration: '1day',
  pollLoading: false,
  pollError: null,


  // Post composer state
  composerOpen: false,
  composerContent: "",
  composerImage: null,
  composerImagePreview: null,
  composerLoading: false,
  composerError: null,

  // Comments state
  comments: {},
  commentsLoading: {},
  commentsError: {},
  commentInput: {},
  replyingTo: null,

  // Reactions state - **Ensuring this is initialized**
  reactionsModal: {
    open: false,
    postId: null,
    reactions: [], // Should be an array of reaction objects
    loading: false,
  },

  // UI state
  mobileComposerOpen: false,
  selectedReactionType: "like",

  // ==================== FEED ACTIONS ====================

  /**
   * Set sort by option
   * @param {string} sortBy - Sort option
   */
  setSortBy: (sortBy) => {
    set({ sortBy })
    get().loadFeed(true)
  },

  /**
   * Load feed posts
   * @param {boolean} refresh - Whether to refresh the feed
   */
  loadFeed: async (refresh = false) => {
    const state = get()
    console.log('📚 Feed Store - loadFeed called:', { refresh, feedLoading: state.feedLoading, currentPosts: state.posts.length, page: state.feedPage })

    if (state.feedLoading) {
      console.log('❌ Feed Store - Already loading, skipping')
      return
    }

    set({
      feedLoading: true,
      feedError: null,
      ...(refresh && { posts: [], feedPage: 0, hasMorePosts: true }),
    })

    try {
      const page = refresh ? 0 : state.feedPage
      console.log('🔍 Feed Store - Fetching posts:', { page, offset: page * 20, limit: 20 })
      
      const result = await feedService.getFeedPosts({
        limit: 20,
        offset: page * 20,
        sortBy: state.sortBy,
      })

      console.log('📊 Feed Store - API result:', { success: result.success, dataLength: result.data?.length, error: result.error })

      if (result.success) {
        const newPosts = refresh ? result.data : [...state.posts, ...result.data]
        const hasMore = result.hasMore !== undefined ? result.hasMore : (result.data && result.data.length === 20)
        
        console.log('✅ Feed Store - Updating state:', { newPostsLength: newPosts.length, hasMore, nextPage: page + 1, resultHasMore: result.hasMore })

        set({
          posts: newPosts,
          hasMorePosts: hasMore,
          feedPage: page + 1,
          feedLoading: false,
        })
      } else {
        console.log('❌ Feed Store - API error:', result.error)
        set({
          feedError: result.error,
          feedLoading: false,
        })
      }
    } catch (error) {
      console.log('🚨 Feed Store - Exception:', error.message)
      set({
        feedError: error.message,
        feedLoading: false,
      })
    }
  },

  /**
   * Change feed sort order
   * @param {string} sortBy - Sort order
   */
  changeFeedSort: (sortBy) => {
    set({ sortBy })
    get().loadFeed(true)
  },

  /**
   * Refresh feed
   */
  refreshFeed: () => {
    console.log('🔄 Feed Store - Refresh feed called')
    get().loadFeed(true)
  },

  /**
   * Update a specific post in the store
   * @param {string} postId - Post ID to update
   * @param {Object} updatedPost - Updated post data
   */
  updatePostInStore: (postId, updatedPost) => {
    set(state => ({
      posts: state.posts.map(post => 
        post.id === postId ? { ...post, ...updatedPost } : post
      )
    }))
  },

voteInPoll: async (pollId, optionId) => {
  try {
    set({ pollLoading: true })
    const result = await feedService.voteInPoll(pollId, optionId)
    
    if (result.success) {
      // Update the specific poll in posts
      set(state => ({
        posts: state.posts.map(post => {
          if (post.poll?.id === pollId) {
            return {
              ...post,
              poll: result.data
            }
          }
          return post
        }),
        pollLoading: false
      }))
      return { success: true }
    } else {
      set({ pollError: result.error, pollLoading: false })
      return { success: false, error: result.error }
    }
  } catch (error) {
    set({ pollError: error.message, pollLoading: false })
    return { success: false, error: error.message }
  }
},


  setPollQuestion: (question) => set({ pollQuestion: question }),

  /**
   * Update poll duration
   * @param {string} duration - Poll duration (1day, 3days, 1week, 2weeks)
   */
  setPollDuration: (duration) => set({ pollDuration: duration }),

  /**
   * Update poll options
   * @param {string[]} options - Array of poll options
   */
  setPollOptions: (options) => set({ pollOptions: options }),

  /**
   * Add a new poll option
   */
  addPollOption: () => {
    const { pollOptions } = get();
    if (pollOptions.length < 4) {
      set({ pollOptions: [...pollOptions, ''] });
    }
  },

  /**
   * Remove a poll option by index
   * @param {number} index - Index of option to remove
   */
  removePollOption: (index) => {
    const { pollOptions } = get();
    if (pollOptions.length > 2) {
      set({ pollOptions: pollOptions.filter((_, i) => i !== index) });
    }
  },

  /**
   * Update a specific poll option
   * @param {number} index - Index of option to update
   * @param {string} value - New option value
   */
  updatePollOption: (index, value) => {
    const { pollOptions } = get();
    const newOptions = [...pollOptions];
    newOptions[index] = value;
    set({ pollOptions: newOptions });
  },

  /**
   * Create a post with poll
   */
// In feed-store.js
createPostWithPoll: async () => {
  const { pollQuestion, pollOptions, pollDuration, composerContent } = get();
  
  set({ 
    pollLoading: true,
    composerLoading: true,
    pollError: null
  });

  try {
    const validOptions = pollOptions.filter(opt => opt.trim() !== "");
    if (validOptions.length < 2) {
      throw new Error('Poll must have at least 2 options');
    }

    const result = await feedService.createPostWithPoll({
      content: composerContent,
      question: pollQuestion,
      options: validOptions,
      duration: pollDuration
    });

    if (result.success) {
      set(state => ({
        posts: [result.data, ...state.posts],
        composerOpen: false,
        composerContent: '',
        pollQuestion: '',
        pollOptions: ['', ''],
        pollDuration: '1day'
      }));
      return { success: true };
    } else {
      throw new Error(result.error || "Failed to create poll");
    }
  } catch (error) {
    set({ pollError: error.message });
    return { 
      success: false,
      error: error.message
    };
  } finally {
    set({ 
      pollLoading: false,
      composerLoading: false
    });
  }
},
// Add these to your feed store actions
getPollVoters: async (pollId, optionId) => {
  try {
    const result = await feedService.getPollOptionVoters(pollId, optionId);
    if (result.success) {
      return result.voters;
    }
    throw new Error(result.error || "Failed to fetch option voters");
  } catch (error) {
    throw error;
  }
},
getPollAllVoters: async (pollId) => {
  try {
    const result = await feedService.getPollAllVoters(pollId);
    
    // Return consistent object structure
    return {
      success: true,
      voters: result.voters || [],
      error: null
    };
  } catch (error) {
    
    // Return consistent error structure
    return {
      success: false,
      voters: [],
      error: error.response?.data?.message || 
            error.message || 
            "Failed to fetch all voters"
    };
  }
},
  /**
   * Vote in a poll
   * @param {string} postId - Post ID containing the poll
   * @param {string} optionId - Selected option ID
   */
// In your feed-store.js
voteInPoll: async (pollId, optionId) => {
  try {
    set({ pollLoading: true })
    const result = await feedService.voteInPoll(pollId, optionId)
    
    if (result.success) {
      // Update the specific poll in posts
      set(state => ({
        posts: state.posts.map(post => {
          if (post.poll?.id === pollId) {
            return {
              ...post,
              poll: result.data
            }
          }
          return post
        }),
        pollLoading: false
      }))
      return { success: true }
    } else {
      set({ pollError: result.error, pollLoading: false })
      return { success: false, error: result.error }
    }
  } catch (error) {
    set({ pollError: error.message, pollLoading: false })
    return { success: false, error: error.message }
  }
},



  /**
   * Get poll details
   * @param {string} pollId - Poll ID
   */
  getPollDetails: async (pollId) => {
    return await feedService.getPollDetails(pollId);
  },



// resetPollCreator: () => {
//   set({
//     pollQuestion: '',
//     pollOptions: ['', ''],
//     pollDuration: '1day',
//     pollError: null
//   });
// },



  // ==================== POST COMPOSER ACTIONS ====================

  /**
   * Open post composer
   */
  openComposer: () => {
    set({
      composerOpen: true,
      mobileComposerOpen: true,
      composerContent: "",
      composerImage: null,
      composerImagePreview: null,
      composerError: null,
    })
  },

  /**
   * Close post composer
   */
  closeComposer: () => {
    set({
      composerOpen: false,
      mobileComposerOpen: false,
      composerContent: "",
      composerImage: null,
      composerImagePreview: null,
      composerError: null,
    })
  },

  /**
   * Update composer content
   * @param {string} content - Post content
   */
  updateComposerContent: (content) => {
    set({ composerContent: content })
  },

  /**
   * Set composer image
   * @param {File} file - Image file
   */
  setComposerImage: (file) => {
    if (file) {
      const preview = URL.createObjectURL(file)
      set({
        composerImage: file,
        composerImagePreview: preview,
      })
    } else {
      set({
        composerImage: null,
        composerImagePreview: null,
      })
    }
  },

setComposerVideo: (file) => {
  if (file) {
    const preview = URL.createObjectURL(file)
    set({
      composerVideo: file,
      composerVideoPreview: preview,
      composerImage: null,       // Clear image if switching to video
      composerImagePreview: null, // Clear image preview
    })
  } else {
    set({
      composerVideo: null,
      composerVideoPreview: null,
    })
  }
},

  /**
   * Fetch link preview data
   * @param {string} url - URL to fetch preview for
   */
  fetchLinkPreview: async (url) => {
    const state = get();
    
    // Prevent concurrent calls - if already loading, skip
    if (state.linkPreviewLoading) {
      console.log('Link preview already loading, skipping...');
      return;
    }
    
    // Prevent fetching the same URL again
    if (state.linkPreview && state.linkPreview.url === url) {
      console.log('Link preview already fetched for this URL');
      return;
    }
    
    set({ linkPreviewLoading: true, linkPreviewError: null });
    
    try {
      const result = await feedService.getLinkPreview(url);
      if (result.success) {
        set({ linkPreview: result.data, linkPreviewLoading: false });
      } else {
        set({ linkPreviewError: result.error, linkPreviewLoading: false });
      }
    } catch (error) {
      set({ linkPreviewError: error.message, linkPreviewLoading: false });
    }
  },
  clearLinkPreview: () => {
    set({ 
      linkPreview: null, 
      linkPreviewError: null,
      linkPreviewLoading: false
    });
  },


hidePostFromFeed: (postId) => {

  set((state) => {
    const postToHide = state.posts.find((post) => post.id === postId)
    if (!postToHide) return state
    return {
      posts: state.posts.filter((post) => post.id !== postId),
      hiddenPosts: [...state.hiddenPosts, postToHide],
    }
  })
},


  undoHidePost: (postId) => {
    const postToRestore = get().hiddenPosts.find((post) => post.id === postId)
    if (postToRestore) {
      set((state) => ({
        posts: [postToRestore, ...state.posts],
        hiddenPosts: state.hiddenPosts.filter((post) => post.id !== postId),
      }))
    }
  },

  // Main function to be called from modal
  hidePost: async (postId, reasons) => {
    await feedService.savePostFeedback(postId, reasons)
    get().hidePostFromFeed(postId)
  },

createPost: async (postData) => {
  const state = get(); 
  set({ composerLoading: true, composerError: null });

  try {
    const imageUrls = [];
    const videoUrls = [];

    // Upload all media files (images/videos)
    if (postData.mediaFiles && postData.mediaFiles.length > 0) {
      for (const media of postData.mediaFiles) {
        if (media.type === "image") {
          const uploadResult = await feedService.uploadPostImage(
            media.file, 
            postData.userId || "temp"
          );
          if (uploadResult.success) {
            imageUrls.push(uploadResult.url);
          } else {
            throw new Error("Failed to upload image");
          }
        } else if (media.type === "video") {
          const uploadResult = await feedService.uploadPostVideo(
            media.file, 
            postData.userId || "temp"
          );
          if (uploadResult.success) {
            videoUrls.push(uploadResult.url);
          } else {
            throw new Error("Failed to upload video");
          }
        }
      }
    }

    // Decide whether it's a poll post or a regular post
    let result;
    if (postData.poll) {
      result = await feedService.createPostWithPoll({
        content: postData.poll.question || postData.content || "Poll",
        question: postData.poll.question || postData.content || "Poll",
        options: postData.poll.options,
        duration: postData.poll.duration || "1day",
        visibility: postData.visibility || "public",
        linkPreview: state.linkPreview || null
      });
    } else {
      result = await feedService.createPost({
        content: postData.content || "",
        imageUrls,   // send array of image URLs
        videoUrls,   // send array of video URLs
        visibility: postData.visibility || "public",
        post_type: postData.post_type || "original",
        linkPreview: state.linkPreview || null,
        reposted_from_post_id: postData.reposted_from_post_id || null,
        repost_comment: postData.repost_comment || null,
      });
    }

    if (result.success) {
      const { posts } = get();
      set({
        posts: [result.data, ...posts],
        composerLoading: false,
        composerError: null,
      });
      get().clearLinkPreview(); 
      return { success: true, data: result.data };
    } else {
      set({
        composerError: result.error || "Failed to create post",
        composerLoading: false,
      });
      return { success: false, error: result.error };
    }
  } catch (error) {
    const errorMessage = error.message || "Failed to create post";
    set({
      composerError: errorMessage,
      composerLoading: false,
    });
    return { success: false, error: errorMessage };
  }
},

  /**
   * Repost an existing post
   * @param {string} originalPostId - The ID of the post being reposted
   * @param {string} [repostComment] - Optional comment for the repost
   */
  repostPost: async (originalPostId, repostComment = null) => {
    set({ composerLoading: true, composerError: null })
    try {
      const result = await feedService.createPost({
        originalPostId,
        repostComment,
      })

      if (result.success) {
        const { posts } = get()
        set({
          posts: [result.data, ...posts],
          composerLoading: false,
          composerError: null,
        })
      
        return { success: true, data: result.data }
      } else {
        set({
          composerError: result.error || "Failed to repost post",
          composerLoading: false,
        })
      
        return { success: false, error: result.error }
      }
    } catch (error) {
      const errorMessage = error.message || "Failed to repost post"
      set({
        composerError: errorMessage,
        composerLoading: false,
      })
     
      return { success: false, error: errorMessage }
    }
  },

  // ==================== POST ACTIONS ====================

  /**
   * Toggle post reaction
   * @param {string} postId - Post ID
   * @param {string} reactionType - Reaction type
   */




deletePost: async (postId) => {
  try {
    const result = await feedService.deletePost(postId);

    if (result.success) {
      // Remove the deleted post from the local state
      set((state) => ({
        posts: state.posts.filter((post) => post.id !== postId),
      }));

      return { success: true };
    } else {
      return { success: false, error: result.error };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
},




  togglePostReaction: async (postId, reactionType = "like") => {
    try {
      const result = await feedService.togglePostReaction(postId, reactionType)

      if (result.success) {
        // Update post in local state
        const { posts } = get()
        const updatedPosts = posts.map((post) => {
          if (post.id === postId) {
            const newStats = { ...post.stats }

            if (result.action === "added") {
              newStats.reactions += 1
              return {
                ...post,
                stats: newStats,
                userReaction: reactionType,
              }
            } else if (result.action === "removed") {
              newStats.reactions = Math.max(0, newStats.reactions - 1)
              return {
                ...post,
                stats: newStats,
                userReaction: null,
              }
            } else if (result.action === "updated") {
              return {
                ...post,
                userReaction: reactionType,
              }
            }
          }
          return post
        })

        set({ posts: updatedPosts })
      }

      return result
    } catch (error) {
      return { success: false, error: error.message }
    }
  },

  /**
   * Show reactions modal
   * @param {string} postId - Post ID
   */
  showReactionsModal: async (postId) => {
    set({
      reactionsModal: {
        open: true,
        postId,
        reactions: [], // Initialize as empty array
        loading: true,
      },
    })

    try {
      const result = await feedService.getPostReactions(postId)

      if (result.success) {
        // Group and format reactions as expected by ReactionModal
        const groupedReactions = result.data.reduce((acc, reaction) => {
          const user = reaction.profiles // Assuming 'profiles' is the user object
          if (!acc[reaction.reaction_type]) {
            acc[reaction.reaction_type] = []
          }
          acc[reaction.reaction_type].push({
            userId: user.id,
            userName: user.full_name,
            userAvatar: user.avatar_url,
            userHeadline: user.headline,
          })
          return acc
        }, {})

        const formattedReactions = Object.entries(groupedReactions).map(([type, users]) => ({
          type,
          count: users.length,
          users,
          info: getReactionInfo(type), // Assuming getReactionInfo exists in feed-utils
        }))

        set((state) => ({
          reactionsModal: {
            ...state.reactionsModal,
            reactions: formattedReactions,
            loading: false,
          },
        }))
      } else {
        set((state) => ({
          reactionsModal: {
            ...state.reactionsModal,
            loading: false,
          },
        }))
      }
    } catch (error) {
      set((state) => ({
        reactionsModal: {
          ...state.reactionsModal,
          loading: false,
          reactions: [], // Clear reactions on error
          error: error.message, // Store error message
        },
      }))
    }
  },

  /**
   * Hide reactions modal
   */
  hideReactionsModal: () => {
    set({
      reactionsModal: {
        open: false,
        postId: null,
        reactions: [], // Clear reactions when closing
        loading: false,
      },
    })
  },

  // ==================== COMMENT ACTIONS ====================

  /**
   * Load comments for post
   * @param {string} postId - Post ID
   */
  loadComments: async (postId) => {
    const state = get()

    if (state.commentsLoading[postId]) return

    set({
      commentsLoading: { ...state.commentsLoading, [postId]: true },
      commentsError: { ...state.commentsError, [postId]: null },
    })

    try {
      const result = await feedService.getPostComments(postId)

      if (result.success) {
        set((state) => ({
          comments: { ...state.comments, [postId]: result.data },
          commentsLoading: { ...state.commentsLoading, [postId]: false },
        }))
      } else {
        set((state) => ({
          commentsError: { ...state.commentsError, [postId]: result.error },
          commentsLoading: { ...state.commentsLoading, [postId]: false },
        }))
      }
    } catch (error) {
      set((state) => ({
        commentsError: { ...state.commentsError, [postId]: error.message },
        commentsLoading: { ...state.commentsLoading, [postId]: false },
      }))
    }
  },

  /**
   * Add comment to post
   * @param {string} postId - Post ID
   * @param {string} content - Comment content
   * @param {string} [parentCommentId] - Parent comment ID for replies
   */
  addComment: async (postId, content, parentCommentId = null) => {
    try {
      const result = await feedService.addComment(postId, content, parentCommentId)

      if (result.success) {
        const state = get()
        const postComments = state.comments[postId] || []

        if (parentCommentId) {
          // Add reply to parent comment
          const updatedComments = postComments.map((comment) => {
            if (comment.id === parentCommentId) {
              return {
                ...comment,
                replies: [...comment.replies, result.data],
                stats: {
                  ...comment.stats,
                  replies: comment.stats.replies + 1,
                },
              }
            }
            return comment
          })

          set((state) => ({
            comments: { ...state.comments, [postId]: updatedComments },
          }))
        } else {
          // Add top-level comment
          set((state) => ({
            comments: {
              ...state.comments,
              [postId]: [...postComments, result.data],
            },
          }))
        }

        // Update post comment count
        const updatedPosts = state.posts.map((post) => {
          if (post.id === postId) {
            return {
              ...post,
              stats: {
                ...post.stats,
                comments: post.stats.comments + 1,
              },
            }
          }
          return post
        })

        set({
          posts: updatedPosts,
          commentInput: { ...state.commentInput, [postId]: "" },
          replyingTo: null,
        })
      }

      return result
    } catch (error) {
      return { success: false, error: error.message }
    }
  },

  /**
   * Toggle comment like
   * @param {string} postId - Post ID
   * @param {string} commentId - Comment ID
   */
  toggleCommentLike: async (postId, commentId) => {
    const state = get()

    // Optimistic update
    const postComments = state.comments[postId] || []
    const updatedComments = postComments.map((comment) => {
      if (comment.id === commentId) {
        return {
          ...comment,
          userLiked: !comment.userLiked,
          stats: {
            ...comment.stats,
            likes: comment.userLiked ? Math.max(0, comment.stats.likes - 1) : comment.stats.likes + 1,
          },
        }
      }

      // Check replies
      if (comment.replies) {
        const updatedReplies = comment.replies.map((reply) => {
          if (reply.id === commentId) {
            return {
              ...reply,
              userLiked: !reply.userLiked,
              stats: {
                ...reply.stats,
                likes: reply.userLiked ? Math.max(0, reply.stats.likes - 1) : reply.stats.likes + 1,
              },
            }
          }
          return reply
        })

        return { ...comment, replies: updatedReplies }
      }

      return comment
    })

    set((state) => ({
      comments: { ...state.comments, [postId]: updatedComments },
    }))

    try {
      const result = await feedService.toggleCommentLike(commentId)

      if (!result.success) {
        // Revert optimistic update on error
        set((state) => ({
          comments: { ...state.comments, [postId]: postComments },
        }))
      }

      return result
    } catch (error) {
      // Revert optimistic update on error
      set((state) => ({
        comments: { ...state.comments, [postId]: postComments },
      }))
      return { success: false, error: error.message }
    }
  },

  /**
   * Update comment input
   * @param {string} postId - Post ID
   * @param {string} content - Comment content
   */
  updateCommentInput: (postId, content) => {
    set((state) => ({
      commentInput: { ...state.commentInput, [postId]: content },
    }))
  },

  /**
   * Set replying to comment
   * @param {Object} comment - Comment being replied to
   */
  setReplyingTo: (comment) => {
    set({ replyingTo: comment })
  },

  /**
   * Clear replying to comment
   */
  clearReplyingTo: () => {
    set({ replyingTo: null })
  },

  // ==================== UI ACTIONS ====================

  /**
   * Set selected reaction type
   * @param {string} reactionType - Reaction type
   */
  setSelectedReactionType: (reactionType) => {
    set({ selectedReactionType: reactionType })
  },

  /**
   * Clear feed error
   */
  clearFeedError: () => {
    set({ feedError: null })
  },

  /**
   * Clear composer error
   */
  clearComposerError: () => {
    set({ composerError: null })
  },

  /**
   * Show toast notification
   * @param {string} message - Message to display
   * @param {'success' | 'destructive' | 'default'} type - Type of toast
   */


  // ==================== UTILITY ACTIONS ====================

  /**
   * Clear error
   */
  clearError: () => {
    set({ error: null })
  },

  /**
   * Get post by ID
   * @param {string} postId - Post ID
   */
  getPostById: (postId) => {
    const { posts } = get()
    return posts.find((post) => post.id === postId)
  },
}))

export default useFeedStore
