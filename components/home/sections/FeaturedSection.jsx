"use client";

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Award } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import ProductCard from '@/components/home/ProductCard';
import SectionHeader from '@/components/home/SectionHeader';

export default function FeaturedSection({ activeVariant = 'products' }) {
  const [products, setProducts] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [itemsPerView, setItemsPerView] = useState(4); // Default for SSR
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    setMounted(true);
    const update = () => {
      if (typeof window === 'undefined') return;
      if (window.innerWidth < 640) setItemsPerView(2);
      else if (window.innerWidth < 1024) setItemsPerView(3);
      else setItemsPerView(4);
    };

    // Only update on client-side after mount
    if (mounted) {
      update();
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
  }, [mounted]);

  const fetchProducts = async () => {
    let query = supabase
      .from('listings')
      .select(`
        id, title, price, slug, listing_type, average_rating, total_reviews,
        shops(id, shop_name, shop_currency, verified, average_rating, total_reviews, logo_url),
        listing_images(image_url, is_primary),
        listing_discounts(
          discount_profiles(
            id,
            discount_type,
            discount_value,
            is_active,
            valid_from,
            valid_until
          )
        )
      `)
      .eq('is_active', true)
      .eq('listing_status', 'active')
      .eq('is_featured', true)
      .not('price', 'is', null)
      .gt('price', 0);

    if (activeVariant === 'products') {
      query = query.neq('listing_type', 'service');
    } else {
      query = query.eq('listing_type', 'service');
    }

    let { data } = await query.order('created_at', { ascending: false });

    if (!data || data.length === 0) {
      let randomQuery = supabase
        .from('listings')
        .select(`
          id, title, price, slug, listing_type, average_rating, total_reviews,
          shops(id, shop_name, shop_currency, verified, average_rating, total_reviews, logo_url),
          listing_images(image_url, is_primary),
          listing_discounts(
            discount_profiles(
              id,
              discount_type,
              discount_value,
              is_active,
              valid_from,
              valid_until
            )
          )
        `)
        .eq('is_active', true)
        .eq('listing_status', 'active')
        .not('price', 'is', null)
        .gt('price', 0);

      if (activeVariant === 'products') {
        randomQuery = randomQuery.neq('listing_type', 'service');
      } else {
        randomQuery = randomQuery.eq('listing_type', 'service');
      }

      const { data: randomData } = await randomQuery.order('title', { ascending: true });
      data = randomData;
    }

    setProducts(data || []);
    setLoading(false);
  };

  const maxIndex = Math.max(0, products.length - itemsPerView);

  const nextSlide = () => setCurrentIndex(prev => Math.min(prev + 1, maxIndex));
  const prevSlide = () => setCurrentIndex(prev => Math.max(prev - 1, 0));

  if (loading || products.length === 0) return null;

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-6">
        {/* Custom SectionHeader with responsive title size */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-yellow-100 rounded-full flex items-center justify-center">
            <Award className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-600" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">
              Featured {activeVariant === 'products' ? 'Products' : 'Services'}
            </h2>
           
          </div>
        </div>
        
        <div className="flex gap-2">
          <button 
            onClick={prevSlide} 
            disabled={currentIndex === 0}
            className="p-1.5 sm:p-2 rounded-full hover:bg-gray-100 disabled:opacity-50 transition-colors"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <button 
            onClick={nextSlide}
            disabled={currentIndex >= maxIndex}
            className="p-1.5 sm:p-2 rounded-full hover:bg-gray-100 disabled:opacity-50 transition-colors"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>
      
      <div className="overflow-hidden">
        <div 
          className="flex transition-transform duration-300 ease-in-out"
          style={{ transform: `translateX(-${currentIndex * (100 / itemsPerView)}%)` }}
        >
          {products.map((product) => (
            <div
              key={product.id}
              className="flex-shrink-0 px-2"
              style={{ width: `${100 / itemsPerView}%` }}
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}