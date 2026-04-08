"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatListingPrice } from "@/lib/utils/listing-utils";

export function ProductVariations({ variations }) {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Variation</TableHead>
            <TableHead>Value</TableHead>
            <TableHead>Price Adjustment</TableHead>
            <TableHead>Stock</TableHead>
            <TableHead>SKU</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {variations?.map((variation) => (
            <TableRow key={variation.id}>
              <TableCell className="font-medium">
                {variation.variation_name}
              </TableCell>
              <TableCell>{variation.variation_value}</TableCell>
              <TableCell>
                {formatListingPrice(variation.price_adjustment)}
              </TableCell>
              <TableCell>{variation.stock}</TableCell>
              <TableCell>{variation.sku}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
