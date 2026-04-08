"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { Home, Users, Briefcase, MessageCircle, Bell, Bookmark, BookmarkIcon, Calendar } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import useAuthStore from "@/stores/authStore"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { profileViewsService } from "@/lib/services/community/profile-views-service"
import {useProfileViewsStore} from "@/stores/community/profile-views-store"
import { supabase } from "@/lib/supabase"
/**
 * SidebarNavigation Component
 * Left sidebar navigation for desktop
 */
export default function SidebarNavigation() {
  const router = useRouter()
  const pathname = usePathname()
  const { profile } = useAuthStore()
  
 const [open, setOpen] = useState(false)
const [nextEvent, setNextEvent] = useState(null)
const [postImpressions, setPostImpressions] = useState(0)
const [impressionsLoading, setImpressionsLoading] = useState(true)

const setViews = useProfileViewsStore((state) => state.setViews)
const views = useProfileViewsStore((state) => state.views)

  // Fetch post impressions
  const fetchPostImpressions = async () => {
    if (!profile?.id) return

    try {
      setImpressionsLoading(true)
      
      // Fetch post impressions (total views on user's posts)
      const { count: postImpressionsCount } = await supabase
        .from('post_views')
        .select('*', { count: 'exact', head: true })
        .in('post_id', 
          supabase.from('posts').select('id').eq('user_id', profile.id)
        )

      setPostImpressions(postImpressionsCount || 0)
    } catch (error) {
      console.error('Error fetching post impressions:', error)
    } finally {
      setImpressionsLoading(false)
    }
  }

  useEffect(() => {
    if (!profile?.id) return
    profileViewsService.getViewers(profile.id).then(setViews)
    fetchPostImpressions()
  }, [profile?.id])

  // Fetch next upcoming event
  useEffect(() => {
    const fetchNextEvent = async () => {
      try {
        const response = await fetch('/api/community/events?limit=1')
        const result = await response.json()

        if (result.success && result.data.length > 0) {
          setNextEvent(result.data[0])
        }
      } catch (error) {
        console.error('Error fetching next event:', error)
      }
    }

    fetchNextEvent()

    // Listen for new events created
    const handleEventCreated = () => {
      fetchNextEvent() // Refresh next event
    }

    window.addEventListener('event-created', handleEventCreated)

    return () => {
      window.removeEventListener('event-created', handleEventCreated)
    }
  }, [])


   const getProfileUrl = () => {
    if (!profile) return "/profile"

    const cleanName = profile.full_name
      ?.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      || 'user'

    return `/profile/${cleanName}-${profile.id}`
  }

const profileview = ()=>{
  router.push("/community/profile-views")
}








  
  return (
    <div className="space-y-4 sticky top-16">
     <Card className="overflow-hidden">
  {/* Cover Image Section */}
  <div className="h-24 w-full relative">
    {profile?.cover_url ? (
      <img
        src={profile.cover_url}
        alt="Cover"
        className="h-full w-full object-cover"
      />
    ) : (
      <div className="w-full h-full bg-gradient-to-r from-pink-500 to-pink-700" />
    )}
  </div>

  {/* Profile Section */}
  <div className="p-4 pt-0 -mt-8 text-center">
    <Avatar
      className="h-16 w-16 border-4 border-white mx-auto cursor-pointer"
      onClick={() => router.push(getProfileUrl())}
    >
      <AvatarImage src={profile?.avatar_url || "/placeholder.svg"} />
      <AvatarFallback>{profile?.full_name}</AvatarFallback>
    </Avatar>

    <div
      className="block mt-2 cursor-pointer"
      onClick={() => router.push(getProfileUrl())}
    >
      <h3 className="font-semibold text-lg">
        {profile?.full_name || "Your Profile"}
      </h3>
    </div>
    <p className="text-sm text-gray-500">
      {profile?.bio || "Your Headline"}
    </p>

    {/* Stats */}
    <div className="border-t mt-4 pt-4 text-left">
      <div className="flex justify-between text-sm">
        <span className="text-gray-500 cursor-pointer">Profile views</span>
    <span className="font-medium text-pink-600 cursor-pointer" onClick={profileview}>{views.length}</span>

      </div>
      <div className="flex justify-between text-sm mt-2">
        <span className="text-gray-500">Post impressions</span>
        <span className="font-medium text-pink-600">
          {impressionsLoading ? '...' : postImpressions.toLocaleString()}
        </span>
      </div>
    </div>

    {/* Bookmarks */}
    <div className="border-t mt-4 pt-4 text-left">
      <Link
        href="/community/my-items/saved-posts"
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900"
      >
        <BookmarkIcon className="h-4 w-4" />
        <span>My items</span>
      </Link>
    </div>
  </div>
</Card>


      <Card>
        <div className="p-4">
          <h4 className="font-medium mb-3">Recent</h4>
          <div className="space-y-3">
            <Link href="/groups/tech" className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900">
              <Users className="h-4 w-4" />
              <span>Tech Professionals</span>
            </Link>
            <Link
              href="/groups/developers"
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900"
            >
              <Users className="h-4 w-4" />
              <span>Web Developers United</span>
            </Link>
            <Link href="/groups/startups" className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900">
              <Users className="h-4 w-4" />
              <span>Startup Founders</span>
            </Link>
          </div>

          <div className="mt-3">
            <Link href="/groups" className="text-sm text-pink-600 font-medium">
              Groups
            </Link>
          </div>

          <div className="mt-3">
            <Link href="/community/events" className="text-sm text-pink-600 font-medium">
              Events
            </Link>
          </div>

          <div className="mt-3">
            <Link href="/hashtags" className="text-sm text-pink-600 font-medium">
              Followed Hashtags
            </Link>
          </div>
        </div>
      </Card>

      {/* Next Event Widget */}
      {nextEvent && (
        <Card>
          <div className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="h-4 w-4 text-blue-600" />
              <h4 className="font-medium">Next Event</h4>
            </div>
            <div
              className="cursor-pointer hover:bg-gray-50 rounded-lg p-2 transition-colors"
              onClick={() => router.push('/community/events')}
            >
              <h5 className="text-sm font-medium text-gray-900 line-clamp-2 mb-1">
                {nextEvent.title}
              </h5>
              <div className="flex items-center gap-2 text-xs text-gray-600 mb-2">
                <span>{nextEvent.date}</span>
                <span>•</span>
                <span>{nextEvent.time}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                  {nextEvent.type}
                </span>
                <span className="text-xs text-gray-500">
                  {nextEvent.attendees} attending
                </span>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}
