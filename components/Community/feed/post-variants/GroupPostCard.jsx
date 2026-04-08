"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { UsersRound, MessageCircle } from "lucide-react"
import { useRouter } from "next/navigation"

export default function GroupPostCard({ post, children }) {
  const router = useRouter()
  const group = post.group || post.community || {}
  const goGroup = () => {
    if (group?.slug) router.push(`/groups/${group.slug}`)
    else if (group?.id) router.push(`/groups/${group.id}`)
  }

  return (
    <Card className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 mb-4">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="cursor-pointer" onClick={goGroup}>
            <Avatar className="w-12 h-12 ring-2 ring-gray-100">
              <AvatarImage src={group.image_url || "/placeholder.svg"} />
              <AvatarFallback className="bg-gray-200 text-gray-700 font-medium">
                {(group.name || 'G').charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-900 text-sm cursor-pointer hover:underline" onClick={goGroup}>
                {group.name || 'Group'}
              </h3>
              <Badge className="bg-emerald-100 text-emerald-800 text-xs">Group</Badge>
            </div>
            {group.description && (
              <p className="text-xs text-gray-600 mt-0.5 line-clamp-1">{group.description}</p>
            )}
            <div className="flex items-center gap-3 mt-2 text-xs text-gray-600">
              {typeof group.members === 'number' && (
                <span className="flex items-center gap-1"><UsersRound className="w-3 h-3" /> {group.members} members</span>
              )}
              {typeof group.active_today === 'number' && (
                <span className="flex items-center gap-1"><MessageCircle className="w-3 h-3" /> {group.active_today} posts today</span>
              )}
            </div>
            <div className="mt-3 flex gap-2">
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={goGroup}>
                View Group
              </Button>
              <Button size="sm" variant="outline">Join</Button>
            </div>
          </div>
        </div>
        {children?.actions}
      </CardContent>
    </Card>
  )
}
