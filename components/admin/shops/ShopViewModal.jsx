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
import { Loader2, Package, ChevronUp, ChevronDown } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"

export default function ShopViewModal({ open, onOpenChange, shopId, onViewProducts }) {
    const [shop, setShop] = useState(null)
    const [loading, setLoading] = useState(false)
    const [showScrollTop, setShowScrollTop] = useState(false)
    const [showScrollBottom, setShowScrollBottom] = useState(false)
    const [scrollArea, setScrollArea] = useState(null)

    useEffect(() => {
        if (open && shopId) {
            fetchShopDetails()
        }
    }, [open, shopId])

    useEffect(() => {
        // Check scroll position when content changes
        const checkScroll = () => {
            if (scrollArea) {
                const { scrollTop, scrollHeight, clientHeight } = scrollArea
                setShowScrollTop(scrollTop > 100)
                setShowScrollBottom(scrollTop < scrollHeight - clientHeight - 100)
            }
        }

        checkScroll()
        
        // Add a small delay to ensure content is rendered
        const timeoutId = setTimeout(checkScroll, 100)
        return () => clearTimeout(timeoutId)
    }, [scrollArea, shop])

    const fetchShopDetails = async () => {
        setLoading(true)
        try {
            const response = await fetch(`/api/admin/shop?id=${shopId}`)
            const result = await response.json()

            if (!response.ok) {
                throw new Error(result.error || "Failed to fetch shop")
            }

            setShop(result.data)
        } catch (error) {
            console.error("Error fetching shop:", error)
            toast.error(error.message || "Failed to fetch shop details")
            onOpenChange(false)
        } finally {
            setLoading(false)
        }
    }

    const handleScroll = (e) => {
        const { scrollTop, scrollHeight, clientHeight } = e.target
        setShowScrollTop(scrollTop > 100)
        setShowScrollBottom(scrollTop < scrollHeight - clientHeight - 100)
    }

    const scrollToTop = () => {
        if (scrollArea) {
            scrollArea.scrollTo({ top: 0, behavior: 'smooth' })
        }
    }

    const scrollToBottom = () => {
        if (scrollArea) {
            scrollArea.scrollTo({ top: scrollArea.scrollHeight, behavior: 'smooth' })
        }
    }

    if (loading || !shop) {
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

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[90vh] p-0 overflow-hidden">
                <DialogHeader className="p-6 pb-4">
                    <DialogTitle>{shop.shop_name}</DialogTitle>
                    <DialogDescription>
                        Complete shop information and details
                    </DialogDescription>
                </DialogHeader>

                {/* Scroll Indicators */}
                {showScrollTop && (
                    <button
                        onClick={scrollToTop}
                        className="absolute top-20 left-1/2 transform -translate-x-1/2 z-10 bg-background/80 backdrop-blur-sm border rounded-full p-1 shadow-lg hover:bg-background transition-colors"
                        aria-label="Scroll to top"
                    >
                        <ChevronUp className="h-4 w-4" />
                    </button>
                )}

                {showScrollBottom && (
                    <button
                        onClick={scrollToBottom}
                        className="absolute bottom-20 left-1/2 transform -translate-x-1/2 z-10 bg-background/80 backdrop-blur-sm border rounded-full p-1 shadow-lg hover:bg-background transition-colors"
                        aria-label="Scroll to bottom"
                    >
                        <ChevronDown className="h-4 w-4" />
                    </button>
                )}

                {/* Scrollable Content */}
                <ScrollArea 
                    className="h-[calc(90vh-8rem)] px-6"
                    onScroll={handleScroll}
                    ref={setScrollArea}
                >
                    <div className="space-y-6 pb-6">
                        {/* Basic Information */}
                        <div className="space-y-3">
                            <h3 className="font-semibold text-lg border-b pb-2">Basic Information</h3>
                            
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm text-muted-foreground">Shop Name</p>
                                    <p className="font-medium">{shop.shop_name}</p>
                                </div>
                                
                                <div>
                                    <p className="text-sm text-muted-foreground">Slug</p>
                                    <p className="font-mono text-sm">{shop.slug || "N/A"}</p>
                                </div>
                            </div>

                            {shop.shop_description && (
                                <div>
                                    <p className="text-sm text-muted-foreground">Description</p>
                                    <p className="text-sm">{shop.shop_description}</p>
                                </div>
                            )}

                            {shop.logo_url && (
                                <div>
                                    <p className="text-sm text-muted-foreground">Logo</p>
                                    <img src={shop.logo_url} alt={shop.shop_name} className="h-16 w-16 rounded object-cover" />
                                </div>
                            )}
                        </div>

                        {/* Contact Information */}
                        <div className="space-y-3">
                            <h3 className="font-semibold text-lg border-b pb-2">Contact Information</h3>
                            
                            <div className="grid grid-cols-2 gap-4">
                                {shop.shop_email && (
                                    <div>
                                        <p className="text-sm text-muted-foreground">Email</p>
                                        <p className="text-sm">{shop.shop_email}</p>
                                    </div>
                                )}
                                
                                {shop.shop_phone_number && (
                                    <div>
                                        <p className="text-sm text-muted-foreground">Phone</p>
                                        <p className="text-sm">{shop.shop_phone_number}</p>
                                    </div>
                                )}
                            </div>

                            {shop.website_url && (
                                <div>
                                    <p className="text-sm text-muted-foreground">Website</p>
                                    <a href={shop.website_url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">
                                        {shop.website_url}
                                    </a>
                                </div>
                            )}
                        </div>

                        {/* Status Information */}
                        <div className="space-y-3">
                            <h3 className="font-semibold text-lg border-b pb-2">Status</h3>
                            
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm text-muted-foreground">Active</p>
                                    {shop.is_active ? (
                                        <Badge className="bg-green-600">Yes</Badge>
                                    ) : (
                                        <Badge variant="destructive">No</Badge>
                                    )}
                                </div>
                                
                                <div>
                                    <p className="text-sm text-muted-foreground">Verified</p>
                                    {shop.verified ? (
                                        <Badge className="bg-blue-600">Verified</Badge>
                                    ) : (
                                        <Badge variant="secondary">Not Verified</Badge>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm text-muted-foreground">Currency</p>
                                    <p className="font-mono">{shop.shop_currency}</p>
                                </div>
                                
                                {shop.average_rating !== null && (
                                    <div>
                                        <p className="text-sm text-muted-foreground">Average Rating</p>
                                        <p className="font-medium">{shop.average_rating} / 5.0</p>
                                    </div>
                                )}
                            </div>

                            {shop.total_reviews > 0 && (
                                <div>
                                    <p className="text-sm text-muted-foreground">Total Reviews</p>
                                    <p>{shop.total_reviews}</p>
                                </div>
                            )}
                        </div>

                        {/* Categories */}
                        {shop.shop_categories && shop.shop_categories.length > 0 && (
                            <div className="space-y-3">
                                <h3 className="font-semibold text-lg border-b pb-2">Categories</h3>
                                <div className="flex flex-wrap gap-2">
                                    {shop.shop_categories.map((category, index) => (
                                        <Badge key={index} variant="secondary">
                                            {category}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Social Links */}
                        {shop.social_links && Object.keys(shop.social_links).length > 0 && (
                            <div className="space-y-3">
                                <h3 className="font-semibold text-lg border-b pb-2">Social Media</h3>
                                <div className="space-y-2">
                                    {Object.entries(shop.social_links).map(([platform, url]) => (
                                        <div key={platform}>
                                            <p className="text-sm text-muted-foreground capitalize">{platform}</p>
                                            <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">
                                                {url}
                                            </a>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Shop Hours */}
                        {shop.shop_hours && Object.keys(shop.shop_hours).length > 0 && (
                            <div className="space-y-3">
                                <h3 className="font-semibold text-lg border-b pb-2">Business Hours</h3>
                                <div className="grid grid-cols-2 gap-2">
                                    {Object.entries(shop.shop_hours).map(([day, hours]) => (
                                        <div key={day} className="flex justify-between">
                                            <span className="text-sm capitalize">{day}:</span>
                                            <span className="text-sm font-medium">{hours}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Timestamps */}
                        <div className="space-y-3">
                            <h3 className="font-semibold text-lg border-b pb-2">Timestamps</h3>
                            
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <p className="text-muted-foreground">Created</p>
                                    <p>{new Date(shop.created_at).toLocaleString()}</p>
                                </div>
                                
                                <div>
                                    <p className="text-muted-foreground">Last Updated</p>
                                    <p>{new Date(shop.updated_at).toLocaleString()}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </ScrollArea>

                {/* Actions - Fixed at bottom */}
                <div className="p-6 pt-4 border-t bg-background">
                    <Button 
                        onClick={() => {
                            onOpenChange(false)
                            onViewProducts?.(shop)
                        }}
                        className="w-full"
                    >
                        <Package className="h-4 w-4 mr-2" />
                        View Shop Products
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}