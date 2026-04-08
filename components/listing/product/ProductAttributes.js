"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function ProductAttributes({ attributes }) {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Attribute</TableHead>
            <TableHead>Value</TableHead>
            <TableHead className="w-[100px]">Filterable</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {attributes?.map((attr) => (
            <TableRow key={attr.id}>
              <TableCell className="font-medium">
                {attr.attribute_name}
              </TableCell>
              <TableCell>{attr.attribute_value}</TableCell>
              <TableCell>{attr.is_filterable ? "Yes" : "No"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
