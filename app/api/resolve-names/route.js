import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

export async function POST(request) {
  try {
    const { names } = await request.json()
    
    if (!names || !Array.isArray(names) || names.length === 0) {
      return NextResponse.json({ mappings: {} })
    }

    const supabase = await createServerSupabaseClient()
    
    // Search users by their full names to get usernames
    const { data: users, error } = await supabase
      .from('profiles')
      .select('full_name, username')
      .in('full_name', names)

    if (error) {
      console.error('Error resolving names to usernames:', error)
      return NextResponse.json({ mappings: {} })
    }

    // Create mapping from display names to usernames
    const mappings = {}
    users.forEach(user => {
      if (user.full_name && user.username) {
        mappings[user.full_name] = user.username
      }
    })

    // Also check if any names are actually usernames already
    const { data: usernameUsers, error: usernameError } = await supabase
      .from('profiles')
      .select('username')
      .in('username', names)

    if (!usernameError && usernameUsers) {
      usernameUsers.forEach(user => {
        mappings[user.username] = user.username
      })
    }

    return NextResponse.json({ mappings })
  } catch (error) {
    console.error('Name resolution API error:', error)
    return NextResponse.json({ mappings: {} })
  }
}