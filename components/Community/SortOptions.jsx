"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ChevronDown, Sparkles, Clock } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

export default function SortOptions({ onSortChange }) {
  const [sortBy, setSortBy] = useState("top")

  const handleSortChange = (option) => {
    setSortBy(option)
    if (onSortChange) {
      onSortChange(option)
    }
  }

  return (
    <Card className="mb-4">
      <div className="px-4 py-3 flex items-center justify-between border-b">
        <div className="h-[1px] flex-1 bg-gray-200"></div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-2 mx-4 text-gray-600">
              {sortBy === "top" ? <Sparkles className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
              <span className="font-medium">Sort by: {sortBy === "top" ? "Top" : "Recent"}</span>
              <ChevronDown className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleSortChange("top")} className="gap-2">
              <Sparkles className="h-4 w-4" />
              <span>Top</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleSortChange("recent")} className="gap-2">
              <Clock className="h-4 w-4" />
              <span>Recent</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="h-[1px] flex-1 bg-gray-200"></div>
      </div>
    </Card>
  )
}
