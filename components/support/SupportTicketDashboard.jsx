'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { 
  Ticket, 
  User, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  MessageCircle,
  Search,
  Filter,
  MoreVertical,
  Eye,
  Edit,
  Check,
  X
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'

export default function SupportTicketDashboard() {
  const [tickets, setTickets] = useState([])
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [loading, setLoading] = useState(false)
  const [filterStatus, setFilterStatus] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [showUpdateModal, setShowUpdateModal] = useState(false)
  const [updateData, setUpdateData] = useState({})
  const { user } = useAuth()

  useEffect(() => {
    if (user?.id) {
      loadTickets()
    }
  }, [user?.id, filterStatus])

  const loadTickets = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterStatus !== 'all') {
        params.append('status', filterStatus)
      }
      if (searchQuery) {
        params.append('search', searchQuery)
      }

      const role = typeof window !== 'undefined' && (location.pathname.startsWith('/admin') ? 'admin' : (location.pathname.startsWith('/vendor') ? 'vendor' : 'customer'))
      params.append('role', role)
      const response = await fetch(`/api/support/tickets?${params}`)
      const data = await response.json()

      if (data.success) {
        setTickets(data.tickets || [])
      }
    } catch (error) {
      console.error('Error loading tickets:', error)
    } finally {
      setLoading(false)
    }
  }

  const updateTicketStatus = async (ticketId, status, resolution = '') => {
    try {
      const response = await fetch('/api/support/tickets', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId,
          status,
          resolution,
          assignedTo: user.id
        })
      })

      const data = await response.json()

      if (data.success) {
        // Update local state
        setTickets(prev => prev.map(ticket => 
          ticket.id === ticketId ? { ...ticket, ...data.ticket } : ticket
        ))
        
        if (selectedTicket?.id === ticketId) {
          setSelectedTicket({ ...selectedTicket, ...data.ticket })
        }
        
        setShowUpdateModal(false)
        setUpdateData({})
      }
    } catch (error) {
      console.error('Error updating ticket:', error)
    }
  }

  const assignTicketToSelf = async (ticketId) => {
    await updateTicketStatus(ticketId, 'in_progress')
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'destructive'
      case 'medium': return 'secondary'
      case 'low': return 'outline'
      default: return 'secondary'
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'open': return 'destructive'
      case 'in_progress': return 'secondary'
      case 'resolved': return 'success'
      case 'closed': return 'outline'
      default: return 'secondary'
    }
  }

  const filteredTickets = tickets.filter(ticket => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      return (
        ticket.subject?.toLowerCase().includes(query) ||
        ticket.description?.toLowerCase().includes(query) ||
        ticket.user?.full_name?.toLowerCase().includes(query)
      )
    }
    return true
  })

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar - Ticket List */}
      <div className="w-96 bg-white border-r">
        <div className="p-4 border-b">
          <h1 className="text-lg font-semibold mb-4">Support Tickets</h1>
          
          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search tickets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && loadTickets()}
              className="pl-10"
            />
          </div>

          {/* Filters */}
          <div className="flex gap-2 mb-4">
            <select 
              value={filterStatus} 
              onChange={(e) => setFilterStatus(e.target.value)}
              className="flex-1 border rounded px-3 py-2 text-sm"
            >
              <option value="all">All Status</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            <Button size="sm" onClick={loadTickets} disabled={loading}>
              <Filter className="w-4 h-4" />
            </Button>
          </div>

          <div className="text-sm text-gray-600">
            {filteredTickets.length} ticket{filteredTickets.length !== 1 ? 's' : ''}
          </div>
        </div>

        {/* Ticket List */}
        <div className="overflow-y-auto">
          {filteredTickets.map((ticket) => (
            <div
              key={ticket.id}
              className={`p-4 border-b cursor-pointer hover:bg-gray-50 ${
                selectedTicket?.id === ticket.id ? 'bg-blue-50 border-blue-200' : ''
              }`}
              onClick={() => setSelectedTicket(ticket)}
            >
              <div className="flex items-start gap-3">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={ticket.user?.avatar_url} />
                  <AvatarFallback>
                    {ticket.user?.full_name?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <Badge variant={getPriorityColor(ticket.priority)} className="text-xs">
                      {ticket.priority}
                    </Badge>
                    <Badge variant={getStatusColor(ticket.status)} className="text-xs">
                      {ticket.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  
                  <h3 className="text-sm font-medium truncate mb-1">
                    {ticket.subject}
                  </h3>
                  
                  <p className="text-xs text-gray-600 truncate mb-2">
                    {ticket.description}
                  </p>
                  
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>{ticket.user?.full_name || 'Anonymous'}</span>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(ticket.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  
                  {ticket.category && (
                    <Badge variant="outline" className="text-xs mt-1">
                      {ticket.category}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          ))}

          {filteredTickets.length === 0 && (
            <div className="p-8 text-center text-gray-500">
              <Ticket className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-sm">No tickets found</p>
              <p className="text-xs text-gray-400 mt-1">
                {searchQuery ? 'Try adjusting your search' : 'New tickets will appear here'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Main Content - Ticket Details */}
      <div className="flex-1 flex flex-col">
        {selectedTicket ? (
          <>
            {/* Ticket Header */}
            <div className="p-6 bg-white border-b">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={selectedTicket.user?.avatar_url} />
                    <AvatarFallback>
                      {selectedTicket.user?.full_name?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h1 className="text-xl font-semibold">{selectedTicket.subject}</h1>
                    <p className="text-sm text-gray-600">
                      From: {selectedTicket.user?.full_name || 'Anonymous'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <Badge variant={getPriorityColor(selectedTicket.priority)}>
                    {selectedTicket.priority} priority
                  </Badge>
                  <Badge variant={getStatusColor(selectedTicket.status)}>
                    {selectedTicket.status.replace('_', ' ')}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Ticket ID:</span>
                  <p className="font-mono">{selectedTicket.id.slice(0, 8)}</p>
                </div>
                <div>
                  <span className="text-gray-500">Created:</span>
                  <p>{new Date(selectedTicket.created_at).toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-gray-500">Category:</span>
                  <p>{selectedTicket.category || 'General'}</p>
                </div>
                <div>
                  <span className="text-gray-500">Assigned To:</span>
                  <p>{selectedTicket.assigned_to ? 'You' : 'Unassigned'}</p>
                </div>
              </div>
            </div>

            {/* Ticket Description */}
            <div className="p-6 bg-white border-b">
              <h3 className="font-medium mb-2">Description</h3>
              <p className="text-gray-700 whitespace-pre-wrap">{selectedTicket.description}</p>
              
              {selectedTicket.interaction && (
                <div className="mt-4 p-4 bg-gray-50 rounded">
                  <h4 className="font-medium text-sm mb-2">Original AI Interaction</h4>
                  <div className="text-sm">
                    <p className="mb-2"><strong>Query:</strong> {selectedTicket.interaction.query}</p>
                    <p><strong>AI Response:</strong> {selectedTicket.interaction.ai_response}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="p-6 bg-white">
              <div className="flex gap-3">
                {selectedTicket.status === 'open' && (
                  <Button onClick={() => assignTicketToSelf(selectedTicket.id)}>
                    <User className="w-4 h-4 mr-2" />
                    Assign to Me
                  </Button>
                )}
                
                {selectedTicket.status === 'in_progress' && (
                  <>
                    <Button 
                      onClick={() => {
                        setUpdateData({ status: 'resolved' })
                        setShowUpdateModal(true)
                      }}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Mark Resolved
                    </Button>
                    <Button 
                      variant="outline"
                      onClick={() => {
                        setUpdateData({ status: 'closed' })
                        setShowUpdateModal(true)
                      }}
                    >
                      <X className="w-4 h-4 mr-2" />
                      Close Ticket
                    </Button>
                  </>
                )}

                <Button 
                  variant="outline"
                  onClick={() => {
                    setUpdateData({})
                    setShowUpdateModal(true)
                  }}
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Update
                </Button>
              </div>

              {selectedTicket.resolution && (
                <div className="mt-6 p-4 bg-green-50 rounded border border-green-200">
                  <h4 className="font-medium text-green-800 mb-2">Resolution</h4>
                  <p className="text-green-700 text-sm">{selectedTicket.resolution}</p>
                  {selectedTicket.resolved_at && (
                    <p className="text-green-600 text-xs mt-2">
                      Resolved on {new Date(selectedTicket.resolved_at).toLocaleString()}
                    </p>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <Ticket className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium text-gray-600 mb-2">
                Select a ticket to view details
              </h3>
              <p className="text-sm text-gray-500">
                Choose a ticket from the sidebar to start managing support requests
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Update Modal */}
      {showUpdateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96">
            <h3 className="text-lg font-semibold mb-4">Update Ticket</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Status</label>
                <select 
                  value={updateData.status || selectedTicket?.status}
                  onChange={(e) => setUpdateData(prev => ({ ...prev, status: e.target.value }))}
                  className="w-full border rounded px-3 py-2"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Priority</label>
                <select 
                  value={updateData.priority || selectedTicket?.priority}
                  onChange={(e) => setUpdateData(prev => ({ ...prev, priority: e.target.value }))}
                  className="w-full border rounded px-3 py-2"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              {(updateData.status === 'resolved' || updateData.status === 'closed') && (
                <div>
                  <label className="block text-sm font-medium mb-1">Resolution</label>
                  <Textarea
                    value={updateData.resolution || ''}
                    onChange={(e) => setUpdateData(prev => ({ ...prev, resolution: e.target.value }))}
                    placeholder="Describe how this issue was resolved..."
                    rows={3}
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <Button 
                onClick={() => updateTicketStatus(
                  selectedTicket.id, 
                  updateData.status || selectedTicket.status,
                  updateData.resolution
                )}
                className="flex-1"
              >
                Update Ticket
              </Button>
              <Button 
                variant="outline" 
                onClick={() => {
                  setShowUpdateModal(false)
                  setUpdateData({})
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
