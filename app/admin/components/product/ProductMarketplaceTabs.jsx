"use client"

import { Pencil, Plus, Tags, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { TabsContent } from "@/components/ui/tabs"

export default function ProductMarketplaceTabs({
    tags,
    materials,
    attributes,
    attributesLoading,
    onOpenModal,
    onDeleteItem,
}) {
    return (
        <>
            <TabsContent value="tags" className="space-y-4">
                <Card>
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle>Tags & SEO</CardTitle>
                                <CardDescription>
                                    Improve discoverability ({tags.length} tags)
                                </CardDescription>
                            </div>
                            <Button onClick={() => onOpenModal("tag")}>
                                <Plus className="w-4 h-4 mr-2" />
                                Add Tag
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex flex-wrap gap-2">
                            {tags.map((tag) => (
                                <Badge key={tag.id} variant="secondary" className="text-sm px-3 py-1">
                                    {tag.tag_name}
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        className="ml-2 h-4 w-4 p-0 hover:bg-transparent"
                                        onClick={() => onDeleteItem("tag", tag.id)}
                                    >
                                        x
                                    </Button>
                                </Badge>
                            ))}
                        </div>

                        {tags.length === 0 && (
                            <div className="text-center py-8 text-muted-foreground">
                                <Tags className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                <p>No tags added yet</p>
                                <Button
                                    className="mt-4"
                                    variant="outline"
                                    onClick={() => onOpenModal("tag")}
                                >
                                    Add First Tag
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </TabsContent>

            <TabsContent value="attributes" className="space-y-4">
                <Card>
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle>Product Attributes</CardTitle>
                                <CardDescription>
                                    Specifications ({attributes.length})
                                    {attributesLoading && <span className="ml-2 text-xs">(Loading...)</span>}
                                </CardDescription>
                            </div>
                            <Button onClick={() => onOpenModal("attribute")} disabled={attributesLoading}>
                                <Plus className="w-4 h-4 mr-2" />
                                Add Attribute
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Value</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Filterable</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {attributes.map((attr) => (
                                    <TableRow key={attr.id}>
                                        <TableCell className="font-medium">{attr.attribute_name}</TableCell>
                                        <TableCell>{attr.attribute_value}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline">{attr.attribute_type}</Badge>
                                        </TableCell>
                                        <TableCell>{attr.is_filterable && <Badge>Yes</Badge>}</TableCell>
                                        <TableCell>
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => onOpenModal("attribute", attr)}
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    onClick={() => onDeleteItem("attribute", attr.id)}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {attributes.length === 0 && !attributesLoading && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                                            No attributes added yet
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </TabsContent>

            <TabsContent value="materials" className="space-y-4">
                <Card>
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle>Materials</CardTitle>
                                <CardDescription>
                                    Composition & sustainability ({materials.length})
                                </CardDescription>
                            </div>
                            <Button onClick={() => onOpenModal("material")}>
                                <Plus className="w-4 h-4 mr-2" />
                                Add Material
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Material</TableHead>
                                    <TableHead>Percentage</TableHead>
                                    <TableHead>Primary</TableHead>
                                    <TableHead>Sustainable</TableHead>
                                    <TableHead>Certification</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {materials.map((material) => (
                                    <TableRow key={material.id}>
                                        <TableCell className="font-medium">{material.material_name}</TableCell>
                                        <TableCell>{material.percentage ? `${material.percentage}%` : "-"}</TableCell>
                                        <TableCell>{material.is_primary && <Badge>Primary</Badge>}</TableCell>
                                        <TableCell>
                                            {material.is_sustainable && (
                                                <Badge className="bg-green-600">Sustainable</Badge>
                                            )}
                                        </TableCell>
                                        <TableCell>{material.certification || "-"}</TableCell>
                                        <TableCell>
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => onOpenModal("material", material)}
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    onClick={() => onDeleteItem("material", material.id)}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {materials.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                            No materials added yet
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </TabsContent>
        </>
    )
}
