"use client"

import { useState, useEffect } from "react"
import { 
  Users, 
  UserPlus, 
  MessageCircle, 
  Search,
  Filter,
  MoreVertical,
  Award,
  Building2,
  MapPin,
  Clock,
  Star,
  CheckCircle
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import useAuthStore from "@/stores/authStore"
import { connectionService } from "@/lib/services/community/connection-service"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

// Connection stats will be fetched dynamically

const sampleConnections = [
  {
    id: 1,
    name: "Sarah Johnson",
    title: "Senior Product Manager",
    company: "TechCorp Inc.",
    location: "San Francisco, CA",
    avatar: "/placeholder.svg",
    isVerified: true,
    isPremium: true,
    mutualConnections: 0,
    connectionDate: "2024-01-15",
    tags: ["Product Management", "UX/UI", "Strategy"],
    status: "connected"
  },
  {
    id: 2,
    name: "Michael Chen",
    title: "Full Stack Developer",
    company: "StartupXYZ",
    location: "New York, NY",
    avatar: "/placeholder.svg",
    isVerified: false,
    isPremium: false,
    mutualConnections: 0,
    connectionDate: "2024-01-10",
    tags: ["React", "Node.js", "Python"],
    status: "connected"
  },
  {
    id: 3,
    name: "Emily Rodriguez",
    title: "Marketing Director",
    company: "BrandBuilders",
    location: "Austin, TX",
    avatar: "/placeholder.svg",
    isVerified: true,
    isPremium: false,
    mutualConnections: 0,
    connectionDate: null,
    tags: ["Digital Marketing", "Brand Strategy", "Growth"],
    status: "pending"
  }
]

const filterOptions = [
  { value: "all", label: "All Connections" },
  { value: "recent", label: "Recently Added" },
  { value: "colleagues", label: "Colleagues" },
  { value: "location", label: "Same Location" },
  { value: "industry", label: "Same Industry" }
]

export default function EnhancedConnections() {
  const { user } = useAuthStore()
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedFilter, setSelectedFilter] = useState("all")
  const [connections, setConnections] = useState(sampleConnections)
  const [activeTab, setActiveTab] = useState("connections")
  const [connectionStats, setConnectionStats] = useState({
    total: 0,
    mutual: 0,
    pending: 0,
    suggested: 0,
    loading: true
  })

  // Fetch real connection statistics
  useEffect(() => {
    const fetchConnectionStats = async () => {
      if (!user?.id) return

      try {
        setConnectionStats(prev => ({ ...prev, loading: true }))

        // Fetch total connections
        const totalResult = await connectionService.getConnections()
        const totalCount = totalResult?.success ? (totalResult.data?.length || 0) : 0

        // Fetch pending connections
        const pendingResult = await connectionService.getPendingRequests()
        const pendingCount = pendingResult?.success ? (pendingResult.data?.length || 0) : 0

        // For mutual and suggested, we'll use approximations based on total
        // In a real app, you'd have separate endpoints for these
        const mutualCount = Math.floor(totalCount * 0.3) // Approximate 30% mutual
        const suggestedCount = Math.floor(totalCount * 0.1) // Approximate 10% suggested

        setConnectionStats({
          total: totalCount,
          mutual: mutualCount,
          pending: pendingCount,
          suggested: suggestedCount,
          loading: false
        })
      } catch (error) {
        console.error('Error fetching connection stats:', error)
        setConnectionStats(prev => ({ ...prev, loading: false }))
      }
    }

    fetchConnectionStats()
  }, [user?.id])

  const filteredConnections = connections.filter(connection => {
    const matchesSearch = connection.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         connection.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         connection.title.toLowerCase().includes(searchTerm.toLowerCase())
    
    if (!matchesSearch) return false

    switch (selectedFilter) {
      case "recent":
        return connection.connectionDate && new Date(connection.connectionDate) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      case "colleagues":
        return connection.company === "TechCorp Inc." // Example filter
      case "location":
        return connection.location.includes("CA") // Example filter
      case "industry":
        return connection.tags.some(tag => ["Product Management", "Engineering", "Marketing"].includes(tag))
      default:
        return true
    }
  })

  const handleConnect = (connectionId) => {
    setConnections(prev => 
      prev.map(conn => 
        conn.id === connectionId 
          ? { ...conn, status: "pending" }
          : conn
      )
    )
  }

  const handleMessage = (connectionId) => {
    // Navigate to messages with the specific user
    router.push(`/community/messages?user=${connectionId}`)
  }

  const ConnectionCard = ({ connection }) => (
    <Card className="hover:shadow-lg transition-all duration-200 border-l-4 border-l-transparent hover:border-l-pink-500">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-4">
            <div className="relative">
              <Avatar className="w-16 h-16 ring-2 ring-gray-100">
                <AvatarImage src={connection.avatar} alt={connection.name} />
                <AvatarFallback className="bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold text-lg">
                  {connection.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              {connection.status === "connected" && (
                <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center border-2 border-white">
                  <CheckCircle className="w-4 h-4 text-white" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-1">
                <h3 className="font-semibold text-lg text-gray-900 hover:text-pink-600 cursor-pointer">
                  {connection.name}
                </h3>
                {connection.isVerified && (
                  <Badge variant="secondary" className="bg-blue-100 text-blue-800 text-xs">
                    ✓ Verified
                  </Badge>
                )}
                {connection.isPremium && (
                  <Badge variant="secondary" className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-white text-xs">
                    ⭐ Premium
                  </Badge>
                )}
              </div>

              <p className="text-gray-700 font-medium mb-1">{connection.title}</p>
              
              <div className="flex items-center space-x-4 text-sm text-gray-600 mb-3">
                <div className="flex items-center space-x-1">
                  <Building2 className="w-4 h-4" />
                  <span>{connection.company}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <MapPin className="w-4 h-4" />
                  <span>{connection.location}</span>
                </div>
              </div>

              <div className="flex items-center space-x-4 text-sm text-gray-500 mb-3">
                <div className="flex items-center space-x-1">
                  <Users className="w-4 h-4" />
                  <span>{connection.mutualConnections} mutual connections</span>
                </div>
                {connection.connectionDate && (
                  <div className="flex items-center space-x-1">
                    <Clock className="w-4 h-4" />
                    <span>Connected {new Date(connection.connectionDate).toLocaleDateString()}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-1 mb-4">
                {connection.tags.slice(0, 3).map((tag, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
                {connection.tags.length > 3 && (
                  <Badge variant="outline" className="text-xs">
                    +{connection.tags.length - 3} more
                  </Badge>
                )}
              </div>

              <div className="flex items-center space-x-2">
                {connection.status === "connected" ? (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleMessage(connection.id)}
                      className="flex items-center space-x-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Message</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex items-center space-x-2"
                    >
                      <Star className="w-4 h-4" />
                      <span>Endorse</span>
                    </Button>
                  </>
                ) : connection.status === "pending" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled
                    className="flex items-center space-x-2 bg-gray-100 text-gray-600"
                  >
                    <Clock className="w-4 h-4" />
                    <span>Pending</span>
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => handleConnect(connection.id)}
                    className="bg-pink-600 hover:bg-pink-700 text-white flex items-center space-x-2"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Connect</span>
                  </Button>
                )}
              </div>
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>View Profile</DropdownMenuItem>
              <DropdownMenuItem>Send Message</DropdownMenuItem>
              <DropdownMenuItem>Recommend</DropdownMenuItem>
              <DropdownMenuItem className="text-red-600">Remove Connection</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Network</h1>
          <p className="text-gray-600 mt-1">Manage and grow your professional network</p>
        </div>

        <div className="flex items-center space-x-3">
          <Button className="bg-pink-600 hover:bg-pink-700 text-white">
            <UserPlus className="w-4 h-4 mr-2" />
            Import Contacts
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-pink-600">
              {connectionStats.loading ? '...' : connectionStats.total.toLocaleString()}
            </div>
            <div className="text-sm text-gray-600">Total Connections</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">
              {connectionStats.loading ? '...' : connectionStats.mutual.toLocaleString()}
            </div>
            <div className="text-sm text-gray-600">Mutual Connections</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-yellow-600">
              {connectionStats.loading ? '...' : connectionStats.pending.toLocaleString()}
            </div>
            <div className="text-sm text-gray-600">Pending Requests</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">
              {connectionStats.loading ? '...' : connectionStats.suggested.toLocaleString()}
            </div>
            <div className="text-sm text-gray-600">Suggestions</div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search connections by name, company, or title..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={selectedFilter} onValueChange={setSelectedFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {filterOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="connections">Connections</TabsTrigger>
          <TabsTrigger value="requests">Requests</TabsTrigger>
          <TabsTrigger value="suggestions">Suggestions</TabsTrigger>
          <TabsTrigger value="invitations">Invitations</TabsTrigger>
        </TabsList>

        <TabsContent value="connections" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-gray-600">
              Showing {filteredConnections.length} of {connectionStats.loading ? '...' : connectionStats.total} connections
            </p>
            <Button variant="outline" size="sm">
              <Filter className="w-4 h-4 mr-2" />
              More Filters
            </Button>
          </div>

          <div className="grid gap-4">
            {filteredConnections.map((connection) => (
              <ConnectionCard key={connection.id} connection={connection} />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="requests" className="space-y-4">
          <div className="text-center py-12">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No pending requests</h3>
            <p className="text-gray-600">Connection requests will appear here when you receive them.</p>
          </div>
        </TabsContent>

        <TabsContent value="suggestions" className="space-y-4">
          <div className="text-center py-12">
            <UserPlus className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No suggestions available</h3>
            <p className="text-gray-600">We'll show you people you might know based on your profile and activity.</p>
          </div>
        </TabsContent>

        <TabsContent value="invitations" className="space-y-4">
          <div className="text-center py-12">
            <MessageCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No invitations sent</h3>
            <p className="text-gray-600">Track the status of invitations you've sent to connect with others.</p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
