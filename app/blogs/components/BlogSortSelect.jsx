"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowUpDown } from "lucide-react";

/**
 * Sort dropdown for blog listing.
 */
export default function BlogSortSelect({ value = "published_at:desc", onSort }) {
  const options = [
    { value: "published_at:desc", label: "Newest First" },
    { value: "published_at:asc", label: "Oldest First" },
    { value: "view_count:desc", label: "Most Viewed" },
    { value: "like_count:desc", label: "Most Liked" },
    { value: "comment_count:desc", label: "Most Discussed" },
    { value: "title:asc", label: "Title A-Z" },
  ];

  return (
    <Select value={value} onValueChange={onSort}>
      <SelectTrigger className="w-[180px] rounded-full border-gray-200">
        <div className="flex items-center gap-2 text-sm">
          <ArrowUpDown className="h-3.5 w-3.5 text-gray-400" />
          <SelectValue placeholder="Sort by" />
        </div>
      </SelectTrigger>
      <SelectContent>
        {options.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
