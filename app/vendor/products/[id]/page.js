"use client";

import { useEffect, useState, use } from "react";
import { notFound } from "next/navigation";
import { useListingsStore } from "@/stores/listingsStore";
import { ProductHeader } from "@/components/listing/product/ProductHeader";
import { ProductTabs } from "@/components/listing/product/ProductTabs";
import { Spinner } from "@/components/ui/spinner";

/**
 * ProductDetailsPage Component
 * Displays detailed info for a single product
 * @param {Object} props - Component props
 * @param {Object} props.params - Route parameters
 * @param {string} props.params.id - Product ID
 */

export default function ProductDetailsPage({ params }) {
  const { id } = use(params); // Unwrap params promise
  const { fetchListing } = useListingsStore();

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    fetchListing(id)
      .then((result) => {
        if (!isMounted) return;
        if (result.success) {
          setListing(result.listing);
        } else {
          setError(result.error || "Not found");
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || "Error");
        setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [id, fetchListing]);

  console.log("ProductDetailsPage props:", { id, listing, loading, error });

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Spinner size="lg" />
      </div>
    );
  }
  if (error || !listing) {
    notFound();
    return null;
  }

  return (
    <div className="space-y-6 p-6">
      <ProductHeader listing={listing} />
      <ProductTabs listing={listing} />
    </div>
  );
}
