// supabase/functions/catchup-notifications/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Types
interface Profile {
  id: string
  full_name: string | null
  avatar_url: string | null
  date_of_birth: string | null
  occupation: string | null
  headline: string | null
  created_at: string
  updated_at: string
  connections_count: number | null
  last_seen: string | null
  is_active: boolean
}

interface Notification {
  id: string
  type: 'birthday' | 'anniversary' | 'new_role' | 'connection_growth' | 'recently_active'
  title: string
  message: string
  personName: string
  personRole: string
  date: string
  icon: 'Cake' | 'Building' | 'Calendar' | 'Zap' | 'TrendingUp' | 'Users'
  actionText: string
  profileId: string
  avatarUrl: string | null
  daysAway?: number
  years?: number
  connectionCount?: number
}

interface UserData {
  user: {
    id: string
    email?: string
  } | null
  error: any
}

interface ApiResponse {
  success: boolean
  count: number
  notifications: Notification[]
  error?: string
}

// Helper function to calculate date differences
function getDateDifference(dateString: string): number {
  try {
    const date = new Date(dateString)
    const today = new Date()
    today.setHours(0, 0, 0, 0) // Normalize to start of day
    
    const diffTime = date.getTime() - today.getTime()
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  } catch (error) {
    console.error('Error calculating date difference:', error)
    return 0
  }
}

// Generate dynamic notifications
async function generateCatchUpNotifications(
  supabaseClient: SupabaseClient,
  userId: string,
  filter: string
): Promise<Notification[]> {
  const today = new Date()
  const notifications: Notification[] = []

  try {
    // 1. Birthday Notifications
    if (filter === 'all' || filter === 'birthdays') {
      const { data: birthdayProfiles, error } = await supabaseClient
        .from('profiles')
        .select('id, full_name, avatar_url, date_of_birth, occupation, headline')
        .not('date_of_birth', 'is', null)
        .eq('is_active', true)
        .neq('id', userId)

      if (error) {
        console.error('Error fetching birthday profiles:', error)
      } else if (birthdayProfiles) {
        birthdayProfiles.forEach((profile: Profile) => {
          if (profile.date_of_birth && profile.full_name) {
            try {
              const dob = new Date(profile.date_of_birth)
              const currentYear = today.getFullYear()
              dob.setFullYear(currentYear)
              
              const diffDays = getDateDifference(dob.toISOString())
              
              if (diffDays >= 0 && diffDays <= 7) {
                notifications.push({
                  id: `birthday_${profile.id}_${diffDays}_${Date.now()}`,
                  type: 'birthday',
                  title: diffDays === 0 ? 'Birthday Today' : 'Upcoming Birthday',
                  message: `${profile.full_name} is celebrating their birthday ${diffDays === 0 ? 'today' : `in ${diffDays} days`}`,
                  personName: profile.full_name,
                  personRole: profile.headline || profile.occupation || '',
                  date: diffDays === 0 ? 'Today' : `${diffDays} days`,
                  icon: 'Cake',
                  actionText: 'Send wishes',
                  profileId: profile.id,
                  avatarUrl: profile.avatar_url,
                  daysAway: diffDays
                })
              }
            } catch (err) {
              console.error('Error processing birthday profile:', err)
            }
          }
        })
      }
    }

    // 2. Work Anniversary
    if (filter === 'all' || filter === 'work_anniversaries') {
      const { data: anniversaryProfiles, error } = await supabaseClient
        .from('profiles')
        .select('id, full_name, avatar_url, created_at, occupation, headline')
        .eq('is_active', true)
        .neq('id', userId)

      if (error) {
        console.error('Error fetching anniversary profiles:', error)
      } else if (anniversaryProfiles) {
        anniversaryProfiles.forEach((profile: Profile) => {
          if (profile.created_at && profile.full_name) {
            try {
              const joinDate = new Date(profile.created_at)
              const years = today.getFullYear() - joinDate.getFullYear()
              
              // Check anniversary for this year
              joinDate.setFullYear(today.getFullYear())
              const diffDays = getDateDifference(joinDate.toISOString())
              
              if (diffDays >= 0 && diffDays <= 30 && years > 0) {
                notifications.push({
                  id: `anniversary_${profile.id}_${years}_${Date.now()}`,
                  type: 'anniversary',
                  title: 'Work Anniversary',
                  message: `${profile.full_name} is celebrating ${years} year${years > 1 ? 's' : ''} on this platform`,
                  personName: profile.full_name,
                  personRole: profile.headline || profile.occupation || '',
                  date: diffDays === 0 ? 'Today' : `${diffDays} days`,
                  icon: 'Building',
                  actionText: 'Congratulate',
                  profileId: profile.id,
                  avatarUrl: profile.avatar_url,
                  years: years
                })
              }
            } catch (err) {
              console.error('Error processing anniversary profile:', err)
            }
          }
        })
      }
    }

    // 3. New Role/Job Changes
    if (filter === 'all' || filter === 'job_changes') {
      const sevenDaysAgo = new Date()
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

      const { data: updatedProfiles, error } = await supabaseClient
        .from('profiles')
        .select('id, full_name, avatar_url, updated_at, headline, occupation')
        .gt('updated_at', sevenDaysAgo.toISOString())
        .eq('is_active', true)
        .neq('id', userId)

      if (error) {
        console.error('Error fetching updated profiles:', error)
      } else if (updatedProfiles) {
        updatedProfiles.forEach((profile: Profile) => {
          if (profile.full_name) {
            try {
              const updateDate = new Date(profile.updated_at)
              const diffDays = Math.floor((today.getTime() - updateDate.getTime()) / (1000 * 60 * 60 * 24))
              const dateText = diffDays === 0 ? 'Today' : diffDays === 1 ? 'Yesterday' : `${diffDays} days ago`
              
              notifications.push({
                id: `update_${profile.id}_${profile.updated_at}_${Date.now()}`,
                type: 'new_role',
                title: 'Profile Updated',
                message: `${profile.full_name} recently updated their profile`,
                personName: profile.full_name,
                personRole: profile.headline || profile.occupation || '',
                date: dateText,
                icon: 'Calendar',
                actionText: 'View profile',
                profileId: profile.id,
                avatarUrl: profile.avatar_url
              })
            } catch (err) {
              console.error('Error processing updated profile:', err)
            }
          }
        })
      }
    }

    // 4. New Connections (Growing Networks)
    const { data: newConnections, error: connectionsError } = await supabaseClient
      .from('profiles')
      .select('id, full_name, avatar_url, connections_count, updated_at, headline')
      .eq('is_active', true)
      .neq('id', userId)
      .order('connections_count', { ascending: false })
      .limit(5)

    if (connectionsError) {
      console.error('Error fetching growing networks:', connectionsError)
    } else if (newConnections) {
      newConnections.forEach((profile: Profile, index: number) => {
        if (profile.full_name && (profile.connections_count || 0) > 0) {
          try {
            if (index < 3) {
              notifications.push({
                id: `connection_growth_${profile.id}_${Date.now()}`,
                type: 'connection_growth',
                title: 'Growing Network',
                message: `${profile.full_name} has ${profile.connections_count || 0} connections`,
                personName: profile.full_name,
                personRole: profile.headline || '',
                date: 'This week',
                icon: 'TrendingUp',
                actionText: 'Connect',
                profileId: profile.id,
                avatarUrl: profile.avatar_url,
                connectionCount: profile.connections_count || 0
              })
            }
          } catch (err) {
            console.error('Error processing connection growth:', err)
          }
        }
      })
    }

    // 5. Recently Active Profiles
    const threeDaysAgo = new Date()
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3)

    const { data: activeProfiles, error: activeError } = await supabaseClient
      .from('profiles')
      .select('id, full_name, avatar_url, last_seen, headline, occupation')
      .gt('last_seen', threeDaysAgo.toISOString())
      .eq('is_active', true)
      .neq('id', userId)
      .limit(5)

    if (activeError) {
      console.error('Error fetching active profiles:', activeError)
    } else if (activeProfiles) {
      activeProfiles.forEach((profile: Profile) => {
        if (profile.last_seen && profile.full_name) {
          try {
            const lastSeen = new Date(profile.last_seen)
            const diffHours = Math.floor((today.getTime() - lastSeen.getTime()) / (1000 * 60 * 60))
            const timeText = diffHours < 24 ? `${diffHours} hours ago` : `${Math.floor(diffHours/24)} days ago`
            
            notifications.push({
              id: `active_${profile.id}_${profile.last_seen}_${Date.now()}`,
              type: 'recently_active',
              title: 'Recently Active',
              message: `${profile.full_name} was active ${timeText}`,
              personName: profile.full_name,
              personRole: profile.headline || profile.occupation || '',
              date: timeText,
              icon: 'Zap',
              actionText: 'Send message',
              profileId: profile.id,
              avatarUrl: profile.avatar_url
            })
          } catch (err) {
            console.error('Error processing active profile:', err)
          }
        }
      })
    }

    // Sort notifications
    return notifications.sort((a: Notification, b: Notification) => {
      // Birthdays today first
      if (a.type === 'birthday' && a.daysAway === 0) return -1
      if (b.type === 'birthday' && b.daysAway === 0) return 1
      
      // Then birthdays coming up
      if (a.type === 'birthday' && (a.daysAway || Infinity) > 0) return -1
      if (b.type === 'birthday' && (b.daysAway || Infinity) > 0) return 1
      
      // Then recently active
      if (a.type === 'recently_active') return -1
      if (b.type === 'recently_active') return 1
      
      return 0
    })

  } catch (error) {
    console.error('Error generating notifications:', error)
    return []
  }
}

// Main server handler
serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')
    
    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Missing Supabase credentials')
    }

    // Create Supabase client
    const supabaseClient = createClient(supabaseUrl, supabaseKey, {
      global: {
        headers: { Authorization: req.headers.get('Authorization') || '' },
      },
    })

    // Get current user
    const { data: userData, error: userError }: UserData = await supabaseClient.auth.getUser()

    if (userError || !userData.user) {
      const response: ApiResponse = {
        success: false,
        count: 0,
        notifications: [],
        error: 'Unauthorized'
      }
      
      return new Response(
        JSON.stringify(response),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Get filter from query parameters
    const url = new URL(req.url)
    const filter = url.searchParams.get('filter') || 'all'
    
    // Generate dynamic notifications
    const notifications = await generateCatchUpNotifications(
      supabaseClient, 
      userData.user.id, 
      filter
    )

    const response: ApiResponse = {
      success: true,
      count: notifications.length,
      notifications
    }

    return new Response(
      JSON.stringify(response),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error: any) {
    console.error('Error in catchup-notifications:', error)
    
    const response: ApiResponse = {
      success: false,
      count: 0,
      notifications: [],
      error: error.message || 'Internal server error'
    }
    
    return new Response(
      JSON.stringify(response),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})