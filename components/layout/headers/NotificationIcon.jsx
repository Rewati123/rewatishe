"use client"

import { useState } from "react"
import { Bell } from "lucide-react"
import { useUnreadCounts } from "@/stores/store-hooks"
import NotificationSidebar from "@/components/notification-sidebar"

export default function NotificationIcon() {
  const [showNotificationSidebar, setShowNotificationSidebar] = useState(false)
  const unreadCounts = useUnreadCounts()

  return (
    <>
      <button
        onClick={() => setShowNotificationSidebar(true)}
        className="md:hidden flex items-center p-2 rounded-lg transition-colors text-muted-foreground hover:text-brand hover:bg-gray-50"
      >
        <div className="relative">
          <Bell className="w-5 h-5" />
          {unreadCounts.notifications > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-brand text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center font-medium">
              {unreadCounts.notifications > 99 ? "99+" : unreadCounts.notifications}
            </span>
          )}
        </div>
      </button>
      <NotificationSidebar isOpen={showNotificationSidebar} onClose={() => setShowNotificationSidebar(false)} />
    </>
  )
}