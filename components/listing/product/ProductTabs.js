"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProductAttributes } from "./ProductAttributes";
import { ProductVariations } from "./ProductVariations";
import { ProductMedia } from "./ProductMedia";
import { ProductCategories } from "./ProductCategories";

export function ProductTabs({ listing }) {
  if (!listing) return null;

  return (
    <Tabs defaultValue="attributes" className="w-full">
      <TabsList className="grid w-full grid-cols-4">
        <TabsTrigger value="attributes">Attributes</TabsTrigger>
        <TabsTrigger value="variations">Variations</TabsTrigger>
        <TabsTrigger value="categories">Categories</TabsTrigger>
        <TabsTrigger value="media">Media</TabsTrigger>
      </TabsList>

      <TabsContent value="attributes">
        <ProductAttributes attributes={listing.attributes} />
      </TabsContent>

      <TabsContent value="variations">
        <ProductVariations variations={listing.variations} />
      </TabsContent>

      <TabsContent value="categories">
        <ProductCategories listingId={listing.id} />
      </TabsContent>

      <TabsContent value="media">
        <ProductMedia images={listing.images} />
      </TabsContent>
    </Tabs>
  );
}
