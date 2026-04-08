"use client";

import { useState, useEffect } from 'react';
import { Store, ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { CompactShopFollowButton } from '@/components/shop/ShopFollowButton';
import { useAuth } from '@/hooks/useAuth';
import { createShopUrl } from '@/lib/utils/seo-urls';
import AIShopRankingService from '@/lib/services/ai-shop-ranking-service';

function getCurrencySymbol(currency) {
  const currencySymbols = {
    'INR': '₹', 'USD': '$', 'EUR': '€', 'GBP': '£',
    'AUD': 'A$', 'CAD': 'C$', 'SGD': 'S$', 'AED': 'د.إ'
  };
  return currencySymbols[currency] || '₹';
}

export default function FeaturedShopsSection({ preloadedShops = [] }) {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const { user } = useAuth();
  const [itemsPerView, setItemsPerView] = useState(3);
  const [mounted, setMounted] = useState(false);

  console.log("🎯 FeaturedShopsSection mounted");
  console.log("📦 Preloaded shops received:", preloadedShops?.length || 0);

  const maxIndex = Math.max(0, shops.length - itemsPerView);

  const nextSlide = () => setCurrentIndex(prev => Math.min(prev + 1, maxIndex));
  const prevSlide = () => setCurrentIndex(prev => Math.max(prev - 1, 0));

  useEffect(() => {
    const initializeShops = async () => {
      console.log("🔍 Initializing shops...");
      
      // First check preloaded shops
      if (preloadedShops && preloadedShops.length > 0) {
        console.log("✅ Checking preloaded shops for products...");
        
        // Log each shop's details
        preloadedShops.forEach((shop, index) => {
          console.log(`Shop ${index}:`, {
            name: shop.shop_name,
            activeListings: shop.stats?.activeListings,
            sampleProductsCount: shop.sampleProducts?.length,
            hasProducts: shop.stats?.activeListings > 0 || shop.sampleProducts?.length > 0
          });
        });

        // FIXED: Better filtering - check all possible product sources
        const shopsWithProducts = preloadedShops.filter(shop => {
          // Check multiple sources for products
          const hasActiveListings = shop.stats?.activeListings > 0;
          const hasSampleProducts = shop.sampleProducts?.length > 0;
          const hasListings = shop.listings?.length > 0;
          const hasProducts = shop.products?.length > 0;
          
          return hasActiveListings || hasSampleProducts || hasListings || hasProducts;
        });
        
        console.log(`🎯 After filtering: ${shopsWithProducts.length} shops with products`);
        
        if (shopsWithProducts.length > 0) {
          setShops(shopsWithProducts.slice(0, 6));
          setLoading(false);
          return;
        }
      }
      
      // If no preloaded shops with products, fetch from API
      console.log("⚠️ No shops with products in preloaded data, fetching from API...");
      await fetchFeaturedShops();
    };

    initializeShops();
  }, [preloadedShops]);

  useEffect(() => {
    setMounted(true);
    const update = () => {
      if (typeof window === 'undefined') return;
      if (window.innerWidth < 640) setItemsPerView(1);
      else if (window.innerWidth < 1024) setItemsPerView(2);
      else setItemsPerView(3);
    };

    if (mounted) update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [mounted]);

  const fetchFeaturedShops = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log("🔍 Fetching from AIShopRankingService...");
      
      const result = await AIShopRankingService.getFeaturedShops({
        userId: user?.id,
        limit: 20, // Increased to get more shops
        includeStats: true,
        includeSampleProducts: true,
        minProducts: 1 // Add this if your service supports it
      });

      console.log("📦 API Result:", result);

      if (result.success) {
        // Log each shop's details
        result.data.forEach((shop, index) => {
          console.log(`API Shop ${index}:`, {
            name: shop.shop_name,
            activeListings: shop.stats?.activeListings,
            sampleProductsCount: shop.sampleProducts?.length
          });
        });

        // FIXED: Better filtering
        const shopsWithProducts = result.data.filter(shop => {
          const hasActiveListings = shop.stats?.activeListings > 0;
          const hasSampleProducts = shop.sampleProducts?.length > 0;
          const hasProducts = hasActiveListings || hasSampleProducts;
          
          if (!hasProducts) {
            console.log(`❌ Filtered out: ${shop.shop_name} - No products`);
          }
          
          return hasProducts;
        });
        
        console.log(`✅ Found ${shopsWithProducts.length} shops with products`);
        
        if (shopsWithProducts.length > 0) {
          setShops(shopsWithProducts.slice(0, 6));
        } else {
          // If still no shops with products, show empty state
          console.log("⚠️ No shops with products found");
          setError("No shops with products available");
        }
      } else {
        setError(result.error || 'Failed to load featured shops');
      }

    } catch (err) {
      console.error('❌ Error fetching featured shops:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <FeaturedShopsLoading />;
  }

  if (error || shops.length === 0) {
    return (
      <section className="mb-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Featured Shops</h2>
        <div className="bg-gray-50 rounded-lg p-8 text-center">
          <Store className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-700 mb-2">No Featured Shops Available</h3>
          <p className="text-gray-500">Check back later for shops with products.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Featured Shops</h2>
        <div className="flex gap-2">
          <button
            onClick={prevSlide}
            disabled={currentIndex === 0}
            className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={nextSlide}
            disabled={currentIndex >= maxIndex}
            className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="overflow-hidden">
        <div
          className="flex transition-transform duration-300 ease-in-out"
          style={{ transform: `translateX(-${currentIndex * (100 / itemsPerView)}%)` }}
        >
          {shops.map((shop) => (
            <div key={shop.id} className="flex-shrink-0 px-3" style={{ width: `${100 / itemsPerView}%` }}>
              <FeaturedShopCard shop={shop} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// Rest of the components remain the same...
function FeaturedShopCard({ shop }) {
  const getShopInitials = (shopName) => {
    if (!shopName) return '?';
    return shopName.split(' ').map(word => word[0]).join('').substring(0, 2).toUpperCase();
  };

  const generateAvatarColor = (shopName) => {
    const colors = [
      'bg-blue-500', 'bg-purple-500', 'bg-pink-500', 'bg-green-500',
      'bg-yellow-500', 'bg-red-500', 'bg-indigo-500', 'bg-teal-500'
    ];
    const hash = shopName?.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) || 0;
    return colors[hash % colors.length];
  };

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 bg-white">
      <CardContent className="p-0">
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Link href={createShopUrl(shop)}>
                <div className="relative">
                  {shop.logo_url ? (
                    <img
                      src={shop.logo_url}
                      alt={shop.shop_name}
                      className="w-12 h-12 rounded-full object-cover border-2 border-gray-200"
                    />
                  ) : (
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm ${generateAvatarColor(shop.shop_name)}`}>
                      {getShopInitials(shop.shop_name)}
                    </div>
                  )}
                  
                  {shop.verified && (
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                      <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </div>
              </Link>

              <div className="flex-1 min-w-0">
                <Link href={createShopUrl(shop)}>
                  <h3 className="font-semibold text-gray-900 hover:text-blue-600 transition-colors truncate">
                    {shop.shop_name}
                  </h3>
                </Link>
                <p className="text-sm text-gray-600 truncate">
                  {shop.profiles ? shop.profiles.full_name || shop.profiles.username : 'Shop Owner'}
                </p>
              </div>
            </div>

            <CompactShopFollowButton shop={shop} />
          </div>
        </div>

        <div className="p-4">
          <div className="grid grid-cols-3 gap-2 min-h-[120px]">
            {shop.sampleProducts && shop.sampleProducts.length > 0 ? (
              <>
                {shop.sampleProducts.slice(0, 3).map((product, index) => (
                  <SampleProductItem key={product.id || index} product={product} shop={shop} />
                ))}
                {Array.from({ length: Math.max(0, 3 - shop.sampleProducts.length) }).map((_, index) => (
                  <EmptyProductSlot key={`empty-${index}`} />
                ))}
              </>
            ) : (
              <div className="col-span-3 py-4 text-center text-gray-400 text-sm">
                No products yet
              </div>
            )}
          </div>

          {shop.stats && (
            <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
              <span>{shop.stats.activeListings || 0} items</span>
              {shop.average_rating > 0 && (
                <span>⭐ {shop.average_rating.toFixed(1)}</span>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function SampleProductItem({ product, shop }) {
  const primaryImage = product.listing_images?.find(img => img.is_primary) || product.listing_images?.[0];

  const getImageUrl = () => {
    if (!primaryImage?.image_url) return null;
    if (primaryImage.image_url.startsWith('http')) {
      return primaryImage.image_url;
    }
    return `https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/listing-images/${primaryImage.image_url}`;
  };

  const imageUrl = getImageUrl();

  const handleImageError = (e) => {
    if (primaryImage?.image_url && !primaryImage.image_url.startsWith('http')) {
      e.target.src = `https://dfasp73o8frrg.cloudfront.net/listing-images/${primaryImage.image_url}`;
    } else {
      e.target.style.display = 'none';
      if (e.target.nextSibling) {
        e.target.nextSibling.style.display = 'flex';
      }
    }
  };

  return (
    <Link href={`/product/${product.slug || product.id}`}>
      <div className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 hover:opacity-80 transition-opacity group cursor-pointer">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={product.title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-200"
            onError={handleImageError}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-gray-400">
            <Store className="w-6 h-6" />
          </div>
        )}

        {product.price && (
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-1">
            <span className="text-white text-xs font-semibold">
              {getCurrencySymbol(shop.shop_currency)}{parseFloat(product.price).toLocaleString()}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}

function EmptyProductSlot() {
  return (
    <div className="aspect-square rounded-lg bg-gray-50 border-2 border-dashed border-gray-200 flex items-center justify-center">
      <span className="text-gray-400 text-xs font-medium">Coming Soon</span>
    </div>
  );
}

function FeaturedShopsLoading() {
  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-6">
        <div className="h-8 bg-gray-200 rounded w-48 animate-pulse"></div>
        <div className="flex gap-2">
          <div className="w-9 h-9 bg-gray-200 rounded-full animate-pulse"></div>
          <div className="w-9 h-9 bg-gray-200 rounded-full animate-pulse"></div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index} className="overflow-hidden">
            <CardContent className="p-0">
              <div className="p-4 border-b border-gray-100">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gray-200 rounded-full animate-pulse"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-24 mb-2 animate-pulse"></div>
                    <div className="h-3 bg-gray-200 rounded w-20 animate-pulse"></div>
                  </div>
                </div>
              </div>
              <div className="p-4">
                <div className="grid grid-cols-3 gap-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="aspect-square bg-gray-200 rounded-lg animate-pulse"></div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}