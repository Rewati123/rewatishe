import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q') || ''
    
    // Only return results if user is actively searching (minimum 2 characters)
    if (!query || query.length < 2) {
      return NextResponse.json({ users: [] })
    }

    const supabase = await createServerSupabaseClient()
    
    // Search users by name or username - simple exact match search, no AI suggestions
    const { data: users, error } = await supabase
      .from('profiles')
      .select('id, full_name, username, avatar_url')
      .or(`full_name.ilike.%${query}%,username.ilike.%${query}%`)
      .limit(5) // Reduced limit to avoid overwhelming suggestions
      .order('full_name')

    if (error) {
      console.error('Error searching users:', error)
      return NextResponse.json({ users: [] })
    }

    // Format users for mention suggestions - no AI enhancement, basic search only
    const formattedUsers = users.map(user => ({
      id: user.id,
      name: user.full_name || 'Unknown User',
      username: user.username || user.id.slice(0, 8),
      avatar: user.avatar_url || '/placeholder.svg'
    }))

    return NextResponse.json({ users: formattedUsers })
  } catch (error) {
    console.error('Mentions API error:', error)
    return NextResponse.json({ users: [] })
  }
}