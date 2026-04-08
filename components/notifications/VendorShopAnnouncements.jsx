"use client"

import { useState, useEffect } from 'react'
import { 
  Megaphone, 
  Send, 
  Users, 
  BarChart3, 
  Calendar,
  Bell,
  Loader2,
  Eye,
  MessageSquare,
  TrendingUp,
  AlertCircle
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import useRealtimeShopNotificationStore from '@/stores/realtime-shop-notification-store'
import useAuthStore from '@/stores/authStore'
import { formatProductTitle, formatButtonText, formatLabel, formatHeading, formatDescription, formatStatus, formatError, formatSuccess } from '@/lib/utils/case-converter';

/**
 * Vendor Shop Announcements Component
 * Allows shop owners to send announcements and view notification analytics
 */
export default function VendorShopAnnouncements({ shopId, className = '' }) {
  const { user } = useAuthStore()
  const {
    shopNotificationLogs,
    shopAnalytics,
    loading,
    error,
    initializeVendor,
    sendShopAnnouncement,
    loadShopAnalytics,
    refreshAll,
    clearError
  } = useRealtimeShopNotificationStore()

  const [announcement, setAnnouncement] = useState('')
  const [sending, setSending] = useState(false)
  const [sendSuccess, setSendSuccess] = useState(false)
  const [previewMode, setPreviewMode] = useState(false)

  // Initialize vendor data
  useEffect(() => {
    if (user?.id && shopId) {
      initializeVendor(user.id, shopId)
    }
  }, [user?.id, shopId, initializeVendor])

  // Clear success message after 3 seconds
  useEffect(() => {
    if (sendSuccess) {
      const timer = setTimeout(() => setSendSuccess(false), 3000)
      return () => clearTimeout(timer)
    }
  }, [sendSuccess])

  const handleSendAnnouncement = async () => {
    if (!announcement.trim() || !user?.id || !shopId) return

    setSending(true)
    clearError()

    try {
      const result = await sendShopAnnouncement(shopId, announcement.trim(), user.id)
      
      if (result.success) {
        setAnnouncement('')
        setSendSuccess(true)
        setPreviewMode(false)
      }
    } catch (error) {
      console.error('Failed to send announcement:', error)
    } finally {
      setSending(false)
    }
  }

  const handleRefresh = () => {
    refreshAll()
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString()
  }

  const getNotificationTypeLabel = (type) => {
    const labels = {
      'new_product': 'New Product',
      'discount': 'Discount',
      'back_to_stock': 'Back to Stock',
      'shop_update': 'Announcement',
      'error': 'Error'
    }
    return labels[type] || type
  }

  const getNotificationTypeColor = (type) => {
    const colors = {
      'new_product': 'bg-green-100 text-green-800',
      'discount': 'bg-orange-100 text-orange-800',
      'back_to_stock': 'bg-blue-100 text-blue-800',
      'shop_update': 'bg-purple-100 text-purple-800',
      'error': 'bg-red-100 text-red-800'
    }
    return colors[type] || 'bg-gray-100 text-gray-800'
  }

  if (loading && !shopAnalytics) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Megaphone className="w-5 h-5" />
            Shop Announcements
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="ml-2">Loading notification system...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className={`space-y-6 ${className}`}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Megaphone className="w-5 h-5" />
                Shop Announcements
              </CardTitle>
              <CardDescription>
                Send updates and announcements to your followers
              </CardDescription>
            </div>
            <Button variant="outline" onClick={handleRefresh} disabled={loading}>
              <BarChart3 className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="compose" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="compose">Compose</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </TabsList>

            {/* Compose Tab */}
            <TabsContent value="compose" className="space-y-4">
              {/* Error Alert */}
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="w-4 h-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {/* Success Alert */}
              {sendSuccess && (
                <Alert className="border-green-200 bg-green-50">
                  <AlertDescription className="text-green-800">
                    Your announcement has been sent to all your followers!
                  </AlertDescription>
                </Alert>
              )}

              <div className="space-y-4">
                <div>
                  <Label htmlFor="announcement">Announcement Message</Label>
                  <Textarea
                    id="announcement"
                    placeholder="Share an update with your followers..."
                    value={announcement}
                    onChange={(e) => setAnnouncement(e.target.value)}
                    rows={4}
                    maxLength={500}
                    className="mt-2"
                  />
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-sm text-gray-500">
                      {announcement.length}/500 characters
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setPreviewMode(!previewMode)}
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      {previewMode ? formatButtonText('Edit') : 'Preview'}
                    </Button>
                  </div>
                </div>

                {/* Preview Mode */}
                {previewMode && announcement.trim() && (
                  <Card className="bg-gray-50">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Preview</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="bg-white p-4 rounded-lg border">
                        <div className="flex items-center gap-2 mb-2">
                          <Megaphone className="w-4 h-4 text-purple-600" />
                          <span className="font-medium text-sm">Shop Update</span>
                        </div>
                        <p className="text-sm">{announcement}</p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <div className="flex items-center gap-3">
                  <Button
                    onClick={handleSendAnnouncement}
                    disabled={!announcement.trim() || sending}
                    className="flex items-center gap-2"
                  >
                    {sending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    {sending ? 'Sending...' : 'Send Announcement'}
                  </Button>

                  {shopAnalytics?.total_followers > 0 && (
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <Users className="w-4 h-4" />
                      Will notify ~{shopAnalytics.total_followers} followers
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            {/* Analytics Tab */}
            <TabsContent value="analytics" className="space-y-6">
              {shopAnalytics ? (
                <>
                  {/* Key Metrics */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2">
                          <Bell className="w-4 h-4 text-blue-600" />
                          <span className="text-sm font-medium">Total Sent</span>
                        </div>
                        <p className="text-2xl font-bold mt-1">
                          {shopAnalytics.total_notifications || 0}
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-green-600" />
                          <span className="text-sm font-medium">Recipients</span>
                        </div>
                        <p className="text-2xl font-bold mt-1">
                          {shopAnalytics.total_recipients || 0}
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-purple-600" />
                          <span className="text-sm font-medium">Avg per Notification</span>
                        </div>
                        <p className="text-2xl font-bold mt-1">
                          {shopAnalytics.avg_recipients_per_notification || 0}
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2">
                          <BarChart3 className="w-4 h-4 text-orange-600" />
                          <span className="text-sm font-medium">Engagement</span>
                        </div>
                        <p className="text-2xl font-bold mt-1">
                          {shopAnalytics.engagement_rate || 0}%
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Notification Types Breakdown */}
                  {Object.keys(shopAnalytics.by_type || {}).length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Notification Types</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          {Object.entries(shopAnalytics.by_type).map(([type, data]) => (
                            <div key={type} className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <Badge className={getNotificationTypeColor(type)}>
                                  {getNotificationTypeLabel(type)}
                                </Badge>
                                <span className="text-sm">{data.count} sent</span>
                              </div>
                              <span className="text-sm text-gray-600">
                                {data.recipients} recipients
                              </span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No analytics data available yet</p>
                  <p className="text-sm">Send your first notification to see analytics</p>
                </div>
              )}
            </TabsContent>

            {/* History Tab */}
            <TabsContent value="history" className="space-y-4">
              {shopNotificationLogs.length > 0 ? (
                <div className="space-y-3">
                  {shopNotificationLogs.map((log) => (
                    <Card key={log.id}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Badge className={getNotificationTypeColor(log.notification_type)}>
                              {getNotificationTypeLabel(log.notification_type)}
                            </Badge>
                            <div>
                              <p className="text-sm font-medium">
                                {log.recipients_count} recipients notified
                              </p>
                              <p className="text-xs text-gray-500">
                                {formatDate(log.created_at)}
                              </p>
                            </div>
                          </div>
                          <div className="text-right text-sm text-gray-600">
                            <div>{log.eligible_followers} eligible</div>
                            <div className="text-xs">of {log.total_followers} followers</div>
                          </div>
                        </div>

                        {/* Show metadata if available */}
                        {log.metadata && Object.keys(log.metadata).length > 0 && (
                          <div className="mt-3 pt-3 border-t">
                            <details className="text-sm">
                              <summary className="cursor-pointer text-gray-600">
                                View details
                              </summary>
                              <pre className="mt-2 text-xs bg-gray-50 p-2 rounded overflow-auto">
                                {JSON.stringify(log.metadata, null, 2)}
                              </pre>
                            </details>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No notification history yet</p>
                  <p className="text-sm">Your sent notifications will appear here</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}

/**
 * Quick Announcement Widget - For vendor dashboard
 */
export function QuickAnnouncementWidget({ shopId, className = '' }) {
  const { user } = useAuthStore()
  const { sendShopAnnouncement } = useRealtimeShopNotificationStore()

  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  const handleQuickSend = async () => {
    if (!message.trim() || !user?.id || !shopId) return

    setSending(true)

    try {
      const result = await sendShopAnnouncement(shopId, message.trim(), user.id)
      
      if (result.success) {
        setMessage('')
        setSent(true)
        setTimeout(() => setSent(false), 3000)
      }
    } catch (error) {
      console.error('Failed to send quick announcement:', error)
    } finally {
      setSending(false)
    }
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Megaphone className="w-4 h-4" />
          Quick Announcement
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <Textarea
            placeholder="Send a quick update to your followers..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={2}
            maxLength={200}
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">
              {message.length}/200
            </span>
            <Button
              size="sm"
              onClick={handleQuickSend}
              disabled={!message.trim() || sending}
            >
              {sending ? (
                <Loader2 className="w-3 h-3 animate-spin mr-1" />
              ) : (
                <Send className="w-3 h-3 mr-1" />
              )}
              {sending ? 'Sending...' : 'Send'}
            </Button>
          </div>
          {sent && (
            <p className="text-xs text-green-600">✓ Announcement sent!</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
