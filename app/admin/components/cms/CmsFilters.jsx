"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, X, RefreshCw } from "lucide-react";
import { CMS_CONTENT_TYPES, CMS_CONTENT_STATUSES } from "@/lib/schemas/cms-schema";

export default function CmsFilters({
  filters,
  onFilterChange,
  onSearch,
  onReset,
  onRefresh,
  categories = [],
  isLoading = false,
}) {
  const hasActiveFilters =
    filters.search ||
    filters.type ||
    filters.status ||
    filters.category_id;

  return (
    <div className="flex flex-wrap gap-2 items-center">
      {/* Search */}
      <div className="relative flex-1 min-w-[180px] max-w-xs">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search content..."
          className="pl-8 h-9"
          value={filters.search ?? ""}
          onChange={(e) => onFilterChange("search", e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onSearch()}
        />
        {filters.search && (
          <button
            className="absolute right-2 top-2.5 text-muted-foreground hover:text-foreground"
            onClick={() => onFilterChange("search", "")}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Type */}
      <Select
        value={filters.type ?? "all"}
        onValueChange={(v) => onFilterChange("type", v === "all" ? undefined : v)}
      >
        <SelectTrigger className="w-[130px] h-9">
          <SelectValue placeholder="Type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Types</SelectItem>
          {Object.values(CMS_CONTENT_TYPES).map((t) => (
            <SelectItem key={t} value={t} className="capitalize">
              {t}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Status */}
      <Select
        value={filters.status ?? "all"}
        onValueChange={(v) => onFilterChange("status", v === "all" ? undefined : v)}
      >
        <SelectTrigger className="w-[130px] h-9">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Status</SelectItem>
          {Object.values(CMS_CONTENT_STATUSES).map((s) => (
            <SelectItem key={s} value={s} className="capitalize">
              {s}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Category */}
      {categories.length > 0 && (
        <Select
          value={filters.category_id ?? "all"}
          onValueChange={(v) =>
            onFilterChange("category_id", v === "all" ? undefined : v)
          }
        >
          <SelectTrigger className="w-[150px] h-9">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Sort */}
      <Select
        value={filters.order_by ?? "created_at"}
        onValueChange={(v) => onFilterChange("order_by", v)}
      >
        <SelectTrigger className="w-[140px] h-9">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="created_at">Newest</SelectItem>
          <SelectItem value="published_at">Published</SelectItem>
          <SelectItem value="updated_at">Updated</SelectItem>
          <SelectItem value="view_count">Most Viewed</SelectItem>
          <SelectItem value="like_count">Most Liked</SelectItem>
        </SelectContent>
      </Select>

      {/* Action buttons */}
      <Button variant="outline" size="sm" onClick={onSearch} className="h-9">
        <Search className="h-4 w-4 mr-1" /> Search
      </Button>

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={onReset} className="h-9">
          <X className="h-4 w-4 mr-1" /> Reset
        </Button>
      )}

      <Button
        variant="ghost"
        size="icon"
        onClick={onRefresh}
        className="h-9 w-9"
        disabled={isLoading}
      >
        <RefreshCw
          className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
        />
      </Button>
    </div>
  );
}
