"use client"

import { useState, useEffect } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { supabase } from "@/lib/supabase"
import useAuthStore from "@/stores/authStore"
import EnhancedSHEconomyPostModal from "@/components/Community/post-composer/enhanced-sheconomy-post-modal"
import EditActivityModal from "@/components/Community/profile/EditActivityModal"
import SHEconomyPostCard from "@/components/Community/feed/sheconomy-post-card"

export default function UserActivityFeed({ targetUserId = null }) {
  const { profile } = useAuthStore()
  const [posts, setPosts] = useState([])
  const [scrollX, setScrollX] = useState(0)
  const [loading, setLoading] = useState(true)
  const [isComposerOpen, setIsComposerOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [editing, setEditing] = useState({ id: null, content: '' })

  const handlePostCreated = () => {
    setIsComposerOpen(false)
    fetchUserPosts()
  }

  useEffect(() => {
    fetchUserPosts()
  }, [profile?.id, targetUserId])

  const fetchUserPosts = async () => {
    const viewedUserId = targetUserId || profile?.id
    if (!viewedUserId) return

    try {
      const userIds = targetUserId ? [targetUserId] : [profile?.id]

      const { data, error } = await supabase
        .from("posts")
        .select(
          `
          *,
          profiles:user_id (
            full_name,
            avatar_url,
            headline,
            occupation
          )
        `
        )
        .in("user_id", userIds)
        .order("created_at", { ascending: false })
        .limit(20)

      if (error) throw error
      setPosts(data || [])
    } catch (error) {
      console.error("Error fetching posts:", error?.message || error)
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

  // Handle post update
  const handlePostUpdate = (updatedPost) => {
    setPosts(prev => prev.map(p => 
      p.id === updatedPost.id ? { ...p, ...updatedPost } : p
    ))
  }

  // Handle post delete
  const handlePostDelete = (postId) => {
    setPosts(prev => prev.filter(p => p.id !== postId))
  }

  if (loading) {
    return (
      <div className="bg-white p-4 rounded-xl shadow mt-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Activity</h2>
          <div className="flex items-center gap-2">
            <button className="px-3 py-1 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition">
              Create a post
            </button>
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="p-2 rounded-full hover:bg-gray-100 transition"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536M9 11l6.5-6.5a2.121 2.121 0 113 3L12 14l-4 1 1-4z" />
              </svg>
            </button>
          </div>
        </div>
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
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Activity</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsComposerOpen(true)}
              className="px-3 py-1 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition"
            >
              Create a post
            </button>
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="p-2 rounded-full hover:bg-gray-100 transition"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536M9 11l6.5-6.5a2.121 2.121 0 113 3L12 14l-4 1 1-4z" />
              </svg>
            </button>
          </div>
        </div>
        <p className="text-gray-500 text-center py-8">No posts yet.</p>
      </div>
    )
  }

  return (
    <div className="bg-white p-4 rounded-xl shadow mt-6 relative">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Activity</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsComposerOpen(true)}
            className="px-3 py-1 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition"
          >
            Create a post
          </button>
          <button
            onClick={() => setIsEditModalOpen(true)}
            className="p-2 rounded-full hover:bg-gray-100 transition"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536M9 11l6.5-6.5a2.121 2.121 0 113 3L12 14l-4 1 1-4z" />
            </svg>
          </button>
        </div>
      </div>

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
          style={{ scrollBehavior: "smooth" }}
        >
          {posts.map((post) => (
            <div
              key={post.id}
              className="flex-shrink-0 w-[400px]"
            >
              <SHEconomyPostCard
                post={post}
                currentUserId={profile?.id}
           
              />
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

      {/* Modals */}
      <EnhancedSHEconomyPostModal
        isOpen={isComposerOpen}
        onClose={() => setIsComposerOpen(false)}
        onPost={handlePostCreated}
      />
      
      <EditActivityModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
      />

      {/* Edit Post Modal */}
      {editing && editing.id && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white w-full max-w-md rounded-lg shadow-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Edit Post</h3>
              <button
                onClick={() => setEditing({ id: null, content: '' })}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            
            <textarea
              value={editing.content}
              onChange={e => setEditing(s => ({ ...s, content: e.target.value }))}
              className="w-full h-40 border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
              placeholder="Edit your post..."
            />
            
            <div className="flex justify-end gap-3">
              <button 
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
                onClick={() => setEditing({ id: null, content: '' })}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
                onClick={async () => {
                  try {
                    const { default: feedService } = await import('@/lib/services/community/feed-service')
                    const res = await feedService.updatePost(editing.id, { content: editing.content })
                    if (res?.success) {
                      setPosts(prev => prev.map(p => 
                        p.id === editing.id ? { 
                          ...p, 
                          content: res.data.content, 
                          updated_at: res.data.updated_at 
                        } : p
                      ))
                      setEditing({ id: null, content: '' })
                    }
                  } catch (error) {
                    console.error("Error updating post:", error)
                  }
                }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}