"use client";

import Image from "next/image";
import { formatListingPrice } from "@/lib/utils/listing-utils";
import { Badge } from "@/components/ui/badge";
import { getListingStatusInfo } from "@/lib/utils/listing-utils";
import OAuthStatusBadge from "@/components/oauth/OAuthStatusBadge"; // Import your component

export function ProductHeader({ listing }) {
  const statusInfo = getListingStatusInfo(listing.listing_status);
  console.log("ProductHeader props:", { listing });

  // Service type check
  let isService = listing.listing_type === "service";
  let isOnline = isService ? listing.is_online : undefined;
  if (isService) {
    console.log("is_online:", isOnline);
  }

  // Filter image by is_primary === true
  const primaryImageUrl = Array.isArray(listing.images)
    ? (listing.images.find((img) => img.is_primary) || {}).image_url
    : listing.primary_image_url;

  return (
    <div className="flex flex-col md:flex-row gap-6">
      <div className="relative aspect-square w-full md:w-1/3 rounded-lg overflow-hidden">
        {primaryImageUrl ? (
          <Image
            src={primaryImageUrl}
            alt={listing.title}
            fill
            className="object-cover"
            priority
          />
        ) : (
          <div className="w-full h-full bg-muted flex items-center justify-center">
            <span className="text-muted-foreground">No Image</span>
          </div>
        )}
      </div>

      <div className="flex-1 space-y-4">
        <div className="flex justify-between items-start">
          <h1 className="text-3xl font-bold">{listing.title}</h1>
          <div className="flex flex-col items-end gap-2">
            <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
            {isService && (
              <Badge variant={isOnline ? "success" : "secondary"}>
                {isOnline ? "Online" : "Offline"}
              </Badge>
            )}
          </div>
        </div>

        <div className="text-2xl font-semibold">
          {formatListingPrice(listing.price)}
        </div>

        <div className="flex gap-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">SKU</p>
            <p className="font-medium">{listing.sku}</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Stock</p>
            <p className="font-medium">{listing.quantity}</p>
          </div>
        </div>

        {/* Show OAuthStatusBadge if online service */}
        {isService && isOnline && (
          <div>
            <OAuthStatusBadge />
          </div>
        )}

        <p className="text-foreground">{listing.description}</p>
      </div>
    </div>
  );
}
