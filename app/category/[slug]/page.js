"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { batchAPIClient } from "@/lib/performance/batch-api-client";
import ProductCard from "@/components/home/ProductCard";

export default function CategorySlugPage() {
  const params = useParams();
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("all"); // 'all', 'physical', 'digital', 'service'

  useEffect(() => {
    if (params.slug) {
      fetchCategoryAndProducts();
    }
  }, [params.slug]);

  const fetchCategoryAndProducts = async () => {
    try {
      setLoading(true);

      const seoSlug = params.slug;

      // Fetch category data (not in batch API, needs to stay direct)
      const { data: categoryData } = await supabase
        .from("categories")
        .select("category_id, category, seo_name, description")
        .eq("seo_name", seoSlug)
        .eq("status", "A")
        .single();

      if (categoryData) {
        setCategory(categoryData);

        // Use batch API to fetch all listing types in parallel
        const { data: listingsByType, error } =
          await batchAPIClient.getListingsByTypes(
            ["physical", "digital", "service"],
            {
              category: categoryData.category_id,
              limit: 100,
            }
          );

        if (error) {
          console.error("Error fetching listings:", error);
          setProducts([]);
        } else {
          // Combine all types and transform data
          const allListings = [
            ...(listingsByType.physical || []),
            ...(listingsByType.digital || []),
            ...(listingsByType.service || []),
          ];

          // Transform to ProductCard format
          const transformedProducts = allListings.map((listing) => ({
            id: listing.id,
            title: listing.title,
            description: listing.description,
            price: listing.price,
            slug: listing.slug,
            listing_type: listing.listing_type,
            quantity: listing.quantity || listing.stock,
            is_featured: listing.is_featured,
            is_active: true,
            listing_status: "active",
            tags: listing.tags,
            created_at: listing.created_at,
            average_rating: listing.average_rating,
            total_reviews: listing.total_reviews,
            shops: {
              id: listing.shop_id,
              shop_name: listing.shop_name,
              user_id: listing.user_id,
              shop_currency: listing.shop_currency,
              verified: listing.shop_verified,
              logo_url: listing.logo_url,
            },
            listing_images: listing.primary_image_url
              ? [
                  {
                    id: listing.id,
                    image_url: listing.primary_image_url,
                    is_primary: true,
                    display_order: 0,
                  },
                ]
              : [],
          }));

          setProducts(transformedProducts);
        }
      }
    } catch (error) {
      console.error("Error fetching category:", error);
    } finally {
      setLoading(false);
    }
  };

  // Filter products by type
  const getFilteredProducts = () => {
    if (activeFilter === "all") return products;
    return products.filter((p) => p.listing_type === activeFilter);
  };

  const filteredProducts = getFilteredProducts();

  // Get counts for each type
  const typeCounts = {
    all: products.length,
    physical: products.filter((p) => p.listing_type === "physical").length,
    digital: products.filter((p) => p.listing_type === "digital").length,
    service: products.filter((p) => p.listing_type === "service").length,
  };

  // Function to safely render HTML content
  const renderHTML = (htmlString) => {
    if (!htmlString) return null;

    return (
      <div
        className="prose prose-sm max-w-none"
        dangerouslySetInnerHTML={{ __html: htmlString }}
      />
    );
  };

  if (loading) {
    return (
      <div className="w-full px-4 py-8 max-w-7xl mx-auto">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-2/3 mb-8"></div>
          <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="bg-gray-200 rounded-lg h-64 md:h-80"
              ></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!category) {
    return (
      <div className="w-full px-4 py-8 text-center max-w-4xl mx-auto">
        <h1 className="text-2xl md:text-3xl font-bold mb-4">
          Category Not Found
        </h1>
        <p className="text-gray-600">
          The category you're looking for doesn't exist.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 md:py-8 max-w-7xl mx-auto">
      {/* Category Header */}
   <div className="mb-6 md:mb-8">
  {/* First row: Title and Filters inline */}
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3 md:mb-4">
    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900">
      {category.category}
    </h1>
    
    {products.length > 0 && (
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveFilter("all")}
          className={`px-3 py-2 sm:px-4 sm:py-2 rounded-lg font-medium transition-colors text-sm sm:text-base ${
            activeFilter === "all"
              ? "bg-pink-600 text-white"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          All ({typeCounts.all})
        </button>

        {typeCounts.physical > 0 && (
          <button
            onClick={() => setActiveFilter("physical")}
            className={`px-3 py-2 sm:px-4 sm:py-2 rounded-lg font-medium transition-colors text-sm sm:text-base ${
              activeFilter === "physical"
                ? "bg-pink-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Physical ({typeCounts.physical})
          </button>
        )}

        {typeCounts.digital > 0 && (
          <button
            onClick={() => setActiveFilter("digital")}
            className={`px-3 py-2 sm:px-4 sm:py-2 rounded-lg font-medium transition-colors text-sm sm:text-base ${
              activeFilter === "digital"
                ? "bg-pink-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Digital ({typeCounts.digital})
          </button>
        )}

        {typeCounts.service > 0 && (
          <button
            onClick={() => setActiveFilter("service")}
            className={`px-3 py-2 sm:px-4 sm:py-2 rounded-lg font-medium transition-colors text-sm sm:text-base ${
              activeFilter === "service"
                ? "bg-pink-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Services ({typeCounts.service})
          </button>
        )}
      </div>
    )}
  </div>
  
  {/* Description below */}
  {category.description && (
    <div className="text-gray-600 text-sm sm:text-base leading-relaxed mt-2">
      {renderHTML(category.description)}
    </div>
  )}
</div>

      {/* Products Grid */}
      {filteredProducts.length > 0 ? (
        <>
          <div className="text-sm text-gray-600 ">
            Showing {filteredProducts.length}{" "}
            {activeFilter !== "all" && activeFilter}{" "}
            {filteredProducts.length === 1 ? "item" : "items"}
          </div>

          <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      ) : (
        <div className="text-center py-12 md:py-16">
          <p className="text-gray-500 text-base md:text-lg">
            {activeFilter === "all"
              ? "No products or services found in this category."
              : `No ${activeFilter} items found in this category.`}
          </p>
        </div>
      )}
    </div>
  );
}
