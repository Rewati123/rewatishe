/**
 * ListingCategorySelector Component
 * Hierarchical category selector for listing creation/editing
 * Supports single primary category + multiple secondary categories
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Search, X, Tags, Check, Star, ChevronDown } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { useCategoriesStore } from '@/stores/categoriesStore'

/**
 * ListingCategorySelector Component
 * @param {Object} props
 * @param {Array<{category_id: string, is_primary: boolean}>} props.selectedCategories - Currently selected categories
 * @param {Function} props.onSelectionChange - Callback when selection changes
 * @param {number} props.maxCategories - Maximum categories allowed (default 10)
 * @param {boolean} props.disabled - Whether the selector is disabled
 * @param {string} props.error - Error message to display
 */
export default function ListingCategorySelector({
  selectedCategories = [],
  onSelectionChange = () => {},
  maxCategories = 10,
  disabled = false,
  error = null,
}) {
  const [searchTerm, setSearchTerm] = useState('')
  const [openCategories, setOpenCategories] = useState(new Set())
  const [localSelection, setLocalSelection] = useState(selectedCategories)
  const [hasFetched, setHasFetched] = useState(false)

  // Zustand store
  const categories = useCategoriesStore((state) => state.categories)
  const isLoading = useCategoriesStore((state) => state.isLoading)
  const storeError = useCategoriesStore((state) => state.error)
  const fetchCategories = useCategoriesStore((state) => state.fetchCategories)

  // Root categories
  const rootCategories = useMemo(
    () => categories.filter((c) => !c.parent_id),
    [categories]
  )

  const getCategoriesByParent = useCallback(
    (parentId) => categories.filter((c) => c.parent_id === parentId),
    [categories]
  )

  const getCategoryById = useCallback(
    (categoryId) => categories.find((c) => c.category_id === categoryId),
    [categories]
  )

  // Fetch on mount
  useEffect(() => {
    if (!hasFetched && categories.length === 0 && !isLoading) {
      setHasFetched(true)
      fetchCategories({ status: 'A', limit: 500 })
        .catch((err) => console.error('Fetch error:', err))
    }
  }, [hasFetched, categories.length, isLoading, fetchCategories])

  // Sync external selection
  useEffect(() => {
    setLocalSelection(selectedCategories)
  }, [selectedCategories])

  // Filter by search
  const filteredCategories = useMemo(() => {
    if (!searchTerm.trim()) return categories
    const search = searchTerm.toLowerCase()
    return categories.filter(
      (cat) =>
        cat.category?.toLowerCase().includes(search) ||
        cat.description?.toLowerCase().includes(search) ||
        cat.seo_name?.toLowerCase().includes(search)
    )
  }, [categories, searchTerm])

  const categoryTree = useMemo(
    () => (searchTerm.trim() ? filteredCategories : rootCategories),
    [filteredCategories, rootCategories, searchTerm]
  )

  const isSelected = useCallback(
    (categoryId) => localSelection.some((sel) => sel.category_id === categoryId),
    [localSelection]
  )

  const isPrimary = useCallback(
    (categoryId) =>
      localSelection.find((s) => s.category_id === categoryId)?.is_primary === true,
    [localSelection]
  )

  const toggleCategory = useCallback(
    (categoryId) => {
      if (disabled) return
      setLocalSelection((prev) => {
        const exists = prev.find((s) => s.category_id === categoryId)
        if (exists) return prev.filter((s) => s.category_id !== categoryId)
        if (prev.length >= maxCategories) return prev
        return [...prev, { category_id: categoryId, is_primary: prev.length === 0 }]
      })
    },
    [disabled, maxCategories]
  )

  const setPrimary = useCallback(
    (categoryId) => {
      if (disabled) return
      setLocalSelection((prev) =>
        prev.map((sel) => ({ ...sel, is_primary: sel.category_id === categoryId }))
      )
    },
    [disabled]
  )

  const removeCategory = useCallback(
    (categoryId) => {
      if (disabled) return
      setLocalSelection((prev) => {
        const filtered = prev.filter((s) => s.category_id !== categoryId)
        if (filtered.length > 0 && !filtered.some((s) => s.is_primary)) {
          filtered[0].is_primary = true
        }
        return filtered
      })
    },
    [disabled]
  )

  const clearAll = useCallback(() => {
    if (disabled) return
    setLocalSelection([])
  }, [disabled])

  const toggleOpen = useCallback((categoryId) => {
    setOpenCategories((prev) => {
      const next = new Set(prev)
      next.has(categoryId) ? next.delete(categoryId) : next.add(categoryId)
      return next
    })
  }, [])

  // Notify parent
  useEffect(() => {
    const localStr = JSON.stringify(
      localSelection
        .map((s) => ({ category_id: s.category_id, is_primary: s.is_primary }))
        .sort((a, b) => a.category_id.localeCompare(b.category_id))
    )
    const propStr = JSON.stringify(
      (selectedCategories || [])
        .map((s) => ({ category_id: s.category_id, is_primary: s.is_primary }))
        .sort((a, b) => a.category_id.localeCompare(b.category_id))
    )
    if (localStr !== propStr) onSelectionChange(localSelection)
  }, [localSelection, selectedCategories, onSelectionChange])

  const selectedCategoriesWithDetails = useMemo(
    () =>
      localSelection
        .map((sel) => {
          const cat = getCategoryById(sel.category_id)
          return cat ? { ...sel, ...cat } : sel
        })
        .filter(Boolean),
    [localSelection, getCategoryById]
  )

  // Recursive category row renderer
  const renderCategoryItem = (category, depth = 0) => {
    const children = getCategoriesByParent(category.category_id)
    const hasChildren = children.length > 0
    const isOpen = openCategories.has(category.category_id)
    const selected = isSelected(category.category_id)
    const primary = isPrimary(category.category_id)

    // The clickable row content (shared for both cases)
    const rowInner = (
      <div
        className={`
          flex items-center gap-2 px-2 py-1.5 rounded-md transition-colors w-full min-w-0
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          ${
            selected
              ? primary
                ? 'bg-yellow-50 border border-yellow-400'
                : 'bg-primary/10 border border-primary'
              : 'hover:bg-muted border border-transparent'
          }
        `}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
      >
        {/* Chevron toggle or spacer */}
        {hasChildren && !searchTerm.trim() ? (
          <CollapsibleTrigger asChild>
            <button
              type="button"
              onClick={(e) => e.stopPropagation()}
              className="shrink-0 p-0.5 rounded hover:bg-muted/80 transition-colors"
              disabled={disabled}
            >
              <ChevronDown
                className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${
                  isOpen ? 'rotate-0' : '-rotate-90'
                }`}
              />
            </button>
          </CollapsibleTrigger>
        ) : (
          <div className="w-5 shrink-0" />
        )}

        {/* Checkbox */}
        <div
          onClick={() => toggleCategory(category.category_id)}
          className={`
            shrink-0 h-4 w-4 rounded border-2 flex items-center justify-center transition-colors
            ${selected ? 'bg-primary border-primary' : 'border-muted-foreground hover:border-primary'}
          `}
        >
          {selected && <Check className="h-2.5 w-2.5 text-white" />}
        </div>

        {/* Label + description */}
        <div
          className="flex-1 min-w-0 overflow-hidden"
          onClick={() => toggleCategory(category.category_id)}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-sm font-medium truncate">{category.category}</span>
            {primary && (
              <Badge
                variant="secondary"
                className="text-xs bg-yellow-200 text-yellow-800 shrink-0 px-1 py-0"
              >
                <Star className="h-2.5 w-2.5 mr-0.5" />
                Primary
              </Badge>
            )}
            {category.product_count > 0 && (
              <span className="text-xs text-muted-foreground shrink-0">
                ({category.product_count})
              </span>
            )}
          </div>
          {category.description && depth === 0 && (
            <p className="text-xs text-muted-foreground truncate max-w-[250px] leading-tight">
              {category.description}
            </p>
          )}
        </div>

        {/* Set as primary */}
        {selected && !primary && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              setPrimary(category.category_id)
            }}
            className="text-xs h-6 px-2 shrink-0"
            disabled={disabled}
          >
            Set Primary
          </Button>
        )}
      </div>
    )

    // Leaf node (no children) or flat search result → plain row
    if (!hasChildren || searchTerm.trim()) {
      return (
        <div key={category.category_id} className="w-full">
          {rowInner}
        </div>
      )
    }

    // Parent node → wrap in shadcn Collapsible
    return (
      <Collapsible
        key={category.category_id}
        open={isOpen}
        onOpenChange={() => toggleOpen(category.category_id)}
        className="w-full"
      >
        {rowInner}
        <CollapsibleContent className="w-full">
          <div className="w-full mt-0.5 space-y-0.5">
            {children.map((child) => renderCategoryItem(child, depth + 1))}
          </div>
        </CollapsibleContent>
      </Collapsible>
    )
  }

  return (
    <div className="space-y-4 max-w-full">
      {/* Selected badges */}
      {selectedCategoriesWithDetails.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">
              Selected ({selectedCategoriesWithDetails.length}/{maxCategories})
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearAll}
              className="text-xs h-7"
              disabled={disabled}
            >
              Clear All
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {selectedCategoriesWithDetails.map((cat) => (
              <Badge
                key={cat.category_id}
                variant={cat.is_primary ? 'default' : 'secondary'}
                className={`flex items-center gap-1 pr-1 ${
                  cat.is_primary ? 'bg-yellow-500 hover:bg-yellow-600' : ''
                }`}
              >
                {cat.is_primary && <Star className="h-3 w-3" />}
                <span className="max-w-[120px] truncate">
                  {cat.category || cat.category_id}
                </span>
                <button
                  type="button"
                  onClick={() => removeCategory(cat.category_id)}
                  className="ml-0.5 hover:bg-black/10 rounded-full p-0.5"
                  disabled={disabled}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
          {!selectedCategoriesWithDetails.some((c) => c.is_primary) && (
            <p className="text-xs text-amber-600">Please select a primary category</p>
          )}
        </div>
      )}

      {/* Error */}
      {(error || storeError) && (
        <p className="text-sm text-red-600">{error || storeError}</p>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search categories..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
          disabled={disabled}
        />
      </div>

      {/* Tree */}
      <ScrollArea className="h-[320px] border rounded-md">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-4 w-4 rounded" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : categoryTree.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Tags className="h-10 w-10 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">
              {searchTerm ? 'No categories match your search' : 'No categories found'}
            </p>
          </div>
        ) : (
          <div className="p-2 space-y-0.5">
            {categoryTree.map((category) => renderCategoryItem(category))}
          </div>
        )}
      </ScrollArea>

      {/* Footer */}
      <p className="text-xs text-muted-foreground">
        Select up to {maxCategories} categories. The primary category is used for main
        classification.{' '}
        {!isLoading &&
          `${filteredCategories.length} categor${
            filteredCategories.length !== 1 ? 'ies' : 'y'
          } available.`}
      </p>
    </div>
  )
}