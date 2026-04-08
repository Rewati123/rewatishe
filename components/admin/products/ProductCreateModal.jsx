"use client"

import { useState } from "react"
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
import { ScrollArea } from "@radix-ui/react-scroll-area"

export default function ProductCreateModal({ open, onOpenChange, onSuccess }) {
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        listing_type: "physical",
        price: "",
        quantity: "1",
        stock: "",
        category: "",
        is_active: true,
        listing_status: "draft",
        sku: "",
        weight: "",
        // Digital fields
        digital_file_url: "",
        digital_file_type: "",
        digital_file_size: "",
        download_limit: "",
        // Service fields
        booking_duration_minutes: "",
        is_online: false,
        meeting_url: "",
        max_attendees: "1",
    })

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

            if (!formData.price || parseFloat(formData.price) < 0) {
                toast.error("Valid price is required")
                setLoading(false)
                return
            }

            // Get shop_id - you'll need to implement this based on your auth system
            // For now, we'll need to fetch the admin's shop or allow selection
            const shopId = await getAdminShopId()
            if (!shopId) {
                toast.error("Shop ID not found. Please ensure you have a shop set up.")
                setLoading(false)
                return
            }

            // Prepare payload based on listing type
            const payload = {
                shop_id: shopId,
                title: formData.title.trim(),
                description: formData.description.trim() || null,
                listing_type: formData.listing_type,
                price: parseFloat(formData.price),
                quantity: parseInt(formData.quantity) || 1,
                is_active: formData.is_active,
                listing_status: formData.listing_status,
                category: formData.category.trim() || null,
            }

            // Add type-specific fields
            if (formData.listing_type === "physical") {
                payload.stock = parseInt(formData.stock) || 0
                payload.sku = formData.sku.trim() || null
                payload.weight = formData.weight ? parseFloat(formData.weight) : null
            } else if (formData.listing_type === "digital") {
                payload.digital_file_url = formData.digital_file_url.trim()
                payload.digital_file_type = formData.digital_file_type.trim()
                payload.digital_file_size = formData.digital_file_size ? parseInt(formData.digital_file_size) : null
                payload.download_limit = formData.download_limit ? parseInt(formData.download_limit) : null
            } else if (formData.listing_type === "service") {
                payload.booking_duration_minutes = parseInt(formData.booking_duration_minutes) || null
                payload.is_online = formData.is_online
                payload.max_attendees = parseInt(formData.max_attendees) || 1
                
                if (formData.is_online) {
                    payload.meeting_url = formData.meeting_url.trim()
                }
            }

            const response = await fetch("/api/admin/product", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })

            const result = await response.json()

            if (!response.ok) {
                throw new Error(result.error || "Failed to create listing")
            }

            toast.success("Product created successfully!")
            onSuccess?.()
            onOpenChange(false)
            
            // Reset form
            setFormData({
                title: "",
                description: "",
                listing_type: "physical",
                price: "",
                quantity: "1",
                stock: "",
                category: "",
                is_active: true,
                listing_status: "draft",
                sku: "",
                weight: "",
                digital_file_url: "",
                digital_file_type: "",
                digital_file_size: "",
                download_limit: "",
                booking_duration_minutes: "",
                is_online: false,
                meeting_url: "",
                max_attendees: "1",
            })
        } catch (error) {
            console.error("Error creating product:", error)
            toast.error(error.message || "Failed to create product")
        } finally {
            setLoading(false)
        }
    }

    // Helper function to get admin shop ID
    async function getAdminShopId() {
        try {
            const res = await fetch("/api/admin/my-shop")
            const data = await res.json()
            
            if (!res.ok || !data.shop_id) {
                toast.error(data.message || "Please create a shop before adding products")
                return null
            }
            
            return data.shop_id
        } catch (error) {
            console.error("Error fetching shop ID:", error)
            toast.error("Failed to fetch shop information")
            return null
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[95vh]">
                <DialogHeader>
                    <DialogTitle>Create New Product</DialogTitle>
                    <DialogDescription>
                        Add a new product to your inventory
                    </DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[90vh] overflow-y-auto" >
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
                            <Label htmlFor="price">Price (₹) *</Label>
                            <Input
                                id="price"
                                type="number"
                                step="0.01"
                                value={formData.price}
                                onChange={(e) => handleChange("price", e.target.value)}
                                placeholder="0.00"
                                required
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
                                    <Label htmlFor="stock">Stock *</Label>
                                    <Input
                                        id="stock"
                                        type="number"
                                        value={formData.stock}
                                        onChange={(e) => handleChange("stock", e.target.value)}
                                        placeholder="0"
                                        required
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
                                <Label htmlFor="digital_file_url">File URL *</Label>
                                <Input
                                    id="digital_file_url"
                                    value={formData.digital_file_url}
                                    onChange={(e) => handleChange("digital_file_url", e.target.value)}
                                    placeholder="https://example.com/file.pdf"
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="digital_file_type">File Type *</Label>
                                    <Input
                                        id="digital_file_type"
                                        value={formData.digital_file_type}
                                        onChange={(e) => handleChange("digital_file_type", e.target.value)}
                                        placeholder="pdf, video, audio"
                                        required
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
                                    <Label htmlFor="booking_duration_minutes">Duration (minutes) *</Label>
                                    <Input
                                        id="booking_duration_minutes"
                                        type="number"
                                        value={formData.booking_duration_minutes}
                                        onChange={(e) => handleChange("booking_duration_minutes", e.target.value)}
                                        placeholder="60"
                                        required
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
                                    <Label htmlFor="meeting_url">Meeting URL *</Label>
                                    <Input
                                        id="meeting_url"
                                        value={formData.meeting_url}
                                        onChange={(e) => handleChange("meeting_url", e.target.value)}
                                        placeholder="https://meet.example.com/session"
                                        required={formData.is_online}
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
                            Create Product
                        </Button>
                    </div>
                </form>
                </ScrollArea>
            </DialogContent>
        </Dialog>
    )
}
