"use client";

import React, {
  useState,
  useEffect,
  Suspense,
  lazy,
  memo,
  useRef,
} from "react";
import { useSearchParams } from "next/navigation";
import { batchAPIClient } from "@/lib/performance/batch-api-client";
import { supabase } from "@/lib/supabase";
import AIProductRecommendations from "@/components/Commerce/ai-product-recommendations";
import CategoryCardsCarousel from "@/components/Commerce/CategoryCardsCarousel";
import ProductCard from "@/components/home/ProductCard";
// import VariantToggle from "@/components/common/VariantToggle";
import InfiniteProductGrid from "@/components/Commerce/InfiniteProductGrid";
import ScrollToTop from "@/components/ui/scroll-to-top";
import { formatHeading } from "@/lib/utils/case-converter";

// Lazy load sections using the same components as home page
const BestSellersSection = lazy(
  () => import("@/components/home/sections/BestSellersSection"),
);
const FeaturedSection = lazy(
  () => import("@/components/home/sections/FeaturedSection"),
);
/*
const ServicesSection = lazy(
  () => import("@/components/home/sections/ServicesSection"),
);
*/
const DealsSection = lazy(
  () => import("@/components/home/sections/DealsSection"),
);
const TrendingSection = lazy(
  () => import("@/components/home/sections/TrendingSection"),
);
const FeaturedShopsSection = lazy(
  () => import("@/components/home/sections/FeaturedShopsSection"),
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

// Custom intersection observer hook for lazy loading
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
          if (options.triggerOnce !== false) {
            observer.disconnect();
          }
        }
      },
      {
        threshold: options.threshold || 0.1,
        rootMargin: options.rootMargin || "300px 0px",
      },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [options.threshold, options.rootMargin, options.triggerOnce]);

  return { ref, inView };
}

// Lazy loading wrapper
function LazySection({ children, fallback = <SectionSkeleton /> }) {
  const { ref, inView } = useIntersection({
    threshold: 0.1,
    triggerOnce: true,
    rootMargin: "300px 0px",
  });

  return (
    <div ref={ref}>
      {inView ? <Suspense fallback={fallback}>{children}</Suspense> : fallback}
    </div>
  );
}

const CommercePageContent = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeVariant, setActiveVariant] = useState("products");
  const [preloadedData, setPreloadedData] = useState({
    categories: null,
    bestSellers: null,
    featured: null,
    // services: null,
    shops: null,
  });
  const searchParams = useSearchParams();
  const filter = searchParams.get("filter");
  const type = searchParams.get("type");

  // Preload data on mount
  useEffect(() => {
    preloadCommerceData();
  }, []);

  // Fetch filtered products when filter/type changes
  useEffect(() => {
    if (filter || type) {
      fetchFilteredProducts();
    }
  }, [filter, type, activeVariant]);

  const preloadCommerceData = async () => {
    try {
      // Parallel fetch all essential data
      const [categories, bestSellers, featured, shops] = await Promise.all([
        batchAPIClient.getCategories(),
        batchAPIClient.getListings({ listing_type: "physical", limit: 20 }),
        batchAPIClient.getListings({ is_featured: true, limit: 20 }),
        batchAPIClient.getFeaturedShops(12),
      ]);

      // Temporarily disabled while commerce is product-only.
      // batchAPIClient.getListings({ listing_type: "service", limit: 20 }),

      setPreloadedData({
        categories: categories.data || [],
        bestSellers: bestSellers.data || [],
        featured: featured.data || [],
        // services: services.data || [],
        shops: shops.data || [],
      });

      // Prefetch digital products in background
      batchAPIClient.getListings({ listing_type: "digital", limit: 20 });
    } catch (error) {
      console.error("Preload error:", error);
    }
  };

  const fetchFilteredProducts = async () => {
    setLoading(true);
    try {
      // BOGO: fetch listings tied to active BOGO rules
      if (filter === "bogo") {
        const now = new Date().toISOString();

        const { data: bogoProfiles, error: bogoError } = await supabase
          .from("discount_profiles")
          .select("bogo_rules(buy_listing_ids, get_listing_ids)")
          .eq("discount_type", "bogo")
          .eq("is_active", true)
          .lte("valid_from", now)
          .or(`valid_until.is.null,valid_until.gte.${now}`);

        if (bogoError || !bogoProfiles?.length) {
          setProducts([]);
          return;
        }

        // Collect all unique listing IDs from buy + get arrays
        const listingIdSet = new Set();
        const getListingIdSet = new Set();
        const listingToFreeItemsMap = new Map();
        bogoProfiles.forEach((profile) => {
          const rule = Array.isArray(profile.bogo_rules)
            ? profile.bogo_rules[0]
            : profile.bogo_rules;
          if (rule) {
            const buyIds = rule.buy_listing_ids || [];
            const getIds = rule.get_listing_ids || [];

            buyIds.forEach((id) => listingIdSet.add(id));
            getIds.forEach((id) => {
              listingIdSet.add(id);
              getListingIdSet.add(id);
            });

            const allRelatedListingIds = [...buyIds, ...getIds];
            allRelatedListingIds.forEach((listingId) => {
              if (!listingToFreeItemsMap.has(listingId)) {
                listingToFreeItemsMap.set(listingId, new Set());
              }
              getIds.forEach((getId) => {
                listingToFreeItemsMap.get(listingId).add(getId);
              });
            });
          }
        });

        const bogoListingIds = Array.from(listingIdSet);
        if (!bogoListingIds.length) {
          setProducts([]);
          return;
        }

        const { data: listings } = await supabase
          .from("active_listings_view")
          .select("*")
          .in("id", bogoListingIds)
          .not("primary_image_url", "is", null);

        let freeItemDetailsMap = new Map();
        if (getListingIdSet.size > 0) {
          const { data: freeItemListings } = await supabase
            .from("active_listings_view")
            .select("id, title, slug")
            .in("id", Array.from(getListingIdSet));

          freeItemDetailsMap = new Map(
            (freeItemListings || []).map((item) => [String(item.id), item]),
          );
        }

        const transformedProducts = (listings || []).map((listing) => ({
          id: listing.id,
          title: listing.title,
          price: listing.price,
          slug: listing.slug,
          listing_type: listing.listing_type,
          average_rating: listing.average_rating,
          total_reviews: listing.total_reviews,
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
            ? [{ image_url: listing.primary_image_url, is_primary: true }]
            : [],
          listing_discounts: [
            {
              discount_profiles: {
                discount_type: "bogo",
                discount_value: 0,
                is_active: true,
              },
            },
          ],
          bogo_free_items: Array.from(
            listingToFreeItemsMap.get(listing.id) || [],
          ).map((getId) => {
            const freeItem = freeItemDetailsMap.get(String(getId));
            return {
              id: getId,
              title: freeItem?.title || "Free item",
              slug: freeItem?.slug || null,
            };
          }),
        }));

        setProducts(transformedProducts);
        return;
      }

      let filters = {
        limit: 50,
        offset: 0,
      };

      // Determine listing type based on variant and URL params
      let listingTypes = [];

      if (activeVariant === "products") {
        listingTypes = ["physical", "digital"];
      } else {
        listingTypes = ["physical", "digital"];
      }

      // Temporarily disabled while commerce is product-only.
      // if (type === "service") {
      //   listingTypes = ["service"];
      // } else if (activeVariant === "services") {
      //   listingTypes = ["service"];
      // }

      // Apply additional filters
      if (filter === "featured") {
        filters.is_featured = true;
      } else if (filter === "deals") {
        filters.is_featured = true;
      }

      // Fetch multiple types in parallel if needed
      let allData = [];

      if (listingTypes.length === 1) {
        // Single type - direct fetch
        const { data, error } = await batchAPIClient.getListings({
          ...filters,
          listing_type: listingTypes[0],
        });
        allData = data || [];
      } else {
        // Multiple types - parallel fetch
        const { data, error } = await batchAPIClient.getListingsByTypes(
          listingTypes,
          filters,
        );

        if (data) {
          allData = [
            ...(data.physical || []),
            ...(data.digital || []),
            ...(data.service || []),
          ];
        }
      }

      // Transform data
      let transformedProducts = allData.map((listing) => ({
        id: listing.id,
        title: listing.title,
        price: listing.price,
        slug: listing.slug,
        listing_type: listing.listing_type,
        average_rating: listing.average_rating,
        total_reviews: listing.total_reviews,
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
          ? [{ image_url: listing.primary_image_url, is_primary: true }]
          : [],
        listing_discounts: listing.discount_type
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

      // Fetch active BOGO listing IDs and mark matching products so the
      // BOGO badge shows on cards even on non-filter pages.
      try {
        const bogoNow = new Date().toISOString();
        const { data: bogoProfiles } = await supabase
          .from("discount_profiles")
          .select("bogo_rules(buy_listing_ids, get_listing_ids)")
          .eq("discount_type", "bogo")
          .eq("is_active", true)
          .lte("valid_from", bogoNow)
          .or(`valid_until.is.null,valid_until.gte.${bogoNow}`);

        if (bogoProfiles?.length) {
          const bogoSet = new Set();
          bogoProfiles.forEach((profile) => {
            const rule = Array.isArray(profile.bogo_rules)
              ? profile.bogo_rules[0]
              : profile.bogo_rules;
            if (rule) {
              (rule.buy_listing_ids || []).forEach((id) => bogoSet.add(id));
              (rule.get_listing_ids || []).forEach((id) => bogoSet.add(id));
            }
          });

          if (bogoSet.size > 0) {
            transformedProducts = transformedProducts.map((p) =>
              bogoSet.has(p.id) && !p.listing_discounts?.length
                ? {
                    ...p,
                    listing_discounts: [
                      {
                        discount_profiles: {
                          discount_type: "bogo",
                          discount_value: 0,
                          is_active: true,
                        },
                      },
                    ],
                  }
                : p,
            );
          }
        }
      } catch {
        // BOGO marking is best-effort; never block the main product render
      }

      setProducts(transformedProducts);
    } catch (error) {
      console.error("Error fetching products:", error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const getPageTitle = () => {
    if (filter === "featured") return formatHeading("Featured Products");
    if (filter === "deals") return "Today's Deals";
    if (filter === "bogo") return "BOGO Offers";
    if (filter === "bestsellers") return formatHeading("Best Sellers");
    if (filter === "trending") return formatHeading("Trending Now");
    if (filter === "recommended") return "Recommended for You";
    if (filter === "recent") return formatHeading("Recently Viewed");
    if (type === "service") return formatHeading("Products");
    // Temporarily disabled while commerce is product-only.
    // if (type === "service") return "Popular Services";
    return null;
  };

  // Show filtered results page if filter or type is set
  if (filter || type) {
    return (
      <div className="bg-gray-50 w-full min-h-screen">
        <div className="w-full px-4 py-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">
            {getPageTitle()}
          </h1>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {[...Array(12)].map((_, i) => (
                <div
                  key={i}
                  className="bg-gray-200 rounded-lg h-64 animate-pulse"
                ></div>
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {products.map((product) => (
                <div key={`prod-${product.id}`} className="space-y-2">
                  <ProductCard
                    product={product}
                    showDiscount={filter === "deals"}
                  />
                  {filter === "bogo" && product.bogo_free_items?.length > 0 && (
                    <div className="rounded-md border border-purple-200 bg-purple-50 px-2 py-2">
                      <p className="text-[11px] font-semibold text-purple-800 mb-1">
                        Free item{product.bogo_free_items.length > 1 ? "s" : ""}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {product.bogo_free_items.map((freeItem) => (
                          <span
                            key={`${product.id}-free-${freeItem.id}`}
                            className="inline-flex items-center rounded-full border border-purple-200 bg-white px-2 py-0.5 text-[10px] text-purple-800"
                          >
                            {freeItem.title}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">No products found.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Main commerce page
  return (
    <div className="bg-gray-50 w-full">
      <div className="w-full px-4 py-8">
        {/* Shop by Category Section - Pass preloaded data */}
        <CategoryCardsCarousel preloadedCategories={preloadedData.categories} />

        {/* Product/Service Toggle (service tab temporarily hidden) */}
        <div className="mt-8 mb-6">
          {/**
           * Services is temporarily disabled in frontend.
           * Keep component usage commented so we can re-enable quickly.
           */}
          {/*
          <VariantToggle
            activeVariant={activeVariant}
            onVariantChange={setActiveVariant}
          />
          */}

          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              type="button"
              className="flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-md bg-white text-brand shadow-sm"
            >
              Products
            </button>
          </div>
        </div>

        {/* Product Sections - Pass preloaded data */}
        <div className="space-y-8">
          <>
            <LazySection>
              <BestSellersSection
                activeVariant={activeVariant}
                preloadedData={preloadedData.bestSellers}
              />
            </LazySection>

            <LazySection>
              <FeaturedSection
                activeVariant={activeVariant}
                preloadedData={preloadedData.featured}
              />
            </LazySection>

            <LazySection>
              <DealsSection
                activeVariant={activeVariant}
                preloadedData={preloadedData.featured}
              />
            </LazySection>

            <LazySection>
              <TrendingSection
                activeVariant={activeVariant}
                preloadedData={preloadedData.bestSellers}
              />
            </LazySection>

            <LazySection>
              <AIProductRecommendations
                title="AI-Curated Picks Just For You"
                limit={8}
                showPersonalized={true}
              />
            </LazySection>
          </>

          {/*
          <LazySection>
            <ServicesSection
              activeVariant={activeVariant}
              preloadedData={preloadedData.services}
            />
          </LazySection>
          */}
        </div>

        {/* Infinite Scroll Section */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <LazySection>
            <InfiniteProductGrid activeVariant={activeVariant} />
          </LazySection>
        </div>

        {/* AI-Powered Featured Shops */}
        <div className="mt-12">
          <LazySection>
            <FeaturedShopsSection preloadedShops={preloadedData.shops} />
          </LazySection>
        </div>
      </div>

      {/* Scroll to Top Button */}
      <ScrollToTop showAfter={800} />
    </div>
  );
};

const Commercepage = () => {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      }
    >
      <CommercePageContent />
    </Suspense>
  );
};

export default Commercepage;
