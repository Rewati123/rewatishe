"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard from "@/components/home/ProductCard";
import { supabase } from "@/lib/supabase";

function CategoryCarousel({ categoryName, products }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [itemsPerView, setItemsPerView] = useState(4); // SSR-safe default
  const [mounted, setMounted] = useState(false);

  // ✅ Responsive itemsPerView calculation
  useEffect(() => {
    setMounted(true);

    const updateItemsPerView = () => {
      if (typeof window === 'undefined') return;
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

  const maxIndex = Math.max(0, products.length - itemsPerView);

  const nextSlide = () =>
    setCurrentIndex((prev) => Math.min(prev + 1, maxIndex));
  const prevSlide = () => setCurrentIndex((prev) => Math.max(prev - 1, 0));

  if (!products || products.length === 0) return null;

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">{categoryName}</h2>
        {products.length > itemsPerView && (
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
        )}
      </div>

      <div className="overflow-hidden">
        <div
          className="flex transition-transform duration-300 ease-in-out"
          style={{
            transform: `translateX(-${(currentIndex * 100) / itemsPerView}%)`,
          }}
        >
          {products.map((product) => (
            <div
              key={product.id}
              className="flex-shrink-0 px-2"
              style={{ width: `${100 / itemsPerView}%` }} // ✅ dynamic width
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function CategorySections({ activeVariant }) {
  const [categoryProducts, setCategoryProducts] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategoryProducts();
  }, [activeVariant]);

  const fetchCategoryProducts = async () => {
    try {
      const { data: categories } = await supabase
        .from('categories')
        .select('category_id, category')
        .eq('status', 'A')
        .eq('level', 0)
        .order('position')
        .limit(12);

      const categoryProductsData = {};
      if (categories) {
        const filtered = categories.filter((c) => {
          const n = (c.category || '').trim().toLowerCase();
          return n && n !== 'products without category' && n !== 'product without category' && n !== 'uncategorized' && n !== 'without category';
        });
        for (const category of filtered) {
          let query = supabase
            .from('listings')
            .select(`
              id, title, price, slug, listing_type,
              shops(id, shop_name, shop_currency, verified, average_rating, total_reviews, logo_url),
              listing_images(image_url, is_primary)
            `)
            .eq('category', category.category_id)
            .eq('is_active', true)
            .eq('listing_status', 'active')
            .not('price', 'is', null)
            .gt('price', 0);

          // Filter by variant
          if (activeVariant === 'products') {
            query = query.neq('listing_type', 'service');
          } else {
            query = query.eq('listing_type', 'service');
          }

          const { data: products } = await query.limit(8);

          const validProducts = products?.filter(product =>
            product.price && product.price > 0 &&
            product.listing_images && product.listing_images.length > 0
          ) || [];

          // Show categories with any number of products (even 1-3 products)
          if (validProducts.length > 0) {
            categoryProductsData[category.category] = {
              products: validProducts,
              categoryId: category.category_id
            };
          }
        }
      }

      console.log('CategorySections - Found categories:', Object.keys(categoryProductsData).length);
      console.log('CategorySections - Category data:', categoryProductsData);
      setCategoryProducts(categoryProductsData);
    } catch (error) {
      console.error('Error fetching category products:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return null;

  const categoriesWithProducts = Object.entries(categoryProducts)
    .filter(([categoryName, categoryData]) => categoryData.products && categoryData.products.length > 0);

  if (categoriesWithProducts.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500 text-lg">No categories with products found</p>
        <p className="text-gray-400 text-sm mt-2">
          {activeVariant === 'products' ? 'No products available' : 'No services available'} in any category at the moment.
        </p>
      </div>
    );
  }

  return (
    <>
      {categoriesWithProducts.map(([categoryName, categoryData]) => (
        <CategoryCarousel 
          key={categoryName}
          categoryName={categoryName}
          products={categoryData.products}
        />
      ))}
    </>
  );
}
