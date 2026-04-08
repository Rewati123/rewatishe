"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  Eye,
  Pencil,
  Trash2,
} from "lucide-react";

export default function CategoryTable({
  data = [],
  onView,
  onEdit,
  onDelete,
}) {
  return (
    <div className="rounded-md border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Image</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>SEO Name</TableHead>
            <TableHead>Products</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Updated</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {data.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                No categories found
              </TableCell>
            </TableRow>
          )}

          {data.map((item) => (
            <TableRow key={item.category_id}>
              {/* Image */}
              <TableCell>
                {item.category_image_url ? (
                  <img
                    src={item.category_image_url}
                    alt={item.category}
                    className="h-10 w-10 rounded object-cover"
                  />
                ) : (
                  <div className="h-10 w-10 bg-muted rounded" />
                )}
              </TableCell>

              {/* Category */}
              <TableCell className="font-medium">
                {item.category}
              </TableCell>

              {/* SEO */}
              <TableCell>
                {item.seo_name || "-"}
              </TableCell>

              {/* Product Count */}
              <TableCell>
                {item.product_count}
              </TableCell>

              {/* Status */}
              <TableCell>
                <Badge
                  variant={item.status === "A" ? "default" : "destructive"}
                >
                  {item.status === "A" ? "Active" : "Inactive"}
                </Badge>
              </TableCell>

              {/* Updated */}
              <TableCell>
                {item.updated_at
                  ? new Date(item.updated_at).toLocaleDateString()
                  : "-"}
              </TableCell>

              {/* Actions */}
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => onView(item)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>

                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => onEdit(item)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>

                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => onDelete(item)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
