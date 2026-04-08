/**
 * CategorySelector Component
 * Search and select categories for discount/BOGO linking
 * Supports multi-select with hierarchical category display
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Search, X, Tags, Check, ChevronRight } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useCategoriesStore } from '@/stores/categoriesStore'

/**
 * CategorySelector Component
 * @param {Object} props
 * @param {Array<string>} props.selectedCategoryIds - Currently selected category IDs
 * @param {Function} props.onSelectionChange - Callback when selection changes
 * @param {string} props.label - Optional label for the selector
 * @param {string} props.placeholder - Optional placeholder text
 */
export default function CategorySelector({
  selectedCategoryIds = [],
  onSelectionChange = () => {},
  label = 'Categories',
  placeholder = 'Search categories...',
}) {
  const [searchTerm, setSearchTerm] = useState('')
  const [localSelectedIds, setLocalSelectedIds] = useState(new Set(selectedCategoryIds))
  const [hasFetched, setHasFetched] = useState(false)

  // Zustand store
  const categories = useCategoriesStore((state) => state.categories)
  const isLoading = useCategoriesStore((state) => state.isLoading)
  const fetchCategories = useCategoriesStore((state) => state.fetchCategories)

  // Fetch categories on mount
  useEffect(() => {
    if (!hasFetched && categories.length === 0 && !isLoading) {
      setHasFetched(true)
      fetchCategories({ status: 'A', limit: 500 })
    }
  }, [hasFetched, categories.length, isLoading, fetchCategories])

  // Sync with external selection
  useEffect(() => {
    setLocalSelectedIds(new Set(selectedCategoryIds))
  }, [selectedCategoryIds])

  // Filter categories by search term
  const filteredCategories = useMemo(() => {
    if (!searchTerm.trim()) return categories

    const search = searchTerm.toLowerCase()
    return categories.filter(cat =>
      cat.category?.toLowerCase().includes(search) ||
      cat.description?.toLowerCase().includes(search) ||
      cat.seo_name?.toLowerCase().includes(search)
    )
  }, [categories, searchTerm])

  // Toggle category selection
  const toggleCategory = useCallback((categoryId) => {
    setLocalSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(categoryId)) {
        next.delete(categoryId)
      } else {
        next.add(categoryId)
      }
      return next
    })
  }, [])

  // Remove from selection
  const removeCategory = useCallback((categoryId) => {
    setLocalSelectedIds(prev => {
      const next = new Set(prev)
      next.delete(categoryId)
      return next
    })
  }, [])

  // Clear all selections
  const clearAll = useCallback(() => {
    setLocalSelectedIds(new Set())
  }, [])

  // Get selected categories details
  const selectedCategories = useMemo(() => {
    return categories.filter(cat => localSelectedIds.has(cat.category_id))
  }, [categories, localSelectedIds])

  // Notify parent when local selection changes
  useEffect(() => {
    try {
      const localArr = Array.from(localSelectedIds || [])
      const propArr = Array.isArray(selectedCategoryIds) ? selectedCategoryIds : []

      // Quick equality check (order-insensitive)
      if (localArr.length === propArr.length) {
        const sortedLocal = [...localArr].sort()
        const sortedProp = [...propArr].sort()
        const same = sortedLocal.every((v, i) => v === sortedProp[i])
        if (same) return
      }

      onSelectionChange(localArr)
    } catch (err) {
      console.error('CategorySelector: failed to notify parent selection change', err)
    }
  }, [localSelectedIds, selectedCategoryIds, onSelectionChange])

  // Build category path for display
  const getCategoryPath = useCallback((category) => {
    if (!category.parent_id || category.level === 0) {
      return category.category
    }
    const parent = categories.find(c => c.category_id === category.parent_id)
    if (parent) {
      return `${parent.category} → ${category.category}`
    }
    return category.category
  }, [categories])

  return (
    <div className="space-y-4">
      {/* Selected categories summary */}
      {selectedCategories.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">
              Selected {label} ({selectedCategories.length})
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAll}
              className="text-xs"
            >
              Clear All
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedCategories.map(cat => (
              <Badge
                key={cat.category_id}
                variant="secondary"
                className="flex items-center gap-1 pr-1"
              >
                <span className="max-w-[200px] truncate">{cat.category}</span>
                <button
                  onClick={() => removeCategory(cat.category_id)}
                  className="ml-1 hover:bg-muted rounded-full p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Search input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder={placeholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Categories list */}
      <ScrollArea className="h-[250px] border rounded-md">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-5 w-5 rounded" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Tags className="h-12 w-12 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">
              {searchTerm ? 'No categories match your search' : 'No categories found'}
            </p>
          </div>
        ) : (
          <div className="p-2 space-y-1">
            {filteredCategories.map(category => {
              const isSelected = localSelectedIds.has(category.category_id)
              const categoryPath = getCategoryPath(category)
              const hasParent = category.level > 0 && category.parent_id

              return (
                <div
                  key={category.category_id}
                  onClick={() => toggleCategory(category.category_id)}
                  className={`
                    flex items-center gap-3 p-3 rounded-md transition-colors cursor-pointer
                    ${isSelected
                      ? 'bg-primary/10 border border-primary'
                      : 'hover:bg-muted border border-transparent'
                    }
                  `}
                >
                  {/* Checkbox indicator */}
                  <div className={`
                    flex-shrink-0 h-5 w-5 rounded border-2 flex items-center justify-center
                    ${isSelected
                      ? 'bg-primary border-primary'
                      : 'border-muted-foreground'
                    }
                  `}>
                    {isSelected && <Check className="h-3 w-3 text-white" />}
                  </div>

                  {/* Category icon */}
                  <div className="flex-shrink-0 h-10 w-10 rounded bg-muted flex items-center justify-center">
                    <Tags className="h-5 w-5 text-muted-foreground" />
                  </div>

                  {/* Category details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground truncate">
                        {category.category}
                      </p>
                      {category.product_count > 0 && (
                        <Badge variant="outline" className="text-xs shrink-0">
                          {category.product_count} products
                        </Badge>
                      )}
                    </div>
                    {hasParent && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <ChevronRight className="h-3 w-3" />
                        <span className="truncate">{categoryPath}</span>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </ScrollArea>

      {/* Results info */}
      <div className="text-xs text-muted-foreground">
        {isLoading
          ? 'Loading categories...'
          : `${filteredCategories.length} categor${filteredCategories.length !== 1 ? 'ies' : 'y'} available`
        }
      </div>
    </div>
  )
}
