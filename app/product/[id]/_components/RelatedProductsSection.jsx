import { useEffect, useState, useMemo, memo } from "react";
import Link from "next/link";
import Image from "next/image";
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";
import { formatProductTitle } from "@/lib/utils/case-converter";
import { listingService } from '@/lib/services/shared/listing-service';

// Memoized product card component to prevent unnecessary re-renders
const ProductCard = memo(({ item, shopCurrency, shopName }) => {
  const getImageUrl = (product) => {
    // First try to get from primary_image_url (direct from API)
    if (product.primary_image_url) {
      return product.primary_image_url;
    }
    
    // Then try to get from images array
    const primaryImage = product.images?.find((img) => img.is_primary) || product.images?.[0];
    const imageUrl = primaryImage?.image_url;
    
    if (imageUrl) {
      if (imageUrl.startsWith("http")) {
        return imageUrl;
      } else {
        // Construct URL for relative paths
        return `https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/listing-images/${imageUrl}`;
      }
    }
    
    return "/placeholder.svg";
  };

  const handleImageError = (e, product) => {
    // Try the CloudFront fallback
    const primaryImage = product.images?.find((img) => img.is_primary) || product.images?.[0];
    const imageUrl = primaryImage?.image_url;
    
    if (imageUrl && !imageUrl.startsWith("http")) {
      const cloudPath = product.listing_type === "service" ? "images/detailed/15" : "images/detailed/15";
      const cloudfrontUrl = `https://dfasp73o8frrg.cloudfront.net/${cloudPath}/${imageUrl}`;
      e.target.src = cloudfrontUrl;
    } else {
      e.target.src = "/placeholder.svg";
    }
  };

  const imageUrl = useMemo(() => getImageUrl(item), [item]);

  return (
    <Link
      href={`/product/${item.slug || item.id}`}
      className="bg-white rounded-lg border hover:shadow-lg transition-shadow block"
    >
      <div className="w-full h-32 relative rounded-t-lg overflow-hidden">
        <Image
          src={imageUrl}
          alt={item.title}
          fill
          className="object-cover"
          onError={(e) => handleImageError(e, item)}
          sizes="(max-width: 768px) 50vw, (max-width: 1024px) 25vw, 16vw"
        />
      </div>
      <div className="p-3">
        <h4 className="font-medium text-sm line-clamp-2 mb-2 break-words word-wrap overflow-wrap">
          {formatProductTitle(item.title)}
        </h4>
        <ShopCurrency
          currency={item.shop_currency || shopCurrency || "INR"}
          price={item.price}
          className="font-bold text-brand"
        />
      </div>
    </Link>
  );
});

ProductCard.displayName = 'ProductCard';

// Main component with memoization
const RelatedProductsSection = memo(({ shopId, currentProductId, shopName, shopCurrency }) => {
  const [localListings, setLocalListings] = useState([]);
  const [localLoading, setLocalLoading] = useState(false);

  useEffect(() => {
    if (!shopId) return;

    let cancelled = false;
    const fetchRelated = async () => {
      setLocalLoading(true);
      try {
        const res = await listingService.getPublicListings({
          shop_id: shopId,
          is_active: true,
          listing_status: 'active',
          include_images: true,
          limit: 6,
          offset: 0,
        });

        if (!cancelled && res && res.success) {
          setLocalListings(res.listings || []);
        }
      } catch (err) {
        // Silent error handling
      } finally {
        if (!cancelled) setLocalLoading(false);
      }
    };

    fetchRelated();

    return () => {
      cancelled = true;
    };
  }, [shopId]);

  // Memoize filtered products to prevent recalculation on every render
  const relatedProducts = useMemo(() => {
    return (localListings || []).filter(
      (listing) => listing.id !== currentProductId
    );
  }, [localListings, currentProductId]);

  // Memoize the loading skeleton
  const loadingSkeleton = useMemo(() => (
    <div className="mt-8">
      <h3 className="text-2xl font-bold text-gray-900 mb-6">
        More from {shopName || "this shop"}
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-lg border animate-pulse"
          >
            <div className="w-full h-32 bg-gray-200 rounded-t-lg"></div>
            <div className="p-3 space-y-2">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded w-2/3"></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  ), [shopName]);

  // Memoize the products grid
  const productsGrid = useMemo(() => (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
      {relatedProducts.map((item) => (
        <ProductCard
          key={item.id}
          item={item}
          shopCurrency={shopCurrency}
          shopName={shopName}
        />
      ))}
    </div>
  ), [relatedProducts, shopCurrency, shopName]);

  if (localLoading) {
    return loadingSkeleton;
  }

  if (!relatedProducts || relatedProducts.length === 0) {
    return null;
  }

  return (
    <div className="mt-8">
      <h3 className="text-2xl font-bold text-gray-900 mb-6">
        More from {shopName || "this shop"}
      </h3>
      {productsGrid}
    </div>
  );
});

RelatedProductsSection.displayName = 'RelatedProductsSection';

export default RelatedProductsSection;