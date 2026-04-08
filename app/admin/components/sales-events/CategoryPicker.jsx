"use client";

import { useEffect, useState,  useRef } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search, X, ChevronRight, ChevronDown } from "lucide-react";
import { useSaleEventStore, usePickerLoading } from "@/stores/sales.event-store";

/**
 * CategoryPicker — multi-select hierarchical category picker.
 *
 * Used when creating an offer with applies_to='category'.
 *
 * Props:
 *   selected       — string[] of selected category_id values (TEXT)
 *   onChange       — (newSelected: string[]) => void
 *   offerId        — UUID | null — if provided, pre-loads already attached categories
 *   flatMode       — boolean (default false) — show all categories in flat list (no tree)
 */
export default function CategoryPicker({ selected = [], onChange, offerId, flatMode = false }) {
  const {
    categories,
    offerCategories,
    fetchAllActiveCategories,
    fetchCategories,
    fetchOfferCategories,
    clearPickerState,
  } = useSaleEventStore();
  const loading = usePickerLoading();

  const preloadedRef = useRef(false);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState({});

  // Load categories once
  useEffect(() => {
    if (flatMode) {
      fetchAllActiveCategories();
    } else {
      fetchCategories({ parentId: null, status: "A" }); // top-level
    }
    if (offerId) {
      fetchOfferCategories(offerId);
    }
    return () => clearPickerState();
  }, [offerId, flatMode]);

  // Pre-select already-attached categories when editing (run once only)
  useEffect(() => {
    if (!preloadedRef.current && offerCategories.length > 0 && selected.length === 0) {
      preloadedRef.current = true;
      onChange?.(offerCategories.map((c) => c.category_id));
    }
  }, [offerCategories]);

  const toggle = (id) => {
    if (selected.includes(id)) {
      onChange?.(selected.filter((s) => s !== id));
    } else {
      onChange?.([...selected, id]);
    }
  };

  const toggleExpand = (id) => {
    setExpanded((e) => {
      const next = { ...e, [id]: !e[id] };
      if (!e[id]) {
        // Lazy-load children
        fetchCategories({ parentId: id, status: "A" });
      }
      return next;
    });
  };

  const removeSelected = (id) => onChange?.(selected.filter((s) => s !== id));

  const filtered = categories.filter((c) =>
    !search || c.category?.toLowerCase().includes(search.toLowerCase())
  );

  const topLevel = filtered.filter((c) => !c.parent_id || c.level === 0 || c.level === 1);
  const byParent = {};
  filtered.forEach((c) => {
    if (c.parent_id) {
      byParent[c.parent_id] = byParent[c.parent_id] || [];
      byParent[c.parent_id].push(c);
    }
  });

  const selectedCategories = categories.filter((c) => selected.includes(c.category_id));

  return (
    <div className="space-y-3">
      {/* Selected chips */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedCategories.map((c) => (
            <Badge key={c.category_id} variant="secondary" className="gap-1 pr-1">
              {c.category}
              <button
                type="button"
                onClick={() => removeSelected(c.category_id)}
                className="ml-0.5 hover:text-red-500 rounded-full"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          {/* Show ids for selected categories not yet in the list */}
          {selected
            .filter((id) => !selectedCategories.find((c) => c.category_id === id))
            .map((id) => (
              <Badge key={id} variant="secondary" className="gap-1 pr-1">
                {id}
                <button type="button" onClick={() => removeSelected(id)} className="ml-0.5 hover:text-red-500">
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search categories..."
          className="pl-8"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Tree / flat list */}
      {loading.fetchCategories ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading categories...
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">No categories found.</p>
      ) : flatMode ? (
        <div className="border rounded-md max-h-60 overflow-y-auto divide-y">
          {filtered.map((cat) => (
            <CategoryRow
              key={cat.category_id}
              cat={cat}
              selected={selected}
              onToggle={toggle}
              indent={0}
            />
          ))}
        </div>
      ) : (
        <div className="border rounded-md max-h-72 overflow-y-auto divide-y">
          {topLevel.map((cat) => (
            <CategoryTreeRow
              key={cat.category_id}
              cat={cat}
              selected={selected}
              onToggle={toggle}
              expanded={expanded}
              onToggleExpand={toggleExpand}
              children={byParent[cat.category_id] || []}
              byParent={byParent}
              depth={0}
            />
          ))}
        </div>
      )}

      {selected.length > 0 && (
        <p className="text-xs text-muted-foreground">{selected.length} categor{selected.length === 1 ? "y" : "ies"} selected</p>
      )}
    </div>
  );
}

function CategoryRow({ cat, selected, onToggle, indent }) {
  const isSelected = selected.includes(cat.category_id);
  return (
    <button
      type="button"
      onClick={() => onToggle(cat.category_id)}
      className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-muted/50 transition-colors ${isSelected ? "bg-purple-50 text-purple-700" : ""}`}
      style={{ paddingLeft: `${12 + indent * 16}px` }}
    >
      <span
        className={`w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center text-white text-xs ${isSelected ? "bg-purple-600 border-purple-600" : "border-gray-300"}`}
      >
        {isSelected && "✓"}
      </span>
      {cat.category_image_url && (
        <img src={cat.category_image_url} alt="" className="w-5 h-5 rounded object-cover" />
      )}
      <span className="flex-1">{cat.category}</span>
      <span className="text-xs text-muted-foreground">#{cat.category_id}</span>
    </button>
  );
}

function CategoryTreeRow({ cat, selected, onToggle, expanded, onToggleExpand, children, byParent, depth }) {
  const isSelected = selected.includes(cat.category_id);
  const hasChildren = children.length > 0;
  const isExpanded = expanded[cat.category_id];

  return (
    <div>
      <div
        className={`flex items-center gap-1 text-sm hover:bg-muted/50 ${isSelected ? "bg-purple-50" : ""}`}
        style={{ paddingLeft: `${8 + depth * 16}px` }}
      >
        {/* Expand toggle */}
        <button
          type="button"
          className="p-1 rounded hover:bg-gray-200 flex-shrink-0"
          onClick={() => hasChildren && onToggleExpand(cat.category_id)}
        >
          {hasChildren ? (
            isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <span className="w-3.5 h-3.5" />
          )}
        </button>
        {/* Select checkbox */}
        <button
          type="button"
          onClick={() => onToggle(cat.category_id)}
          className={`flex-1 flex items-center gap-2 py-2 pr-3 text-left ${isSelected ? "text-purple-700" : ""}`}
        >
          <span
            className={`w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center text-white text-xs ${isSelected ? "bg-purple-600 border-purple-600" : "border-gray-300"}`}
          >
            {isSelected && "✓"}
          </span>
          <span className="flex-1 truncate">{cat.category}</span>
          <span className="text-xs text-muted-foreground">#{cat.category_id}</span>
        </button>
      </div>

      {/* Children */}
      {isExpanded && children.length > 0 && (
        <div>
          {children.map((child) => (
            <CategoryTreeRow
              key={child.category_id}
              cat={child}
              selected={selected}
              onToggle={onToggle}
              expanded={expanded}
              onToggleExpand={onToggleExpand}
              children={byParent[child.category_id] || []}
              byParent={byParent}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
