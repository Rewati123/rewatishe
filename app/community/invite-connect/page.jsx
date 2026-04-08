"use client"

import { useState, useEffect } from "react"
import { Search, MessageCircle, User } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { connectionService } from "@/lib/services/community/connection-service"
import useAuthStore from "@/stores/authStore"
import UserProfileView from "@/components/Community/profile/user-profile-view"
import { useRouter } from "next/navigation"

// Helper function to slugify full_name for URLs
const slugifyFullName = (fullName) => {
  if (!fullName || typeof fullName !== 'string') return '';
  return fullName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};

export default function InviteconnectPage() {
  const router = useRouter()
  const { profile } = useAuthStore()
  const [connections, setConnections] = useState([])
  const [filteredConnections, setFilteredConnections] = useState([])
  const [searchQuery, setSearchQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [selectedUserId, setSelectedUserId] = useState(null)

  useEffect(() => {
    fetchConnections()
  }, [])

  useEffect(() => {
    if (searchQuery.trim()) {
      const filtered = connections.filter(conn =>
        conn.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conn.headline?.toLowerCase().includes(searchQuery.toLowerCase())
      )
      setFilteredConnections(filtered)
    } else {
      setFilteredConnections(connections)
    }
  }, [searchQuery, connections])

  useEffect(() => {
    if (profile?.id) {
      fetchConnections()
    }
  }, [profile])

  const fetchConnections = async () => {
    if (!profile?.id) return

    try {
      const result = await connectionService.supabase
        .from("connections")
        .select(`
          *,
          sender:profiles!connections_sender_id_fkey(id, full_name, avatar_url, occupation),
          receiver:profiles!connections_receiver_id_fkey(id, full_name, avatar_url, occupation)
        `)
        .eq("status", "accepted")
        .or(`sender_id.eq.${profile.id},receiver_id.eq.${profile.id}`)

      if (result.data) {
        const formattedConnections = result.data.map(conn => {
          const otherUser = conn.sender_id === profile.id ? conn.receiver : conn.sender
          return {
            user_id: otherUser.id,
            full_name: otherUser.full_name,
            avatar_url: otherUser.avatar_url,
            headline: otherUser.occupation,
            connected_at: conn.created_at
          }
        })
        setConnections(formattedConnections)
      }
    } catch (error) {
      console.error("Error:", error)
    } finally {
      setLoading(false)
    }
  }

  // Updated handleViewProfile to use full_name for redirect
  const handleViewProfile = (user) => {
    if (!user || !user.full_name) return
    
    const slug = slugifyFullName(user.full_name)
    if (slug) {
      router.push(`/profile/${slug}`)
    }
  }

  // UPDATED: handleMessage to redirect to chat with user ID (matching SHEconomy post card pattern)
  const handleMessage = (user) => {
    if (!user || !user.user_id) return
    
    // Redirect to chat page with the user's ID and name
    router.push(`/chat?user=${user.user_id}&name=${encodeURIComponent(user.full_name || '')}`)
  }

  const handleBackFromProfile = () => {
    setSelectedUserId(null)
  }

  if (selectedUserId) {
    return <UserProfileView userId={selectedUserId} onBack={handleBackFromProfile} />
  }

  return (
    <div className="min-h-screen bg-gray-100 mt-16">
      <div className="container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-2">
            {connections.length} Connections
          </h1>

          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search connections..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-6">Loading...</div>
            ) : filteredConnections.length > 0 ? (
              <div className="divide-y">
                {filteredConnections.map((connection) => (
                  <div key={connection.user_id} className="p-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div
                        className="flex items-center space-x-4 cursor-pointer"
                        onClick={() => handleViewProfile(connection)}
                      >
                        <Avatar className="h-12 w-12">
                          <AvatarImage src={connection.avatar_url} />
                          <AvatarFallback>
                            {connection.full_name?.charAt(0)}
                          </AvatarFallback>
                        </Avatar>

                        <div>
                          <h3 className="font-semibold">{connection.full_name}</h3>
                          <p className="text-sm text-gray-600">
                            {connection.headline || "Professional"}
                          </p>
                        </div>
                      </div>

                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewProfile(connection)}
                        >
                          <User className="h-4 w-4 mr-1" />
                          Profile
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleMessage(connection)}
                        >
                          <MessageCircle className="h-4 w-4 mr-1" />
                          Message
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-gray-500">
                No connections found
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}