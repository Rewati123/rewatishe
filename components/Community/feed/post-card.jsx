"use client"

import { useState } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import useFeedStore from "@/stores/community/feed-store"
import useAuthStore from "@/stores/authStore"
import { formatTimeAgo, formatReactionCount, getReactionInfo } from "@/lib/utils/community/feed-utils"
import CommentSection from "./comment-section"
import PostActions from "./post-actions"
import PostContent from "./post-content"

import PostDeleteButton from "./post-actions/post-delete-button"
import PostMenuActions from "./post-actions/post-menu-actions"
import NotInterestedModal from "./post-actions/not-interested-modal"
import SavePostModal from "./post-actions/save-post-modal"
import EmbedPostModal from "./post-actions/embed-post-modal"
import { useRepostStore } from "@/stores/community/repost-store"
import RepostHeader from "@/components/Community/RepostHeader"

export default function PostCard({ post = {} }) {
  // Provide default empty object if post is undefined
  const { user } = useAuthStore()
  const { showReactionsModal, loadComments } = useFeedStore()
  const [showComments, setShowComments] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const { repostCounts } = useRepostStore()
  const [showNotInterestedModal, setShowNotInterestedModal] = useState(false)
  const [showSavePostModal, setShowSavePostModal] = useState(false)
  const [showEmbedPostModal, setShowEmbedPostModal] = useState(false)

  // Safely access post properties with defaults
  const postId = post?.id || ''
  const currentRepostCount = repostCounts[postId] !== undefined ? repostCounts[postId] : post?.stats?.shares || 0
  const isRepost = post?.isRepost || false
  const originalPost = post?.originalPost || {}
  const author = post?.author || { name: 'Unknown', avatar: '', title: '', headline: '', isVerified: false }
  const stats = post?.stats || { reactions: 0, comments: 0, shares: 0 }
  const createdAt = post?.createdAt || new Date()
  const updatedAt = post?.updatedAt || new Date()
  const isOwner = post?.isOwner || false
  const isCurrentUserPost = isOwner || (post?.user_id && user?.id && post.user_id === user.id)
  const userReaction = post?.userReaction || null
  const content = post?.content || ''
  const poll = post?.poll || null
  
  // Get shop info from author or post data
  const shopInfo = author.shop || post?.shop || null
  if (shopInfo && !author.shop_name) {
    author.shop_name = shopInfo.shop_name || shopInfo.name
  }

  // Prepare media URLs array for both normal posts and reposts
  const getMediaUrls = () => {
    const targetPost = isRepost ? originalPost : post
    
    return {
      imageUrls: Array.isArray(targetPost?.imageUrls) 
        ? targetPost.imageUrls 
        : targetPost?.imageUrl 
          ? [targetPost.imageUrl] 
          : [],
      videoUrls: Array.isArray(targetPost?.videoUrls) 
        ? targetPost.videoUrls 
        : targetPost?.videoUrl 
          ? [targetPost.videoUrl] 
          : []
    }
  }

  const { imageUrls, videoUrls } = getMediaUrls()

  const handleShowReactions = () => {
    if (stats.reactions > 0) {
      showReactionsModal(postId)
    }
  }

  const handleToggleComments = () => {
    if (!showComments) {
      loadComments(postId)
    }
    setShowComments(!showComments)
  }

  const reactionInfo = userReaction ? getReactionInfo(userReaction) : null

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200 mb-2 w-full max-w-none lg:rounded-xl">
      {/* Repost Header - At the very top if this is a repost */}
      {isRepost && (
        <RepostHeader
          reposter={post.reposter}
          originalAuthor={originalPost?.author}
        />
      )}

      {/* Post Header */}
      <div className="p-4 pb-3 lg:p-6 lg:pb-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3 flex-1">
            <Avatar className="w-12 h-12 ring-2 ring-gray-100">
              <AvatarImage src={author.avatar || "/placeholder.svg"} alt={author.name} />
              <AvatarFallback className="bg-blue-100 text-blue-700 font-semibold">
                {author.name?.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-1">
                <h3 className="font-semibold text-gray-900 hover:text-blue-600 cursor-pointer hover:underline">
                  {author.name}
                </h3>
                {author.isVerified && (
                  <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                  </svg>
                )}
                <span className="text-gray-500">•</span>
                <span className="text-sm text-gray-500">{author.title || "1st"}</span>
              </div>

              {/* Shop Name & Owner Heading */}
              <div className="space-y-0.5 mt-0.5">
                {author.shop_name && (
                  <p className="text-xs text-blue-600 font-medium">
                    {author.shop_name} • Owner
                  </p>
                )}
                {author.headline && (
                  <p className="text-sm text-gray-600 line-clamp-2">
                    {author.headline}
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-1 mt-1">
               <p className="text-xs text-gray-500">
  {formatTimeAgo(createdAt)}
</p>

                <span className="text-gray-400">•</span>
                <svg className="w-3 h-3 text-gray-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Post Menu - Changed order here */}
          <div className="flex items-center space-x-2">
            <PostMenuActions
              post={post}
              showMenu={showMenu}
              setShowMenu={setShowMenu}
              onNotInterested={() => setShowNotInterestedModal(true)}
              onSavePost={() => setShowSavePostModal(true)}
              onEmbedPost={() => setShowEmbedPostModal(true)}
              isCurrentUserPost={isCurrentUserPost}
              onPostUpdated={(updatedPost) => {
                // Update the post in the local state
                if (post.id === updatedPost.id) {
                  Object.assign(post, updatedPost)
                }
              }}
              onPostDeleted={(postId) => {
                // Post will be removed from feed store automatically
                // No need to manually remove from local state
              }}
            />
          </div>
        </div>
      </div>

      {/* Repost Content */}
      {isRepost && (
        <div className="mx-4 mb-3 lg:mx-6 lg:mb-4">
          {originalPost ? (
            <div className="border border-gray-200 rounded-lg bg-gray-50">
              <PostContent
                content={originalPost.content}
                imageUrls={imageUrls}
                videoUrls={videoUrls}
                poll={originalPost.poll}
                postData={post} // Pass the complete post data
              />
            </div>
          ) : (
            <div className="text-sm text-gray-500 italic border border-gray-200 rounded-lg bg-gray-50 p-4">
              This post is no longer available.
            </div>
          )}
        </div>
      )}

      {/* Normal Post Content (only if not repost) */}
      {!isRepost && (
        <>
          {/* Product Display for product posts */}
          {post?.postType === 'product' && post?.listing && (
            <div className="mx-4 mb-4">
              <div className="border-2 border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 overflow-hidden rounded-lg hover:shadow-lg transition-all duration-300">
                {/* Product Images */}
                {post.listing.listing_images?.length > 0 && (
                  <div className="w-full h-48 sm:h-56 md:h-64 relative">
                    {post.listing.listing_images.length === 1 ? (
                      <img
                        src={post.listing.listing_images[0].image_url}
                        alt={post.listing.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="grid grid-cols-2 gap-1 h-full">
                        {post.listing.listing_images.slice(0, 4).map((img, index) => (
                          <div key={index} className="relative">
                            <img
                              src={img.image_url}
                              alt={`${post.listing.title} ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                            {index === 3 && post.listing.listing_images.length > 4 && (
                              <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                                <span className="text-white font-semibold">
                                  +{post.listing.listing_images.length - 4}
                                </span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="absolute top-2 left-2">
                      <span className="bg-white/90 text-gray-800 text-xs px-2 py-1 rounded">
                        Product
                      </span>
                    </div>
                  </div>
                )}
                {/* Product Info */}
                <div className="p-4">
                  <h3 className="font-bold text-lg text-gray-900 mb-2">
                    {post.listing.title}
                  </h3>
                  <div className="text-xl font-bold text-green-600 mb-2">
                    ₹{post.listing.price}
                  </div>
                  {post.listing.description && (
                    <p className="text-sm text-gray-600 mb-3">
                      {post.listing.description}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
          
          <PostContent
            content={content}
            imageUrls={imageUrls}
            videoUrls={videoUrls}
            poll={poll}
            postData={post}
          />
        </>
      )}

      {/* Reaction Summary */}
      {(stats.reactions > 0 || stats.comments > 0 || stats.shares > 0) && (
        <div className="px-4 py-2 border-b border-gray-100 lg:px-6 lg:py-3">
          <div className="flex items-center justify-between text-sm text-gray-600">
            {stats.reactions > 0 && (
              <button
                onClick={handleShowReactions}
                className="flex items-center space-x-2 hover:text-gray-900 transition-colors"
              >
                <div className="flex -space-x-1">
                  <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center border border-white">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
                    </svg>
                  </div>
                  <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center border border-white">
                    <span className="text-xs text-white">❤️</span>
                  </div>
                  <div className="w-5 h-5 bg-yellow-500 rounded-full flex items-center justify-center border border-white">
                    <span className="text-xs">😊</span>
                  </div>
                </div>
                <span className="hover:underline">{formatReactionCount(stats.reactions)}</span>
              </button>
            )}

            <div className="flex items-center space-x-4">
              {stats.comments > 0 && (
                <button
                  onClick={handleToggleComments}
                  className="hover:text-gray-900 hover:underline transition-colors"
                >
                  {stats.comments} comment{stats.comments !== 1 ? "s" : ""}
                </button>
              )}

              {stats.shares > 0 && (
                <span>
                  {currentRepostCount} repost{currentRepostCount !== 1 ? "s" : ""}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Actions + Comments */}
      <PostActions post={post} onToggleComments={handleToggleComments} showComments={showComments} />
      {showComments && (
        <div className="border-t border-gray-100">
          <CommentSection postId={postId} />
        </div>
      )}

      {/* Modals */}
      <NotInterestedModal isOpen={showNotInterestedModal} onClose={() => setShowNotInterestedModal(false)} post={post} />
      <SavePostModal isOpen={showSavePostModal} onClose={() => setShowSavePostModal(false)} post={post} />
      <EmbedPostModal isOpen={showEmbedPostModal} onClose={() => setShowEmbedPostModal(false)} post={post} />
    </div>
  )
}
