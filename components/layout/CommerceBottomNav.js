'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, ShoppingCart, Heart, User, LogIn, MessageCircle } from 'lucide-react'
import { formatProductTitle, formatButtonText, formatLabel, formatHeading, formatDescription, formatStatus, formatError, formatSuccess } from '@/lib/utils/case-converter';
import CartSidebar from '@/components/cart-sidebar'
import WishlistSidebar from '@/components/wishlist-sidebar'
import LoginModal from '@/components/login-modal'
import { useStoreStats } from '@/stores/realtime-store-provider'
import useAuthStore from '@/stores/authStore'

const CommerceBottomNav = () => {
  const pathname = usePathname()
  const { isAuthenticated } = useAuthStore()
  const [showCartSidebar, setShowCartSidebar] = useState(false)
  const [showWishlistSidebar, setShowWishlistSidebar] = useState(false)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const storeStats = useStoreStats()

  const handleCartClick = (e) => {
    e.preventDefault()
    setShowCartSidebar(true)
  }

  const handleWishlistClick = (e) => {
    e.preventDefault()
    setShowWishlistSidebar(true)
  }

  const handleLoginClick = (e) => {
    e.preventDefault()
    setShowLoginModal(true)
  }

  const handleAISupportClick = (e) => {
    e.preventDefault()
    window.dispatchEvent(new Event('openChatWidget'))
  }

  const authenticatedNavItems = [
    { href: '/commerce', icon: Home, label: 'Home' },
    { href: '#', icon: ShoppingCart, label: 'Cart', isCart: true },
    { href: '#', icon: Heart, label: formatHeading('Wishlist'), isWishlist: true },
    { href: '#', icon: MessageCircle, label: 'AI Support', isAISupport: true },
    { href: '/commerce/profile', icon: User, label: 'Profile' },
  ]

  const unauthenticatedNavItems = [
    { href: '/commerce', icon: Home, label: 'Home' },
    { href: '#', icon: ShoppingCart, label: 'Cart', isCart: true },
    { href: '#', icon: Heart, label: formatHeading('Wishlist'), isWishlist: true },
    { href: '#', icon: MessageCircle, label: 'AI Support', isAISupport: true },
    { href: '#', icon: LogIn, label: 'Sign In', isLogin: true },
  ]

  const navItems = isAuthenticated
    ? authenticatedNavItems
    : unauthenticatedNavItems

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t xl:hidden">
        <div className="flex items-center justify-around py-2">
          {navItems.map((item, index) => {
            const Icon = item.icon
            const isActive = pathname === item.href

            if (item.isCart) {
              return (
                <button
                  key={`${item.label}-${index}`}
                  onClick={handleCartClick}
                  className={`flex flex-col items-center gap-1 py-2 px-3 rounded-lg transition-colors relative ${
                    isActive ? 'text-primary bg-primary/10' : 'text-muted-foreground'
                  }`}
                >
                  <div className="relative">
                    <Icon className="h-5 w-5" />
                    {(storeStats.cart?.count || 0) > 0 && (
                      <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center border border-white shadow-sm font-bold">
                        {storeStats.cart.count > 99 ? '99+' : storeStats.cart.count}
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-medium">{item.label}</span>
                </button>
              )
            }

            if (item.isWishlist) {
              return (
                <button
                  key={`${item.label}-${index}`}
                  onClick={handleWishlistClick}
                  className={`flex flex-col items-center gap-1 py-2 px-3 rounded-lg transition-colors relative ${
                    isActive ? 'text-primary bg-primary/10' : 'text-muted-foreground'
                  }`}
                >
                  <div className="relative">
                    <Icon className="h-5 w-5" />
                    {(storeStats.wishlist?.count || 0) > 0 && (
                      <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center border border-white shadow-sm font-bold">
                        {storeStats.wishlist.count > 99 ? '99+' : storeStats.wishlist.count}
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-medium">{item.label}</span>
                </button>
              )
            }

            if (item.isLogin) {
              return (
                <button
                  key={`${item.label}-${index}`}
                  onClick={handleLoginClick}
                  className="flex flex-col items-center gap-1 py-2 px-3 rounded-lg transition-colors text-blue-600 hover:bg-blue-50 active:scale-95"
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-xs font-medium">{item.label}</span>
                </button>
              )
            }

            if (item.isAISupport) {
              return (
                <button
                  key={`${item.label}-${index}`}
                  onClick={handleAISupportClick}
                  className={`flex flex-col items-center gap-1 py-2 px-3 rounded-lg transition-colors ${
                    isActive ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:text-primary'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-xs font-medium">{item.label}</span>
                </button>
              )
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 py-2 px-3 rounded-lg transition-colors ${
                  isActive ? 'text-primary bg-primary/10' : 'text-muted-foreground'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-xs font-medium">{item.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>

      {/* Cart Sidebar */}
      <CartSidebar
        isOpen={showCartSidebar}
        onClose={() => setShowCartSidebar(false)}
      />

      {/* Wishlist Sidebar */}
      <WishlistSidebar
        isOpen={showWishlistSidebar}
        onClose={() => setShowWishlistSidebar(false)}
      />

      {/* Login Modal */}
      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        redirectUrl={pathname}
      />
    </>
  )
}

export default CommerceBottomNav
