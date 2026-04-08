"use client"

import { useState, useEffect, useCallback } from "react"
import { Search, Store, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"

const PAGE_SIZE = 20

export default function ShopSelector({ isOpen, onClose, onSelect }) {
    const [shops, setShops] = useState([])
    const [loading, setLoading] = useState(false)
    const [loadingMore, setLoadingMore] = useState(false)
    const [searchTerm, setSearchTerm] = useState("")
    const [selectedShop, setSelectedShop] = useState(null)

    // Pagination state
    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(false)
    const [total, setTotal] = useState(0)

    // Debounced search
    const [debouncedSearch, setDebouncedSearch] = useState("")

    useEffect(() => {
        if (isOpen) {
            // Reset when modal opens
            setShops([])
            setPage(1)
            setSearchTerm("")
            setDebouncedSearch("")
            setSelectedShop(null)
            setHasMore(false)
            setTotal(0)
            fetchShops(1, "")
        }
    }, [isOpen])

    // Debounce search term
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm)
        }, 500)

        return () => clearTimeout(timer)
    }, [searchTerm])

    // Fetch when search changes
    useEffect(() => {
        if (isOpen) {
            setShops([])
            setPage(1)
            fetchShops(1, debouncedSearch)
        }
    }, [debouncedSearch])

    const fetchShops = async (pageNum, search) => {
        const isInitialLoad = pageNum === 1

        if (isInitialLoad) {
            setLoading(true)
        } else {
            setLoadingMore(true)
        }

        try {
            // Build query params
            const params = new URLSearchParams({
                page: pageNum.toString(),
                limit: PAGE_SIZE.toString(),
            })

            if (search) {
                params.append("search", search)
            }

            const response = await fetch(`/api/admin/shop?${params.toString()}`)
            const result = await response.json()

            if (response.ok) {
                const newShops = result.data || []

                // Append or replace shops based on page
                if (isInitialLoad) {
                    setShops(newShops)
                } else {
                    setShops(prev => [...prev, ...newShops])
                }

                setTotal(result.total || 0)
                setHasMore(pageNum < (result.totalPages || 1))

                if (isInitialLoad && newShops.length === 0) {
                    toast.info(search ? "No shops found matching your search" : "No shops available")
                }
            } else {
                console.error("Fetch shops error:", result)
                toast.error(result.error || "Failed to fetch shops")
                if (isInitialLoad) {
                    setShops([])
                }
            }
        } catch (error) {
            console.error("Error fetching shops:", error)
            toast.error("Failed to fetch shops")
            if (isInitialLoad) {
                setShops([])
            }
        } finally {
            setLoading(false)
            setLoadingMore(false)
        }
    }

    const handleLoadMore = useCallback(() => {
        const nextPage = page + 1
        setPage(nextPage)
        fetchShops(nextPage, debouncedSearch)
    }, [page, debouncedSearch])

    const handleSelectShop = (shop) => {
        setSelectedShop(shop)
    }

    const handleConfirm = () => {
        if (selectedShop) {
            onSelect(selectedShop)
            onClose()
        }
    }

    const handleCancel = () => {
        onClose()
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Select Shop</DialogTitle>
                    <DialogDescription>
                        Choose a shop to create the product for
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 flex flex-col space-y-4 overflow-hidden">
                    {/* Search */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                        <Input
                            placeholder="Search by shop name, email, or description..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                            disabled={loading}
                        />
                        {searchTerm && (
                            <button
                                onClick={() => setSearchTerm("")}
                                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            >
                                ×
                            </button>
                        )}
                    </div>

                    {/* Results count */}
                    {!loading && total > 0 && (
                        <div className="text-sm text-muted-foreground">
                            Showing {shops.length} of {total} shop{total !== 1 ? "s" : ""}
                            {searchTerm && " matching your search"}
                        </div>
                    )}

                    {/* Shop List */}
                    <div className="flex-1 overflow-y-auto space-y-2 pr-2">
                        {loading ? (
                            <div className="text-center py-12 text-muted-foreground">
                                <Loader2 className="w-8 h-8 mx-auto mb-4 animate-spin" />
                                <p>Loading shops...</p>
                            </div>
                        ) : shops.length === 0 ? (
                            <div className="text-center py-12 text-muted-foreground">
                                <Store className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                <p className="font-medium">No shops found</p>
                                {searchTerm && (
                                    <p className="text-sm mt-2">
                                        Try adjusting your search term
                                    </p>
                                )}
                                {!searchTerm && (
                                    <p className="text-sm mt-2">
                                        No shops have been created yet
                                    </p>
                                )}
                            </div>
                        ) : (
                            <>
                                {shops.map((shop) => (
                                    <div
                                        key={shop.id}
                                        onClick={() => handleSelectShop(shop)}
                                        className={`p-4 border rounded-lg cursor-pointer transition-all hover:border-primary hover:shadow-sm ${
                                            selectedShop?.id === shop.id
                                                ? "border-primary bg-primary/5 shadow-sm"
                                                : "border-border"
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <h4 className="font-semibold text-base truncate">
                                                        {shop.shop_name}
                                                    </h4>
                                                    <div className="flex items-center gap-2">
                                                        {shop.is_active ? (
                                                            <Badge className="bg-green-600 hover:bg-green-700 text-xs">
                                                                Active
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="secondary" className="text-xs">
                                                                Inactive
                                                            </Badge>
                                                        )}
                                                        {shop.verified && (
                                                            <Badge variant="outline" className="border-blue-500 text-blue-600 text-xs">
                                                                Verified
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </div>

                                                {shop.shop_email && (
                                                    <p className="text-sm text-muted-foreground mt-1 truncate">
                                                        {shop.shop_email}
                                                    </p>
                                                )}

                                                {shop.shop_description && (
                                                    <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                                                        {shop.shop_description}
                                                    </p>
                                                )}

                                                <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                                                    {shop.shop_currency && (
                                                        <span>Currency: {shop.shop_currency}</span>
                                                    )}
                                                    {shop.shop_categories && shop.shop_categories.length > 0 && (
                                                        <span className="truncate">
                                                            Categories: {shop.shop_categories.slice(0, 2).join(", ")}
                                                            {shop.shop_categories.length > 2 && ` +${shop.shop_categories.length - 2}`}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {selectedShop?.id === shop.id && (
                                                <div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                                                    <svg
                                                        className="w-3 h-3 text-primary-foreground"
                                                        fill="none"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth="2"
                                                        viewBox="0 0 24 24"
                                                        stroke="currentColor"
                                                    >
                                                        <path d="M5 13l4 4L19 7"></path>
                                                    </svg>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}

                                {/* Load More Button */}
                                {hasMore && (
                                    <div className="flex justify-center pt-4">
                                        <Button
                                            variant="outline"
                                            onClick={handleLoadMore}
                                            disabled={loadingMore}
                                            className="w-full"
                                        >
                                            {loadingMore ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                    Loading more...
                                                </>
                                            ) : (
                                                `Load More (${total - shops.length} remaining)`
                                            )}
                                        </Button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end gap-2 pt-4 border-t">
                        <Button variant="outline" onClick={handleCancel}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleConfirm}
                            disabled={!selectedShop}
                        >
                            Continue with Selected Shop
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
