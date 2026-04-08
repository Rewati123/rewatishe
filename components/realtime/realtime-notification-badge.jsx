"use client"

import { Bell, MessageCircle } from 'lucide-react'
import { useUnreadCounts } from '@/stores/realtime-store-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export default function RealtimeNotificationBadge({ 
  showChat = true, 
  showNotifications = true,
  onNotificationsClick,
  onChatClick,
  className = ""
}) {
  const { notifications: notificationCount, chat: chatCount, total } = useUnreadCounts()

  if (total === 0) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        {showNotifications && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onNotificationsClick}
            className="relative"
          >
            <Bell className="w-5 h-5" />
          </Button>
        )}
        
        {showChat && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onChatClick}
            className="relative"
          >
            <MessageCircle className="w-5 h-5" />
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      {showNotifications && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onNotificationsClick}
          className="relative"
        >
          <Bell className="w-5 h-5" />
          {notificationCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs"
            >
              {notificationCount > 99 ? '99+' : notificationCount}
            </Badge>
          )}
        </Button>
      )}
      
      {showChat && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onChatClick}
          className="relative"
        >
          <MessageCircle className="w-5 h-5" />
          {chatCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs"
            >
              {chatCount > 99 ? '99+' : chatCount}
            </Badge>
          )}
        </Button>
      )}
    </div>
  )
}
