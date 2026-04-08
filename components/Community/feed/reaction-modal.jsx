"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import useFeedStore from "@/stores/community/feed-store"
import { sortReactionsByCount } from "@/lib/utils/community/feed-utils"
import LoadingSpinner from "@/components/ui/loading-spinner"

/**
 * ReactionModal Component
 * Shows who reacted to a post with different reaction types
 */
export default function ReactionModal() {
  const { reactionsModal, hideReactionsModal } = useFeedStore()
  const { open, reactions, loading } = reactionsModal

  if (!open) return null

  const sortedReactions = sortReactionsByCount(reactions)
  const totalReactions = sortedReactions.reduce((sum, r) => sum + r.count, 0)

  return (
    <Dialog open={open} onOpenChange={hideReactionsModal}>
      <DialogContent className="sm:max-w-md max-h-[80vh] overflow-hidden h-screen md:h-auto md:max-h-[80vh] md:rounded-lg rounded-none">
        <DialogHeader>
          <DialogTitle>Reactions ({totalReactions})</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner />
          </div>
        ) : (
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="grid w-full grid-cols-auto">
              <TabsTrigger value="all" className="flex items-center space-x-2">
                <span>All</span>
                <span className="text-xs bg-gray-200 px-2 py-1 rounded-full">{totalReactions}</span>
              </TabsTrigger>

              {sortedReactions.map(({ type, count, info }) => (
                <TabsTrigger key={type} value={type} className="flex items-center space-x-2">
                  <span>{info.emoji}</span>
                  <span className="text-xs bg-gray-200 px-2 py-1 rounded-full">{count}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            <div className="mt-4 max-h-96 overflow-y-auto">
              {/* All Reactions Tab */}
              <TabsContent value="all" className="space-y-3">
                {sortedReactions.map(({ type, users, info }) =>
                  users.map((user) => (
                    <div key={`${type}-${user.userId}`} className="flex items-center space-x-3">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={user.userAvatar || "/placeholder.svg"} alt={user.userName} />
                        <AvatarFallback>{user.userName?.charAt(0) || "U"}</AvatarFallback>
                      </Avatar>

                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-gray-900 truncate">{user.userName}</p>
                        {user.userHeadline && <p className="text-xs text-gray-600 truncate">{user.userHeadline}</p>}
                      </div>

                      <div className="flex items-center space-x-2">
                        <span className="text-lg">{info.emoji}</span>
                        <span className="text-xs text-gray-500">{info.label}</span>
                      </div>
                    </div>
                  )),
                )}
              </TabsContent>

              {/* Individual Reaction Type Tabs */}
              {sortedReactions.map(({ type, users, info }) => (
                <TabsContent key={type} value={type} className="space-y-3">
                  {users.map((user) => (
                    <div key={user.userId} className="flex items-center space-x-3">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={user.userAvatar || "/placeholder.svg"} alt={user.userName} />
                        <AvatarFallback>{user.userName?.charAt(0) || "U"}</AvatarFallback>
                      </Avatar>

                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-gray-900 truncate">{user.userName}</p>
                        {user.userHeadline && <p className="text-xs text-gray-600 truncate">{user.userHeadline}</p>}
                      </div>

                      <span className="text-lg">{info.emoji}</span>
                    </div>
                  ))}
                </TabsContent>
              ))}
            </div>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  )
}
