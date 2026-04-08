"use client"

import { useState } from "react"
import { Bell, User, ChevronDown, X } from "lucide-react"
import { useAuth } from "@/hooks/useAuth"
import { useUnreadCounts } from "@/stores/realtime-store-provider"
import LoginModal from "@/components/login-modal"
import NotificationSidebar from "@/components/notification-sidebar"
import UserMenu from "@/components/user-menu"

export default function MobileAuthNotification() {
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [showNotificationSidebar, setShowNotificationSidebar] = useState(false)
  const [showAccountDropdown, setShowAccountDropdown] = useState(false)
  
  const { isAuthenticated, isLoading } = useAuth()
  const unreadCounts = useUnreadCounts()

  return (
    <>
      {/* Mobile/Tablet Auth & Notification Bar */}
      <div className="block md:block lg:hidden xl:hidden flex items-center justify-between px-4 py-2 bg-white border-b border-gray-100">
        {/* Notification Button */}
        <button
          onClick={() => setShowNotificationSidebar(true)}
          className="flex items-center p-2 rounded-lg transition-colors text-muted-foreground hover:text-brand hover:bg-gray-50"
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

        {/* Auth Section */}
        {!isAuthenticated ? (
          <div className="relative">
            <button
              onClick={() => setShowAccountDropdown(!showAccountDropdown)}
              className="text-xs hover:bg-gray-50 flex flex-col items-center leading-tight p-2 rounded-lg transition-all duration-200"
              disabled={isLoading}
            >
              <span className="text-[9px] text-muted-foreground">Hello, sign in</span>
              <div className="flex items-center gap-1">
                <span className="font-semibold text-foreground text-[10px]">Account</span>
                <ChevronDown className={`h-2.5 w-2.5 transition-transform duration-200 ${showAccountDropdown ? "rotate-180" : ""}`} />
              </div>
            </button>

            {/* Full Screen Auth Modal */}
            {showAccountDropdown && (
              <div className="fixed inset-0 z-50 bg-white flex flex-col">
                <div className="flex items-center justify-between p-4 border-b">
                  <button
                    onClick={() => setShowAccountDropdown(false)}
                    className="p-1 rounded-full hover:bg-gray-100"
                  >
                    <X className="h-5 w-5 text-gray-600" />
                  </button>
                  <h3 className="text-lg font-semibold text-gray-900">Account</h3>
                  <div className="w-6"></div>
                </div>

                <div className="flex-1 overflow-y-auto p-6 flex flex-col justify-center">
                  <div className="max-w-sm mx-auto">
                    <div className="text-center mb-6">
                      <div className="w-16 h-16 bg-gradient-to-r from-[#D21361] to-[#B8114E] rounded-full flex items-center justify-center mx-auto mb-3">
                        <User className="h-8 w-8 text-white" />
                      </div>
                      <h3 className="text-xl font-bold mb-2">Welcome to SHEconomy</h3>
                      <p className="text-gray-600 text-sm">Sign in to access your account and connect with women entrepreneurs</p>
                    </div>

                    <div className="space-y-4">
                      <button
                        onClick={() => { setShowAccountDropdown(false); setShowLoginModal(true); }}
                        className="w-full h-14 bg-gradient-to-r from-[#D21361] to-[#B8114E] hover:from-[#B8114E] hover:to-[#9E0F42] text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 text-lg"
                      >
                        Sign In
                      </button>

                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <div className="w-full border-t border-gray-300"></div>
                        </div>
                        <div className="relative flex justify-center text-sm">
                          <span className="bg-white px-2 text-gray-500">New to SHEconomy?</span>
                        </div>
                      </div>

                      <button
                        onClick={() => { setShowAccountDropdown(false); setShowLoginModal(true); }}
                        className="w-full h-14 border-2 border-gray-300 hover:bg-gray-50 font-semibold rounded-xl transition-all duration-200 text-lg"
                      >
                        Create Account
                      </button>
                    </div>

                    <div className="mt-8 pt-6 border-t text-center">
                      <p className="text-sm text-gray-500">By continuing, you agree to our Terms of Service and Privacy Policy</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <UserMenu />
        )}
      </div>

      {/* Modals */}
      <LoginModal isOpen={showLoginModal} onClose={() => setShowLoginModal(false)} />
      <NotificationSidebar isOpen={showNotificationSidebar} onClose={() => setShowNotificationSidebar(false)} />
    </>
  )
}