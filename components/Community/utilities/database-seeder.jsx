"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'

export default function DatabaseSeeder() {
  const router = useRouter()
  const [isSeeding, setIsSeeding] = useState(false)
  const [message, setMessage] = useState('')

  const seedDatabase = async () => {
    setIsSeeding(true)
    setMessage('Seeding database...')

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setMessage('Please log in first')
        setIsSeeding(false)
        return
      }

      // Check if posts already exist
      const { data: existingPosts } = await supabase
        .from('posts')
        .select('id')
        .limit(1)

      if (existingPosts && existingPosts.length > 0) {
        setMessage('Database already has posts!')
        setIsSeeding(false)
        return
      }

      // Create sample posts
      const samplePosts = [
        {
          user_id: user.id,
          content: "Welcome to our real-time community! 🚀 This is the first post created with our new database integration. Everything you see here is pulled directly from Supabase with real-time updates!",
          visibility: 'public',
          post_type: 'post',
          tags: ['welcome', 'community', 'realtime']
        },
        {
          user_id: user.id,
          content: "Amazing to see the community coming together! 🌟 Our platform now supports real posts, reactions, comments, and even polls. What feature should we build next?",
          visibility: 'public',
          post_type: 'post',
          tags: ['community', 'features', 'feedback']
        },
        {
          user_id: user.id,
          content: "Just tested the real-time functionality and it's working perfectly! ⚡ Posts appear instantly, reactions update in real-time, and everything feels so smooth. Great work team!",
          visibility: 'public',
          post_type: 'post',
          tags: ['testing', 'realtime', 'performance']
        }
      ]

      const { data: insertedPosts, error } = await supabase
        .from('posts')
        .insert(samplePosts)
        .select()

      if (error) {
        console.error('Error seeding posts:', error)
        setMessage(`Error: ${error.message}`)
      } else {
        setMessage(`Successfully created ${insertedPosts.length} sample posts!`)
        
        // Refresh the page to show the new posts
        setTimeout(() => {
          router.refresh()
        }, 2000)
      }
    } catch (error) {
      console.error('Seeding error:', error)
      setMessage(`Error: ${error.message}`)
    } finally {
      setIsSeeding(false)
    }
  }

  return (
    <div className="p-4 border border-dashed border-gray-300 rounded-lg bg-gray-50 text-center">
      <h3 className="text-lg font-semibold mb-2">Database Seeder</h3>
      <p className="text-sm text-gray-600 mb-4">
        Click below to add sample posts to test the real database integration
      </p>
      <Button 
        onClick={seedDatabase} 
        disabled={isSeeding}
        className="mb-2"
      >
        {isSeeding ? 'Seeding...' : 'Add Sample Posts'}
      </Button>
      {message && (
        <p className={`text-sm mt-2 ${message.includes('Error') ? 'text-red-600' : 'text-green-600'}`}>
          {message}
        </p>
      )}
    </div>
  )
}
