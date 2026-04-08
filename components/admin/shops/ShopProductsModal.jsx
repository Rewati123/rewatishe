"use client"

import { useState, useEffect } from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Loader2,
    Package,
    Search,
    ChevronLeft,
    ChevronRight,
    Filter,
    Eye,
    Edit,
    Trash2,
    Download,
    RefreshCw
} from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"

export default function ShopProductsModal({ open, onOpenChange, shop }) {
    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(false)
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [total, setTotal] = useState(0)
    const [search, setSearch] = useState("")
    const [statusFilter, setStatusFilter] = useState("all")
    const [typeFilter, setTypeFilter] = useState("all")
    const [sortBy, setSortBy] = useState("newest")

    // Get shop currency from the shop prop
    const shopCurrency = shop?.shop_currency || "INR"

    useEffect(() => {
        if (open && shop?.id) {
            setPage(1)
            fetchShopProducts(1)
        } else {
            // Reset states when modal closes
            setProducts([])
            setSearch("")
            setStatusFilter("all")
            setTypeFilter("all")
            setSortBy("newest")
        }
    }, [open, shop])

    const fetchShopProducts = async (currentPage = 1) => {
        setLoading(true)
        try {
            const params = new URLSearchParams({
                shop_id: shop.id,
                page: currentPage.toString(),
                limit: "10",
                search: search,
                status: statusFilter,
                type: typeFilter,
                sort: sortBy
            })

            const response = await fetch(`/api/admin/shop/products?${params}`)
            const result = await response.json()

            if (!response.ok) {
                throw new Error(result.error || "Failed to fetch products")
            }

            setProducts(result.data || [])
            setTotalPages(result.totalPages || 1)
            setTotal(result.total || 0)
            setPage(currentPage)
        } catch (error) {
            console.error("Error fetching products:", error)
            toast.error(error.message || "Failed to fetch shop products")
        } finally {
            setLoading(false)
        }
    }

    const handleSearch = (e) => {
        e.preventDefault()
        fetchShopProducts(1)
    }

    const handleResetFilters = () => {
        setSearch("")
        setStatusFilter("all")
        setTypeFilter("all")
        setSortBy("newest")
        fetchShopProducts(1)
    }

    const handleExport = async () => {
        try {
            const params = new URLSearchParams({
                shop_id: shop.id,
                search: search,
                status: statusFilter,
                type: typeFilter,
                sort: sortBy
            })

            const response = await fetch(`/api/admin/shop/products/export?${params}`)
            
            if (!response.ok) {
                throw new Error("Failed to export products")
            }

            const blob = await response.blob()
            const url = window.URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `shop_${shop.slug}_products_${format(new Date(), 'yyyy-MM-dd')}.csv`
            document.body.appendChild(a)
            a.click()
            window.URL.revokeObjectURL(url)
            document.body.removeChild(a)
            
            toast.success("Products exported successfully")
        } catch (error) {
            console.error("Export error:", error)
            toast.error("Failed to export products")
        }
    }

    const handleViewProduct = (product) => {
        // Implement product view logic here
        console.log("View product:", product)
        toast.info(`Viewing product: ${product.title}`)
    }

    const handleEditProduct = (product) => {
        // Implement product edit logic here
        console.log("Edit product:", product)
        toast.info(`Editing product: ${product.title}`)
    }

    const handleDeleteProduct = (product) => {
        // Implement product delete logic here
        console.log("Delete product:", product)
        toast.info(`Deleting product: ${product.title}`)
    }

    // Simple currency display function
    const displayPrice = (price) => {
        if (price == null) return 'N/A'
        
        // Use shop currency to display price
        const currencySymbols = {
            'INR': '₹',
            'USD': '$',
            'EUR': '€',
            'GBP': '£'
        }
        
        const symbol = currencySymbols[shopCurrency] || shopCurrency
        return `${symbol}${parseFloat(price).toLocaleString()}`
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-6xl max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Package className="h-5 w-5" />
                        {shop?.shop_name} - Products
                        <Badge variant="outline" className="ml-2">
                            {total} products • Currency: {shopCurrency}
                        </Badge>
                    </DialogTitle>
                    <DialogDescription>
                        Manage all products listed under this shop
                    </DialogDescription>
                </DialogHeader>

                {/* Filters and Search */}
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-3">
                        <form onSubmit={handleSearch} className="flex-1">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search products..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="pl-9"
                                />
                            </div>
                        </form>

                        <div className="flex gap-2">
                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                <SelectTrigger className="w-[130px]">
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Status</SelectItem>
                                    <SelectItem value="active">Active</SelectItem>
                                    <SelectItem value="inactive">Inactive</SelectItem>
                                </SelectContent>
                            </Select>

                            <Select value={typeFilter} onValueChange={setTypeFilter}>
                                <SelectTrigger className="w-[130px]">
                                    <SelectValue placeholder="Type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Types</SelectItem>
                                    <SelectItem value="physical">Physical</SelectItem>
                                    <SelectItem value="digital">Digital</SelectItem>
                                </SelectContent>
                            </Select>

                            <Select value={sortBy} onValueChange={setSortBy}>
                                <SelectTrigger className="w-[140px]">
                                    <SelectValue placeholder="Sort by" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="newest">Newest First</SelectItem>
                                    <SelectItem value="oldest">Oldest First</SelectItem>
                                    <SelectItem value="price_high">Price: High to Low</SelectItem>
                                    <SelectItem value="price_low">Price: Low to High</SelectItem>
                                    <SelectItem value="name">Name A-Z</SelectItem>
                                </SelectContent>
                            </Select>

                            <Button
                                variant="outline"
                                size="icon"
                                onClick={handleResetFilters}
                                title="Reset filters"
                            >
                                <Filter className="h-4 w-4" />
                            </Button>

                            <Button
                                variant="outline"
                                onClick={handleExport}
                                className="hidden sm:flex"
                            >
                                <Download className="h-4 w-4 mr-2" />
                                Export
                            </Button>
                        </div>
                    </div>

                    {/* Product Count and Actions */}
                    <div className="flex justify-between items-center">
                        <p className="text-sm text-muted-foreground">
                            Showing {products.length} of {total} products
                        </p>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => fetchShopProducts(page)}
                                disabled={loading}
                            >
                                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                                Refresh
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleExport}
                                className="sm:hidden"
                            >
                                <Download className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Products Table */}
                <div className="border rounded-lg overflow-hidden flex-1 overflow-y-auto">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin mr-2" />
                            <span>Loading products...</span>
                        </div>
                    ) : products.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                            <Package className="h-16 w-16 mx-auto mb-4 opacity-50" />
                            <p className="text-lg font-medium mb-2">No products found</p>
                            <p className="text-sm">
                                {search || statusFilter !== "all" || typeFilter !== "all" 
                                    ? "Try changing your filters" 
                                    : "This shop hasn't listed any products yet"}
                            </p>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader className="sticky top-0 bg-background">
                                <TableRow>
                                    <TableHead className="w-[300px]">Product</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Price</TableHead>
                                    <TableHead>Stock</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Created</TableHead>
                                    {/* <TableHead className="text-right">Actions</TableHead> */}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {products.map((product) => (
                                    <TableRow key={product.id} className="hover:bg-muted/50">
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                {product.image_url && (
                                                    <img
                                                        src={product.image_url}
                                                        alt={product.title}
                                                        className="h-10 w-10 rounded-md object-cover"
                                                    />
                                                )}
                                                <div>
                                                    <p className="font-medium line-clamp-1">{product.title}</p>
                                                    {product.category && (
                                                        <p className="text-xs text-muted-foreground">
                                                            {product.category}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge 
                                                variant={product.listing_type === 'physical' ? 'default' : 'secondary'}
                                                className="capitalize"
                                            >
                                                {product.listing_type}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <span className="font-medium">
                                                {displayPrice(product.price)}
                                            </span>
                                            {product.compare_at_price && (
                                                <p className="text-xs text-muted-foreground line-through">
                                                    {displayPrice(product.compare_at_price)}
                                                </p>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {product.listing_type === 'physical' ? (
                                                <div>
                                                    <span className={product.stock <= 5 ? "text-red-600 font-medium" : ""}>
                                                        {product.stock || 0} units
                                                    </span>
                                                    {product.stock <= 5 && product.stock > 0 && (
                                                        <p className="text-xs text-red-600">Low stock</p>
                                                    )}
                                                </div>
                                            ) : (
                                                <Badge variant="outline">Unlimited</Badge>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {product.is_active ? (
                                                <Badge className="bg-green-600 hover:bg-green-700">Active</Badge>
                                            ) : (
                                                <Badge variant="secondary">Inactive</Badge>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {product.created_at && (
                                                <div className="text-sm">
                                                    {format(new Date(product.created_at), 'dd MMM yyyy')}
                                                    <p className="text-xs text-muted-foreground">
                                                        {format(new Date(product.created_at), 'hh:mm a')}
                                                    </p>
                                                </div>
                                            )}
                                        </TableCell>
                                        {/* <TableCell>
                                            <div className="flex justify-end gap-1">
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    onClick={() => handleViewProduct(product)}
                                                    title="View details"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    onClick={() => handleEditProduct(product)}
                                                    title="Edit product"
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    onClick={() => handleDeleteProduct(product)}
                                                    title="Delete product"
                                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell> */}
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </div>

                {/* Pagination */}
                {!loading && products.length > 0 && (
                    <div className="flex flex-col sm:flex-row gap-3 sm:gap-0 sm:items-center sm:justify-between pt-4 border-t">
                        <p className="text-sm text-muted-foreground text-center sm:text-left">
                            Page {page} of {totalPages}
                        </p>
                        <div className="flex justify-center sm:justify-end gap-2">
                            <Button
                                size="sm"
                                variant="outline"
                                disabled={page === 1}
                                onClick={() => fetchShopProducts(page - 1)}
                            >
                                <ChevronLeft className="h-4 w-4 mr-1" />
                                Prev
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                disabled={page === totalPages}
                                onClick={() => fetchShopProducts(page + 1)}
                            >
                                Next
                                <ChevronRight className="h-4 w-4 ml-1" />
                            </Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}