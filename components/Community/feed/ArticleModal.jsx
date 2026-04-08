"use client"

import React, { useState, useEffect, useRef } from 'react'
import { 
  X,
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  MoreHorizontal,
  ThumbsUp,
  Clock,
  Eye,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Send,
  Smile,
  Image,
  Link,
  Users,
  TrendingUp,
  Award,
  CheckCircle,
  Globe,
  Lock,
  Calendar,
  MapPin,
  ExternalLink,
  Copy,
  Facebook,
  Twitter,
  Linkedin,
  MessageSquare,
  UserPlus,
  Flag,
  Download
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { formatTimeAgo } from "@/lib/utils/community/feed-utils"
import { useRouter } from "next/navigation"

// Reaction types similar to LinkedIn
const REACTION_TYPES = {
  like: { icon: ThumbsUp, label: 'Like', color: 'text-blue-600', bgColor: 'bg-blue-50' },
  love: { icon: Heart, label: 'Love', color: 'text-red-600', bgColor: 'bg-red-50' },
  insightful: { icon: Award, label: 'Insightful', color: 'text-yellow-600', bgColor: 'bg-yellow-50' },
  celebrate: { icon: CheckCircle, label: 'Celebrate', color: 'text-green-600', bgColor: 'bg-green-50' }
}

export default function ArticleModal({ 
  isOpen, 
  onClose, 
  post,
  author 
}) {
  const [isLiked, setIsLiked] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const [isFollowing, setIsFollowing] = useState(false)
  const [showComments, setShowComments] = useState(false)
  const [showShareMenu, setShowShareMenu] = useState(false)
  const [showMoreMenu, setShowMoreMenu] = useState(false)
  const [readingProgress, setReadingProgress] = useState(0)
  const [showTOC, setShowTOC] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [reactionType, setReactionType] = useState(null)
  const [showReactionMenu, setShowReactionMenu] = useState(false)
  const [comments, setComments] = useState([])
  const [relatedArticles, setRelatedArticles] = useState([])
  
  const contentRef = useRef(null)
  const router = useRouter()
  
  // Calculate reading time (average 250 words per minute)
  const calculateReadingTime = (content) => {
    if (!content) return 0
    const words = content.split(' ').length
    return Math.ceil(words / 250)
  }
  
  const readingTime = calculateReadingTime(post?.content)
  
  // Handle scroll progress
  useEffect(() => {
    const handleScroll = () => {
      if (contentRef.current) {
        const element = contentRef.current
        const scrollTop = element.scrollTop
        const scrollHeight = element.scrollHeight - element.clientHeight
        const progress = (scrollTop / scrollHeight) * 100
        setReadingProgress(Math.min(progress, 100))
      }
    }
    
    const contentElement = contentRef.current
    if (contentElement) {
      contentElement.addEventListener('scroll', handleScroll)
      return () => contentElement.removeEventListener('scroll', handleScroll)
    }
  }, [isOpen])
  
  // Generate table of contents from content
  const generateTOC = (content) => {
    if (!content) return []
    const headings = content.match(/#{1,6}\s.+/g) || []
    return headings.map((heading, index) => ({
      id: `heading-${index}`,
      text: heading.replace(/^#{1,6}\s/, ''),
      level: heading.match(/^#{1,6}/)[0].length
    }))
  }
  
  const tableOfContents = generateTOC(post?.content)
  
  const handleReaction = (type) => {
    setReactionType(reactionType === type ? null : type)
    setIsLiked(type === 'like' || reactionType !== type)
    setShowReactionMenu(false)
  }
  
  const handleShare = (platform) => {
    const url = window.location.href
    const text = `Check out this article: ${post?.title || 'Article'}`
    
    switch (platform) {
      case 'linkedin':
        window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`)
        break
      case 'twitter':
        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`)
        break
      case 'facebook':
        window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`)
        break
      case 'copy':
        navigator.clipboard.writeText(url)
        alert('Link copied to clipboard!')
        break
    }
    setShowShareMenu(false)
  }
  
  const handleComment = () => {
    if (commentText.trim()) {
      const newComment = {
        id: Date.now(),
        text: commentText,
        author: { name: 'You', avatar: '/placeholder-avatar.jpg' },
        timestamp: new Date(),
        likes: 0,
        replies: []
      }
      setComments([...comments, newComment])
      setCommentText('')
    }
  }
  
  if (!isOpen || !post) return null
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0 overflow-hidden">
        {/* Reading Progress Bar */}
        <Progress value={readingProgress} className="h-1 w-full rounded-none" />
        
        {/* Header */}
        <DialogHeader className="p-4 pb-2 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar className="w-12 h-12">
                <AvatarImage src={author?.avatar} alt={author?.name} />
                <AvatarFallback className="bg-blue-500 text-white font-medium">
                  {author?.name?.charAt(0)?.toUpperCase() || 'A'}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-semibold text-gray-900 hover:text-blue-600 cursor-pointer">
                  {author?.name || 'Anonymous Author'}
                </h3>
                <div className="flex items-center gap-2 text-xs text-gray-600">
                  <span>{author?.headline || 'Content Creator'}</span>
                  <span>•</span>
                  <span>{formatTimeAgo(post?.created_at)}</span>
                  <span>•</span>
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{readingTime} min read</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                variant={isFollowing ? "outline" : "default"}
                size="sm"
                onClick={() => setIsFollowing(!isFollowing)}
                className="text-xs"
              >
                <UserPlus className="w-3 h-3 mr-1" />
                {isFollowing ? 'Following' : 'Follow'}
              </Button>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowMoreMenu(!showMoreMenu)}
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>More options</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <Button variant="ghost" size="sm" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
          
          {/* Article Meta */}
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-600">
            <div className="flex items-center gap-1">
              <Eye className="w-3 h-3" />
              <span>{post?.views_count || 0} views</span>
            </div>
            <div className="flex items-center gap-1">
              <MessageCircle className="w-3 h-3" />
              <span>{comments.length} comments</span>
            </div>
            <div className="flex items-center gap-1">
              <Globe className="w-3 h-3" />
              <span>Public</span>
            </div>
          </div>
        </DialogHeader>
        
        <div className="flex flex-1 overflow-hidden">
          {/* Main Content */}
          <div className="flex-1 flex flex-col">
            <ScrollArea ref={contentRef} className="flex-1">
              <div className="p-6">
                {/* Article Title */}
                <h1 className="text-2xl font-bold text-gray-900 mb-4 line-height-tight">
                  {post?.title || 'Untitled Article'}
                </h1>
                
                {/* Article Image */}
                {post?.image && (
                  <div className="mb-6">
                    <img 
                      src={post.image} 
                      alt={post.title}
                      className="w-full h-64 object-cover rounded-lg"
                    />
                  </div>
                )}
                
                {/* Article Content */}
                <div className="prose prose-lg max-w-none">
                  <div className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                    {post?.content || 'No content available.'}
                  </div>
                </div>
                
                {/* Article Tags */}
                {post?.tags && post.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-6 pt-6 border-t border-gray-200">
                    {post.tags.map((tag, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </ScrollArea>
            
            {/* Engagement Bar */}
            <div className="border-t border-gray-200 p-4">
              {/* Reaction Summary */}
              {(isLiked || reactionType) && (
                <div className="flex items-center gap-2 mb-3 text-sm text-gray-600">
                  <div className="flex -space-x-1">
                    {reactionType && (
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center ${REACTION_TYPES[reactionType].bgColor}`}>
                        {React.createElement(REACTION_TYPES[reactionType].icon, {
                          className: `w-3 h-3 ${REACTION_TYPES[reactionType].color}`
                        })}
                      </div>
                    )}
                  </div>
                  <span>You and {Math.floor(Math.random() * 50) + 10} others</span>
                </div>
              )}
              
              {/* Action Buttons */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  {/* Reaction Button */}
                  <div className="relative">
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`gap-2 ${reactionType ? REACTION_TYPES[reactionType].color : 'text-gray-600'}`}
                      onMouseEnter={() => setShowReactionMenu(true)}
                      onMouseLeave={() => setTimeout(() => setShowReactionMenu(false), 300)}
                      onClick={() => handleReaction('like')}
                    >
                      {reactionType ? (
                        React.createElement(REACTION_TYPES[reactionType].icon, {
                          className: "w-4 h-4"
                        })
                      ) : (
                        <ThumbsUp className="w-4 h-4" />
                      )}
                      <span className="text-xs">
                        {reactionType ? REACTION_TYPES[reactionType].label : 'Like'}
                      </span>
                    </Button>
                    
                    {/* Reaction Menu */}
                    {showReactionMenu && (
                      <div 
                        className="absolute bottom-full left-0 mb-2 bg-white rounded-lg shadow-lg border border-gray-200 p-2 flex gap-1 z-10"
                        onMouseEnter={() => setShowReactionMenu(true)}
                        onMouseLeave={() => setShowReactionMenu(false)}
                      >
                        {Object.entries(REACTION_TYPES).map(([type, config]) => (
                          <button
                            key={type}
                            onClick={() => handleReaction(type)}
                            className={`p-2 rounded-lg hover:bg-gray-50 transition-colors ${config.bgColor}`}
                          >
                            {React.createElement(config.icon, {
                              className: `w-5 h-5 ${config.color}`
                            })}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  {/* Comment Button */}
                  <Button
                    variant="ghost" 
                    size="sm"
                    className="gap-2 text-gray-600"
                    onClick={() => setShowComments(!showComments)}
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span className="text-xs">Comment</span>
                  </Button>
                  
                  {/* Share Button */}
                  <div className="relative">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-2 text-gray-600"
                      onClick={() => setShowShareMenu(!showShareMenu)}
                    >
                      <Share2 className="w-4 h-4" />
                      <span className="text-xs">Share</span>
                    </Button>
                    
                    {/* Share Menu */}
                    {showShareMenu && (
                      <div className="absolute bottom-full right-0 mb-2 bg-white rounded-lg shadow-lg border border-gray-200 p-2 min-w-48 z-10">
                        <button
                          onClick={() => handleShare('linkedin')}
                          className="w-full flex items-center gap-3 p-2 hover:bg-gray-50 rounded text-sm text-left"
                        >
                          <Linkedin className="w-4 h-4 text-blue-600" />
                          Share to LinkedIn
                        </button>
                        <button
                          onClick={() => handleShare('twitter')}
                          className="w-full flex items-center gap-3 p-2 hover:bg-gray-50 rounded text-sm text-left"
                        >
                          <Twitter className="w-4 h-4 text-blue-400" />
                          Share to Twitter
                        </button>
                        <button
                          onClick={() => handleShare('facebook')}
                          className="w-full flex items-center gap-3 p-2 hover:bg-gray-50 rounded text-sm text-left"
                        >
                          <Facebook className="w-4 h-4 text-blue-700" />
                          Share to Facebook
                        </button>
                        <Separator className="my-2" />
                        <button
                          onClick={() => handleShare('copy')}
                          className="w-full flex items-center gap-3 p-2 hover:bg-gray-50 rounded text-sm text-left"
                        >
                          <Copy className="w-4 h-4 text-gray-600" />
                          Copy link
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                
                <Button
                  variant="ghost"
                  size="sm"
                  className={`gap-2 ${isSaved ? 'text-blue-600' : 'text-gray-600'}`}
                  onClick={() => setIsSaved(!isSaved)}
                >
                  <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                  <span className="text-xs">Save</span>
                </Button>
              </div>
            </div>
            
            {/* Comments Section */}
            {showComments && (
              <div className="border-t border-gray-200 p-4 max-h-64 overflow-y-auto">
                {/* Comment Input */}
                <div className="flex gap-3 mb-4">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src="/placeholder-avatar.jpg" />
                    <AvatarFallback className="bg-gray-300">You</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <Textarea
                      placeholder="Add a comment..."
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      className="min-h-[80px] resize-none"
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
                        size="sm" 
                        onClick={handleComment}
                        disabled={!commentText.trim()}
                      >
                        <Send className="w-4 h-4 mr-1" />
                        Post
                      </Button>
                    </div>
                  </div>
                </div>
                
                {/* Comments List */}
                <div className="space-y-4">
                  {comments.map((comment) => (
                    <div key={comment.id} className="flex gap-3">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={comment.author.avatar} />
                        <AvatarFallback className="bg-gray-300">
                          {comment.author.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="bg-gray-50 rounded-lg p-3">
                          <div className="font-medium text-sm text-gray-900">
                            {comment.author.name}
                          </div>
                          <div className="text-sm text-gray-800 mt-1">
                            {comment.text}
                          </div>
                        </div>
                        <div className="flex items-center gap-4 mt-1 text-xs text-gray-600">
                          <button className="hover:text-blue-600">Like</button>
                          <button className="hover:text-blue-600">Reply</button>
                          <span>{formatTimeAgo(comment.timestamp)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          {/* Sidebar */}
          <div className="w-80 border-l border-gray-200 bg-gray-50">
            <ScrollArea className="h-full">
              <div className="p-4 space-y-6">
                {/* Table of Contents */}
                {tableOfContents.length > 0 && (
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-semibold text-sm text-gray-900">Table of Contents</h3>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowTOC(!showTOC)}
                        >
                          {showTOC ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </Button>
                      </div>
                      {showTOC && (
                        <div className="space-y-2">
                          {tableOfContents.map((item, index) => (
                            <button
                              key={index}
                              className="block w-full text-left text-sm text-gray-600 hover:text-blue-600 py-1"
                              style={{ paddingLeft: `${(item.level - 1) * 12}px` }}
                            >
                              {item.text}
                            </button>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
                
                {/* Author Info */}
                <Card>
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-sm text-gray-900 mb-3">About the author</h3>
                    <div className="flex items-center gap-3 mb-3">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={author?.avatar} />
                        <AvatarFallback className="bg-blue-500 text-white">
                          {author?.name?.charAt(0)?.toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium text-sm text-gray-900">
                          {author?.name}
                        </div>
                        <div className="text-xs text-gray-600">
                          {author?.headline}
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-gray-600 mb-3">
                      {author?.bio || 'Passionate about sharing insights and connecting with the community.'}
                    </p>
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1">
                        <UserPlus className="w-3 h-3 mr-1" />
                        Follow
                      </Button>
                      <Button variant="outline" size="sm">
                        <MessageSquare className="w-3 h-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
                
                {/* Related Articles */}
                <Card>
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-sm text-gray-900 mb-3">More from {author?.name}</h3>
                    <div className="space-y-3">
                      {[1, 2, 3].map((item) => (
                        <div key={item} className="cursor-pointer hover:bg-gray-100 p-2 -m-2 rounded">
                          <h4 className="text-sm font-medium text-gray-900 line-clamp-2 mb-1">
                            Sample Article Title {item}
                          </h4>
                          <div className="flex items-center gap-2 text-xs text-gray-600">
                            <span>2 days ago</span>
                            <span>•</span>
                            <span>3 min read</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
                
                {/* Trending Articles */}
                <Card>
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-sm text-gray-900 mb-3">Trending on SHEconomy</h3>
                    <div className="space-y-3">
                      {[1, 2, 3].map((item) => (
                        <div key={item} className="cursor-pointer hover:bg-gray-100 p-2 -m-2 rounded">
                          <h4 className="text-sm font-medium text-gray-900 line-clamp-2 mb-1">
                            Trending Article {item}
                          </h4>
                          <div className="flex items-center gap-2 text-xs text-gray-600">
                            <TrendingUp className="w-3 h-3" />
                            <span>Trending in Business</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}