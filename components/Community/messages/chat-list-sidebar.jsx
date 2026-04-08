"use client"

import { useState } from "react"
import { useMessageStore } from "@/stores/community/message-store"
import useAuthStore from "@/stores/authStore"
import { debounce } from "@/utils/chat-utils"
import LoadingSpinner from "@/components/ui/loading-spinner"
import ConversationItem from "./conversation-item"

/**
 * ChatListSidebar - Shows list of conversations
 */
export default function ChatListSidebar() {
  const { user } = useAuthStore()
  const {
    conversations,
    currentConversation,
    loading,
    searchQuery,
    unreadCount,
    isMobileView,
    selectConversation,
    searchConversations,
    loadConversations,
  } = useMessageStore()

  const [localSearchQuery, setLocalSearchQuery] = useState("")

  // Debounced search function
  const debouncedSearch = debounce((query) => {
    searchConversations(query)
  }, 300)

  // Handle search input
  const handleSearchChange = (e) => {
    const query = e.target.value
    setLocalSearchQuery(query)
    debouncedSearch(query)
  }

  // Clear search
  const clearSearch = () => {
    setLocalSearchQuery("")
    searchConversations("")
  }

  // Refresh conversations
  const handleRefresh = () => {
    loadConversations(searchQuery)
  }

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-semibold text-gray-900">
            Messages
            {unreadCount > 0 && (
              <span className="ml-2 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-red-500 rounded-full">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </h1>

          {/* Refresh Button */}
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
            title="Refresh conversations"
          >
            <svg
              className={`w-5 h-5 ${loading ? "animate-spin" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
          <input
            type="text"
            value={localSearchQuery}
            onChange={handleSearchChange}
            placeholder="Search conversations..."
            className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {localSearchQuery && (
            <button onClick={clearSearch} className="absolute inset-y-0 right-0 pr-3 flex items-center">
              <svg
                className="w-5 h-5 text-gray-400 hover:text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto">
        {loading && conversations.length === 0 ? (
          <div className="flex items-center justify-center h-32">
            <LoadingSpinner />
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-gray-500">
            <svg className="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
            <p className="text-sm">{searchQuery ? "No conversations found" : "No messages yet"}</p>
            {searchQuery && (
              <button onClick={clearSearch} className="mt-2 text-blue-600 hover:text-blue-700 text-sm">
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {conversations.map((conversation) => (
              <ConversationItem
                key={conversation.conversation_id}
                conversation={conversation}
                isSelected={currentConversation?.conversation_id === conversation.conversation_id}
                currentUserId={user?.id}
                onClick={() => selectConversation(conversation)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
