"use client"

import { useState, useEffect } from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { ScrollArea } from "@/components/ui/scroll-area"

export default function ProductEditModal({ open, onOpenChange, productId, onSuccess }) {
    const [loading, setLoading] = useState(false)
    const [fetching, setFetching] = useState(false)
    const [formData, setFormData] = useState(null)

    // Fetch product details when modal opens
    useEffect(() => {
        if (open && productId) {
            fetchProductDetails()
        }
    }, [open, productId])

    const fetchProductDetails = async () => {
        setFetching(true)
        try {
            const response = await fetch(`/api/admin/product?id=${productId}`)
            const result = await response.json()

            if (!response.ok) {
                throw new Error(result.error || "Failed to fetch product")
            }

            setFormData({
                id: result.data.id,
                title: result.data.title || "",
                description: result.data.description || "",
                listing_type: result.data.listing_type || "physical",
                price: result.data.price?.toString() || "",
                quantity: result.data.quantity?.toString() || "1",
                stock: result.data.stock?.toString() || "",
                category: result.data.category || "",
                is_active: result.data.is_active || false,
                listing_status: result.data.listing_status || "draft",
                sku: result.data.sku || "",
                weight: result.data.weight?.toString() || "",
                digital_file_url: result.data.digital_file_url || "",
                digital_file_type: result.data.digital_file_type || "",
                digital_file_size: result.data.digital_file_size?.toString() || "",
                download_limit: result.data.download_limit?.toString() || "",
                booking_duration_minutes: result.data.booking_duration_minutes?.toString() || "",
                is_online: result.data.is_online || false,
                meeting_url: result.data.meeting_url || "",
                max_attendees: result.data.max_attendees?.toString() || "1",
            })
        } catch (error) {
            console.error("Error fetching product:", error)
            toast.error(error.message || "Failed to fetch product details")
            onOpenChange(false)
        } finally {
            setFetching(false)
        }
    }

    const handleChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)

        try {
            // Validate required fields
            if (!formData.title || formData.title.trim().length < 3) {
                toast.error("Title must be at least 3 characters long")
                setLoading(false)
                return
            }

            if (formData.price && parseFloat(formData.price) < 0) {
                toast.error("Price must be a positive number")
                setLoading(false)
                return
            }

            // Prepare payload
            const payload = {
                id: formData.id,
                title: formData.title.trim(),
                description: formData.description.trim() || null,
                listing_type: formData.listing_type,
                is_active: formData.is_active,
                listing_status: formData.listing_status,
                category: formData.category.trim() || null,
            }

            // Add optional fields if they exist
            if (formData.price) payload.price = parseFloat(formData.price)
            if (formData.quantity) payload.quantity = parseInt(formData.quantity)

            // Add type-specific fields
            if (formData.listing_type === "physical") {
                if (formData.stock) payload.stock = parseInt(formData.stock)
                if (formData.sku) payload.sku = formData.sku.trim()
                if (formData.weight) payload.weight = parseFloat(formData.weight)
            } else if (formData.listing_type === "digital") {
                if (formData.digital_file_url) payload.digital_file_url = formData.digital_file_url.trim()
                if (formData.digital_file_type) payload.digital_file_type = formData.digital_file_type.trim()
                if (formData.digital_file_size) payload.digital_file_size = parseInt(formData.digital_file_size)
                if (formData.download_limit) payload.download_limit = parseInt(formData.download_limit)
            } else if (formData.listing_type === "service") {
                if (formData.booking_duration_minutes) payload.booking_duration_minutes = parseInt(formData.booking_duration_minutes)
                payload.is_online = formData.is_online
                if (formData.max_attendees) payload.max_attendees = parseInt(formData.max_attendees)
                if (formData.is_online && formData.meeting_url) {
                    payload.meeting_url = formData.meeting_url.trim()
                }
            }

            const response = await fetch("/api/admin/product", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })

            const result = await response.json()

            if (!response.ok) {
                throw new Error(result.error || "Failed to update listing")
            }

            toast.success("Product updated successfully!")
            onSuccess?.()
            onOpenChange(false)
        } catch (error) {
            console.error("Error updating product:", error)
            toast.error(error.message || "Failed to update product")
        } finally {
            setLoading(false)
        }
    }

    if (!formData && fetching) {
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

    if (!formData) {
        return null
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[95vh] overflow-y-auto p-4">
                <DialogHeader>
                    <DialogTitle>Edit Product</DialogTitle>
                    <DialogDescription>
                        Update product information
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 p-4">
                    {/* Title */}
                    <div className="space-y-2">
                        <Label htmlFor="title">Title *</Label>
                        <Input
                            id="title"
                            value={formData.title}
                            onChange={(e) => handleChange("title", e.target.value)}
                            placeholder="Product title"
                            required
                        />
                    </div>

                    {/* Description */}
                    <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                            id="description"
                            value={formData.description}
                            onChange={(e) => handleChange("description", e.target.value)}
                            placeholder="Product description"
                            rows={4}
                        />
                    </div>

                    {/* Listing Type */}
                    <div className="space-y-2">
                        <Label htmlFor="listing_type">Listing Type *</Label>
                        <Select
                            value={formData.listing_type}
                            onValueChange={(value) => handleChange("listing_type", value)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="physical">Physical Product</SelectItem>
                                <SelectItem value="digital">Digital Product</SelectItem>
                                <SelectItem value="service">Service</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Price & Quantity */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="price">Price (₹)</Label>
                            <Input
                                id="price"
                                type="number"
                                step="0.01"
                                value={formData.price}
                                onChange={(e) => handleChange("price", e.target.value)}
                                placeholder="0.00"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="quantity">Quantity</Label>
                            <Input
                                id="quantity"
                                type="number"
                                value={formData.quantity}
                                onChange={(e) => handleChange("quantity", e.target.value)}
                                placeholder="1"
                            />
                        </div>
                    </div>

                    {/* Category */}
                    <div className="space-y-2">
                        <Label htmlFor="category">Category</Label>
                        <Input
                            id="category"
                            value={formData.category}
                            onChange={(e) => handleChange("category", e.target.value)}
                            placeholder="e.g., Electronics, Clothing"
                        />
                    </div>

                    {/* Type-specific fields */}
                    {formData.listing_type === "physical" && (
                        <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                            <h3 className="font-medium">Physical Product Details</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="stock">Stock</Label>
                                    <Input
                                        id="stock"
                                        type="number"
                                        value={formData.stock}
                                        onChange={(e) => handleChange("stock", e.target.value)}
                                        placeholder="0"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="sku">SKU</Label>
                                    <Input
                                        id="sku"
                                        value={formData.sku}
                                        onChange={(e) => handleChange("sku", e.target.value)}
                                        placeholder="SKU-001"
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="weight">Weight (kg)</Label>
                                <Input
                                    id="weight"
                                    type="number"
                                    step="0.001"
                                    value={formData.weight}
                                    onChange={(e) => handleChange("weight", e.target.value)}
                                    placeholder="0.500"
                                />
                            </div>
                        </div>
                    )}

                    {formData.listing_type === "digital" && (
                        <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                            <h3 className="font-medium">Digital Product Details</h3>
                            <div className="space-y-2">
                                <Label htmlFor="digital_file_url">File URL</Label>
                                <Input
                                    id="digital_file_url"
                                    value={formData.digital_file_url}
                                    onChange={(e) => handleChange("digital_file_url", e.target.value)}
                                    placeholder="https://example.com/file.pdf"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="digital_file_type">File Type</Label>
                                    <Input
                                        id="digital_file_type"
                                        value={formData.digital_file_type}
                                        onChange={(e) => handleChange("digital_file_type", e.target.value)}
                                        placeholder="pdf, video, audio"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="digital_file_size">File Size (bytes)</Label>
                                    <Input
                                        id="digital_file_size"
                                        type="number"
                                        value={formData.digital_file_size}
                                        onChange={(e) => handleChange("digital_file_size", e.target.value)}
                                        placeholder="1024000"
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="download_limit">Download Limit</Label>
                                <Input
                                    id="download_limit"
                                    type="number"
                                    value={formData.download_limit}
                                    onChange={(e) => handleChange("download_limit", e.target.value)}
                                    placeholder="Leave empty for unlimited"
                                />
                            </div>
                        </div>
                    )}

                    {formData.listing_type === "service" && (
                        <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                            <h3 className="font-medium">Service Details</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="booking_duration_minutes">Duration (minutes)</Label>
                                    <Input
                                        id="booking_duration_minutes"
                                        type="number"
                                        value={formData.booking_duration_minutes}
                                        onChange={(e) => handleChange("booking_duration_minutes", e.target.value)}
                                        placeholder="60"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="max_attendees">Max Attendees</Label>
                                    <Input
                                        id="max_attendees"
                                        type="number"
                                        value={formData.max_attendees}
                                        onChange={(e) => handleChange("max_attendees", e.target.value)}
                                        placeholder="1"
                                    />
                                </div>
                            </div>
                            <div className="flex items-center space-x-2">
                                <input
                                    type="checkbox"
                                    id="is_online"
                                    checked={formData.is_online}
                                    onChange={(e) => handleChange("is_online", e.target.checked)}
                                    className="rounded"
                                />
                                <Label htmlFor="is_online">Online Service</Label>
                            </div>
                            {formData.is_online && (
                                <div className="space-y-2">
                                    <Label htmlFor="meeting_url">Meeting URL</Label>
                                    <Input
                                        id="meeting_url"
                                        value={formData.meeting_url}
                                        onChange={(e) => handleChange("meeting_url", e.target.value)}
                                        placeholder="https://meet.example.com/session"
                                    />
                                </div>
                            )}
                        </div>
                    )}

                    {/* Status */}
                    <div className="space-y-2">
                        <Label htmlFor="listing_status">Status</Label>
                        <Select
                            value={formData.listing_status}
                            onValueChange={(value) => handleChange("listing_status", value)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="draft">Draft</SelectItem>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="paused">Paused</SelectItem>
                                <SelectItem value="sold_out">Sold Out</SelectItem>
                                <SelectItem value="archived">Archived</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Active Toggle */}
                    <div className="flex items-center space-x-2">
                        <input
                            type="checkbox"
                            id="is_active"
                            checked={formData.is_active}
                            onChange={(e) => handleChange("is_active", e.target.checked)}
                            className="rounded"
                        />
                        <Label htmlFor="is_active">Active Listing</Label>
                    </div>

                    {/* Submit Buttons */}
                    <div className="flex justify-end gap-2 pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={loading}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Update Product
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
