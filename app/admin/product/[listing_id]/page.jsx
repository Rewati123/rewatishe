"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import {
    ImageIcon,
    Package,
    Tags,
    FileText,
    Leaf,
    Loader2,
} from "lucide-react"
import {
    Tabs,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs"
import {
    Alert,
    AlertDescription,
    AlertTitle,
} from "@/components/ui/alert"
import { toast } from "sonner"
import ListingImageModal from "@/components/admin/marketplace/ListingImageModal"
import ListingVariationModal from "@/components/admin/marketplace/ListingVariationModal"
import ListingTagModal from "@/components/admin/marketplace/ListingTagModal"
import ListingAttributeModal from "@/components/admin/marketplace/ListingAttributeModal"
import ListingMaterialModal from "@/components/admin/marketplace/ListingMaterialModal"
import ProductPageHeader from "@/app/admin/components/product/ProductPageHeader"
import ProductBasicInfoTab from "@/app/admin/components/product/ProductBasicInfoTab"
import ProductImagesTab from "@/app/admin/components/product/ProductImagesTab"
import ProductVariationsTab from "@/app/admin/components/product/ProductVariationsTab"
import ProductMarketplaceTabs from "@/app/admin/components/product/ProductMarketplaceTabs"
import CreateListing from "@/components/listing/CreateListing"
import {
    useListingsStore,
    useListingImagesStore,
    useListingVariationsStore,
    useListingAttributesStore
} from "@/stores/listingsStore"
import { getCurrencySymbol } from "@/lib/utils/shop-utils"

export default function ProductDetailPage() {
    const params = useParams()
    const router = useRouter()
    const listingId = params.listing_id
    const isNewProduct = listingId === "new"

    // Use listings store
    const {
        isLoading: storeLoading,
        fetchListingDetails,
        updateListing,
        clearError
    } = useListingsStore()

    // Use images store
    const {
        images: storeImages,
        isLoading: imagesLoading,
        fetchImages,
        deleteImage: deleteStoreImage
    } = useListingImagesStore()

    // Use variations store
    const {
        variations: storeVariations,
        isLoading: variationsLoading,
        fetchVariations,
        deleteVariation: deleteStoreVariation
    } = useListingVariationsStore()

    // Use attributes store
    const {
        attributes: storeAttributes,
        isLoading: attributesLoading,
        fetchAttributes,
        deleteAttribute: deleteStoreAttribute
    } = useListingAttributesStore()

    // Local state
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [product, setProduct] = useState(null)
    const [activeTab, setActiveTab] = useState("basic")
    const [selectedShop, setSelectedShop] = useState(null)

    // Use ref to track marketplace data loading to prevent duplicate fetches
    const marketplaceDataLoadedRef = useRef(false)
    const marketplaceFetchInProgress = useRef(false)

    // Form data
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        price: "",
        quantity: "",
        category: "",
        status: "draft",
        sku: "",
        weight: "",
        dimensions: "",
        meta_title: "",
        meta_description: "",
        slug: "",
    })

    // Marketplace modal states
    const [marketplaceModals, setMarketplaceModals] = useState({
        image: { isOpen: false, data: null },
        variation: { isOpen: false, data: null },
        tag: { isOpen: false, data: null },
        attribute: { isOpen: false, data: null },
        material: { isOpen: false, data: null },
    })

    // Marketplace data (tags and materials not in store yet, so keep local)
    const [marketplaceData, setMarketplaceData] = useState({
        tags: [],
        materials: [],
    })

    // Fetch product using store
    const fetchProduct = useCallback(async () => {
        if (isNewProduct) {
            setLoading(false)
            return
        }

        try {
            const result = await fetchListingDetails(listingId)

            if (result.success && result.listing) {
                const fetchedProduct = result.listing
                setProduct(fetchedProduct)
                setFormData({
                    title: fetchedProduct.title || "",
                    description: fetchedProduct.description || "",
                    price: fetchedProduct.price || "",
                    quantity: fetchedProduct.quantity || fetchedProduct.stock || "",
                    category: fetchedProduct.category || "",
                    status: fetchedProduct.listing_status || fetchedProduct.status || "draft",
                    sku: fetchedProduct.sku || "",
                    weight: fetchedProduct.weight || "",
                    dimensions: typeof fetchedProduct.dimensions === 'object'
                        ? JSON.stringify(fetchedProduct.dimensions)
                        : fetchedProduct.dimensions || "",
                    meta_title: fetchedProduct.meta_title || "",
                    meta_description: fetchedProduct.meta_description || "",
                    slug: fetchedProduct.slug || "",
                })
                // Fetch marketplace data only once after product is loaded
                if (!marketplaceDataLoadedRef.current && !marketplaceFetchInProgress.current) {
                    fetchMarketplaceData()
                }
            } else {
                toast.error(result.error || "Product not found")
                router.push("/admin/product")
            }
        } catch (error) {
            console.error("Error fetching product:", error)
            toast.error("Failed to load product")
        } finally {
            setLoading(false)
        }
    }, [listingId, isNewProduct, fetchListingDetails, router])

    // Fetch marketplace data using stores
    const fetchMarketplaceData = useCallback(async () => {
        // Prevent duplicate fetches
        if (marketplaceDataLoadedRef.current || marketplaceFetchInProgress.current || isNewProduct) {
            return
        }

        marketplaceFetchInProgress.current = true

        try {
            // Fetch using stores in parallel
            const [imagesResult, variationsResult, attributesResult] = await Promise.all([
                fetchImages(listingId),
                fetchVariations(listingId),
                fetchAttributes(listingId),
            ])

            // Fetch tags and materials via API (not in store yet)
            const [tagsRes, materialsRes] = await Promise.all([
                fetch(`/api/admin/listing-tags?listing_id=${listingId}`),
                fetch(`/api/admin/listing-materials?listing_id=${listingId}`),
            ])

            const [tagsData, materialsData] = await Promise.all([
                tagsRes.json(),
                materialsRes.json(),
            ])

            setMarketplaceData({
                tags: tagsData.tags || tagsData.data || [],
                materials: materialsData.materials || materialsData.data || [],
            })

            marketplaceDataLoadedRef.current = true
        } catch (error) {
            console.error("Error fetching marketplace data:", error)
        } finally {
            marketplaceFetchInProgress.current = false
        }
    }, [listingId, isNewProduct, fetchImages, fetchVariations, fetchAttributes])

    // Initial fetch on mount
    useEffect(() => {
        // Reset marketplace data loaded flag when listing changes
        marketplaceDataLoadedRef.current = false
        marketplaceFetchInProgress.current = false

        if (isNewProduct) {
            const shopData = sessionStorage.getItem("selectedShop")

            if (shopData) {
                try {
                    setSelectedShop(JSON.parse(shopData))
                } catch (error) {
                    console.error("Invalid selectedShop in sessionStorage:", error)
                    setSelectedShop(null)
                }
            }

            setLoading(false)
        } else {
            fetchProduct()
        }

        // Cleanup on unmount
        return () => {
            clearError()
        }
    }, [listingId, isNewProduct, fetchProduct, clearError])

    const handleInputChange = (e) => {
        const { name, value } = e.target
        setFormData(prev => ({ ...prev, [name]: value }))
    }

    const handleSelectChange = (name, value) => {
        setFormData(prev => ({ ...prev, [name]: value }))
    }

    // Allow free tab switching; saving draft happens only on explicit Save action.
    const handleTabChange = useCallback((value) => {
        setActiveTab(value)
    }, [])

    // Handle save with optimistic UI updates
    const handleSave = useCallback(async () => {
        setSaving(true)

        // Optimistic update - save current state for rollback
        const previousProduct = product ? { ...product } : null
        const previousFormData = { ...formData }

        try {
            const updatePayload = {
                title: formData.title,
                description: formData.description,
                price: parseFloat(formData.price) || 0,
                stock: parseInt(formData.quantity, 10) || 0,
                quantity: parseInt(formData.quantity, 10) || 0,
                category: formData.category,
                listing_status: formData.status,
                sku: formData.sku,
                weight: formData.weight ? parseFloat(formData.weight) : null,
                dimensions: formData.dimensions,
                meta_title: formData.meta_title,
                meta_description: formData.meta_description,
                slug: formData.slug,
            }

            // Optimistic update local state
            setProduct(prev => ({ ...prev, ...updatePayload }))

            const result = await updateListing(listingId, updatePayload)

            if (result.success) {
                toast.success("Product updated successfully!")
                // Refresh to get latest data
                await fetchProduct()
            } else {
                // Rollback on failure
                setProduct(previousProduct)
                setFormData(previousFormData)
                throw new Error(result.error || "Failed to update product")
            }
        } catch (error) {
            console.error("Error saving product:", error)
            toast.error(error.message || "Failed to save product")
            // Rollback on failure
            if (previousProduct) {
                setProduct(previousProduct)
            }
            setFormData(previousFormData)
        } finally {
            setSaving(false)
        }
    }, [listingId, formData, product, updateListing, fetchProduct])

    const openMarketplaceModal = useCallback((type, data = null) => {
        setMarketplaceModals(prev => ({
            ...prev,
            [type]: { isOpen: true, data }
        }))
    }, [])

    const closeMarketplaceModal = useCallback((type) => {
        setMarketplaceModals(prev => ({
            ...prev,
            [type]: { isOpen: false, data: null }
        }))
    }, [])

    // Handle marketplace success with optimistic refresh
    const handleMarketplaceSuccess = useCallback((type) => {
        closeMarketplaceModal(type)
        // Reset flags to allow refetch
        marketplaceDataLoadedRef.current = false
        marketplaceFetchInProgress.current = false
        // Refetch marketplace data
        fetchMarketplaceData()
        toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} saved successfully!`)
    }, [closeMarketplaceModal, fetchMarketplaceData])

    // Handle marketplace item deletion with optimistic UI
    const handleDeleteMarketplaceItem = useCallback(async (type, id) => {
        if (!confirm(`Are you sure you want to delete this ${type}?`)) return

        try {
            let result

            // Use store methods for image, variation, attribute
            if (type === 'image') {
                result = await deleteStoreImage(id)
            } else if (type === 'variation') {
                result = await deleteStoreVariation(id)
            } else if (type === 'attribute') {
                result = await deleteStoreAttribute(id)
            } else {
                // For tags and materials, use API directly
                const endpoints = {
                    tag: "/api/admin/listing-tags",
                    material: "/api/admin/listing-materials",
                }

                const response = await fetch(`${endpoints[type]}?id=${id}`, {
                    method: "DELETE",
                })

                result = { success: response.ok }

                if (!response.ok) {
                    const data = await response.json()
                    result.error = data.error
                }
            }

            if (result.success) {
                toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} deleted successfully!`)

                // For tags and materials, refetch
                if (type === 'tag' || type === 'material') {
                    marketplaceDataLoadedRef.current = false
                    marketplaceFetchInProgress.current = false
                    fetchMarketplaceData()
                }
            } else {
                toast.error(result.error || `Failed to delete ${type}`)
            }
        } catch (error) {
            console.error(`Error deleting ${type}:`, error)
            toast.error(`Failed to delete ${type}`)
        }
    }, [deleteStoreImage, deleteStoreVariation, deleteStoreAttribute, fetchMarketplaceData])

    // Combined loading state
    const isLoadingState = loading || storeLoading

    if (isLoadingState && !product && !isNewProduct) {
        return (
            <div className="container mx-auto py-8">
                <div className="flex items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin mr-3" />
                    <span>Loading product...</span>
                </div>
            </div>
        )
    }

    if (isNewProduct) {
        if (!selectedShop?.id) {
            return (
                <div className="container mx-auto py-8 space-y-4">
                    <Alert>
                        <AlertTitle>Shop Selection Required</AlertTitle>
                        <AlertDescription>
                            Please select a shop before creating a new product.
                        </AlertDescription>
                    </Alert>
                </div>
            )
        }

        return (
            <CreateListing
                shopId={selectedShop.id}
                shopCurrency={selectedShop.shop_currency}
                currencySymbol={getCurrencySymbol(selectedShop.shop_currency)}
                onSuccess={() => router.push("/admin/product")}
                onCancel={() => router.push("/admin/product")}
            />
        )
    }

    return (
        <div className="container mx-auto py-8 space-y-6">
            <ProductPageHeader
                listingId={listingId}
                saving={saving}
                onBack={() => router.push("/admin/product")}
                onSave={handleSave}
            />

            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
                <TabsList className="grid w-full grid-cols-6">
                    <TabsTrigger value="basic">Basic Info</TabsTrigger>
                    <TabsTrigger value="images">
                        <ImageIcon className="w-4 h-4 mr-2" />
                        Images
                    </TabsTrigger>
                    <TabsTrigger value="variations">
                        <Package className="w-4 h-4 mr-2" />
                        Variations
                    </TabsTrigger>
                    <TabsTrigger value="tags">
                        <Tags className="w-4 h-4 mr-2" />
                        Tags/SEO
                    </TabsTrigger>
                    <TabsTrigger value="attributes">
                        <FileText className="w-4 h-4 mr-2" />
                        Attributes
                    </TabsTrigger>
                    <TabsTrigger value="materials">
                        <Leaf className="w-4 h-4 mr-2" />
                        Materials
                    </TabsTrigger>
                </TabsList>

                <ProductBasicInfoTab
                    formData={formData}
                    product={product}
                    onInputChange={handleInputChange}
                    onStatusChange={(value) => handleSelectChange("status", value)}
                    onSkuChange={(sku) => setFormData(prev => ({ ...prev, sku }))}
                />

                <ProductImagesTab
                    images={storeImages}
                    imagesLoading={imagesLoading}
                    onOpenModal={openMarketplaceModal}
                    onDeleteItem={handleDeleteMarketplaceItem}
                />

                <ProductVariationsTab
                    variations={storeVariations}
                    variationsLoading={variationsLoading}
                    onOpenModal={openMarketplaceModal}
                    onDeleteItem={handleDeleteMarketplaceItem}
                />

                <ProductMarketplaceTabs
                    tags={marketplaceData.tags}
                    materials={marketplaceData.materials}
                    attributes={storeAttributes}
                    attributesLoading={attributesLoading}
                    onOpenModal={openMarketplaceModal}
                    onDeleteItem={handleDeleteMarketplaceItem}
                />
            </Tabs>

            {/* Marketplace Modals */}
            <>
                <ListingImageModal
                    isOpen={marketplaceModals.image.isOpen}
                    onClose={() => closeMarketplaceModal('image')}
                    onSuccess={() => handleMarketplaceSuccess('image')}
                    listingId={listingId}
                    image={marketplaceModals.image.data}
                />

                <ListingVariationModal
                    isOpen={marketplaceModals.variation.isOpen}
                    onClose={() => closeMarketplaceModal('variation')}
                    onSuccess={() => handleMarketplaceSuccess('variation')}
                    listingId={listingId}
                    variation={marketplaceModals.variation.data}
                />

                <ListingTagModal
                    isOpen={marketplaceModals.tag.isOpen}
                    onClose={() => closeMarketplaceModal('tag')}
                    onSuccess={() => handleMarketplaceSuccess('tag')}
                    listingId={listingId}
                    tag={marketplaceModals.tag.data}
                />

                <ListingAttributeModal
                    isOpen={marketplaceModals.attribute.isOpen}
                    onClose={() => closeMarketplaceModal('attribute')}
                    onSuccess={() => handleMarketplaceSuccess('attribute')}
                    listingId={listingId}
                    attribute={marketplaceModals.attribute.data}
                />

                <ListingMaterialModal
                    isOpen={marketplaceModals.material.isOpen}
                    onClose={() => closeMarketplaceModal('material')}
                    onSuccess={() => handleMarketplaceSuccess('material')}
                    listingId={listingId}
                    material={marketplaceModals.material.data}
                />
            </>
        </div>
    )
}
