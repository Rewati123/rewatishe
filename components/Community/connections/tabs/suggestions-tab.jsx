"use client"

import { Button } from "@/components/ui/button"
import { Sparkles } from "lucide-react"
import UserCardGrid from "../user-card-grid"

/**
 * Tab content for connection suggestions
 * Displays AI-powered suggestions with load more functionality
 */
export default function SuggestionsTab({
  suggestions = [],
  loading = false,
  aiLoading = false,
  hasMore = false,
  onConnect,
  onRemove,
  onClick,
  onGenerateAI,
  onLoadMore
}) {
  return (
    <div className="space-y-4">
      {/* AI Suggestions Button */}
      <div className="flex justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={onGenerateAI}
          disabled={aiLoading}
          className="gap-2"
        >
          <Sparkles className="h-4 w-4" />
          {aiLoading ? "Generating..." : "AI Suggestions"}
        </Button>
      </div>

      {/* Suggestions Grid */}
      <UserCardGrid
        users={suggestions}
        loading={loading}
        emptyMessage="No suggestions available. Try AI Suggestions!"
        onConnect={onConnect}
        onRemove={onRemove}
        onClick={onClick}
        showCloseButton={true}
      />

      {/* Load More Button */}
      {hasMore && suggestions.length > 0 && (
        <div className="flex justify-center pt-4">
          <Button
            variant="outline"
            onClick={onLoadMore}
            disabled={loading}
          >
            {loading ? "Loading..." : "Load More"}
          </Button>
        </div>
      )}
    </div>
  )
}
