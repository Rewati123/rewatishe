"use client"

import { useState, useEffect } from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

export default function ProductViewModal({ open, onOpenChange, productId }) {
    const [product, setProduct] = useState(null)
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (open && productId) {
            fetchProductDetails()
        }
    }, [open, productId])

    const fetchProductDetails = async () => {
        setLoading(true)
        try {
            const response = await fetch(`/api/admin/product?id=${productId}`)
            const result = await response.json()

            if (!response.ok) {
                throw new Error(result.error || "Failed to fetch product")
            }

            setProduct(result.data)
        } catch (error) {
            console.error("Error fetching product:", error)
            toast.error(error.message || "Failed to fetch product details")
            onOpenChange(false)
        } finally {
            setLoading(false)
        }
    }

    if (loading || !product) {
        return (
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent>
                    <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin" />
                        <span className="ml-2">Loading product details...</span>
                    </div>
                </DialogContent>
            </Dialog>
        )
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Product Details</DialogTitle>
                    <DialogDescription>
                        View complete product information
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6 overflow-y-auto max-h-[75vh] p-4">
                    {/* Basic Information */}
                    <div className="space-y-3">
                        <h3 className="font-semibold text-lg border-b pb-2">Basic Information</h3>
                        
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-muted-foreground">Title</p>
                                <p className="font-medium">{product.title}</p>
                            </div>
                            
                            <div>
                                <p className="text-sm text-muted-foreground">Type</p>
                                <Badge variant="outline" className="capitalize">
                                    {product.listing_type}
                                </Badge>
                            </div>
                        </div>

                        {product.description && (
                            <div>
                                <p className="text-sm text-muted-foreground">Description</p>
                                <p className="text-sm">{product.description}</p>
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-muted-foreground">Price</p>
                                <p className="font-medium text-lg">₹{product.price?.toLocaleString()}</p>
                            </div>
                            
                            <div>
                                <p className="text-sm text-muted-foreground">Quantity</p>
                                <p className="font-medium">{product.quantity}</p>
                            </div>
                        </div>

                        {product.category && (
                            <div>
                                <p className="text-sm text-muted-foreground">Category</p>
                                <p>{product.category}</p>
                            </div>
                        )}
                    </div>

                    {/* Status Information */}
                    <div className="space-y-3">
                        <h3 className="font-semibold text-lg border-b pb-2">Status</h3>
                        
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-muted-foreground">Listing Status</p>
                                <Badge className="capitalize">
                                    {product.listing_status}
                                </Badge>
                            </div>
                            
                            <div>
                                <p className="text-sm text-muted-foreground">Active</p>
                                {product.is_active ? (
                                    <Badge className="bg-green-600">Yes</Badge>
                                ) : (
                                    <Badge variant="destructive">No</Badge>
                                )}
                            </div>
                        </div>

                        {product.is_featured && (
                            <div>
                                <Badge variant="secondary">Featured</Badge>
                            </div>
                        )}
                    </div>

                    {/* Type-specific information */}
                    {product.listing_type === "physical" && (
                        <div className="space-y-3">
                            <h3 className="font-semibold text-lg border-b pb-2">Physical Product Details</h3>
                            
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm text-muted-foreground">Stock</p>
                                    <p className="font-medium">{product.stock ?? "N/A"}</p>
                                </div>
                                
                                {product.sku && (
                                    <div>
                                        <p className="text-sm text-muted-foreground">SKU</p>
                                        <p className="font-mono text-sm">{product.sku}</p>
                                    </div>
                                )}
                            </div>

                            {product.weight && (
                                <div>
                                    <p className="text-sm text-muted-foreground">Weight</p>
                                    <p>{product.weight} kg</p>
                                </div>
                            )}

                            <div>
                                <p className="text-sm text-muted-foreground">Shipping Required</p>
                                <p>{product.shipping_required ? "Yes" : "No"}</p>
                            </div>
                        </div>
                    )}

                    {product.listing_type === "digital" && (
                        <div className="space-y-3">
                            <h3 className="font-semibold text-lg border-b pb-2">Digital Product Details</h3>
                            
                            <div>
                                <p className="text-sm text-muted-foreground">File Type</p>
                                <p className="font-medium uppercase">{product.digital_file_type}</p>
                            </div>

                            {product.digital_file_size && (
                                <div>
                                    <p className="text-sm text-muted-foreground">File Size</p>
                                    <p>{(product.digital_file_size / 1024 / 1024).toFixed(2)} MB</p>
                                </div>
                            )}

                            {product.digital_file_url && (
                                <div>
                                    <p className="text-sm text-muted-foreground">File URL</p>
                                    <p className="text-sm truncate text-blue-600">{product.digital_file_url}</p>
                                </div>
                            )}

                            <div>
                                <p className="text-sm text-muted-foreground">Download Limit</p>
                                <p>{product.download_limit ?? "Unlimited"}</p>
                            </div>
                        </div>
                    )}

                    {product.listing_type === "service" && (
                        <div className="space-y-3">
                            <h3 className="font-semibold text-lg border-b pb-2">Service Details</h3>
                            
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm text-muted-foreground">Duration</p>
                                    <p className="font-medium">{product.booking_duration_minutes} minutes</p>
                                </div>
                                
                                <div>
                                    <p className="text-sm text-muted-foreground">Max Attendees</p>
                                    <p className="font-medium">{product.max_attendees}</p>
                                </div>
                            </div>

                            <div>
                                <p className="text-sm text-muted-foreground">Service Type</p>
                                <Badge variant={product.is_online ? "default" : "secondary"}>
                                    {product.is_online ? "Online" : "In-Person"}
                                </Badge>
                            </div>

                            {product.is_online && product.meeting_url && (
                                <div>
                                    <p className="text-sm text-muted-foreground">Meeting URL</p>
                                    <p className="text-sm truncate text-blue-600">{product.meeting_url}</p>
                                </div>
                            )}

                            <div>
                                <p className="text-sm text-muted-foreground">Requires Approval</p>
                                <p>{product.requires_approval ? "Yes" : "No"}</p>
                            </div>
                        </div>
                    )}

                    {/* Shop Information */}
                    {product.shops && (
                        <div className="space-y-3">
                            <h3 className="font-semibold text-lg border-b pb-2">Shop Information</h3>
                            
                            <div>
                                <p className="text-sm text-muted-foreground">Shop Name</p>
                                <p className="font-medium">{product.shops.shop_name}</p>
                            </div>
                            
                            {product.shops.slug && (
                                <div>
                                    <p className="text-sm text-muted-foreground">Shop Slug</p>
                                    <p className="text-sm font-mono">{product.shops.slug}</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Timestamps */}
                    <div className="space-y-3">
                        <h3 className="font-semibold text-lg border-b pb-2">Timestamps</h3>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <p className="text-muted-foreground">Created</p>
                                <p>{new Date(product.created_at).toLocaleString()}</p>
                            </div>
                            
                            <div>
                                <p className="text-muted-foreground">Last Updated</p>
                                <p>{new Date(product.updated_at).toLocaleString()}</p>
                            </div>
                        </div>

                        {product.published_at && (
                            <div>
                                <p className="text-sm text-muted-foreground">Published</p>
                                <p className="text-sm">{new Date(product.published_at).toLocaleString()}</p>
                            </div>
                        )}
                    </div>

                    {/* Additional Metadata */}
                    {product.slug && (
                        <div className="space-y-3">
                            <h3 className="font-semibold text-lg border-b pb-2">SEO</h3>
                            
                            <div>
                                <p className="text-sm text-muted-foreground">Slug</p>
                                <p className="text-sm font-mono">{product.slug}</p>
                            </div>

                            {product.meta_title && (
                                <div>
                                    <p className="text-sm text-muted-foreground">Meta Title</p>
                                    <p className="text-sm">{product.meta_title}</p>
                                </div>
                            )}

                            {product.meta_description && (
                                <div>
                                    <p className="text-sm text-muted-foreground">Meta Description</p>
                                    <p className="text-sm">{product.meta_description}</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Tags */}
                    {product.tags && product.tags.length > 0 && (
                        <div className="space-y-3">
                            <h3 className="font-semibold text-lg border-b pb-2">Tags</h3>
                            <div className="flex flex-wrap gap-2">
                                {product.tags.map((tag, index) => (
                                    <Badge key={index} variant="secondary">
                                        {tag}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
