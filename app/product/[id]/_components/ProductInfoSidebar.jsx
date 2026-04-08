import { useState, useEffect, memo, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Star,
  Heart,
  Share2,
  ShoppingCart,
  Truck,
  Plus,
  Minus,
  MapPin,
  Clock,
  Camera,
  Facebook,
  Twitter,
  Linkedin,
  Mail,
  Link2,
  X,
} from "lucide-react";
import {
  ShopInfoCard,
  ShopCurrency,
} from "@/components/shop/ShopInfoComponents";
import { useCartStore } from '@/stores/orders/cartStore';
import { VariantSelector } from "@/components/listing/product/VariantSelector";
import {
  formatProductTitle,
  formatButtonText,
} from "@/lib/utils/case-converter";

const ProductInfoSidebar = memo(({
  product,
  shopInfo,
  reviews,
  variations,
  variationsLoading,
  isInWishlist,
  onAddToCart,
  onWishlistToggle,
  isHydrated,
  children,
}) => {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [finalPrice, setFinalPrice] = useState(0);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  
  // Lock body scroll when modal is open
  useEffect(() => {
    if (showShareModal) {
      // Save current scroll position
      const scrollY = window.scrollY;
      
      // Lock scroll and prevent any interactions with background
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.body.style.overflow = 'hidden';
      document.body.style.paddingRight = '15px'; // Prevent layout shift
      
      return () => {
        // Restore scroll
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
        window.scrollTo(0, scrollY);
      };
    }
  }, [showShareModal]);

  // derive cart membership from new cart store
  const cartItems = useCartStore((s) => s.cartItems || []);
  const isInCart = useMemo(() => {
    if (!product) return false;
    return cartItems.some((ci) => ci.listing_id === product.id);
  }, [cartItems, product?.id]);

  // Memoized callbacks
  const increment = useCallback(() => setQuantity((prev) => prev + 1), []);
  const decrement = useCallback(() => setQuantity((prev) => (prev > 1 ? prev - 1 : 1)), []);

  const getDiscountPercentage = useCallback(() => {
    if (product?.sale_price && product?.price) {
      return Math.round(
        ((product.price - product.sale_price) / product.price) * 100
      );
    }
    return 0;
  }, [product?.sale_price, product?.price]);

  const handleVariantChange = useCallback((variant) => {
    setSelectedVariant(variant);
    const basePrice = product?.sale_price || product?.price || 0;
    const adjustedPrice = basePrice + (variant?.price_adjustment || 0);
    setFinalPrice(adjustedPrice);
  }, [product?.sale_price, product?.price]);

  useEffect(() => {
    if (product && !selectedVariant) {
      const basePrice = product?.sale_price || product?.price || 0;
      setFinalPrice(basePrice);
    }
  }, [product, selectedVariant]);

  const isVariantInStock = useCallback(() => {
    if (!selectedVariant) return true;
    return (
      selectedVariant?.is_available &&
      (selectedVariant?.stock === null || selectedVariant?.stock > 0)
    );
  }, [selectedVariant]);

  const getCurrentPrice = useCallback(() => {
    if (selectedVariant) {
      return finalPrice;
    }
    return product?.sale_price || product?.price || 0;
  }, [selectedVariant, finalPrice, product?.sale_price, product?.price]);

  const getBasePrice = useCallback(() => {
    return product?.sale_price || product?.price || 0;
  }, [product?.sale_price, product?.price]);

  const handleAddToCartClick = useCallback(() => {
    onAddToCart({
      quantity,
      selectedVariant,
      finalPrice,
    });
  }, [onAddToCart, quantity, selectedVariant, finalPrice]);

  // Memoized computed values
  const discountPercentage = useMemo(() => getDiscountPercentage(), [getDiscountPercentage]);
  const currentPrice = useMemo(() => getCurrentPrice(), [getCurrentPrice]);
  const basePrice = useMemo(() => getBasePrice(), [getBasePrice]);
  const variantInStock = useMemo(() => isVariantInStock(), [isVariantInStock]);

  // Helper function to get image URL
  const getProductImageUrl = useCallback(() => {
    if (!product) return '';
    
    // Check different possible image locations
    if (product.images && product.images.length > 0) {
      return product.images[0].url || product.images[0].image_url || '';
    }
    
    if (product.image_url) {
      return product.image_url;
    }
    
    if (product.main_image) {
      return product.main_image;
    }
    
    if (product.thumbnail) {
      return product.thumbnail;
    }
    
    return '';
  }, [product]);

  // Share functionality
  const getShareUrl = useCallback(() => {
    if (typeof window !== 'undefined') {
      return window.location.href;
    }
    return '';
  }, []);

  const getShareText = useCallback(() => {
    const title = product?.title || 'Check out this product';
    const price = currentPrice ? `${currentPrice}` : '';
    const shop = shopInfo?.name ? `from ${shopInfo.name}` : '';
    return `${title} ${price} ${shop}`.trim();
  }, [product?.title, currentPrice, shopInfo?.name]);

  const getShareImage = useCallback(() => {
    return getProductImageUrl();
  }, [getProductImageUrl]);

  // Direct social sharing links
  const getSocialShareLinks = useCallback(() => {
    const url = encodeURIComponent(getShareUrl());
    const text = encodeURIComponent(getShareText());
    const image = encodeURIComponent(getShareImage());
    const title = encodeURIComponent(product?.title || 'Check out this product');
    
    return {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      twitter: `https://twitter.com/intent/tweet?url=${url}&text=${text}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
      whatsapp: `https://wa.me/?text=${text}%20${url}`,
      telegram: `https://t.me/share/url?url=${url}&text=${text}`,
      email: `mailto:?subject=${title}&body=${text}%20${url}`,
      pinterest: `https://pinterest.com/pin/create/button/?url=${url}&media=${image}&description=${text}`,
      reddit: `https://www.reddit.com/submit?url=${url}&title=${title}`,
      tumblr: `https://www.tumblr.com/share/link?url=${url}&name=${title}&description=${text}`,
      pocket: `https://getpocket.com/save?url=${url}&title=${title}`,
    };
  }, [getShareUrl, getShareText, getShareImage, product?.title]);

  const shareOnSocial = useCallback((platform) => {
    const links = getSocialShareLinks();
    const shareLink = links[platform];
    
    if (shareLink) {
      // Open in a new window with specified dimensions
      const width = 600;
      const height = 400;
      const left = (window.innerWidth - width) / 2;
      const top = (window.innerHeight - height) / 2;
      
      window.open(
        shareLink, 
        '_blank', 
        `width=${width},height=${height},left=${left},top=${top},noopener,noreferrer,resizable=yes,scrollbars=yes`
      );
    }
  }, [getSocialShareLinks]);

  const copyToClipboard = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(getShareUrl());
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  }, [getShareUrl]);

  // Share Modal Component with highest z-index and direct links
  const ShareModal = useMemo(() => {
    if (!showShareModal) return null;

    const shareOptions = [
      { platform: 'facebook', icon: Facebook, label: 'Facebook', color: 'text-blue-600', bgColor: 'bg-blue-50' },
      { platform: 'twitter', icon: Twitter, label: 'Twitter', color: 'text-sky-500', bgColor: 'bg-sky-50' },
      { platform: 'linkedin', icon: Linkedin, label: 'LinkedIn', color: 'text-blue-700', bgColor: 'bg-blue-50' },
      { platform: 'whatsapp', icon: ({ className }) => (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.473-.149-.673.149-.2.297-.767.967-.94 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.673-1.62-.922-2.22-.242-.58-.487-.5-.673-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.095 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
          <path d="M12 0C5.373 0 0 5.373 0 12c0 2.125.554 4.122 1.522 5.858L.052 23.22c-.094.372.256.722.628.628l5.362-1.47C7.878 23.446 9.874 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.946 0-3.79-.54-5.364-1.48l-.38-.22-3.98 1.09 1.09-3.98-.22-.38C2.54 15.79 2 13.946 2 12 2 6.486 6.486 2 12 2s10 4.486 10 10-4.486 10-10 10z"/>
        </svg>
      ), label: 'WhatsApp', color: 'text-green-600', bgColor: 'bg-green-50' },
      { platform: 'telegram', icon: ({ className }) => (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0C5.373 0 0 5.373 0 12c0 6.627 5.373 12 12 12 6.627 0 12-5.373 12-12 0-6.627-5.373-12-12-12zm5.562 8.161l-1.97 9.27c-.145.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.02c.242-.213-.054-.333-.373-.12l-6.87 4.327-2.96-.987c-.643-.2-.658-.643.136-.953l11.57-4.462c.537-.193 1.006.128.832.941z"/>
        </svg>
      ), label: 'Telegram', color: 'text-blue-500', bgColor: 'bg-blue-50' },
      { platform: 'email', icon: Mail, label: 'Email', color: 'text-gray-700', bgColor: 'bg-gray-50' },
      { platform: 'reddit', icon: ({ className }) => (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.052 1.587.048.32.074.647.074.983 0 2.78-3.004 5.045-6.72 5.045-3.715 0-6.72-2.265-6.72-5.045 0-.336.026-.663.074-.983a1.75 1.75 0 0 1-1.052-1.587c0-.968.786-1.754 1.754-1.754.464 0 .884.174 1.187.477 1.182-.85 2.831-1.41 4.645-1.487l.885-4.182a.34.34 0 0 1 .143-.199.34.34 0 0 1 .24-.042l2.916.617a1.25 1.25 0 0 1 1.192-.836zM8.92 12.67c-.595 0-1.076.48-1.076 1.076 0 .595.48 1.078 1.076 1.078.595 0 1.077-.483 1.077-1.078 0-.595-.482-1.077-1.077-1.077zm6.164 0c-.595 0-1.077.48-1.077 1.076 0 .595.482 1.078 1.077 1.078.595 0 1.076-.483 1.076-1.078 0-.595-.48-1.077-1.076-1.077zm-3.104 2.422c.14.016.28.064.395.15.282.214.415.58.33.934-.083.354-.376.637-.73.72-.446.106-1.013-.058-1.43-.394-.165-.134-.18-.376-.045-.54.134-.164.376-.18.54-.045.206.165.527.254.794.18.156-.043.277-.206.277-.365 0-.158-.12-.32-.277-.364-.268-.074-.588.015-.795.18-.164.135-.406.12-.54-.044-.135-.165-.12-.407.044-.54.418-.337.985-.5 1.43-.394.146.035.29.086.422.154z"/>
        </svg>
      ), label: 'Reddit', color: 'text-orange-600', bgColor: 'bg-orange-50' },
      { platform: 'pinterest', icon: ({ className }) => (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0C5.373 0 0 5.372 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738.098.119.112.224.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.27 1.041-1.009 2.345-1.503 3.141C9.789 23.692 10.877 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z"/>
        </svg>
      ), label: 'Pinterest', color: 'text-red-600', bgColor: 'bg-red-50' },
    ];

    // Get the product image URL
    const productImageUrl = getProductImageUrl();

    return (
      <>
        {/* Dark overlay with highest z-index */}
        <div 
          className="fixed inset-0 bg-black bg-opacity-75"
          style={{ 
            zIndex: 999999,
            backdropFilter: 'blur(4px)'
          }}
          onClick={() => setShowShareModal(false)}
        />
        
        {/* Modal container with even higher z-index */}
        <div 
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{ zIndex: 1000000 }}
          onClick={() => setShowShareModal(false)}
        >
          <div 
            className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            style={{ 
              boxShadow: '0 30px 60px -15px rgba(0, 0, 0, 0.5)',
            }}
          >
            <div className="p-6">
              {/* Header */}
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold">Share this product</h3>
                <button 
                  onClick={() => setShowShareModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors relative"
                  style={{ zIndex: 1000001 }}
                  aria-label="Close share modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Product Preview with Image */}
              <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg mb-4">
                {/* Product Image */}
                <div className="relative w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden border border-gray-200 bg-white">
                  {productImageUrl ? (
                    <img 
                      src={productImageUrl} 
                      alt={product?.title || 'Product image'}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23999\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Crect x=\'2\' y=\'2\' width=\'20\' height=\'20\' rx=\'2.18\' ry=\'2.18\'%3E%3C/rect%3E%3Cline x1=\'23\' y1=\'1\' x2=\'1\' y2=\'23\'%3E%3C/line%3E%3C/svg%3E';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                      <Camera className="w-6 h-6 text-gray-400" />
                    </div>
                  )}
                </div>

                {/* Product Details */}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 text-base mb-1 truncate">
                    {product?.title || 'Product'}
                  </p>
                  <p className="text-lg font-bold text-gray-900">
                    <ShopCurrency
                      currency={product?.shop_currency || "INR"}
                      price={currentPrice}
                      className=""
                    />
                  </p>
                  {shopInfo?.name && (
                    <p className="text-sm text-gray-500 truncate">
                      from {shopInfo.name}
                    </p>
                  )}
                </div>
              </div>

              {/* Share Options Grid - Direct links */}
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3 mb-4">
                {shareOptions.map(({ platform, icon: Icon, label, color, bgColor }) => (
                  <a
                    key={platform}
                    href={getSocialShareLinks()[platform]}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      e.preventDefault();
                      shareOnSocial(platform);
                    }}
                    className={`flex flex-col items-center gap-1 p-2 sm:p-3 rounded-lg hover:bg-gray-50 transition-colors ${bgColor} relative cursor-pointer no-underline`}
                    style={{ zIndex: 1000001 }}
                    aria-label={`Share on ${label}`}
                  >
                    {typeof Icon === 'function' ? (
                      <Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${color}`} />
                    ) : (
                      <Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${color}`} />
                    )}
                    <span className="text-xs text-gray-600 truncate w-full text-center">{label}</span>
                  </a>
                ))}
              </div>

              {/* Copy Link */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="flex-1 p-3 bg-gray-50 rounded-lg truncate text-sm text-gray-600 border border-gray-200">
                  {getShareUrl()}
                </div>
                <button
                  onClick={copyToClipboard}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors sm:w-auto w-full relative"
                  style={{ zIndex: 1000001 }}
                  aria-label="Copy link to clipboard"
                >
                  <Link2 className="w-4 h-4" />
                  <span className="sm:inline">{copySuccess ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>

              {/* Note about opening in new window */}
              <p className="text-xs text-gray-400 text-center mt-3">
                Links open in a new window
              </p>
            </div>
          </div>
        </div>
      </>
    );
  }, [showShareModal, product, currentPrice, shopInfo?.name, shareOnSocial, copyToClipboard, copySuccess, getShareUrl, getProductImageUrl, getSocialShareLinks]);

  // Memoized JSX components
const ratingSection = useMemo(() => {
  if (!reviews || reviews.length === 0) return null;

  // ✅ calculate average rating
  const total = reviews.reduce((sum, r) => sum + (r.rating || 0), 0);
  const rating = total / reviews.length;

  return (
    <div className="flex items-center mb-4">
      <div className="flex items-center">
        {[...Array(5)].map((_, i) => {
          const isFilled = i < Math.floor(rating);
          const isHalf = i < rating && i >= Math.floor(rating);

          return (
            <Star
              key={i}
              className={`w-4 h-4 ${
                isFilled
                  ? "text-yellow-400 fill-yellow-400"
                  : isHalf
                  ? "text-yellow-400"
                  : "text-gray-300"
              }`}
            />
          );
        })}
      </div>

      <span className="ml-2 text-sm text-gray-600">
        ({rating.toFixed(1)}) {reviews.length}{" "}
        {reviews.length === 1 ? "review" : "reviews"}
      </span>
    </div>
  );
}, [reviews]);

  const priceSection = useMemo(() => {
    const showVariantPriceAdjustment = selectedVariant && selectedVariant?.price_adjustment !== 0;
    const showSalePrice = !selectedVariant?.price_adjustment && product?.sale_price;

    return (
      <div className="mb-6">
        <div className="flex items-baseline gap-3">
          <ShopCurrency
            currency={product?.shop_currency || "INR"}
            price={currentPrice}
            className="text-3xl font-bold text-gray-900"
          />
          {showVariantPriceAdjustment && (
            <>
              <ShopCurrency
                currency={product?.shop_currency || "INR"}
                price={basePrice}
                className="text-xl text-gray-500 line-through"
              />
              <span
                className={`px-2 py-1 rounded text-sm font-medium ${
                  selectedVariant?.price_adjustment > 0
                    ? "bg-red-100 text-red-800"
                    : "bg-green-100 text-green-800"
                }`}
              >
                {selectedVariant?.price_adjustment > 0 ? "+" : ""}
                <ShopCurrency
                  currency={product?.shop_currency || "INR"}
                  price={Math.abs(selectedVariant?.price_adjustment)}
                  className=""
                />
              </span>
            </>
          )}
          {showSalePrice && (
            <>
              <ShopCurrency
                currency={product?.shop_currency || "INR"}
                price={product.price}
                className="text-xl text-gray-500 line-through"
              />
              <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-sm font-medium">
                -{discountPercentage}% OFF
              </span>
            </>
          )}
        </div>
        {product?.listing_type === "physical" && product?.free_shipping && (
          <p className="text-green-600 font-medium mt-2 flex items-center">
            <Truck className="w-4 h-4 mr-1" /> FREE shipping
          </p>
        )}
      </div>
    );
  }, [selectedVariant, product, currentPrice, basePrice, discountPercentage]);

  const serviceInfoSection = useMemo(() => {
    if (product?.listing_type !== "service") return null;

    return (
      <div className="mb-6 p-4 bg-blue-50 rounded-lg">
        <div className="flex items-center gap-4 text-sm">
          {product.is_online ? (
            <div className="flex items-center text-blue-600">
              <Camera className="w-4 h-4 mr-1" /> Online Service
            </div>
          ) : (
            <div className="flex items-center text-green-600">
              <MapPin className="w-4 h-4 mr-1" /> In-person Service
            </div>
          )}
          {product.booking_duration_minutes && (
            <div className="flex items-center text-gray-600">
              <Clock className="w-4 h-4 mr-1" />{" "}
              {product.booking_duration_minutes} min
            </div>
          )}
        </div>
      </div>
    );
  }, [product?.listing_type, product?.is_online, product?.booking_duration_minutes]);

  const quantitySection = useMemo(() => {
    if (product?.listing_type !== "physical") return null;

    const availableStock = selectedVariant?.stock !== null
      ? selectedVariant?.stock
      : product?.stock;

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">
            Quantity:
          </span>
          {availableStock && (
            <span className="text-sm text-gray-600">
              {availableStock} available
            </span>
          )}
        </div>
        <div className="w-full flex items-center border border-gray-300 rounded-lg bg-white">
          <button
            onClick={decrement}
            className="flex-1 py-4 hover:bg-gray-100 rounded-l-lg flex items-center justify-center transition-colors"
          >
            <Minus className="w-5 h-5" />
          </button>
          <div className="flex-1 py-4 text-center font-medium text-lg border-x border-gray-300">
            {quantity}
          </div>
          <button
            onClick={increment}
            className="flex-1 py-4 hover:bg-gray-100 rounded-r-lg flex items-center justify-center transition-colors"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }, [product?.listing_type, product?.stock, selectedVariant?.stock, quantity, decrement, increment]);

  const actionButtons = useMemo(() => {
    const isOutOfStock = selectedVariant ? !variantInStock : false;
    const buttonText = isOutOfStock
      ? "Out of Stock"
      : product && isHydrated && isInCart
      ? "In Cart"
      : product?.listing_type === "service"
      ? formatButtonText("Book Now")
      : formatButtonText("Add to Cart");

    return (
      <div className="space-y-4">
        {/* Stock Status for Variants */}
        {selectedVariant && !variantInStock && (
          <div className="w-full p-3 bg-red-50 border border-red-200 rounded-lg text-center">
            <span className="text-red-600 font-medium">
              This variant is currently out of stock
            </span>
          </div>
        )}

        {/* Action Buttons */}
        {product && isHydrated && isInCart ? (
          <button
            onClick={() => router.push("/checkout")}
            className="w-full bg-gray-900 text-white py-3 px-6 rounded-lg hover:bg-gray-800 font-medium flex items-center justify-center gap-2"
          >
            <ShoppingCart className="w-5 h-5" />
            Checkout Now
          </button>
        ) : (
          <button
            onClick={handleAddToCartClick}
            disabled={isOutOfStock}
            className={`w-full py-3 px-6 rounded-lg font-medium flex items-center justify-center gap-2 ${
              isOutOfStock
                ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                : "bg-brand text-white hover:bg-brand-600"
            }`}
          >
            <ShoppingCart className="w-5 h-5" />
            {buttonText}
          </button>
        )}

        <div className="flex gap-2">
          <button
            onClick={onWishlistToggle}
            className={`flex-1 border py-2 px-4 rounded-lg hover:bg-gray-50 flex items-center justify-center gap-2 ${
              product && isInWishlist
                ? "border-red-300 bg-red-50 text-red-600"
                : "border-gray-300"
            }`}
          >
            <Heart
              className={`w-4 h-4 ${
                product && isInWishlist ? "fill-current text-red-500" : ""
              }`}
            />
            {product && isInWishlist ? "Saved" : "Save"}
          </button>
          <button 
            onClick={() => setShowShareModal(true)}
            className="flex-1 border border-gray-300 py-2 px-4 rounded-lg hover:bg-gray-50 flex items-center justify-center gap-2"
          >
            <Share2 className="w-4 h-4" /> Share
          </button>
        </div>
      </div>
    );
  }, [
    selectedVariant,
    variantInStock,
    product,
    isHydrated,
    isInCart,
    isInWishlist,
    handleAddToCartClick,
    onWishlistToggle,
    router
  ]);

  const shopInfoSection = useMemo(() => {
    console.log("ProductInfoSidebar - shopInfo:", shopInfo);
    if (!shopInfo) return null;

    // Create a shop object with ratingStats
    const shopWithStats = {
      ...shopInfo,
      ratingStats: shopInfo.ratingStats || {
        averageRating: shopInfo.average_rating || 0,
        totalReviews: shopInfo.total_reviews || 0
      }
    };
console.log("rating:", product?.average_rating);
console.log("reviews:", reviews);
    return (
      <div className="border-t pt-6">
        <ShopInfoCard
          shop={shopWithStats}
          showStats={true}
          className="border-0 p-0 shadow-none"
        />
      </div>
    );
  }, [shopInfo]);

  return (
    <div className="bg-white rounded-lg p-6 sticky top-6 z-20">
      <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-4 break-words word-wrap overflow-wrap">
        {formatProductTitle(product?.title) || "Loading..."}
      </h1>

      {ratingSection}
      {priceSection}

      {/* Variant Selector */}
      {!variationsLoading && variations && variations.length > 0 && (
        <VariantSelector
          variations={variations}
          basePrice={basePrice}
          currency={product?.shop_currency || "INR"}
          onVariantChange={handleVariantChange}
          defaultVariant={variations.find((v) => v.is_available) || variations[0]}
        />
      )}

      {serviceInfoSection}

      {/* Quantity & Actions */}
      <div className="mb-6 space-y-4">
        {quantitySection}
        {actionButtons}
      </div>

      {shopInfoSection}

      {/* Share Modal */}
      {ShareModal}
      {children && (
        <div className="mt-6 border-t pt-6">
          {children}
        </div>
      )}
    </div>
  );
});

ProductInfoSidebar.displayName = 'ProductInfoSidebar';

export default ProductInfoSidebar;