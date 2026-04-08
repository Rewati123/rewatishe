"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Tag } from "lucide-react";
import { supabase } from "@/lib/supabase";
import ProductCard from "@/components/home/ProductCard";
import SectionHeader from "@/components/home/SectionHeader";

export default function DealsSection({ activeVariant = "products" }) {
  const [products, setProducts] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [itemsPerView, setItemsPerView] = useState(4); // SSR-safe default
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, [activeVariant]);

  const fetchProducts = async () => {
    let query = supabase
      .from("listings")
      .select(
        `
        id, title, price, slug, listing_type, average_rating, total_reviews,
        shops(id, shop_name, shop_currency, verified, average_rating, total_reviews, logo_url),
        listing_images(image_url, is_primary),
        listing_discounts!inner(
          discount_profiles!inner(
            id,
            discount_type,
            discount_value,
            is_active,
            valid_from,
            valid_until
          )
        )
      `
      )
      .eq("is_active", true)
      .eq("listing_status", "active")
      .eq("listing_discounts.discount_profiles.is_active", true);

    // Filter by variant
    if (activeVariant === "products") {
      query = query.neq("listing_type", "service");
    } else {
      query = query.eq("listing_type", "service");
    }

    const { data } = await query.order("created_at", { ascending: false });

    setProducts(data || []);
    setLoading(false);
  };

  // ✅ Responsive items per view (mobile = 2, tablet = 3, desktop = 4)
  useEffect(() => {
    setMounted(true);

    const updateItemsPerView = () => {
      if (typeof window === 'undefined') return;
      if (window.innerWidth < 640) {
        setItemsPerView(2); // mobile
      } else if (window.innerWidth < 1024) {
        setItemsPerView(3); // tablet
      } else {
        setItemsPerView(4); // desktop
      }
    };

    // Only update after mount to prevent hydration mismatch
    if (mounted) {
      updateItemsPerView();
    }

    window.addEventListener("resize", updateItemsPerView);
    return () => window.removeEventListener("resize", updateItemsPerView);
  }, [mounted]);

  const maxIndex = Math.max(0, products.length - itemsPerView);

  const nextSlide = () =>
    setCurrentIndex((prev) => Math.min(prev + 1, maxIndex));
  const prevSlide = () => setCurrentIndex((prev) => Math.max(prev - 1, 0));

  if (loading || products.length === 0) return null;

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-6">
        <SectionHeader
          icon={Tag}
          title="Today's Deals"
          iconColor="text-red-600"
        />
        <div className="flex gap-2">
          <button
            onClick={prevSlide}
            disabled={currentIndex === 0}
            className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-50"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={nextSlide}
            disabled={currentIndex >= maxIndex}
            className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-50"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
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
          {products.map((product) => (
            <div
              key={product.id}
              className="flex-shrink-0 px-2"
              style={{ width: `${100 / itemsPerView}%` }}
            >
              <ProductCard product={product} showDiscount={true} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
