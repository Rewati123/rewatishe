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
import { Loader2, Upload, X, Image as ImageIcon } from "lucide-react"
import { toast } from "sonner"
import { ScrollArea } from "@/components/ui/scroll-area"
import ShopSEOSection from "./ShopSEOSection"
import { supabase } from "@/lib/supabase"

export default function ShopEditModal({ open, onOpenChange, shopId, onSuccess }) {
    const [loading, setLoading] = useState(false)
    const [fetching, setFetching] = useState(false)
    const [formData, setFormData] = useState(null)
    const [files, setFiles] = useState({
        logo: null,
        og_image: null,
        twitter_image: null,
    })
    const [previews, setPreviews] = useState({
        logo: null,
        og_image: null,
        twitter_image: null,
    })
    const [uploading, setUploading] = useState({
        logo: false,
        og_image: false,
        twitter_image: false,
    })

    useEffect(() => {
        if (open && shopId) {
            fetchShopDetails()
        }
    }, [open, shopId])

    const fetchShopDetails = async () => {
        setFetching(true)
        try {
            const response = await fetch(`/api/admin/shop?id=${shopId}`)
            const result = await response.json()

            if (!response.ok) {
                throw new Error(result.error || "Failed to fetch shop")
            }

            setFormData({
                id: result.data.id,
                shop_name: result.data.shop_name || "",
                shop_description: result.data.shop_description || "",
                logo_url: result.data.logo_url || "",
                website_url: result.data.website_url || "",
                shop_phone_number: result.data.shop_phone_number || "",
                shop_email: result.data.shop_email || "",
                shop_currency: result.data.shop_currency || "INR",
                is_active: result.data.is_active || false,
                verified: result.data.verified || false,
                // SEO fields
                seo_title: result.data.seo_title || "",
                seo_description: result.data.seo_description || "",
                seo_keywords: result.data.seo_keywords || [],
                meta_title: result.data.meta_title || "",
                meta_description: result.data.meta_description || "",
                open_graph_title: result.data.open_graph_title || "",
                open_graph_description: result.data.open_graph_description || "",
                open_graph_image: result.data.open_graph_image || "",
                twitter_card_type: result.data.twitter_card_type || "summary_large_image",
                twitter_title: result.data.twitter_title || "",
                twitter_description: result.data.twitter_description || "",
                twitter_image: result.data.twitter_image || "",
                canonical_url: result.data.canonical_url || "",
                robots_index: result.data.robots_index ?? true,
                robots_follow: result.data.robots_follow ?? true,
                seo_priority: result.data.seo_priority || 0.5,
            })
        } catch (error) {
            console.error("Error fetching shop:", error)
            toast.error(error.message || "Failed to fetch shop details")
            onOpenChange(false)
        } finally {
            setFetching(false)
        }
    }

    const handleChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }))
    }

    const handleFileChange = (type, e) => {
        const file = e.target.files?.[0]
        if (file) {
            // Validate file type
            if (!file.type.startsWith("image/")) {
                toast.error("Please select an image file")
                return
            }
            // Validate file size (max 5MB)
            if (file.size > 5 * 1024 * 1024) {
                toast.error("Image size should be less than 5MB")
                return
            }
            setFiles((prev) => ({ ...prev, [type]: file }))
            // Create preview
            const reader = new FileReader()
            reader.onloadend = () => {
                setPreviews((prev) => ({ ...prev, [type]: reader.result }))
            }
            reader.readAsDataURL(file)
        }
    }

    const handleFileRemove = (type) => {
        setFiles((prev) => ({ ...prev, [type]: null }))
        setPreviews((prev) => ({ ...prev, [type]: null }))
        // Also clear the URL from formData
        if (type === "logo") {
            setFormData((prev) => ({ ...prev, logo_url: "" }))
        } else if (type === "og_image") {
            setFormData((prev) => ({ ...prev, open_graph_image: "" }))
        } else if (type === "twitter_image") {
            setFormData((prev) => ({ ...prev, twitter_image: "" }))
        }
    }

    const uploadFile = async (file, folder) => {
        const fileExt = file.name.split(".").pop()
        const fileName = `${folder}/${Date.now()}-${Math.random()
            .toString(36)
            .substring(7)}.${fileExt}`

        const { data, error } = await supabase.storage
            .from("shop-images")
            .upload(fileName, file)

        if (error) throw error

        const {
            data: { publicUrl },
        } = supabase.storage.from("shop-images").getPublicUrl(fileName)

        return publicUrl
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)

        try {
            if (!formData.shop_name || formData.shop_name.trim().length < 2) {
                toast.error("Shop name must be at least 2 characters long")
                setLoading(false)
                return
            }

            // Upload files if new ones are selected
            let logoUrl = formData.logo_url
            let ogImageUrl = formData.open_graph_image
            let twitterImageUrl = formData.twitter_image

            if (files.logo) {
                setUploading((prev) => ({ ...prev, logo: true }))
                toast.info("Uploading shop logo...")
                logoUrl = await uploadFile(files.logo, "logos")
                setUploading((prev) => ({ ...prev, logo: false }))
                toast.success("Logo uploaded successfully")
            }

            if (files.og_image) {
                setUploading((prev) => ({ ...prev, og_image: true }))
                toast.info("Uploading OG image...")
                ogImageUrl = await uploadFile(files.og_image, "og-images")
                setUploading((prev) => ({ ...prev, og_image: false }))
                toast.success("OG image uploaded successfully")
            }

            if (files.twitter_image) {
                setUploading((prev) => ({ ...prev, twitter_image: true }))
                toast.info("Uploading Twitter image...")
                twitterImageUrl = await uploadFile(files.twitter_image, "twitter-images")
                setUploading((prev) => ({ ...prev, twitter_image: false }))
                toast.success("Twitter image uploaded successfully")
            }

            const payload = {
                id: formData.id,
                shop_name: formData.shop_name.trim(),
                shop_description: formData.shop_description.trim() || null,
                logo_url: logoUrl?.trim() || null,
                website_url: formData.website_url.trim() || null,
                shop_phone_number: formData.shop_phone_number.trim() || null,
                shop_email: formData.shop_email.trim() || null,
                shop_currency: formData.shop_currency,
                is_active: formData.is_active,
                verified: formData.verified,
                // SEO fields
                seo_title: formData.seo_title?.trim() || null,
                seo_description: formData.seo_description?.trim() || null,
                seo_keywords: formData.seo_keywords || [],
                meta_title: formData.meta_title?.trim() || null,
                meta_description: formData.meta_description?.trim() || null,
                open_graph_title: formData.open_graph_title?.trim() || null,
                open_graph_description: formData.open_graph_description?.trim() || null,
                open_graph_image: ogImageUrl?.trim() || null,
                twitter_card_type: formData.twitter_card_type || "summary_large_image",
                twitter_title: formData.twitter_title?.trim() || null,
                twitter_description: formData.twitter_description?.trim() || null,
                twitter_image: twitterImageUrl?.trim() || null,
                canonical_url: formData.canonical_url?.trim() || null,
                robots_index: formData.robots_index ?? true,
                robots_follow: formData.robots_follow ?? true,
                seo_priority: formData.seo_priority || 0.5,
            }

            const response = await fetch("/api/admin/shop", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })

            const result = await response.json()

            if (!response.ok) {
                throw new Error(result.error || "Failed to update shop")
            }

            toast.success("Shop updated successfully!")
            onSuccess?.()
            onOpenChange(false)
        } catch (error) {
            console.error("Error updating shop:", error)
            toast.error(error.message || "Failed to update shop")
        } finally {
            setLoading(false)
        }
    }

    if (!formData && fetching) {
        return (
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Loading Shop Details</DialogTitle>
                        <DialogDescription>Please wait while we fetch the shop information</DialogDescription>
                    </DialogHeader>
                    <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin" />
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
            <DialogContent className="max-w-2xl max-h-[95vh] p-0 overflow-hidden">
                <DialogHeader className="p-6 pb-4">
                    <DialogTitle>Edit Shop</DialogTitle>
                    <DialogDescription>
                        Update shop information and settings
                    </DialogDescription>
                </DialogHeader>

                <ScrollArea className="h-[calc(95vh-10rem)] px-6">
                    <form onSubmit={handleSubmit} className="space-y-4 pb-6 p-2">
                        {/* Shop Name */}
                        <div className="space-y-2">
                            <Label htmlFor="shop_name">Shop Name *</Label>
                            <Input
                                id="shop_name"
                                value={formData.shop_name}
                                onChange={(e) => handleChange("shop_name", e.target.value)}
                                placeholder="Shop name"
                                required
                            />
                        </div>

                        {/* Description */}
                        <div className="space-y-2">
                            <Label htmlFor="shop_description">Description</Label>
                            <Textarea
                                id="shop_description"
                                value={formData.shop_description}
                                onChange={(e) => handleChange("shop_description", e.target.value)}
                                placeholder="Shop description"
                                rows={4}
                            />
                        </div>

                        {/* Logo Upload */}
                        <div className="space-y-2">
                            <Label>Shop Logo</Label>
                            {(previews.logo || formData.logo_url) ? (
                                <div className="relative">
                                    <img
                                        src={previews.logo || formData.logo_url}
                                        alt="Shop Logo"
                                        className="w-full h-48 object-cover rounded border"
                                    />
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        className="absolute top-2 right-2"
                                        onClick={() => handleFileRemove("logo")}
                                        disabled={uploading.logo}
                                    >
                                        <X className="w-4 h-4" />
                                    </Button>
                                </div>
                            ) : (
                                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-purple-500 transition-colors">
                                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                        <Upload className="w-8 h-8 text-gray-400 mb-2" />
                                        <p className="text-sm text-gray-500">
                                            <span className="font-semibold">Click to upload</span> or drag and drop
                                        </p>
                                        <p className="text-xs text-gray-400">PNG, JPG, WebP (max 5MB)</p>
                                    </div>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => handleFileChange("logo", e)}
                                        disabled={uploading.logo}
                                    />
                                </label>
                            )}
                            {uploading.logo && (
                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Uploading logo...
                                </div>
                            )}
                        </div>

                        {/* Website URL */}
                        <div className="space-y-2">
                            <Label htmlFor="website_url">Website URL</Label>
                            <Input
                                id="website_url"
                                value={formData.website_url}
                                onChange={(e) => handleChange("website_url", e.target.value)}
                                placeholder="https://example.com"
                            />
                        </div>

                        {/* Contact Info */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="shop_email">Email</Label>
                                <Input
                                    id="shop_email"
                                    type="email"
                                    value={formData.shop_email}
                                    onChange={(e) => handleChange("shop_email", e.target.value)}
                                    placeholder="shop@example.com"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="shop_phone_number">Phone</Label>
                                <Input
                                    id="shop_phone_number"
                                    value={formData.shop_phone_number}
                                    onChange={(e) => handleChange("shop_phone_number", e.target.value)}
                                    placeholder="+91-9999999999"
                                />
                            </div>
                        </div>

                        {/* Currency */}
                        <div className="space-y-2">
                            <Label htmlFor="shop_currency">Currency</Label>
                            <Input
                                id="shop_currency"
                                value={formData.shop_currency}
                                onChange={(e) => handleChange("shop_currency", e.target.value.toUpperCase())}
                                placeholder="INR"
                                maxLength={3}
                            />
                        </div>

                        {/* Status Toggles */}
                        <div className="space-y-3">
                            <div className="flex items-center space-x-2">
                                <input
                                    type="checkbox"
                                    id="is_active"
                                    checked={formData.is_active}
                                    onChange={(e) => handleChange("is_active", e.target.checked)}
                                    className="rounded"
                                />
                                <Label htmlFor="is_active">Active Shop</Label>
                            </div>

                            <div className="flex items-center space-x-2">
                                <input
                                    type="checkbox"
                                    id="verified"
                                    checked={formData.verified}
                                    onChange={(e) => handleChange("verified", e.target.checked)}
                                    className="rounded"
                                />
                                <Label htmlFor="verified">Verified Shop</Label>
                            </div>
                        </div>

                        {/* SEO Section */}
                        <div className="border-t pt-6 mt-6">
                            <h3 className="text-lg font-semibold mb-4">Search Engine Optimization (SEO)</h3>
                            <ShopSEOSection
                                formData={formData}
                                onChange={setFormData}
                                files={files}
                                previews={previews}
                                onFileChange={handleFileChange}
                                onFileRemove={handleFileRemove}
                                uploading={uploading}
                            />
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
                                Update Shop
                            </Button>
                        </div>
                    </form>
                </ScrollArea>
            </DialogContent>
        </Dialog>
    )
}