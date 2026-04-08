"use client";
import {
  useState,
  use,
  useEffect,
  useCallback,
  memo,
  useMemo,
  useRef,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { enhancedShopService } from "@/lib/services/shared/enhanced-shop-service";
import { useBusinessMarketplaceStore } from "@/stores/listingProfileStore";
import useShopFollowStore from "@/stores/shop-follow-store";
import useAuthStore from "@/stores/authStore";
import useWishlistStore from "@/stores/wishlistStore";
import { useCartStore } from "@/stores/orders/cartStore";
import { createProductUrl, redirectToSeoUrl } from "@/lib/utils/seo-urls";
import { useListingsStore } from "@/stores/listingsStore";
import { useListingVariationsStore } from "@/stores/listingsStore";
import { useReviewsStore } from "@/stores/reviews/listing/listingReviewsStore";

// Import the new components
import ProductImageGallery from "./_components/ProductImageGallery";
import ProductInfoSidebar from "./_components/ProductInfoSidebar";
import ProductDetailsTabs from "./_components/ProductDetailsTabs";
import RelatedProductsSection from "./_components/RelatedProductsSection";
import DiscountSection from "@/components/checkout/DiscountSection";

// Memoized components
const LoadingSkeleton = memo(() => (
  <div className="min-h-screen bg-background">
    <div className="w-full px-4 py-6">
      <div className="animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-1/3 mb-6"></div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <div className="bg-gray-200 rounded-lg h-96 lg:h-[500px]"></div>
          </div>
          <div className="lg:col-span-5">
            <div className="space-y-4">
              <div className="h-8 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              <div className="h-6 bg-gray-200 rounded w-1/3"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
));
LoadingSkeleton.displayName = "LoadingSkeleton";

const ErrorState = memo(({ reason = "not-found" }) => {
  const messages = {
    "not-found": {
      title: "Product Not Found",
      message: "The product you're looking for doesn't exist.",
    },
    "unverified-shop": {
      title: "Shop Not Available",
      message:
        "This product is from an unverified shop and is not available for sale.",
    },
    "inactive-listing": {
      title: "Product Unavailable",
      message: "This product is currently unavailable.",
    },
  };

  const error = messages[reason] || messages["not-found"];

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">{error.title}</h1>
        <p className="text-gray-600 mb-6">{error.message}</p>
        <Link
          href="/"
          className="bg-brand text-white px-6 py-2 rounded-lg hover:bg-brand-600"
        >
          Go Back Home
        </Link>
      </div>
    </div>
  );
});
ErrorState.displayName = "ErrorState";

export default function ProductDetail({ params }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { user } = useAuthStore();
  const { fetchFollowedShops, fetchShopFollowerCounts } = useShopFollowStore();
  const {
    addItem: addToWishlist,
    removeItem: removeFromWishlist,
    isInWishlist,
  } = useWishlistStore();
  const { addToCart } = useCartStore();

  // Use listings store
  const {
    currentListing: product,
    fetchListingDetails,
    isLoading: loading,
    error,
  } = useListingsStore();

  // Use reviews store
  const reviews = useReviewsStore((state) => state.reviews);
  const fetchReviews = useReviewsStore((state) => state.fetchReviews);
  const updateFilters = useReviewsStore((state) => state.updateFilters);
  const reviewsLoading = useReviewsStore((state) => state.loading.reviews);
  const reviewsPagination = useReviewsStore((state) => state.pagination);
  const clearFilters = useReviewsStore((state) => state.clearFilters);

  // Use Business Marketplace Store for SHOP-LEVEL policies
  const {
    fetchDeliveryProfiles,
    fetchReturnPolicies,
    deliveryProfiles,
    returnPolicies,
    isLoading: policiesLoading,
  } = useBusinessMarketplaceStore();

  const [shopInfo, setShopInfo] = useState(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [errorReason, setErrorReason] = useState(null);
  const [productDiscount, setProductDiscount] = useState(null);

  // Variations store
  const {
    variations,
    fetchVariations,
    isLoading: variationsLoading,
  } = useListingVariationsStore();

  // Use ref to track active request and prevent race conditions
  const abortControllerRef = useRef(null);
  const currentProductIdRef = useRef(null);

  // Memoized product ID
  const productId = useMemo(() => resolvedParams.id, [resolvedParams.id]);

  // Check if the ID is a UUID
  const isUUID = useMemo(() => {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(productId);
  }, [productId]);

  // Get SHOP-LEVEL policies from store
  const shippingPolicies = deliveryProfiles;
  const shopReturnPolicies = returnPolicies;

  // Fetch shop info function
  const fetchShopInfo = useCallback(
    async (listing, signal) => {
      const shopId = listing.shop_id;
      if (!shopId) return null;

      try {
        const shopResult = await enhancedShopService.getShopWithDetails(shopId);

        if (signal?.aborted) return null;

        if (shopResult.success) {
          fetchShopFollowerCounts([shopResult.data.id]);
          return shopResult.data;
        } else {
          const basicShopInfo = {
            id: shopId,
            shop_name: listing.shop_name,
            verified: listing.shop_verified,
            logo_url: listing.logo_url,
            shop_currency: listing.shop_currency,
          };
          fetchShopFollowerCounts([shopId]);
          return basicShopInfo;
        }
      } catch (error) {
        if (signal?.aborted) return null;
        console.error("Error fetching shop info:", error);
        return null;
      }
    },
    [fetchShopFollowerCounts],
  );

  // Initialize shop follow data - separate effect
  useEffect(() => {
    if (user) {
      fetchFollowedShops(user.id);
    }
  }, [user, fetchFollowedShops]);

  // Handle hydration - separate effect
  useEffect(() => {
    setIsHydrated(true);
  }, []);

  // Main data loading effect - OPTIMIZED with SHOP-LEVEL policies
  useEffect(() => {
    // Skip if no product ID
    if (!productId) return;

    // Create abort controller for this request
    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    const signal = abortController.signal;

    // Track current product ID to prevent race conditions
    currentProductIdRef.current = productId;

    const loadProductData = async () => {
      try {
        // 1. Fetch listing details first (required for everything else)
        const result = isUUID
          ? await fetchListingDetails(productId, null)
          : await fetchListingDetails(null, productId);

        // Check if request was aborted or product changed
        if (signal.aborted || currentProductIdRef.current !== productId) {
          return;
        }

        if (!result.success || !result.listing) {
          return;
        }

        const listing = result.listing;

        // 2. CRITICAL: Verify shop is verified and listing is active BEFORE proceeding
        if (!listing.shop_verified) {
          setErrorReason("unverified-shop");
          return;
        }

        if (listing.listing_status !== "active" || !listing.is_active) {
          setErrorReason("inactive-listing");
          return;
        }

        // 3. Handle SEO redirect
        const seoUrl = createProductUrl(listing);
        if (redirectToSeoUrl(router, productId, seoUrl)) {
          return;
        }

        // 4. Set up reviews filters for this listing (PUBLIC ONLY)
        updateFilters({
          listing_ids: [listing.id],
          status: ["approved"], // Only show approved reviews to public
          verified_only: false,
          sort_by: "created_at",
          sort_order: "desc",
          limit: 10, // Initial load
          offset: 0,
        });

        // 5. Fetch ALL additional data in TRUE PARALLEL
        // FETCH SHOP-LEVEL POLICIES (not listing-level)
        const [shopInfoData] = await Promise.all([
          fetchShopInfo(listing, signal),
          // Fetch SHOP-LEVEL policies (only for physical products)
          listing.listing_type === "physical" && listing.shop_id
            ? Promise.all([
                fetchDeliveryProfiles(listing.shop_id), // SHOP-LEVEL
                fetchReturnPolicies(listing.shop_id), // SHOP-LEVEL
              ])
            : Promise.resolve([]),
          fetchVariations(listing.id), // This runs in parallel too
          fetchReviews(true), // Fetch reviews using store (resetOffset = true)
        ]);

        // Final race condition check before updating state
        if (signal.aborted || currentProductIdRef.current !== productId) {
          return;
        }

        // Update shop info state
        setShopInfo(shopInfoData);
      } catch (error) {
        // Ignore abort errors
        if (error.name === "AbortError" || signal.aborted) {
          return;
        }
        console.error("Error loading product:", error.message || error);
      }
    };

    loadProductData();

    // Cleanup function to abort requests and clear filters on unmount or when productId changes
    return () => {
      abortController.abort();
      clearFilters(); // Clear review filters when leaving the page
    };
  }, [
    productId,
    isUUID,
    fetchListingDetails,
    fetchVariations,
    fetchReviews,
    updateFilters,
    clearFilters,
    fetchShopInfo,
    fetchDeliveryProfiles,
    fetchReturnPolicies,
    router,
  ]);

  // Stable event handlers with minimal dependencies
  const handleAddToCart = useCallback(
    async ({ quantity, selectedVariant, finalPrice }) => {
      if (!product) return;

      await addToCart(product.id, selectedVariant?.id || null, quantity || 1, {
        price: finalPrice || product.sale_price || product.price,
        title: product.title,
        image_url: product.images?.[0]?.image_url,
        shop_name: shopInfo?.shop_name,
        variant_name: selectedVariant?.variant_name,
        variant_value: selectedVariant?.variant_value,
      });
    },
    [product, shopInfo?.shop_name, addToCart],
  );

  const handleWishlistToggle = useCallback(() => {
    if (!product) return;

    if (isInWishlist(product.id)) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
  }, [product, isInWishlist, removeFromWishlist, addToWishlist]);

  // Memoized derived values
  const isProductInWishlist = useMemo(
    () => (product?.id ? isInWishlist(product.id) : false),
    [isInWishlist, product?.id],
  );

  // Synthetic single-item "cart" for DiscountSection to detect eligible discounts
  const productAsCartItem = useMemo(() => {
    if (!product) return [];
    return [
      {
        listing_id: product.id,
        shop_id: product.shop_id,
        unit_price: product.sale_price || product.price || 0,
        price: product.sale_price || product.price || 0,
        quantity: 1,
        currency: product.shop_currency,
        shops: { id: product.shop_id },
      },
    ];
  }, [product]);

  const productCartTotal = product
    ? product.sale_price || product.price || 0
    : 0;

  // Prevent hydration mismatch
  if (!isHydrated) {
    return <LoadingSkeleton />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand mx-auto mb-4"></div>
          <p className="text-gray-600">Loading product details...</p>
        </div>
      </div>
    );
  }

  if (error || !product || errorReason) {
    return <ErrorState reason={errorReason} />;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {/* Main Product Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Product Images - Left Side */}
          <div className="lg:col-span-7">
            <ProductImageGallery
              images={product.images}
              title={product.title}
              listingType={product.listing_type}
            />
          </div>

          {/* Product Info - Right Side */}
          <div className="lg:col-span-5">
            <ProductInfoSidebar
              product={product}
              shopInfo={shopInfo}
              reviews={reviews}
              reviewsCount={reviewsPagination.total}
              variations={variations}
              variationsLoading={variationsLoading}
              isInWishlist={isProductInWishlist}
              onAddToCart={handleAddToCart}
              onWishlistToggle={handleWishlistToggle}
              isHydrated={isHydrated}
            >
              {/* Discounts & Offers available for this product */}
              <DiscountSection
                cartItems={productAsCartItem}
                cartTotal={productCartTotal}
                appliedDiscount={productDiscount}
                onApplyDiscount={setProductDiscount}
                onRemoveDiscount={() => setProductDiscount(null)}
              />
            </ProductInfoSidebar>
          </div>
        </div>

        {/* Product Details Tabs - Now uses SHOP-LEVEL policies */}
        <ProductDetailsTabs
          product={product}
          reviews={reviews}
          shippingPolicies={shippingPolicies}
          returnPolicies={shopReturnPolicies}
          variations={variations}
          policiesLoading={policiesLoading}
        />

        {/* Related Products */}
        <RelatedProductsSection
          shopId={product.shop_id}
          currentProductId={product.id}
          shopName={shopInfo?.shop_name || product.shop_name}
          shopCurrency={product.shop_currency}
        />
      </div>
    </div>
  );
}
