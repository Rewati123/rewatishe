"use client"

import { useState } from 'react'
import { 
  Heart,
  MessageCircle,
  Share2,
  MoreHorizontal,
  ThumbsUp,
  ThumbsDown,
  Smile,
  Image,
  Send,
  Reply,
  Flag,
  Edit,
  Trash2,
  Pin
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { formatTimeAgo } from "@/lib/utils/community/feed-utils"

// Reaction types for comments
const COMMENT_REACTIONS = {
  like: { icon: ThumbsUp, label: 'Like', color: 'text-blue-600' },
  love: { icon: Heart, label: 'Love', color: 'text-red-600' },
  helpful: { icon: ThumbsUp, label: 'Helpful', color: 'text-green-600' }
}

function CommentItem({ 
  comment, 
  depth = 0, 
  onReply, 
  onLike, 
  onDelete, 
  onEdit,
  currentUserId,
  maxDepth = 3 
}) {
  const [showReplyBox, setShowReplyBox] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState(comment.text)
  const [showReplies, setShowReplies] = useState(true)
  const [userReaction, setUserReaction] = useState(null)
  const [showMoreMenu, setShowMoreMenu] = useState(false)
  
  const isAuthor = comment.author.id === currentUserId
  const canReply = depth < maxDepth
  
  const handleReply = () => {
    if (replyText.trim()) {
      onReply(comment.id, replyText)
      setReplyText('')
      setShowReplyBox(false)
    }
  }
  
  const handleEdit = () => {
    if (editText.trim()) {
      onEdit(comment.id, editText)
      setIsEditing(false)
    }
  }
  
  const handleReaction = (type) => {
    const newReaction = userReaction === type ? null : type
    setUserReaction(newReaction)
    onLike(comment.id, newReaction)
  }
  
  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        <Avatar className="w-8 h-8 flex-shrink-0">
          <AvatarImage src={comment.author.avatar} alt={comment.author.name} />
          <AvatarFallback className="bg-gray-300 text-gray-700 text-xs">
            {comment.author.name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        
        <div className="flex-1 min-w-0">
          {/* Comment Header */}
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium text-sm text-gray-900">
              {comment.author.name}
            </span>
            {comment.author.verified && (
              <Badge variant="secondary" className="text-xs px-1.5 py-0.5">
                ✓ Verified
              </Badge>
            )}
            {comment.isPinned && (
              <Badge variant="outline" className="text-xs px-1.5 py-0.5">
                <Pin className="w-3 h-3 mr-1" />
                Pinned
              </Badge>
            )}
            <span className="text-xs text-gray-500">
              {formatTimeAgo(comment.timestamp)}
            </span>
            {comment.isEdited && (
              <span className="text-xs text-gray-500">(edited)</span>
            )}
          </div>
          
          {/* Comment Content */}
          <div className="mb-2">
            {isEditing ? (
              <div className="space-y-2">
                <Textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  className="min-h-[60px] text-sm"
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleEdit}>
                    Save
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => {
                      setIsEditing(false)
                      setEditText(comment.text)
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm text-gray-800 whitespace-pre-wrap">
                  {comment.text}
                </p>
                
                {/* Comment Image/Media */}
                {comment.image && (
                  <div className="mt-2">
                    <img 
                      src={comment.image} 
                      alt="Comment attachment"
                      className="max-w-xs rounded-lg"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
          
          {/* Comment Actions */}
          <div className="flex items-center gap-4 text-xs text-gray-600">
            {/* Reactions */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => handleReaction('like')}
                className={`flex items-center gap-1 hover:text-blue-600 transition-colors ${
                  userReaction === 'like' ? 'text-blue-600 font-medium' : ''
                }`}
              >
                <ThumbsUp className="w-3 h-3" />
                <span>Like</span>
                {comment.likes > 0 && <span>({comment.likes})</span>}
              </button>
              
              <button
                onClick={() => handleReaction('love')}
                className={`flex items-center gap-1 hover:text-red-600 transition-colors ${
                  userReaction === 'love' ? 'text-red-600 font-medium' : ''
                }`}
              >
                <Heart className="w-3 h-3" />
                <span>Love</span>
              </button>
            </div>
            
            {/* Reply */}
            {canReply && (
              <button
                onClick={() => setShowReplyBox(!showReplyBox)}
                className="flex items-center gap-1 hover:text-blue-600 transition-colors"
              >
                <Reply className="w-3 h-3" />
                <span>Reply</span>
              </button>
            )}
            
            {/* Share */}
            <button className="flex items-center gap-1 hover:text-green-600 transition-colors">
              <Share2 className="w-3 h-3" />
              <span>Share</span>
            </button>
            
            {/* More Options */}
            <div className="relative">
              <button
                onClick={() => setShowMoreMenu(!showMoreMenu)}
                className="p-1 hover:bg-gray-200 rounded"
              >
                <MoreHorizontal className="w-3 h-3" />
              </button>
              
              {showMoreMenu && (
                <div className="absolute right-0 top-full mt-1 bg-white rounded-lg shadow-lg border border-gray-200 py-1 min-w-32 z-10">
                  {isAuthor && (
                    <>
                      <button
                        onClick={() => {
                          setIsEditing(true)
                          setShowMoreMenu(false)
                        }}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50"
                      >
                        <Edit className="w-3 h-3" />
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          onDelete(comment.id)
                          setShowMoreMenu(false)
                        }}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => setShowMoreMenu(false)}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50"
                  >
                    <Flag className="w-3 h-3" />
                    Report
                  </button>
                </div>
              )}
            </div>
          </div>
          
          {/* Reply Box */}
          {showReplyBox && (
            <div className="mt-3 flex gap-2">
              <Avatar className="w-6 h-6 flex-shrink-0">
                <AvatarImage src="/placeholder-avatar.jpg" />
                <AvatarFallback className="bg-gray-300 text-xs">You</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <Textarea
                  placeholder={`Reply to ${comment.author.name}...`}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="min-h-[60px] text-sm"
                />
                <div className="flex justify-between items-center mt-2">
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm">
                      <Smile className="w-3 h-3" />
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Image className="w-3 h-3" />
                    </Button>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => {
                        setShowReplyBox(false)
                        setReplyText('')
                      }}
                    >
                      Cancel
                    </Button>
                    <Button 
                      size="sm" 
                      onClick={handleReply}
                      disabled={!replyText.trim()}
                    >
                      <Send className="w-3 h-3 mr-1" />
                      Reply
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {/* Nested Replies */}
          {comment.replies && comment.replies.length > 0 && (
            <div className="mt-3">
              {comment.replies.length > 2 && !showReplies && (
                <button
                  onClick={() => setShowReplies(true)}
                  className="text-xs text-blue-600 hover:text-blue-700 mb-2"
                >
                  View {comment.replies.length} more replies
                </button>
              )}
              
              {showReplies && (
                <div className="space-y-3 border-l-2 border-gray-100 pl-4">
                  {comment.replies.map((reply) => (
                    <CommentItem
                      key={reply.id}
                      comment={reply}
                      depth={depth + 1}
                      onReply={onReply}
                      onLike={onLike}
                      onDelete={onDelete}
                      onEdit={onEdit}
                      currentUserId={currentUserId}
                      maxDepth={maxDepth}
                    />
                  ))}
                </div>
              )}
              
              {comment.replies.length > 2 && showReplies && (
                <button
                  onClick={() => setShowReplies(false)}
                  className="text-xs text-gray-500 hover:text-gray-700 mt-2"
                >
                  Hide replies
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function EnhancedCommentsSystem({ 
  comments, 
  onAddComment, 
  onReplyToComment, 
  onLikeComment, 
  onDeleteComment, 
  onEditComment,
  currentUserId,
  postId 
}) {
  const [newCommentText, setNewCommentText] = useState('')
  const [sortBy, setSortBy] = useState('newest') // newest, oldest, popular
  
  const handleAddComment = () => {
    if (newCommentText.trim()) {
      const newComment = {
        id: Date.now(),
        text: newCommentText,
        author: {
          id: currentUserId,
          name: 'You',
          avatar: '/placeholder-avatar.jpg',
          verified: false
        },
        timestamp: new Date(),
        likes: 0,
        replies: [],
        isPinned: false,
        isEdited: false
      }
      onAddComment(newComment)
      setNewCommentText('')
    }
  }
  
  const handleReplyToComment = (parentId, replyText) => {
    const reply = {
      id: Date.now(),
      text: replyText,
      author: {
        id: currentUserId,
        name: 'You',
        avatar: '/placeholder-avatar.jpg',
        verified: false
      },
      timestamp: new Date(),
      likes: 0,
      replies: [],
      isPinned: false,
      isEdited: false,
      parentId
    }
    onReplyToComment(parentId, reply)
  }
  
  // Sort comments
  const sortedComments = [...comments].sort((a, b) => {
    switch (sortBy) {
      case 'oldest':
        return new Date(a.timestamp) - new Date(b.timestamp)
      case 'popular':
        return b.likes - a.likes
      case 'newest':
      default:
        return new Date(b.timestamp) - new Date(a.timestamp)
    }
  })
  
  return (
    <div className="space-y-4">
      {/* Comment Input */}
      <div className="flex gap-3">
        <Avatar className="w-8 h-8 flex-shrink-0">
          <AvatarImage src="/placeholder-avatar.jpg" />
          <AvatarFallback className="bg-gray-300 text-gray-700">You</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <Textarea
            placeholder="Add a thoughtful comment..."
            value={newCommentText}
            onChange={(e) => setNewCommentText(e.target.value)}
            className="min-h-[80px]"
          />
          <div className="flex justify-between items-center mt-2">
            <div className="flex gap-1">
              <Button variant="ghost" size="sm">
                <Smile className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm">
                <Image className="w-4 h-4" />
              </Button>
            </div>
            <Button 
              onClick={handleAddComment}
              disabled={!newCommentText.trim()}
            >
              <Send className="w-4 h-4 mr-1" />
              Comment
            </Button>
          </div>
        </div>
      </div>
      
      {/* Comments Header */}
      {comments.length > 0 && (
        <div className="flex items-center justify-between py-2 border-t border-gray-200">
          <span className="text-sm font-medium text-gray-900">
            {comments.length} {comments.length === 1 ? 'Comment' : 'Comments'}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-600">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-xs border border-gray-300 rounded px-2 py-1"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="popular">Most Popular</option>
            </select>
          </div>
        </div>
      )}
      
      {/* Comments List */}
      <div className="space-y-4">
        {sortedComments.map((comment) => (
          <CommentItem
            key={comment.id}
            comment={comment}
            onReply={handleReplyToComment}
            onLike={onLikeComment}
            onDelete={onDeleteComment}
            onEdit={onEditComment}
            currentUserId={currentUserId}
          />
        ))}
      </div>
      
      {comments.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <MessageCircle className="w-12 h-12 mx-auto mb-2 text-gray-300" />
          <p className="text-sm">No comments yet. Be the first to share your thoughts!</p>
        </div>
      )}
    </div>
  )
}