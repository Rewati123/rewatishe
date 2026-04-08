"use client"

import { useState } from "react"
import { 
  Home,
  Users,
  Briefcase,
  MessageSquare,
  Bell
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useRouter } from "next/navigation"

const navItems = [
  {
    icon: Home,
    label: "Home",
    href: "/community",
    badge: null
  },
  {
    icon: Users,
    label: "Network",
    href: "/community/network",
    badge: "12"
  },
  {
    icon: Briefcase,
    label: "Jobs",
    href: "/community/jobs",
    badge: "3"
  },
  {
    icon: MessageSquare,
    label: "Messaging",
    href: "/community/messages",
    badge: "2"
  },
  {
    icon: Bell,
    label: "Notifications",
    href: "/community/notifications",
    badge: "5"
  }
]

export default function LinkedInBottomNav() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("/community")

  const handleNavigation = (href) => {
    setActiveTab(href)
    router.push(href)
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 lg:hidden z-50">
      <div className="grid grid-cols-5 h-16">
        {navItems.map((item, index) => {
          const Icon = item.icon
          const isActive = activeTab === item.href
          
          return (
            <button
              key={index}
              onClick={() => handleNavigation(item.href)}
              className={`flex flex-col items-center justify-center space-y-1 transition-colors ${
                isActive 
                  ? 'text-blue-600' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <div className="relative">
                <Icon className={`w-6 h-6 ${isActive ? 'text-blue-600' : ''}`} />
                {item.badge && (
                  <Badge 
                    variant="destructive" 
                    className="absolute -top-2 -right-2 w-5 h-5 p-0 text-xs flex items-center justify-center bg-red-500 text-white"
                  >
                    {item.badge}
                  </Badge>
                )}
              </div>
              <span className={`text-xs font-medium ${isActive ? 'text-blue-600' : ''}`}>
                {item.label}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
