"use client"

import { useState } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Users, UserCheck, UserX, Loader2 } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"

export default function PendingInvitationCard({ invitation, onAccept, onIgnore, isSender = false, loading = false, onClick }) {
  const [isAccepting, setIsAccepting] = useState(false)
  const [isIgnoring, setIsIgnoring] = useState(false)

  const handleAccept = async () => {
    setIsAccepting(true)
    try {
      await onAccept(invitation)
    } finally {
      setIsAccepting(false)
    }
  }

  const handleIgnore = async () => {
    setIsIgnoring(true)
    try {
      await onIgnore(invitation)
    } finally {
      setIsIgnoring(false)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-4">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-1/2" />
              <div className="flex gap-2 mt-3">
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-8 w-20" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={onClick}>
      <CardContent className="p-4">
        <div className="flex gap-4">
          <Avatar className="h-12 w-12">
            <AvatarImage src={invitation.avatar || invitation.avatar_url} />
            <AvatarFallback>{invitation.name?.charAt(0)}</AvatarFallback>
          </Avatar>

          <div className="flex-1">
            <h4 className="font-medium break-words">{invitation.name}</h4>
            <p className="text-sm text-gray-600 break-words">{invitation.headline}</p>
            
            {(invitation.city || invitation.state || invitation.country) && (
              <p className="text-xs text-gray-500 mt-1 break-words">
                {[invitation.city, invitation.state, invitation.country].filter(Boolean).join(', ')}
              </p>
            )}

            {invitation.mutualConnections > 0 && (
              <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                <Users className="h-3 w-3" />
                <span>{invitation.mutualConnections} mutual connections</span>
              </div>
            )}
            <p className="text-xs text-gray-500 mt-1">{invitation.time}</p>

            <div className="flex gap-2 mt-3">
              {isSender ? (
                <span className="text-sm font-semibold text-yellow-500">Pending</span>
              ) : (
                <>
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleAccept()
                    }}
                    disabled={isAccepting}
                    className="bg-pink-600 hover:bg-pink-700"
                  >
                    {isAccepting ? (
                      <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    ) : (
                      <UserCheck className="h-4 w-4 mr-1" />
                    )}
                    {isAccepting ? "Accepting..." : "Accept"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleIgnore()
                    }}
                    disabled={isIgnoring}
                  >
                    {isIgnoring ? (
                      <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    ) : (
                      <UserX className="h-4 w-4 mr-1" />
                    )}
                    {isIgnoring ? "Ignoring..." : "Ignore"}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
