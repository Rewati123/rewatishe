"use client"

import { Pencil, Plus, Trash2 } from "lucide-react"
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

export default function ProductVariationsTab({
    variations,
    variationsLoading,
    onOpenModal,
    onDeleteItem,
}) {
    return (
        <TabsContent value="variations" className="space-y-4">
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>Product Variations</CardTitle>
                            <CardDescription>
                                Size, color, and other variations ({variations.length})
                                {variationsLoading && <span className="ml-2 text-xs">(Loading...)</span>}
                            </CardDescription>
                        </div>
                        <Button onClick={() => onOpenModal("variation")} disabled={variationsLoading}>
                            <Plus className="w-4 h-4 mr-2" />
                            Add Variation
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Value</TableHead>
                                <TableHead>Price Adj.</TableHead>
                                <TableHead>Stock</TableHead>
                                <TableHead>SKU</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {variations.map((variation) => (
                                <TableRow key={variation.id}>
                                    <TableCell>{variation.variation_name}</TableCell>
                                    <TableCell>{variation.variation_value}</TableCell>
                                    <TableCell>₹{variation.price_adjustment}</TableCell>
                                    <TableCell>{variation.stock || "-"}</TableCell>
                                    <TableCell>{variation.sku || "-"}</TableCell>
                                    <TableCell>
                                        {variation.is_available ? (
                                            <Badge className="bg-green-600">Available</Badge>
                                        ) : (
                                            <Badge variant="secondary">Unavailable</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex justify-end gap-2">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => onOpenModal("variation", variation)}
                                            >
                                                <Pencil className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="destructive"
                                                onClick={() => onDeleteItem("variation", variation.id)}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {variations.length === 0 && !variationsLoading && (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                        No variations added yet
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </TabsContent>
    )
}
