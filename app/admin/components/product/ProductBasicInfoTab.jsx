"use client"

import { toast } from "sonner"
import SkuField from "@/components/admin/products/SkuField"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TabsContent } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"

export default function ProductBasicInfoTab({
    formData,
    product,
    onInputChange,
    onStatusChange,
    onSkuChange,
}) {
    return (
        <TabsContent value="basic" className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Product Information</CardTitle>
                    <CardDescription>
                        Enter the basic details about the product
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="title">Product Title *</Label>
                            <Input
                                id="title"
                                name="title"
                                value={formData.title}
                                onChange={onInputChange}
                                placeholder="Enter product title"
                                required
                            />
                        </div>

                        <SkuField
                            value={formData.sku}
                            onChange={onSkuChange}
                            onGenerate={() => toast.success("SKU generated successfully!")}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                            id="description"
                            name="description"
                            value={formData.description}
                            onChange={onInputChange}
                            placeholder="Describe your product"
                            rows={4}
                        />
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="price">
                                Price * {product?.shops?.shop_currency && (
                                    <span className="text-xs text-muted-foreground">({product.shops.shop_currency})</span>
                                )}
                            </Label>
                            <Input
                                id="price"
                                name="price"
                                type="number"
                                step="0.01"
                                min="0"
                                value={formData.price}
                                onChange={onInputChange}
                                placeholder="0.00"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="quantity">Quantity</Label>
                            <Input
                                id="quantity"
                                name="quantity"
                                type="number"
                                min="0"
                                value={formData.quantity}
                                onChange={onInputChange}
                                placeholder="Stock quantity"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="status">Status</Label>
                            <Select value={formData.status} onValueChange={onStatusChange}>
                                <SelectTrigger>
                                    <SelectValue />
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
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="category">Category</Label>
                            <Input
                                id="category"
                                name="category"
                                value={formData.category}
                                onChange={onInputChange}
                                placeholder="Product category"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="weight">Weight (kg)</Label>
                            <Input
                                id="weight"
                                name="weight"
                                type="number"
                                step="0.001"
                                min="0"
                                value={formData.weight}
                                onChange={onInputChange}
                                placeholder="0.00"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="dimensions">Dimensions</Label>
                            <Input
                                id="dimensions"
                                name="dimensions"
                                value={formData.dimensions}
                                onChange={onInputChange}
                                placeholder="L x W x H"
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>SEO & Meta Information</CardTitle>
                    <CardDescription>
                        Optimize your product for search engines
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="meta_title">Meta Title</Label>
                        <Input
                            id="meta_title"
                            name="meta_title"
                            value={formData.meta_title}
                            onChange={onInputChange}
                            placeholder="SEO title for search engines"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="meta_description">Meta Description</Label>
                        <Textarea
                            id="meta_description"
                            name="meta_description"
                            value={formData.meta_description}
                            onChange={onInputChange}
                            placeholder="SEO description for search engines"
                            rows={3}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="slug">URL Slug</Label>
                        <Input
                            id="slug"
                            name="slug"
                            value={formData.slug}
                            onChange={onInputChange}
                            placeholder="product-url-slug"
                        />
                    </div>
                </CardContent>
            </Card>
        </TabsContent>
    )
}
