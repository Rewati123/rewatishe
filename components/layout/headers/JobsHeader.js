'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Search, Filter, Bell, Briefcase, ChevronDown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import GoBackHeader from './GoBackHeader'
import { useRouter } from 'next/navigation'
import NotificationSidebar from '@/components/notification-sidebar'
import LoginModal from '@/components/login-modal'
import UserMenu from '@/components/user-menu'
import { useAuth } from '@/hooks/useAuth'
import { useUnreadCounts } from '@/stores/realtime-store-provider'


const JobsHeader = () => {
  const router = useRouter()
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [showNotificationSidebar, setShowNotificationSidebar] = useState(false)
  const [showAccountDropdown, setShowAccountDropdown] = useState(false)
  const { isAuthenticated, isLoading } = useAuth()
  const unreadCounts = useUnreadCounts()

  const customActions = (
    <div className="flex items-center gap-2">
      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
        <Search className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
        <Filter className="h-4 w-4" />
      </Button>
      
      {/* Notifications */}
      <Button 
        variant="ghost" 
        size="sm" 
        onClick={() => setShowNotificationSidebar(true)}
        className="h-8 w-8 p-0 relative"
      >
        <Bell className="h-4 w-4" />
        {unreadCounts.notifications > 0 && (
          <Badge className="absolute -top-1 -right-1 h-4 w-4 rounded-full p-0 flex items-center justify-center text-xs bg-brand">
            {unreadCounts.notifications > 9 ? '9+' : unreadCounts.notifications}
          </Badge>
        )}
      </Button>

      {/* Auth Section */}
      {!isAuthenticated ? (
        <div className="relative">
          <button
            onClick={() => setShowAccountDropdown(!showAccountDropdown)}
            className="text-sm hover:bg-muted/50 flex flex-col items-start leading-tight p-2 rounded-lg transition-all duration-200 min-w-0"
            disabled={isLoading}
          >
            <span className="text-xs text-muted-foreground">Hello, sign in</span>
            <div className="flex items-center gap-1">
              <span className="font-semibold text-foreground text-xs truncate">Account</span>
              <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${showAccountDropdown ? "rotate-180" : ""}`} />
            </div>
          </button>

          {showAccountDropdown && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowAccountDropdown(false)}
              />
              <div className="absolute right-0 top-full mt-2 w-80 bg-white border rounded-lg shadow-xl z-50 overflow-hidden">
                <div className="p-6">
                  <div className="text-center mb-6">
                    <h3 className="text-lg font-semibold mb-1 text-gray-900">Welcome To SHEconomy</h3>
                    <p className="text-sm text-gray-600">Sign In To Access Your Account</p>
                  </div>
                  <div className="space-y-4">
                    <button
                      onClick={() => { setShowAccountDropdown(false); setShowLoginModal(true); }}
                      className="w-full h-12 bg-gradient-to-r from-[#D21361] to-[#B8114E] hover:from-[#B8114E] hover:to-[#9E0F42] text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
                    >
                      Sign In
                    </button>
                    <div className="text-center">
                      <p className="text-sm text-gray-600 mb-3">New To SHEconomy?</p>
                      <button
                        onClick={() => { setShowAccountDropdown(false); setShowLoginModal(true); }}
                        className="w-full h-12 border-2 border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold rounded-lg transition-all duration-200"
                      >
                        Create Account
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        <UserMenu />
      )}
      
      <Button
        variant="outline"
        size="sm"
        onClick={() => router.push('/jobs/create')}
        className="gap-2"
      >
        <Briefcase className="w-4 h-4" />
        Post Job
      </Button>
    </div>
  )

  return (
    <>
      <GoBackHeader
        title="Jobs"
        subtitle="Find your next opportunity"
        customActions={customActions}
      />

      {/* Modals and Sidebars */}
      <LoginModal isOpen={showLoginModal} onClose={() => setShowLoginModal(false)} />
      <NotificationSidebar isOpen={showNotificationSidebar} onClose={() => setShowNotificationSidebar(false)} />
    </>
  )
}

export default JobsHeader
