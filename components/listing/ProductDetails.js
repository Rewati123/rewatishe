"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  formatListingPrice,
  getListingTypeInfo,
  getListingStatusInfo,
} from "@/lib/utils/listing-utils";
import Image from "next/image";
import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { useListingsStore } from "@/stores/listingsStore";

/**
 * ProductDetails Component
 * Displays detailed info for a single product in a modal dialog
 * @param {Object} props - Component props
 * @param {string} props.listingId - Listing ID to fetch details for
 * @param {boolean} props.open - Modal open state
 * @param {Function} props.onOpenChange - Modal open state change handler
 */
export function ProductDetails({ listingId, open, onOpenChange }) {
  const [listing, setListing] = useState(null);
  const { fetchListing } = useListingsStore();

  useEffect(() => {
    console.log("ProductDetails props:", { listingId, open });
    console.log("Current listing:", listing);
  }, [listingId, open, listing]);

  useEffect(() => {
    const fetchListingDetails = async () => {
      if (open && listingId) {
        const result = await fetchListing(listingId);
        if (result.success) {
          setListing(result.listing);
        }
      }
    };

    fetchListingDetails();
  }, [open, listingId, fetchListing]);

  if (!listing) return null;

  const typeInfo = getListingTypeInfo(listing.listing_type);
  const statusInfo = getListingStatusInfo(listing.listing_status);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[625px]">
        <DialogHeader>
          <DialogTitle className="text-2xl">{listing.title}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="relative aspect-square w-full rounded-lg overflow-hidden">
            {listing.primary_image_url ? (
              <Image
                src={listing.primary_image_url}
                alt={listing.title}
                fill
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                <span className="text-gray-500">No Image Available</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">Type</p>
              <p className="font-medium">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${typeInfo.bgColor} ${typeInfo.textColor}`}
                >
                  {typeInfo.label}
                </span>
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Status</p>
              <p className="font-medium">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusInfo.bgColor} ${statusInfo.textColor}`}
                >
                  {statusInfo.label}
                </span>
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Price</p>
              <p className="font-medium">{formatListingPrice(listing.price)}</p>
            </div>
            {listing.listing_type === "physical" && listing.quantity && (
              <div>
                <p className="text-sm text-gray-500">Stock</p>
                <p className="font-medium">{listing.quantity} available</p>
              </div>
            )}
          </div>

          {listing.description && (
            <div>
              <p className="text-sm text-gray-500">Description</p>
              <p className="font-medium text-gray-900">{listing.description}</p>
            </div>
          )}

          {listing.tags && listing.tags.length > 0 && (
            <div>
              <p className="text-sm text-gray-500">Tags</p>
              <div className="flex flex-wrap gap-1 mt-1">
                {listing.tags.map((tag, index) => (
                  <span key={index} className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {listing.shop && (
            <div>
              <p className="text-sm text-gray-500">Shop</p>
              <p className="font-medium text-gray-900">
                {listing.shop.shop_name}
                {listing.shop.verified && (
                  <span className="ml-2 bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                    Verified
                  </span>
                )}
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

ProductDetails.propTypes = {
  listingId: PropTypes.string.isRequired,
  open: PropTypes.bool.isRequired,
  onOpenChange: PropTypes.func.isRequired,
};
