"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Users, UserPlus } from "lucide-react"
import { useRouter } from "next/navigation"
import { connectionService } from "@/lib/services/community/connection-service"
import { toast } from "sonner"
import { useState } from "react"

function SuggestionItem({ user, onAction, isConnecting, isPending }) {
  const router = useRouter()
  const goProfile = () => {
    if (user?.username) router.push(`/profile/${user.username}`)
    else if (user?.id) router.push(`/profile/${user.id}`)
  }
  return (
    <div className="flex items-center justify-between p-3 rounded-lg border hover:bg-gray-50 transition-colors">
      <div className="flex items-center gap-3">
        <Avatar className="w-10 h-10">
          <AvatarImage src={user?.avatar_url || "/placeholder.svg"} />
          <AvatarFallback>{(user?.full_name || user?.name || 'U').charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <div className="font-medium text-sm cursor-pointer hover:underline" onClick={goProfile}>
            {user?.full_name || user?.name || 'User'}
          </div>
          {user?.headline || user?.occupation ? (
            <div className="text-xs text-gray-600 line-clamp-1">{user.headline || user.occupation}</div>
          ) : null}
        </div>
      </div>
      {isPending ? (
        <Button size="sm" variant="outline" disabled className="bg-gray-100 text-gray-600">
          Request Sent
        </Button>
      ) : (
        <Button size="sm" variant="outline" onClick={() => onAction?.(user)} disabled={isConnecting}>
          <UserPlus className="w-4 h-4 mr-1" />
          {isConnecting ? 'Connecting...' : 'Connect'}
        </Button>
      )}
    </div>
  )
}

export default function NetworkSuggestionCard({ post, author, children }) {
  const [connecting, setConnecting] = useState({})
  const [pendingRequests, setPendingRequests] = useState({})
  
  // Normalize suggestions input
  const users = post?.suggestedUsers || post?.suggestions?.users || post?.people || []

  const handleConnect = async (user) => {
    console.log('🔗 NetworkSuggestionCard - Connect button clicked for user:', user.id, user.full_name || user.name)
    
    try {
      setConnecting(prev => ({ ...prev, [user.id]: true }))
      console.log('💫 NetworkSuggestionCard - Sending connection request...')
      
      const result = await connectionService.sendConnectionRequest(user.id)
      console.log('📊 NetworkSuggestionCard - Connection result:', result)
      
      if (result.success) {
        console.log('✅ NetworkSuggestionCard - Connection successful, updating UI...')
        setPendingRequests(prev => ({ ...prev, [user.id]: true }))
        toast.success('Connection request sent successfully!')
      } else {
        console.error("❌ NetworkSuggestionCard - Connection error:", result.error)
        toast.error(result.error || 'Failed to send connection request')
      }
    } catch (error) {
      console.error("💥 NetworkSuggestionCard - Connection exception:", error)
      toast.error('An error occurred while sending the connection request')
    } finally {
      setConnecting(prev => ({ ...prev, [user.id]: false }))
      console.log('🏁 NetworkSuggestionCard - Connection attempt finished')
    }
  }

  return (
    <Card className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 mb-4">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-gray-700" />
            <h3 className="font-semibold text-gray-900 text-sm">People you may know</h3>
          </div>
          <Badge variant="secondary" className="text-xs">AI suggestions</Badge>
        </div>
        <div className="space-y-2">
          {users && users.length > 0 ? (
            users.slice(0, 3).map(u => (
              <SuggestionItem 
                key={u.id || u.username} 
                user={u} 
                onAction={handleConnect}
                isConnecting={connecting[u.id]}
                isPending={pendingRequests[u.id]}
              />
            ))
          ) : (
            <div className="text-sm text-gray-600">No suggestions available right now.</div>
          )}
        </div>
        {children?.actions}
      </CardContent>
    </Card>
  )
}
