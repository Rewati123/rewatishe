"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import useCmsStore from "@/stores/cms-store";
import BlogCard from "./components/BlogCard";
import BlogFeaturedCard from "./components/BlogFeaturedCard";
import BlogSearch from "./components/BlogSearch";
import BlogCategoryFilter from "./components/BlogCategoryFilter";
import BlogTagFilter from "./components/BlogTagFilter";
import BlogPagination from "./components/BlogPagination";
import BlogSortSelect from "./components/BlogSortSelect";
import {
  BlogListSkeleton,
  BlogFeaturedSkeleton,
} from "./components/BlogSkeletons";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const POSTS_PER_PAGE = 9;

export default function BlogsPage() {
  const {
    items,
    contentMeta,
    isFetching,
    categories,
    tags,
    fetchContents,
    fetchCategories,
    fetchTags,
  } = useCmsStore();

  // Filters state
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [activeTags, setActiveTags] = useState([]);
  const [sort, setSort] = useState("published_at:desc");
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Parse sort value
  const [orderBy, ascending] = useMemo(() => {
    const [field, dir] = sort.split(":");
    return [field, dir === "asc"];
  }, [sort]);

  // Load categories & tags on mount
  useEffect(() => {
    fetchCategories();
    fetchTags();
  }, [fetchCategories, fetchTags]);

  // Fetch posts whenever filters change
  useEffect(() => {
    fetchContents({
      type: "post",
      status: "published",
      search: search || undefined,
      category_id: categoryId || undefined,
      tag_ids: activeTags.length > 0 ? activeTags : undefined,
      order_by: orderBy,
      ascending,
      page,
      limit: POSTS_PER_PAGE,
    });
  }, [fetchContents, search, categoryId, activeTags, orderBy, ascending, page]);

  // Handlers
  const handleSearch = useCallback((val) => {
    setSearch(val);
    setPage(1);
  }, []);

  const handleCategorySelect = useCallback((id) => {
    setCategoryId(id);
    setPage(1);
  }, []);

  const handleTagToggle = useCallback((tagId) => {
    setActiveTags((prev) => {
      const next = prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : [...prev, tagId];
      return next;
    });
    setPage(1);
  }, []);

  const handleSort = useCallback((val) => {
    setSort(val);
    setPage(1);
  }, []);

  const handlePageChange = useCallback((p) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleClearAll = useCallback(() => {
    setSearch("");
    setCategoryId("");
    setActiveTags([]);
    setSort("published_at:desc");
    setPage(1);
  }, []);

  const hasFilters =
    search ||
    categoryId ||
    activeTags.length > 0 ||
    sort !== "published_at:desc";

  // Separate featured post (first page, no filters)
  const featuredPost =
    !hasFilters && page === 1 ? items.find((p) => p.is_featured) : null;
  const regularPosts = featuredPost
    ? items.filter((p) => p.id !== featuredPost.id)
    : items;

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50/50 via-white to-purple-50/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
        {/* Header */}
        <header className="text-center mb-8 sm:mb-12">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-purple-700 mb-3">
            Sheconomy Blog
          </h1>
          <p className="text-base sm:text-lg text-gray-600 mb-4 max-w-2xl mx-auto">
            Insights, stories, and resources for women building a new economy
          </p>
          <div className="w-24 h-1 bg-gradient-to-r from-pink-500 to-purple-600 mx-auto rounded-full" />
        </header>

        {/* Search + Sort Bar */}
        <div className="flex flex-col sm:flex-row items-center gap-3 mb-6">
          <BlogSearch value={search} onSearch={handleSearch} />

          <div className="flex items-center gap-2">
            <BlogSortSelect value={sort} onSort={handleSort} />

            {/* Mobile filter toggle */}
            <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="lg:hidden rounded-full gap-2"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filters
                  {(categoryId || activeTags.length > 0) && (
                    <span className="bg-purple-600 text-white text-[10px] rounded-full h-4 w-4 flex items-center justify-center">
                      {(categoryId ? 1 : 0) + activeTags.length}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-80">
                <SheetHeader>
                  <SheetTitle>Filters</SheetTitle>
                </SheetHeader>
                <div className="mt-6 space-y-6">
                  <BlogCategoryFilter
                    categories={categories}
                    activeCategory={categoryId}
                    onSelect={(id) => {
                      handleCategorySelect(id);
                    }}
                  />
                  <BlogTagFilter
                    tags={tags}
                    activeTags={activeTags}
                    onToggle={handleTagToggle}
                  />
                  {hasFilters && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleClearAll}
                      className="gap-2 text-gray-500"
                    >
                      <X className="h-4 w-4" /> Clear all filters
                    </Button>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Desktop Category Filter */}
        <div className="hidden lg:block mb-6">
          <BlogCategoryFilter
            categories={categories}
            activeCategory={categoryId}
            onSelect={handleCategorySelect}
          />
        </div>

        {/* Desktop Tag Filter */}
        {tags.length > 0 && (
          <div className="hidden lg:block mb-8">
            <BlogTagFilter
              tags={tags}
              activeTags={activeTags}
              onToggle={handleTagToggle}
            />
          </div>
        )}

        {/* Active Filters Summary */}
        {hasFilters && (
          <div className="flex items-center gap-2 mb-6 flex-wrap">
            <span className="text-sm text-gray-500">Showing:</span>
            {search && (
              <FilterChip
                label={`"${search}"`}
                onRemove={() => setSearch("")}
              />
            )}
            {categoryId && (
              <FilterChip
                label={
                  categories.find((c) => c.id === categoryId)?.name ||
                  "Category"
                }
                onRemove={() => setCategoryId("")}
              />
            )}
            {activeTags.map((tid) => {
              const tag = tags.find((t) => t.id === tid);
              return tag ? (
                <FilterChip
                  key={tid}
                  label={`#${tag.name}`}
                  onRemove={() => handleTagToggle(tid)}
                />
              ) : null;
            })}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearAll}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              Clear all
            </Button>
          </div>
        )}

        {/* Featured Post */}
        {featuredPost && (
          <div className="mb-12 lg:mb-16">
            {isFetching ? (
              <BlogFeaturedSkeleton />
            ) : (
              <BlogFeaturedCard post={featuredPost} />
            )}
          </div>
        )}

        {/* Blog Grid */}
        {isFetching && items.length === 0 ? (
          <BlogListSkeleton count={POSTS_PER_PAGE} />
        ) : regularPosts.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-5xl mb-4">🔍</p>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              No articles found
            </h3>
            <p className="text-gray-500 mb-4">
              {hasFilters
                ? "Try adjusting your search or filters"
                : "Blog posts will appear here once published"}
            </p>
            {hasFilters && (
              <Button
                variant="outline"
                onClick={handleClearAll}
                className="rounded-full"
              >
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 mb-12">
              {regularPosts.map((post) => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>

            {/* Pagination */}
            <BlogPagination
              meta={contentMeta}
              onPageChange={handlePageChange}
            />
          </>
        )}

        {/* Loading overlay for subsequent fetches */}
        {isFetching && items.length > 0 && (
          <div className="fixed inset-0 bg-white/50 z-50 flex items-center justify-center pointer-events-none">
            <div className="bg-white rounded-full shadow-lg px-6 py-3 flex items-center gap-3">
              <div className="h-5 w-5 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm text-gray-600">Loading...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Small filter chip with remove button */
function FilterChip({ label, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-medium">
      {label}
      <button onClick={onRemove} className="hover:text-purple-900 ml-1">
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}
