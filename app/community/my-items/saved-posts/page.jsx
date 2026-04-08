"use client"
import { useEffect, useState } from "react"
import useAuthStore from "@/stores/authStore"
import { supabase } from "@/lib/supabase"
import Link from "next/link"

export default function SavedPostsPage() {
  const { user } = useAuthStore()
  const [savedPosts, setSavedPosts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function fetchSavedPosts() {
      if (!user) {
        setIsLoading(false)
        return
      }

      setIsLoading(true)
      setError(null)

      try {
        // First get all saved posts for the user
        const { data: savedData, error: savedError } = await supabase
          .from('saved_posts')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })

        if (savedError) throw savedError

        if (!savedData || savedData.length === 0) {
          setSavedPosts([])
          return
        }

        // Get all unique post IDs
        const postIds = [...new Set(savedData.map(item => item.post_id))]

        // Fetch all posts - select all columns to see what's available
        const { data: postsData, error: postsError } = await supabase
          .from('posts')
          .select('*')
          .in('id', postIds)

        if (postsError) throw postsError

        // Get all unique author IDs
        const authorIds = [...new Set(postsData?.map(post => post.author_id).filter(Boolean))]

        // Fetch author profiles if there are any
        let authorsData = []
        if (authorIds.length > 0) {
          const { data, error: authorsError } = await supabase
            .from('profiles')
            .select('id, full_name, avatar_url')
            .in('id', authorIds)

          if (!authorsError) {
            authorsData = data || []
          }
        }

        // Create maps for easy lookup
        const postsMap = {}
        postsData?.forEach(post => {
          postsMap[post.id] = post
        })

        const authorsMap = {}
        authorsData?.forEach(author => {
          authorsMap[author.id] = author
        })

        // Combine all data
        const combinedData = savedData.map(saved => {
          const post = postsMap[saved.post_id]
          return {
            ...saved,
            post: post ? {
              id: post.id,
              // Use whatever fields exist in your posts table
              title: post.title || post.name || post.heading || 'Untitled',
              content: post.content || post.body || post.description || post.text || 'No content',
              author: post.author_id ? authorsMap[post.author_id] : null
            } : null
          }
        })

        setSavedPosts(combinedData)
      } catch (err) {
        console.error('Error fetching saved posts:', err)
        setError(err.message)
      } finally {
        setIsLoading(false)
      }
    }

    fetchSavedPosts()
  }, [user])

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <h1 className="text-2xl font-bold mb-6">My Saved Posts</h1>
        <div className="flex justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600"></div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <h1 className="text-2xl font-bold mb-6">My Saved Posts</h1>
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg">
          Error loading saved posts: {error}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">My Saved Posts</h1>

      {savedPosts.length === 0 ? (
        <p className="text-gray-500">No saved posts yet.</p>
      ) : (
        <div className="space-y-4">
          {savedPosts.map((item) => (
            <Link 
              href={`/post/${item.post_id}`} 
              key={item.id}
              className="block"
            >
              <div className="p-4 border rounded-lg shadow-sm bg-white hover:shadow-md transition-shadow cursor-pointer">
                <div className="flex justify-between items-start">
                  <h2 className="text-lg font-semibold">{item.post?.title || 'Untitled Post'}</h2>
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                    {item.collection_name}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                  {item.post?.content || 'No content'}
                </p>
                <div className="flex justify-between items-center mt-2">
                  <p className="text-xs text-gray-500">
                    by {item.post?.author?.full_name || 'Unknown'}
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(item.created_at).toLocaleDateString()}
                  </p>
                </div>
                {item.notes && (
                  <p className="text-xs text-gray-500 mt-2 italic border-t pt-2">
                    📝 {item.notes}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}