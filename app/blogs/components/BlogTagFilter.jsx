"use client";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Tag } from "lucide-react";

/**
 * Tag filter for blog listing – toggleable tags.
 */
export default function BlogTagFilter({
  tags = [],
  activeTags = [],
  onToggle,
}) {
  if (!tags.length) return null;

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
        <Tag className="h-4 w-4" />
        Filter by Tags
      </h4>
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => {
          const isActive = activeTags.includes(tag.id);
          return (
            <button
              key={tag.id}
              onClick={() => onToggle(tag.id)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 border",
                isActive
                  ? "bg-purple-100 text-purple-700 border-purple-300"
                  : "bg-gray-50 text-gray-500 border-gray-200 hover:border-purple-200 hover:text-purple-600"
              )}
            >
              #{tag.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
