"use client"

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Plus, Filter, TrendingUp } from 'lucide-react'
import EnhancedPostComposer from '../post-composer/enhanced-post-composer'
import EnhancedPostCard from './enhanced-post-card'
import { enhancedPostService } from '@/lib/services/community/enhanced-post-service'
import { toast } from 'sonner'
import useAuthStore from '@/stores/authStore'

const POST_FILTERS = [
  { value: 'all', label: 'All Posts' },
  { value: 'text', label: 'Text Posts' },
  { value: 'poll', label: 'Polls' },
  { value: 'event', label: 'Events' },
  { value: 'celebration', label: 'Celebrations' },
  { value: 'product', label: 'Products' },
  { value: 'service', label: 'Services' }
]

export default function EnhancedFeed() {
  const { user, profile } = useAuthStore()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showComposer, setShowComposer] = useState(false)
  const [activeFilter, setActiveFilter] = useState('all')
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    loadPosts()
  }, [activeFilter])

  const loadPosts = async () => {
    try {
      setLoading(true)
      const filters = activeFilter !== 'all' ? { post_type: activeFilter } : {}
      const result = await enhancedPostService.getPosts({ ...filters, limit: 20 })
      
      if (result.success) {
        setPosts(result.data)
      } else {
        toast.error('Failed to load posts')
      }
    } catch (error) {
      console.error('Error loading posts:', error)
      toast.error('Failed to load posts')
    } finally {
      setLoading(false)
    }
  }

  const handleCreatePost = async (postData) => {
    try {
      const result = await enhancedPostService.createPost(postData)
      
      if (result.success) {
        // Add the new post to the beginning of the list
        setPosts(prev => [result.data, ...prev])
        setShowComposer(false)
        toast.success('Post created successfully!')
      } else {
        toast.error('Failed to create post')
      }
    } catch (error) {
      console.error('Error creating post:', error)
      toast.error('Failed to create post')
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await loadPosts()
    setRefreshing(false)
  }

  const handlePostUpdate = () => {
    // Refresh posts when interactions happen
    loadPosts()
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Please log in to view the feed</p>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Create Post Button */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-[#D21361] to-[#B8114E] rounded-full flex items-center justify-center">
              <span className="text-white font-semibold text-sm">
                {profile?.full_name?.charAt(0) || user?.email?.charAt(0) || 'U'}
              </span>
            </div>
            <Button
              variant="outline"
              className="flex-1 justify-start text-gray-500"
              onClick={() => setShowComposer(true)}
            >
              What do you want to talk about?
            </Button>
            <Button
              size="sm"
              onClick={() => setShowComposer(true)}
              className="bg-[#D21361] hover:bg-[#B8114E]"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Post Composer Modal */}
      {showComposer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <EnhancedPostComposer
              onPost={handleCreatePost}
              onClose={() => setShowComposer(false)}
            />
          </div>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4" />
              <span className="font-medium">Filter Posts</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <TrendingUp className="w-4 h-4 mr-1" />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
          </div>
          
          <div className="flex flex-wrap gap-2">
            {POST_FILTERS.map(filter => (
              <Button
                key={filter.value}
                variant={activeFilter === filter.value ? 'default' : 'outline'}
                size="sm"
                onClick={() => setActiveFilter(filter.value)}
                className={activeFilter === filter.value ? 'bg-[#D21361] hover:bg-[#B8114E]' : ''}
              >
                {filter.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Posts Feed */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                    <div className="space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-32"></div>
                      <div className="h-3 bg-gray-200 rounded w-24"></div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <div className="space-y-4">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                <Plus className="w-8 h-8 text-gray-400" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-2">No posts yet</h3>
                <p className="text-gray-500 mb-4">
                  {activeFilter === 'all' 
                    ? "Be the first to share something with the community!"
                    : `No ${activeFilter} posts found. Try a different filter.`
                  }
                </p>
                <Button
                  onClick={() => setShowComposer(true)}
                  className="bg-[#D21361] hover:bg-[#B8114E]"
                >
                  Create Your First Post
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {posts.map(post => (
            <EnhancedPostCard
              key={post.id}
              post={post}
              onUpdate={handlePostUpdate}
            />
          ))}
        </div>
      )}

      {/* Load More Button */}
      {posts.length > 0 && posts.length >= 20 && (
        <div className="text-center">
          <Button
            variant="outline"
            onClick={() => {
              // Implement pagination here
              toast.info('Load more functionality coming soon!')
            }}
          >
            Load More Posts
          </Button>
        </div>
      )}
    </div>
  )
}