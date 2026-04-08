"use client";

import { useState, Suspense, lazy, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { HeroBanner } from "@/components/HeroBanner";
import Navigation from "@/components/Navigation";
import PromoBanner from "@/components/home/PromoBanner";
import CategoryCards from "@/components/home/CategoryCards";
import VariantToggle from "@/components/common/VariantToggle";
import { batchAPIClient } from "@/lib/performance/batch-api-client";
import AIProductRecommendations from "@/components/Commerce/ai-product-recommendations";

// Lazy load heavy sections
const BestSellersSection = lazy(
  () => import("@/components/home/sections/BestSellersSection"),
);
const FeaturedSection = lazy(
  () => import("@/components/home/sections/FeaturedSection"),
);
const FeaturedShopsSection = lazy(
  () => import("@/components/home/sections/FeaturedShopsSection"),
);
const ServicesSection = lazy(
  () => import("@/components/home/sections/ServicesSection"),
);
const DealsSection = lazy(
  () => import("@/components/home/sections/DealsSection"),
);
const TrendingSection = lazy(
  () => import("@/components/home/sections/TrendingSection"),
);
const CategorySections = lazy(
  () => import("@/components/home/sections/CategorySections"),
);

// Loading skeleton for sections
function SectionSkeleton({ height = "h-64" }) {
  return (
    <div
      className={`animate-pulse bg-gray-100 rounded-lg ${height} w-full mb-6`}
    >
      <div className="p-6">
        <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="space-y-3">
              <div className="h-40 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Custom intersection observer hook
function useIntersection(options = {}) {
  const [inView, setInView] = useState(false);
  const ref = useRef();

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          // Disconnect after first intersection if triggerOnce is true
          if (options.triggerOnce !== false) {
            observer.disconnect();
          }
        }
      },
      {
        threshold: options.threshold || 0.1,
        rootMargin: options.rootMargin || "300px 0px", // Increased for better prefetch
      },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [options.threshold, options.rootMargin, options.triggerOnce]);

  return { ref, inView };
}

// Lazy loading section wrapper
function LazySection({ children, fallback = <SectionSkeleton /> }) {
  const { ref, inView } = useIntersection({
    threshold: 0.1,
    triggerOnce: true,
    rootMargin: "300px 0px", // Load 300px before coming into view
  });

  return (
    <div ref={ref}>
      {inView ? <Suspense fallback={fallback}>{children}</Suspense> : fallback}
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const [activeVariant, setActiveVariant] = useState("products");
  const [preloadedData, setPreloadedData] = useState({
    categories: null,
    slides: null,
    featuredShops: null,
    featuredListings: null,
    bestSellers: null,
    services: null,
  });
  const [dataLoaded, setDataLoaded] = useState(false);

  // Aggressive preloading strategy
  useEffect(() => {
    const preloadAllData = async () => {
      try {
        // Start all fetches in parallel for maximum speed
        const [
          categoriesResult,
          slidesResult,
          shopsResult,
          featuredResult,
          bestSellersResult,
          servicesResult,
        ] = await Promise.all([
          batchAPIClient.getCategories(),
          batchAPIClient.getSlides("home"),
          batchAPIClient.getFeaturedShops(12),
          batchAPIClient.getListings({
            is_featured: true,
            limit: 20,
          }),
          batchAPIClient.getListings({
            listing_type: "physical",
            limit: 20,
          }),
          batchAPIClient.getListings({
            listing_type: "service",
            limit: 20,
          }),
        ]);

        setPreloadedData({
          categories: categoriesResult.data || [],
          slides: slidesResult.data || [],
          featuredShops: shopsResult.data || [],
          featuredListings: featuredResult.data || [],
          bestSellers: bestSellersResult.data || [],
          services: servicesResult.data || [],
        });

        setDataLoaded(true);

        // Prefetch digital products in background (lower priority)
        batchAPIClient.getListings({
          listing_type: "digital",
          limit: 20,
        });
      } catch (error) {
        console.error("Preload error:", error);
        setDataLoaded(true); // Still mark as loaded to show UI
      }
    };

    preloadAllData();
  }, []);

  // Prefetch data when switching variants
  useEffect(() => {
    if (activeVariant === "services" && !preloadedData.services) {
      batchAPIClient
        .getListings({
          listing_type: "service",
          limit: 20,
        })
        .then((result) => {
          setPreloadedData((prev) => ({
            ...prev,
            services: result.data || [],
          }));
        });
    }
  }, [activeVariant]);

  const promoBanners = [
    {
      id: 1,
      title: "Special Offer!",
      description: "Get 50% off on all women's products",
      buttonText: "Shop Now",
      gradient: "from-brand to-brand-700",
      onButtonClick: () => router.push("/commerce"),
    },
    {
      id: 2,
      title: "New Arrivals!",
      description: "Discover the latest fashion trends",
      buttonText: "Explore",
      gradient: "from-purple-500 to-purple-700",
      onButtonClick: () =>
        router.push("/commerce?sort=newest&category=fashion"),
    },
    {
      id: 3,
      title: "Free Shipping!",
      description: "Free delivery on orders above ₹999",
      buttonText: "Order Now",
      gradient: "from-green-500 to-green-700",
      onButtonClick: () => router.push("/commerce"),
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      <Navigation />
      <div className="w-full">
        {/* Pass preloaded data to components */}
        <HeroBanner slides={preloadedData.slides} />

        <CategoryCards
          categories={preloadedData.categories}
          isLoading={!dataLoaded}
        />

        <div className="mt-5">
          <PromoBanner banners={promoBanners} />
        </div>

        {/* <div className="p-4">
          <VariantToggle
            activeVariant={activeVariant}
            onVariantChange={setActiveVariant}
          />
        </div> */}

        <div className="space-y-12 p-4">
          {activeVariant === "products" ? (
            <>
              {/* Pass preloaded data to sections */}
              <LazySection>
                <BestSellersSection
                  activeVariant={activeVariant}
                  preloadedData={preloadedData.bestSellers}
                />
              </LazySection>

              <LazySection>
                <FeaturedSection
                  activeVariant={activeVariant}
                  preloadedData={preloadedData.featuredListings}
                />
              </LazySection>

              <LazySection>
                <AIProductRecommendations
                  title="Recommended Just For You"
                  limit={8}
                  showPersonalized={true}
                />
              </LazySection>

              <LazySection>
                <DealsSection
                  activeVariant={activeVariant}
                  preloadedData={preloadedData.featuredListings}
                />
              </LazySection>

              <LazySection>
                <TrendingSection
                  activeVariant={activeVariant}
                  preloadedData={preloadedData.bestSellers}
                />
              </LazySection>
            </>
          ) : (
            <LazySection>
              <ServicesSection
                activeVariant={activeVariant}
                preloadedData={preloadedData.services}
              />
            </LazySection>
          )}

          <LazySection>
            <CategorySections
              activeVariant={activeVariant}
              preloadedCategories={preloadedData.categories}
            />
          </LazySection>

          {/* AI-Powered Featured Shops - Positioned at the bottom */}
          <LazySection>
            <FeaturedShopsSection
              preloadedShops={preloadedData.featuredShops}
            />
          </LazySection>
        </div>
      </div>
    </div>
  );
}
