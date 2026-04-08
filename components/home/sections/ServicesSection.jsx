"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Users, Wifi, WifiOff } from "lucide-react";
import { batchAPIClient } from "@/lib/performance/batch-api-client";
import ProductCard from "@/components/home/ProductCard";
import SectionHeader from "@/components/home/SectionHeader";

export default function ServicesSection({ activeVariant = "services" }) {
  const [allProducts, setAllProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [itemsPerView, setItemsPerView] = useState(4); // SSR-safe default
  const [mounted, setMounted] = useState(false);
  const [serviceFilter, setServiceFilter] = useState("all"); // 'all', 'online', 'offline'

  useEffect(() => {
    fetchProducts();
  }, []);

  // Filter products when serviceFilter changes
  useEffect(() => {
    filterProducts();
  }, [serviceFilter, allProducts]);

  const fetchProducts = async () => {
    try {
      // Use batch API to fetch service listings from service_listings_view
      const { data, error } = await batchAPIClient.getListings({
        listing_type: "service",
        limit: 50,
        offset: 0,
      });

      if (error) {
        console.error("Error fetching services:", error);
        setAllProducts([]);
        setFilteredProducts([]);
      } else {
        // Transform service_listings_view data to match ProductCard expectations
        const transformedProducts = (data || []).map((listing) => ({
          id: listing.id,
          title: listing.title,
          price: listing.price,
          slug: listing.slug,
          listing_type: listing.listing_type,
          average_rating: listing.average_rating,
          total_reviews: listing.total_reviews,
          is_online: listing.is_online, // Service-specific field
          booking_duration_minutes: listing.booking_duration_minutes, // Service-specific
          max_attendees: listing.max_attendees, // Service-specific
          requires_approval: listing.requires_approval, // Service-specific
          shops: {
            id: listing.shop_id,
            shop_name: listing.shop_name,
            shop_currency: listing.shop_currency,
            verified: listing.shop_verified,
            average_rating: listing.shop_rating,
            total_reviews: listing.shop_reviews,
            logo_url: listing.logo_url,
          },
          listing_images: listing.primary_image_url
            ? [
                {
                  image_url: listing.primary_image_url,
                  is_primary: true,
                },
              ]
            : [],
          // Add discount info if available in service_listings_view
          listing_discounts: listing.discount_value
            ? [
                {
                  discount_profiles: {
                    id: listing.discount_profile_id,
                    discount_type: listing.discount_type,
                    discount_value: listing.discount_value,
                    is_active: true,
                    valid_from: listing.discount_valid_from,
                    valid_until: listing.discount_valid_until,
                  },
                },
              ]
            : [],
        }));

        setAllProducts(transformedProducts);
      }
    } catch (error) {
      console.error("Error fetching services:", error);
      setAllProducts([]);
      setFilteredProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const filterProducts = () => {
    if (serviceFilter === "all") {
      setFilteredProducts(allProducts);
    } else if (serviceFilter === "online") {
      setFilteredProducts(allProducts.filter((p) => p.is_online === true));
    } else if (serviceFilter === "offline") {
      setFilteredProducts(allProducts.filter((p) => p.is_online === false));
    }
    // Reset carousel position when filter changes
    setCurrentIndex(0);
  };

  // ✅ Responsive itemsPerView
  useEffect(() => {
    setMounted(true);

    const updateItemsPerView = () => {
      if (typeof window === "undefined") return;
      if (window.innerWidth < 640) {
        setItemsPerView(2); // Mobile
      } else if (window.innerWidth < 1024) {
        setItemsPerView(3); // Tablet
      } else {
        setItemsPerView(4); // Desktop
      }
    };

    // Only update after mount to prevent hydration mismatch
    if (mounted) {
      updateItemsPerView();
    }

    window.addEventListener("resize", updateItemsPerView);
    return () => window.removeEventListener("resize", updateItemsPerView);
  }, [mounted]);

  const maxIndex = Math.max(0, filteredProducts.length - itemsPerView);

  const nextSlide = () =>
    setCurrentIndex((prev) => Math.min(prev + 1, maxIndex));
  const prevSlide = () => setCurrentIndex((prev) => Math.max(prev - 1, 0));

  if (loading || filteredProducts.length === 0) return null;

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <SectionHeader
            icon={Users}
            title="Popular Services"
            iconColor="text-green-600"
          />
          
          {/* Service Type Filter */}
          <div className="flex gap-2 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setServiceFilter("all")}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                serviceFilter === "all"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              All Services
            </button>
            <button
              onClick={() => setServiceFilter("online")}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${
                serviceFilter === "online"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <Wifi className="w-4 h-4" />
              Online
            </button>
            <button
              onClick={() => setServiceFilter("offline")}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${
                serviceFilter === "offline"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <WifiOff className="w-4 h-4" />
              Offline
            </button>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={prevSlide}
            disabled={currentIndex === 0}
            className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-50 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={nextSlide}
            disabled={currentIndex >= maxIndex}
            className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-50 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Results count */}
      <div className="text-sm text-gray-600 mb-4">
        Showing {filteredProducts.length} {serviceFilter !== "all" && serviceFilter} service
        {filteredProducts.length !== 1 ? "s" : ""}
      </div>

      <div className="overflow-hidden">
        <div
          className="flex transition-transform duration-300 ease-in-out"
          style={{
            transform: `translateX(-${
              (currentIndex * 100) / itemsPerView
            }%)`,
          }}
        >
          {filteredProducts.map((product) => (
            <div
              key={product.id}
              className="flex-shrink-0 px-2"
              style={{ width: `${100 / itemsPerView}%` }}
            >
              <ProductCard 
                product={product}
                showServiceBadge={true} // Optional: show online/offline badge
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}