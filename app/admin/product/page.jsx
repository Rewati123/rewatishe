"use client"

import { useEffect, useState, useCallback, useRef, useMemo } from "react"
import { useRouter } from "next/navigation"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Eye,
    Pencil,
    Trash2,
    ChevronLeft,
    ChevronRight,
    Plus,
    RefreshCw,
    Search,
    X
} from "lucide-react"
import { toast } from "sonner"
import ShopSelector from "@/components/admin/ShopSelector"
import ProductViewModal from "@/components/admin/products/ProductViewModal"
import DeleteConfirmDialog from "@/components/admin/products/DeleteConfirmDialog"
import { useListingsStore } from "@/stores/listingsStore"

// Constants for listing types and statuses
const LISTING_TYPES = [
    { value: "all", label: "All Types" },
    { value: "physical", label: "Physical" },
    { value: "digital", label: "Digital" },
    { value: "service", label: "Service" },
]

const LISTING_STATUSES = [
    { value: "all", label: "All Statuses" },
    { value: "draft", label: "Draft" },
    { value: "active", label: "Active" },
    { value: "paused", label: "Paused" },
    { value: "sold_out", label: "Sold Out" },
    { value: "archived", label: "Archived" },
]

// Status badge configuration
const STATUS_BADGE_CONFIG = {
    draft: { variant: "secondary", className: "bg-gray-500 hover:bg-gray-600" },
    active: { variant: "default", className: "bg-green-600 hover:bg-green-700" },
    paused: { variant: "secondary", className: "bg-yellow-500 hover:bg-yellow-600 text-black" },
    sold_out: { variant: "secondary", className: "bg-orange-500 hover:bg-orange-600" },
    archived: { variant: "outline", className: "border-gray-400 text-gray-500" },
}

const PAGE_SIZE = 10

export default function Product() {
    const router = useRouter()

    // Use listings store
    const {
        listings,
        pagination,
        isLoading: storeLoading,
        error: storeError,
        fetchAdminListings,
        deleteListing,
        clearFilters,
        clearError,
    } = useListingsStore()

    // Local state for pagination and filters
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [total, setTotal] = useState(0)
    const [loading, setLoading] = useState(false)

    // Search and filter states
    const [searchTerm, setSearchTerm] = useState("")
    const [appliedSearch, setAppliedSearch] = useState("")
    const [filterType, setFilterType] = useState("all")
    const [filterStatus, setFilterStatus] = useState("all")
    const [hasFilters, setHasFilters] = useState(false)

    // Modal states
    const [shopSelectorOpen, setShopSelectorOpen] = useState(false)
    const [viewModalOpen, setViewModalOpen] = useState(false)
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [selectedProduct, setSelectedProduct] = useState(null)

    // Ref to track if a fetch is in progress
    const fetchInProgress = useRef(false)
    const initialFetchDone = useRef(false)

    // Sync store data with local state
    useEffect(() => {
        if (pagination) {
            setTotal(pagination.total || 0)
            setTotalPages(Math.ceil((pagination.total || 0) / PAGE_SIZE) || 1)
        }
    }, [pagination])

    // Combined loading state
    const isLoadingState = loading || storeLoading

    const fetchProducts = useCallback(async (currentPage, search, type, status) => {
        // Prevent duplicate fetches
        if (fetchInProgress.current) {
            return
        }

        fetchInProgress.current = true
        setLoading(true)

        try {
            const result = await fetchAdminListings({
                search_term: search || null,
                listing_type: type || "all",
                listing_status: status || "all",
                limit: PAGE_SIZE,
                offset: (currentPage - 1) * PAGE_SIZE,
            })

            if (result.success) {
                setTotal(result.count || 0)
                setTotalPages(Math.ceil((result.count || 0) / PAGE_SIZE) || 1)
            }

            setHasFilters(!!search || (type && type !== "all") || (status && status !== "all"))
        } catch (err) {
            console.error("Fetch error:", err)
            toast.error("Failed to fetch products")
        } finally {
            fetchInProgress.current = false
            setLoading(false)
        }
    }, [fetchAdminListings])

    // Memoized handler for view action
    const handleView = useCallback((product) => {
        setSelectedProduct(product)
        setViewModalOpen(true)
    }, [])

    const handleEdit = useCallback((product) => {
        router.push(`/admin/product/${product.id}`)
    }, [router])

    // Memoized handler for delete action
    const handleDelete = useCallback((product) => {
        setSelectedProduct(product)
        setDeleteDialogOpen(true)
    }, [])

    // Optimistic delete handler - called from DeleteConfirmDialog
    const handleDeleteSuccess = useCallback(() => {
        setDeleteDialogOpen(false)
        setSelectedProduct(null)
    }, [])

    // Memoized refresh handler
    const handleRefresh = useCallback(() => {
        toast.info("Refreshing products...")
        fetchProducts(page, appliedSearch, filterType, filterStatus)
    }, [page, appliedSearch, filterType, filterStatus, fetchProducts])

    // Memoized search handler
    const handleSearch = useCallback(() => {
        setAppliedSearch(searchTerm)
        setPage(1)
        fetchProducts(1, searchTerm, filterType, filterStatus)
    }, [searchTerm, filterType, filterStatus, fetchProducts])

    // Memoized clear filters handler
    const handleClearFilters = useCallback(() => {
        setSearchTerm("")
        setAppliedSearch("")
        setFilterType("all")
        setFilterStatus("all")
        setPage(1)
        clearFilters()
        fetchProducts(1, "", "all", "all")
    }, [fetchProducts, clearFilters])

    const handleCreateProduct = useCallback(() => {
        setShopSelectorOpen(true)
    }, [])

    const handleShopSelected = useCallback((shop) => {
        sessionStorage.setItem('selectedShop', JSON.stringify(shop))
        router.push('/admin/product/new')
    }, [router])

    // Initial fetch on mount - only once
    useEffect(() => {
        if (!initialFetchDone.current) {
            initialFetchDone.current = true
            fetchProducts(1, "", "all", "all")
        }
    }, [fetchProducts])

    // Fetch when page changes
    const handlePageChange = useCallback((newPage) => {
        setPage(newPage)
        fetchProducts(newPage, appliedSearch, filterType, filterStatus)
    }, [appliedSearch, filterType, filterStatus, fetchProducts])

    // Fetch when filters change (not on initial render)
    useEffect(() => {
        if (initialFetchDone.current) {
            const timer = setTimeout(() => {
                setPage(1)
                fetchProducts(1, appliedSearch, filterType, filterStatus)
            }, 300)

            return () => clearTimeout(timer)
        }
    }, [filterType, filterStatus])

    // Clear store error on unmount
    useEffect(() => {
        return () => {
            clearError()
        }
    }, [clearError])

    // Get status badge
    const getStatusBadge = useCallback((status) => {
        const config = STATUS_BADGE_CONFIG[status] || STATUS_BADGE_CONFIG.draft
        const label = LISTING_STATUSES.find(s => s.value === status)?.label || status
        return (
            <Badge className={config.className}>
                {label}
            </Badge>
        )
    }, [])

    // Memoize product rows to prevent re-renders
    const productRows = useMemo(() => {
        return listings.map((product) => (
            <TableRow key={product.id} className="hover:bg-muted/50">
                <TableCell className="font-medium max-w-[220px] truncate">
                    {product.title}
                </TableCell>

                <TableCell className="hidden md:table-cell capitalize">
                    <Badge variant="outline">
                        {product.listing_type}
                    </Badge>
                </TableCell>

                <TableCell className="font-medium">
                    {product.shops?.shop_currency || "INR"} {product.price?.toLocaleString()}
                </TableCell>

                <TableCell className="hidden lg:table-cell">
                    {product.listing_type === 'physical' ? (
                        <span className={product.stock <= 10 ? 'text-orange-600 font-medium' : ''}>
                            {product.stock ?? "—"}
                        </span>
                    ) : (
                        <span className="text-muted-foreground">N/A</span>
                    )}
                </TableCell>

                <TableCell>
                    {getStatusBadge(product.listing_status)}
                </TableCell>

                <TableCell>
                    <div className="flex justify-end gap-1 sm:gap-2">
                        <Button
                            onClick={() => handleView(product)}
                            size="icon"
                            variant="outline"
                            title="View details"
                        >
                            <Eye className="h-4 w-4" />
                        </Button>

                        <Button
                            onClick={() => handleEdit(product)}
                            size="icon"
                            variant="outline"
                            title="Edit product"
                        >
                            <Pencil className="h-4 w-4" />
                        </Button>

                        <Button
                            onClick={() => handleDelete(product)}
                            size="icon"
                            variant="destructive"
                            title="Delete product"
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                </TableCell>
            </TableRow>
        ))
    }, [listings, handleView, handleEdit, handleDelete, getStatusBadge])

    // Memoize loading state
    const loadingRow = useMemo(() => (
        <TableRow>
            <TableCell colSpan={6} className="text-center py-10">
                <div className="flex items-center justify-center">
                    <RefreshCw className="h-5 w-5 animate-spin mr-2" />
                    Loading products...
                </div>
            </TableCell>
        </TableRow>
    ), [])

    // Memoize empty state
    const emptyRow = useMemo(() => (
        <TableRow>
            <TableCell colSpan={6} className="text-center py-10">
                <div className="text-muted-foreground">
                    <p className="text-lg font-medium mb-2">No products found</p>
                    <p className="text-sm mb-4">Get started by creating your first product</p>
                    <Button onClick={handleCreateProduct}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Product
                    </Button>
                </div>
            </TableCell>
        </TableRow>
    ), [handleCreateProduct])

    // Memoize table body
    const tableBody = useMemo(() => {
        if (isLoadingState) {
            return loadingRow
        }

        if (listings.length === 0) {
            return emptyRow
        }

        return productRows
    }, [isLoadingState, listings.length, loadingRow, emptyRow, productRows])

    return (
        <div className="p-3 sm:p-6 space-y-4">
            {/* Header with Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-xl sm:text-3xl font-bold">Products</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        Manage your product inventory ({total} total)
                    </p>
                </div>

                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleRefresh}
                        disabled={isLoadingState}
                    >
                        <RefreshCw className={`h-4 w-4 mr-2 ${isLoadingState ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                    <Button
                        size="sm"
                        onClick={handleCreateProduct}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Product
                    </Button>
                </div>
            </div>

            {/* Search and Filters */}
            <div className="rounded-lg border bg-card p-4 space-y-4">
                <div className="flex flex-col md:flex-row gap-3">
                    {/* Search Input */}
                    <div className="flex-1">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search by title, SKU, or description..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                                className="pl-9"
                            />
                        </div>
                    </div>

                    {/* Type Filter */}
                    <Select value={filterType} onValueChange={setFilterType}>
                        <SelectTrigger className="w-full md:w-[180px]">
                            <SelectValue placeholder="All Types" />
                        </SelectTrigger>
                        <SelectContent>
                            {LISTING_TYPES.map((type) => (
                                <SelectItem key={type.value} value={type.value}>
                                    {type.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {/* Status Filter */}
                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                        <SelectTrigger className="w-full md:w-[180px]">
                            <SelectValue placeholder="All Statuses" />
                        </SelectTrigger>
                        <SelectContent>
                            {LISTING_STATUSES.map((status) => (
                                <SelectItem key={status.value} value={status.value}>
                                    {status.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {/* Search Button */}
                    <Button
                        onClick={handleSearch}
                        disabled={isLoadingState}
                        className="w-full md:w-auto"
                    >
                        <Search className="h-4 w-4 mr-2" />
                        Search
                    </Button>

                    {/* Clear Filters */}
                    {hasFilters && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleClearFilters}
                            className="w-full md:w-auto"
                        >
                            <X className="h-4 w-4 mr-2" />
                            Clear
                        </Button>
                    )}
                </div>

                {hasFilters && (
                    <div className="text-sm text-muted-foreground">
                        Showing filtered results
                    </div>
                )}
            </div>

            {/* Responsive Table Wrapper */}
            <div className="relative rounded-lg border bg-background shadow-sm">
                <div className="overflow-x-auto">
                    <Table className="min-w-[900px]">
                        <TableHeader>
                            <TableRow>
                                <TableHead>Title</TableHead>
                                <TableHead className="hidden md:table-cell">
                                    Type
                                </TableHead>
                                <TableHead>Price</TableHead>
                                <TableHead className="hidden lg:table-cell">
                                    Stock
                                </TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {tableBody}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Pagination */}
            {!isLoadingState && listings.length > 0 && (
                <div className="flex flex-col sm:flex-row gap-3 sm:gap-0 sm:items-center sm:justify-between">
                    <p className="text-sm text-muted-foreground text-center sm:text-left">
                        Page {page} of {totalPages} ({total} products)
                    </p>

                    <div className="flex justify-center sm:justify-end gap-2">
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={page === 1}
                            onClick={() => handlePageChange(page - 1)}
                        >
                            <ChevronLeft className="h-4 w-4 mr-1" />
                            Prev
                        </Button>

                        <Button
                            size="sm"
                            variant="outline"
                            disabled={page === totalPages}
                            onClick={() => handlePageChange(page + 1)}
                        >
                            Next
                            <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                    </div>
                </div>
            )}

            {/* Modals */}
            <ShopSelector
                isOpen={shopSelectorOpen}
                onClose={() => setShopSelectorOpen(false)}
                onSelect={handleShopSelected}
            />

            <ProductViewModal
                open={viewModalOpen}
                onOpenChange={setViewModalOpen}
                productId={selectedProduct?.id}
            />

            <DeleteConfirmDialog
                open={deleteDialogOpen}
                onOpenChange={setDeleteDialogOpen}
                product={selectedProduct}
                onSuccess={handleDeleteSuccess}
            />
        </div>
    )
}
