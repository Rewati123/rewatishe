"use client"

import { ImageIcon, Pencil, Plus, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { TabsContent } from "@/components/ui/tabs"

export default function ProductImagesTab({
    images,
    imagesLoading,
    onOpenModal,
    onDeleteItem,
}) {
    return (
        <TabsContent value="images" className="space-y-4">
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>Product Images</CardTitle>
                            <CardDescription>
                                Manage product images ({images.length})
                                {imagesLoading && <span className="ml-2 text-xs">(Loading...)</span>}
                            </CardDescription>
                        </div>
                        <Button onClick={() => onOpenModal("image")} disabled={imagesLoading}>
                            <Plus className="w-4 h-4 mr-2" />
                            Add Image
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {images.map((image) => (
                            <div key={image.id} className="relative group border rounded-lg overflow-hidden">
                                <img
                                    src={image.image_url}
                                    alt={image.alt_text}
                                    className="w-full h-48 object-cover"
                                />
                                {image.is_primary && (
                                    <Badge className="absolute top-2 left-2 bg-green-600">Primary</Badge>
                                )}
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                    <Button
                                        size="sm"
                                        variant="secondary"
                                        onClick={() => onOpenModal("image", image)}
                                    >
                                        <Pencil className="w-4 h-4" />
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="destructive"
                                        onClick={() => onDeleteItem("image", image.id)}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </div>
                                <div className="p-2 bg-background">
                                    <p className="text-xs truncate">{image.alt_text || "No alt text"}</p>
                                    <p className="text-xs text-muted-foreground">Order: {image.display_order}</p>
                                </div>
                            </div>
                        ))}

                        {images.length === 0 && !imagesLoading && (
                            <div className="col-span-full text-center py-12 text-muted-foreground">
                                <ImageIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                <p>No images added yet</p>
                                <Button
                                    className="mt-4"
                                    variant="outline"
                                    onClick={() => onOpenModal("image")}
                                >
                                    Add First Image
                                </Button>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </TabsContent>
    )
}
