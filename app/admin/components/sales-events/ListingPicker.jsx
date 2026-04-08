"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Search, X, Package } from "lucide-react";
import { useSaleEventStore, usePickerLoading } from "@/stores/sales.event-store";
import { getCurrencySymbol } from "@/lib/utils/sales.event-utils";

/**
 * ListingPicker — searchable product picker for event offers (applies_to='product').
 *
 * Props:
 *   selected    — string[] of selected listing UUIDs
 *   onChange    — (newSelected: string[]) => void
 *   offerId     — UUID | null — if set, pre-loads already attached listings
 *   shopId      — UUID | null — admin can pass null (search all); vendor always passes their shopId
 */
export default function ListingPicker({ selected = [], onChange, offerId, shopId }) {
  const {
    pickerListings,
    offerListings,
    fetchListingsForPicker,
    fetchOfferListings,
    clearPickerState,
  } = useSaleEventStore();
  const loading = usePickerLoading();

  const preloadedRef = useRef(false);
  const [search, setSearch] = useState("");
  const searchRef = useRef(null);

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => {
      fetchListingsForPicker({
        shop_ids: shopId ? [shopId] : [],
        search: search || undefined,
        limit: 50,
        offset: 0,
      });
    }, 350);
    return () => clearTimeout(t);
  }, [search, shopId]);

  // Pre-load already-attached listings
  useEffect(() => {
    if (offerId) {
      fetchOfferListings(offerId);
    }
    return () => clearPickerState();
  }, [offerId]);

  // Pre-select already-attached listings when editing (run once only)
  useEffect(() => {
    if (!preloadedRef.current && offerListings.length > 0 && selected.length === 0) {
      preloadedRef.current = true;
      onChange?.(offerListings.map((l) => l.listing_id));
    }
  }, [offerListings]);

  const toggle = (id) => {
    if (selected.includes(id)) {
      onChange?.(selected.filter((s) => s !== id));
    } else {
      onChange?.([...selected, id]);
    }
  };

  const removeSelected = (id) => onChange?.(selected.filter((s) => s !== id));

  const selectedListings = pickerListings.filter((l) => selected.includes(l.id));

  return (
    <div className="space-y-3">
      {/* Selected chips */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedListings.map((l) => (
            <Badge key={l.id} variant="secondary" className="gap-1 pr-1 max-w-[200px]">
              <span className="truncate">{l.title}</span>
              <button type="button" onClick={() => removeSelected(l.id)} className="ml-0.5 hover:text-red-500 flex-shrink-0">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          {/* IDs that haven't loaded into pickerListings yet */}
          {selected
            .filter((id) => !selectedListings.find((l) => l.id === id))
            .map((id) => (
              <Badge key={id} variant="secondary" className="gap-1 pr-1">
                <span className="truncate text-xs">{id.slice(0, 8)}...</span>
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
          ref={searchRef}
          placeholder="Search products by title..."
          className="pl-8"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Results */}
      {loading.fetchListings ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading listings...
        </div>
      ) : pickerListings.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">
          {search ? "No listings match your search." : "No listings found."}
        </p>
      ) : (
        <div className="border rounded-md max-h-72 overflow-y-auto divide-y">
          {pickerListings.map((listing) => {
            const isSelected = selected.includes(listing.id);
            return (
              <button
                key={listing.id}
                type="button"
                onClick={() => toggle(listing.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-muted/50 transition-colors ${isSelected ? "bg-purple-50" : ""}`}
              >
                {/* Thumbnail */}
                <div className="w-10 h-10 rounded-md border bg-gray-100 flex-shrink-0 overflow-hidden">
                  {listing.primary_image_url ? (
                    <img src={listing.primary_image_url} alt={listing.title} className="w-full h-full object-cover" />
                  ) : (
                    <Package className="w-5 h-5 m-auto mt-2.5 text-gray-400" />
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium truncate ${isSelected ? "text-purple-700" : "text-gray-900"}`}>
                    {listing.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {listing.shop_name && <span>{listing.shop_name} · </span>}
                    {getCurrencySymbol(listing.currency)}{listing.price ?? "—"}
                  </p>
                </div>

                {/* Checkbox */}
                <span
                  className={`w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center text-white text-xs ${isSelected ? "bg-purple-600 border-purple-600" : "border-gray-300"}`}
                >
                  {isSelected && "✓"}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {selected.length > 0 && (
        <p className="text-xs text-muted-foreground">{selected.length} product{selected.length === 1 ? "" : "s"} selected</p>
      )}
    </div>
  );
}
