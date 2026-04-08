"use client"

import { useState, useEffect, useRef } from "react"
import {
  MoreHorizontal, Bookmark, Link, Code, EyeOff,
  Flag, Share, UserMinus, Edit, Trash2
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { copyToClipboard } from "@/lib/utils/community/chat-utils"
import EditPostModal from "@/components/Community/post-composer/edit-post-modal"
import DeletePostModal from "./delete-post-modal"
import ReportPostModal from "./report-post-modal"
import { 
  showSuccessToast, 
  showErrorToast, 
  showInfoToast,
  showWarningToast,
  handleAsyncWithToast,
  showConfirmationToast,
  postToastMessages 
} from "@/lib/toast-utils"
import useAuthStore from "@/stores/authStore"

export default function PostMenuActions({
  post,
  showMenu,
  setShowMenu,
  onNotInterested,
  onSavePost,
  onEmbedPost,
  onUnfollow,
  currentUser,
  isCurrentUserPost = false,
  onPostUpdated,
  onPostDeleted,
}) {
  const { toast } = useToast()
  const { user, setShowLoginModal, setRedirectUrl } = useAuthStore()

  // Opens login modal for guests; returns true if auth check passed
  const requireAuth = () => {
    if (!user) {
      setRedirectUrl(typeof window !== 'undefined' ? window.location.pathname : '/')
      setShowLoginModal(true)
      setShowMenu(false)
      return false
    }
    return true
  }

  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [canScrollUp, setCanScrollUp] = useState(false)
  const [canScrollDown, setCanScrollDown] = useState(false)
  const [showReportModal, setShowReportModal] = useState(false)
  const menuRef = useRef(null)
  const scrollYRef = useRef(0)

  // Auto-focus first menu item when dropdown opens
  useEffect(() => {
    if (showMenu) {
      // Scroll position store karo
      scrollYRef.current = window.scrollY
      
      // Small delay to ensure DOM is updated
      setTimeout(() => {
        const firstButton = menuRef.current?.querySelector('[role="menu"] button')
        firstButton?.focus()
        checkScrollability()
      }, 100)
    }
  }, [showMenu])

  // Check if dropdown can scroll
  const checkScrollability = () => {
    const dropdown = menuRef.current?.querySelector('[role="menu"]')
    if (dropdown) {
      const { scrollTop, scrollHeight, clientHeight } = dropdown
      setCanScrollUp(scrollTop > 0)
      setCanScrollDown(scrollTop < scrollHeight - clientHeight - 1)
    }
  }

  // Handle scroll to update scroll indicators
  const handleScroll = (e) => {
    checkScrollability()
  }

  // Handle clicks outside the menu to close it
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Check if click is outside our dropdown menu
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        // Additional check to make sure we're not clicking on another dropdown
        const isDropdownClick = event.target.closest('[data-dropdown-menu]') || 
                              event.target.closest('.dropdown-menu') ||
                              event.target.closest('[role="menu"]')
        
        if (!isDropdownClick) {
          setShowMenu(false)
        }
      }
    }

    // 🔥 NEW: Handle scroll events to close dropdown
    const handleScrollEvent = () => {
      if (!showMenu) return
      
      // Agar dropdown open hai aur user ne scroll kiya, to dropdown close karo
      setShowMenu(false)
    }

    const handleKeyDown = (event) => {
      if (!showMenu) return

      switch (event.key) {
        case 'Escape':
          setShowMenu(false)
          break
        case 'ArrowDown':
        case 'ArrowUp':
          event.preventDefault()
          const menuContainer = menuRef.current?.querySelector('[role="menu"]')
          const buttons = menuContainer?.querySelectorAll('button')
          if (buttons && buttons.length > 0) {
            const currentIndex = Array.from(buttons).findIndex(btn => btn === document.activeElement)
            let nextIndex
            
            if (event.key === 'ArrowDown') {
              nextIndex = currentIndex < buttons.length - 1 ? currentIndex + 1 : 0
            } else {
              nextIndex = currentIndex > 0 ? currentIndex - 1 : buttons.length - 1
            }
            
            buttons[nextIndex]?.focus()
          }
          break
        case 'Enter':
        case ' ':
          if (document.activeElement?.closest('[role="menu"]')) {
            event.preventDefault()
            document.activeElement?.click()
          }
          break
      }
    }

    if (showMenu) {
      // Use multiple event types for better coverage
      document.addEventListener('mousedown', handleClickOutside, true)
      document.addEventListener('click', handleClickOutside, true)
      document.addEventListener('keydown', handleKeyDown)
      
      // 🔥 NEW: Add scroll event listener
      document.addEventListener('scroll', handleScrollEvent, true)
      window.addEventListener('scroll', handleScrollEvent, true)
      
      return () => {
        document.removeEventListener('mousedown', handleClickOutside, true)
        document.removeEventListener('click', handleClickOutside, true)
        document.removeEventListener('keydown', handleKeyDown)
        
        // 🔥 NEW: Remove scroll event listener
        document.removeEventListener('scroll', handleScrollEvent, true)
        window.removeEventListener('scroll', handleScrollEvent, true)
      }
    }
  }, [showMenu, setShowMenu])

  // 🔥 NEW: Alternative approach for scroll detection with debounce
  useEffect(() => {
    if (!showMenu) return

    let timeoutId
    const handleScrollWithDebounce = () => {
      clearTimeout(timeoutId)
      timeoutId = setTimeout(() => {
        // Check if scroll has actually happened
        const currentScrollY = window.scrollY
        if (Math.abs(currentScrollY - scrollYRef.current) > 5) {
          setShowMenu(false)
        }
      }, 50)
    }

    // Listen to scroll events
    window.addEventListener('scroll', handleScrollWithDebounce, true)
    document.addEventListener('scroll', handleScrollWithDebounce, true)

    return () => {
      window.removeEventListener('scroll', handleScrollWithDebounce, true)
      document.removeEventListener('scroll', handleScrollWithDebounce, true)
      clearTimeout(timeoutId)
    }
  }, [showMenu])

  // Check if we should show the unfollow option
  const shouldShowUnfollow = () => {
    // Agar post current user ki nahi hai tabhi unfollow option dikhao
    return !isCurrentUserPost;
  };

  const handleCopyLink = async () => {
    try {
      const postUrl = `${window.location.origin}/community/post/${post.id}`
      const ok = await copyToClipboard(postUrl)
      if (ok) {
        showSuccessToast(postToastMessages.copyLink.success)
      } else {
        showWarningToast("Clipboard is blocked. A prompt should appear with the link.")
      }
      setShowMenu(false)
    } catch (error) {
      console.warn("Copy link error:", error)
      showErrorToast(postToastMessages.copyLink.error)
      setShowMenu(false)
    }
  }

  const handleShare = async () => {
    const postUrl = `${window.location.origin}/community/post/${post.id}`
    const shareData = {
      title: `Post by ${post?.author?.full_name || post?.author?.username || 'User'}`,
      text: (post.content || '').substring(0, 100) + (post.content?.length > 100 ? '...' : ''),
      url: postUrl,
    }

    try {
      const canUseNative = !!navigator.share && window.isSecureContext && (window.top === window.self) && (!navigator.canShare || navigator.canShare(shareData))
      if (canUseNative) {
        await navigator.share(shareData)
        showSuccessToast(postToastMessages.share.success)
        setShowMenu(false)
        return
      }
      // Fallback to copy link if native share not available
      await handleCopyLink()
    } catch (error) {
      // Permission denied or other errors → fallback to copy link
      try {
        await handleCopyLink()
      } catch {}
      console.warn("Share error (fallback used):", error)
      showErrorToast(postToastMessages.share.error)
    } finally {
      setShowMenu(false)
    }
  }

 const handleReportPost = () => {
  if (!requireAuth()) return
  setShowReportModal(true)
  setShowMenu(false)
}

  // 🔥 Menu Items (owner-safe)
  const menuItems = [
    // For owner: show Edit
    ...(isCurrentUserPost ? [{
      icon: Edit,
      label: 'Edit post',
      onClick: () => { 
        showInfoToast(postToastMessages.edit.success)
        setShowEditModal(true)
        setShowMenu(false) 
      },
    }] : []),

    // Common utilities
    {
      icon: Bookmark,
      label: "Save post",
      onClick: async () => {
        if (!requireAuth()) return
        try {
          await handleAsyncWithToast(
            () => onSavePost(),
            {
              loading: postToastMessages.save.loading,
              success: postToastMessages.save.success,
              error: postToastMessages.save.error
            }
          )
        } catch (error) {
          console.error("Save post error:", error)
        } finally {
          setShowMenu(false)
        }
      },
    },
    {
      icon: Link,
      label: "Copy link to post",
      onClick: handleCopyLink,
    },
    {
      icon: Share,
      label: "Share via...",
      onClick: handleShare,
    },
    {
      icon: Code,
      label: "Embed this post",
      onClick: async () => {
        try {
          await onEmbedPost()
          showSuccessToast(postToastMessages.embed.success)
        } catch (error) {
          console.error("Embed post error:", error)
          showErrorToast(postToastMessages.embed.error)
        } finally {
          setShowMenu(false)
        }
      },
    },

    // Not interested: only for non-owner
    ...(!isCurrentUserPost ? [{
      icon: EyeOff,
      label: "Not interested",
      onClick: async () => {
        if (!requireAuth()) return
        try {
          await handleAsyncWithToast(
            () => onNotInterested(),
            postToastMessages.hide
          )
        } catch (error) {
          console.error("Not interested error:", error)
        } finally {
          setShowMenu(false)
        }
      },
    }] : []),

    // Unfollow: only for non-owner
    ...(shouldShowUnfollow()
      ? [{
          icon: UserMinus,
          label: `Unfollow ${post.author?.name || "this user"}`,
          onClick: async () => {
            if (!requireAuth()) return
            try {
              await handleAsyncWithToast(
                () => onUnfollow(post.author),
                postToastMessages.unfollow
              )
            } catch (error) {
              console.error("Unfollow error:", error)
            } finally {
              setShowMenu(false)
            }
          },
        }]
      : []),

    // Report: only for non-owner
    ...(!isCurrentUserPost ? [{
      icon: Flag,
      label: "Report this post",
      onClick: handleReportPost,
      className: "text-red-600 hover:bg-red-50",
    }] : []),

    // Delete: only for owner - placed at the end like LinkedIn
     ...(isCurrentUserPost ? [{
      icon: Trash2,
      label: "Delete post",
      onClick: () => {
        setShowDeleteModal(true)  // Direct modal open
        setShowMenu(false)
      },
      className: "text-red-600 hover:bg-red-50",
    }] : []),
  ]

  return (
    <>
      <div 
        className="relative" 
        data-dropdown-menu 
        ref={menuRef}
        onMouseDown={(e) => e.stopPropagation()}
        onMouseUp={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation()
            e.preventDefault()
            setShowMenu(!showMenu)
          }}
          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
          title="More options"
        >
          <MoreHorizontal className="w-5 h-5" />
        </Button>

        {showMenu && (
          <>
            <div 
              className="fixed inset-0 z-10" 
              onClick={(e) => {
                e.stopPropagation()
                setShowMenu(false)
              }} 
            />
            <div
              className="fixed w-56 bg-white rounded-lg shadow-lg border border-gray-200 z-50 dropdown-menu"
              style={{
                top: menuRef.current?.getBoundingClientRect().bottom + 8,
                left: Math.min(
                  window.innerWidth - 240,
                  menuRef.current?.getBoundingClientRect().right - 224
                ),
              }}
            >
              {/* Top scroll indicator */}
              {canScrollUp && (
                <div className="absolute top-0 left-0 right-0 h-4 bg-gradient-to-b from-white to-transparent pointer-events-none z-10" />
              )}
              
              <div
                role="menu"
                className="py-2 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
                onClick={(e) => {
                  e.stopPropagation()
                }}
                onMouseDown={(e) => {
                  e.stopPropagation()
                }}
                onMouseUp={(e) => {
                  e.stopPropagation()
                }}
                onScroll={handleScroll}
                style={{
                  maxHeight: 'min(20rem, calc(100vh - 120px))',
                  scrollBehavior: 'smooth',
                  overflowX: 'hidden'
                }}
              >
                {menuItems.map((item, index) => (
                  <button
                    key={index}
                    onClick={(e) => {
                      e.stopPropagation()
                      e.preventDefault()
                      item.onClick()
                    }}
                    onMouseDown={(e) => {
                      e.stopPropagation()
                    }}
                    onMouseUp={(e) => {
                      e.stopPropagation()
                    }}
                    className={`w-full text-left px-4 py-3 text-sm hover:bg-gray-100 flex items-center space-x-3 transition-colors focus:bg-gray-100 focus:outline-none ${
                      item.className || "text-gray-700"
                    }`}
                  >
                    <item.icon className="w-4 h-4 flex-shrink-0" />
                    <span className="flex-1">{item.label}</span>
                  </button>
                ))}
              </div>
              
              {/* Bottom scroll indicator */}
              {canScrollDown && (
                <div className="absolute bottom-0 left-0 right-0 h-4 bg-gradient-to-t from-white to-transparent pointer-events-none z-10" />
              )}
            </div>
          </>
        )}
      </div>
{showReportModal && (
  <ReportPostModal
    isOpen={showReportModal}
    onClose={() => setShowReportModal(false)}
    postId={post.id}
    authorName={post.author?.name || post.author?.username}
  />
)}
      {/* Edit Post Modal */}
      {showEditModal && (
        <EditPostModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          post={post}
          onPostUpdated={(updatedPost) => {
            if (onPostUpdated) {
              onPostUpdated(updatedPost)
            }
            setShowEditModal(false)
          }}
        />
      )}

      {/* Delete Post Modal */}
      {showDeleteModal && (
        <DeletePostModal
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          post={post}
          onPostDeleted={() => {
            if (onPostDeleted) {
              onPostDeleted(post.id)
            }
            setShowDeleteModal(false)
          }}
        />
      )}
    </>
  )
}