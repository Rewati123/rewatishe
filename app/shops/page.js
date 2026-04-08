"use client";

import { useState, useEffect, useMemo } from "react";
import useShopStore from "@/stores/shopStore";
import ShopFilters from "./[slug]/_components/ShopFilters";
import ShopGrid from "./[slug]/_components/ShopGrid";
import ShopPagination from "./[slug]/_components/ShopPagination";

const SHOPS_PER_PAGE = 12;

export default function ShopsPage() {
  // Shop store
  const { getPublicShops, getShopsWithSummaries } = useShopStore();

  // Local state
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  // Fetch shops on mount
  useEffect(() => {
    fetchShops();
  }, []);

  const fetchShops = async () => {
    setLoading(true);
    try {
      const [publicResult, summaryResult] = await Promise.all([
        getPublicShops(),
        getShopsWithSummaries(),
      ]);

      if (publicResult.success && publicResult.data) {
        const summaryMap = new Map();
        if (summaryResult?.success && summaryResult?.data) {
          summaryResult.data.forEach((summary) => {
            summaryMap.set(summary.shop_id, summary);
          });
        }

        const mappedShops = publicResult.data.map((shop) => {
          const summary = summaryMap.get(shop.id) || {};
          return {
            ...shop,
            total_active_listings: summary.total_active_listings || 0,
            featured_count: summary.featured_count || 0,
            physical_count: summary.physical_count || 0,
            digital_count: summary.digital_count || 0,
            service_count: summary.service_count || 0,
            min_price: summary.min_price || 0,
            max_price: summary.max_price || 0,
            avg_price: summary.avg_price || 0,
            ratingStats: {
              averageRating: shop.average_rating || 0,
              totalReviews: shop.total_reviews || 0,
              ratingDistribution: {},
            },
            shop_categories: Array.isArray(shop.shop_categories)
              ? shop.shop_categories
              : [],
            stats: {
              activeListings: summary.total_active_listings || 0,
              totalOrders: 0,
            },
          };
        });
        setShops(mappedShops);
      }
    } catch (error) {
      console.error("Error fetching shops:", error);
    } finally {
      setLoading(false);
    }
  };

  // Get unique categories
  const categories = useMemo(() => {
    const allCategories = shops.flatMap((shop) => shop.shop_categories || []);
    return [...new Set(allCategories)].filter(Boolean).sort();
  }, [shops]);

  // Filter and sort shops
  const filteredShops = useMemo(() => {
    let result = [...shops];

    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (shop) =>
          shop.shop_name?.toLowerCase().includes(term) ||
          shop.shop_description?.toLowerCase().includes(term) ||
          shop.shop_categories?.some((cat) => cat.toLowerCase().includes(term))
      );
    }

    // Apply category filter (ignore 'all' which means no filter)
    if (selectedCategory && selectedCategory !== "all") {
      result = result.filter((shop) =>
        shop.shop_categories?.includes(selectedCategory)
      );
    }

    // Apply sorting
    switch (sortBy) {
      case "newest":
        result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        break;
      case "oldest":
        result.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        break;
      case "listings":
        result.sort(
          (a, b) =>
            (b.total_active_listings || 0) - (a.total_active_listings || 0)
        );
        break;
      case "name":
        result.sort((a, b) =>
          (a.shop_name || "").localeCompare(b.shop_name || "")
        );
        break;
      case "rating":
        result.sort(
          (a, b) => (b.average_rating || 0) - (a.average_rating || 0)
        );
        break;
      default:
        break;
    }

    return result;
  }, [shops, searchTerm, selectedCategory, sortBy]);

  // Pagination
  const totalPages = Math.ceil(filteredShops.length / SHOPS_PER_PAGE);
  const paginatedShops = useMemo(() => {
    const startIndex = (currentPage - 1) * SHOPS_PER_PAGE;
    return filteredShops.slice(startIndex, startIndex + SHOPS_PER_PAGE);
  }, [filteredShops, currentPage]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory, sortBy]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedCategory("all");
    setSortBy("newest");
  };

  const hasActiveFilters =
    searchTerm || selectedCategory !== "all" || sortBy !== "newest";

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">All Shops</h1>
        <p className="text-gray-500">
          {filteredShops.length} {filteredShops.length === 1 ? "shop" : "shops"}{" "}
          found
        </p>
      </div>

      {/* Filters */}
      <div className="mb-8">
        <ShopFilters
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          sortBy={sortBy}
          setSortBy={setSortBy}
          categories={categories}
          resultCount={filteredShops.length}
          onClearFilters={clearFilters}
        />
      </div>

      {/* Shop Grid */}
      <ShopGrid
        shops={paginatedShops}
        loading={loading}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
      />

      {/* Pagination */}
      <ShopPagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredShops.length}
        itemsPerPage={SHOPS_PER_PAGE}
        onPageChange={handlePageChange}
      />
    </div>
  );
}
