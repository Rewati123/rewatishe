"use client"

import { useState, useEffect } from "react"
import { ChevronLeft, ChevronRight, MessageCircle, ThumbsUp, Share2, MoreHorizontal } from "lucide-react"
import { supabase } from "@/lib/supabase"
import useAuthStore from "@/stores/authStore"

export default function ActivitySlider({ targetUserId = null }) {
  const { profile } = useAuthStore()
  const [posts, setPosts] = useState([])
  const [scrollX, setScrollX] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchConnectedUsersPosts()
  }, [profile?.id, targetUserId])

const fetchConnectedUsersPosts = async () => {
  const viewedUserId = targetUserId
  if (!viewedUserId) return
  
  try {
    // Directly fetch posts from the viewed user only
    const { data, error } = await supabase
      .from('posts')
      .select(`
        *,
        profiles:user_id (
          full_name,
          avatar_url,
          headline
        )
      `)
      .eq('user_id', viewedUserId) 
      .order('created_at', { ascending: false })
      .limit(10)

    if (error) throw error
    setPosts(data || [])
  } catch (error) {
    console.error('Error fetching posts:', error?.message || error)
  } finally {
    setLoading(false)
  }
}





  const handleScroll = (direction) => {
    const container = document.getElementById("slider")
    if (direction === "left") {
      container.scrollLeft -= 300
    } else {
      container.scrollLeft += 300
    }
    setScrollX(container.scrollLeft)
  }

  if (loading) {
    return (
      <div className="bg-white p-4 rounded-xl shadow mt-6">
        <h2 className="text-xl font-semibold mb-4">Activity</h2>
        <div className="animate-pulse flex gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex-shrink-0 w-[320px] bg-gray-200 rounded-xl h-64"></div>
          ))}
        </div>
      </div>
    )
  }

  if (posts.length === 0) {
    return (
      <div className="bg-white p-4 rounded-xl shadow mt-6">
        <h2 className="text-xl font-semibold mb-4">Activity</h2>
        <p className="text-gray-500 text-center py-8">No posts from connections yet.</p>
      </div>
    )
  }

  return (
    <div className="bg-white p-4 rounded-xl shadow mt-6 relative">
      <h2 className="text-xl font-semibold mb-4">Activity</h2>
      <div className="relative">
        {scrollX > 0 && (
          <button
            onClick={() => handleScroll("left")}
            className="absolute left-0 top-1/2 transform -translate-y-1/2 bg-white p-2 rounded-full shadow-lg z-10 hover:bg-gray-50 transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div
          id="slider"
          className="flex gap-4 overflow-x-auto scroll-smooth no-scrollbar px-2"
          style={{ scrollBehavior: 'smooth' }}
        >
          {posts.map((post) => (
            <div
              key={post.id}
              className="flex-shrink-0 w-[320px] bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow"
            >
              {/* Post Header */}
              <div className="p-3 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
                      {post.profiles?.avatar_url ? (
                        <img
                          src={post.profiles.avatar_url}
                          alt={post.profiles.full_name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        post.profiles?.full_name?.charAt(0) || 'U'
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-gray-900">
                        {post.profiles?.full_name || 'User'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {post.profiles?.headline || 'Professional'}
                      </p>
                      <p className="text-xs text-gray-400">
                        {new Date(post.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <button className="p-1 hover:bg-gray-100 rounded">
                    <MoreHorizontal className="w-4 h-4 text-gray-500" />
                  </button>
                </div>
              </div>

              {/* Post Content */}
              <div className="p-3">
                <p className="text-sm text-gray-800 mb-3 line-clamp-3">
                  {post.content}
                </p>
                
                {post.image_url && (
                  <img
                    src={post.image_url}
                    alt="Post"
                    className="w-full h-40 object-cover rounded-lg mb-3"
                    onError={(e) => {
                      e.target.style.display = 'none'
                    }}
                  />
                )}
              </div>

              {/* Post Actions */}
              <div className="px-3 py-2 border-t border-gray-100">
                <div className="flex justify-between items-center text-gray-500 text-sm">
                  <button className="flex items-center gap-2 hover:text-blue-600 transition-colors">
                    <ThumbsUp size={16} />
                    <span>{post.likes_count || 0}</span>
                  </button>
                  <button className="flex items-center gap-2 hover:text-blue-600 transition-colors">
                    <MessageCircle size={16} />
                    <span>{post.comments_count || 0}</span>
                  </button>
                  <button className="flex items-center gap-2 hover:text-blue-600 transition-colors">
                    <Share2 size={16} />
                    <span>{post.shares_count || 0}</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {posts.length > 1 && (
          <button
            onClick={() => handleScroll("right")}
            className="absolute right-0 top-1/2 transform -translate-y-1/2 bg-white p-2 rounded-full shadow-lg z-10 hover:bg-gray-50 transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  )
}
