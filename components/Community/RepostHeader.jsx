"use client"

import { Repeat2 } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export default function RepostHeader({ reposter, originalAuthor }) {
  return (
    <div className="flex items-center px-4 pt-3 pb-1 text-sm text-gray-600">
      <Repeat2 className="w-4 h-4 mr-2 text-gray-500" />
      <span>{reposter?.name || "Someone"} reposted this</span>
      
      {originalAuthor && (
        <div className="ml-4 flex items-center">
          <Avatar className="w-5 h-5 mr-2">
            <AvatarImage src={originalAuthor?.avatar} />
            <AvatarFallback className="text-xs font-medium">
              {originalAuthor?.name?.charAt(0) || "O"}
            </AvatarFallback>
          </Avatar>
          <span className="text-xs">{originalAuthor?.name}</span>
          {originalAuthor?.headline && (
            <span className="text-xs text-gray-500 ml-1">
              • {originalAuthor.headline.split('|')[0].trim()}
            </span>
          )}
        </div>
      )}
    </div>
  )
}