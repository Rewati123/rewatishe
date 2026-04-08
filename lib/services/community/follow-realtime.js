import { getSupabaseClient } from '@/lib/supabase-client-manager'

let initializedFor = null
let channel = null

export function initFollowRealtime(userId) {
  try {
    if (!userId) return
    if (initializedFor === userId && channel) return

    const supabase = getSupabaseClient('FollowRealtime')

    // cleanup previous
    if (channel) {
      try { supabase.removeChannel(channel) } catch {}
      channel = null
    }

    channel = supabase
      .channel(`realtime_follows_${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'follows', filter: `follower_id=eq.${userId}` }, (payload) => {
        try {
          const type = payload.eventType
          const row = payload.new || payload.old || {}
          const followingId = (payload.new?.following_id) ?? (payload.old?.following_id) ?? row.following_id
          let following = false
          if (type === 'INSERT') following = true
          else if (type === 'DELETE') following = false
          else if (type === 'UPDATE') following = (payload.new?.status || 'active') === 'active'
          if (followingId) {
            window.dispatchEvent(new CustomEvent('follow-status-changed', { detail: { userId: followingId, following } }))
          }
        } catch {}
      })
      .subscribe()

    initializedFor = userId
  } catch (e) {
    // no-op
  }
}
