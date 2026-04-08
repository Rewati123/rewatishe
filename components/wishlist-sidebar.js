"use client";

import { X, Heart, ShoppingCart, Calendar, Download } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import useWishlistStore from "@/stores/wishlistStore";
import { useCartStore } from "@/stores/orders/cartStore";
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";

export default function WishlistSidebar({ isOpen, onClose }) {
  const { items: wishlistItems, removeItem } = useWishlistStore();
  const { addToCart } = useCartStore();

  // Helper function to get product image URL
  const getProductImageUrl = (product) => {
    if (!product) return "/placeholder.jpg";
    
    // Check different possible image locations
    if (product.images && product.images.length > 0) {
      return product.images[0].url || product.images[0].image_url || "/placeholder.jpg";
    }
    
    if (product.listing_images && product.listing_images.length > 0) {
      const primaryImage = product.listing_images.find((img) => img.is_primary) || product.listing_images[0];
      return primaryImage?.image_url || "/placeholder.jpg";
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
    
    return "/placeholder.jpg";
  };

  // Function to construct full image URL
  const constructImageUrl = (imageUrl) => {
    if (!imageUrl || imageUrl === "/placeholder.jpg") return "/placeholder.jpg";
    
    // If it's already a full URL (starts with http), return as is
    if (imageUrl.startsWith("http")) {
      return imageUrl;
    }
    
    // Otherwise, construct the Supabase URL
    return `https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/listing-images/${imageUrl}`;
  };

  const handleAddToCart = async (product) => {
    // Add to cart using new API - requires listing_id and product data
    await addToCart(
      product.id, // listing_id
      null, // variant_id (null for no variant)
      1, // quantity
      {
        price: product.sale_price || product.price,
        title: product.title,
        image_url: getProductImageUrl(product),
        shop_name: product.shops?.shop_name,
      }
    );
    removeItem(product.id);
  };

  const handleRemoveFromWishlist = (productId) => {
    removeItem(productId);
  };

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed top-0 right-0 h-full w-96 bg-white shadow-xl transform transition-transform duration-300 ease-in-out z-50 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-red-500" />
              <h2 className="text-lg font-semibold">Wishlist</h2>
              <span className="bg-red-100 text-red-600 text-xs px-2 py-1 rounded-full">
                {wishlistItems.length}
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            {wishlistItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-6">
                <Heart className="w-16 h-16 text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Your wishlist is empty
                </h3>
                <p className="text-gray-500 mb-6">
                  Save items you love to buy them later
                </p>
                <Link
                  href="/"
                  onClick={onClose}
                  className="bg-brand text-white px-6 py-2 rounded-lg hover:bg-brand-600"
                >
                  Continue Shopping
                </Link>
              </div>
            ) : (
              <div className="p-4 space-y-4">
                {wishlistItems.map((item) => {
                  // Get image URL using helper functions
                  const imageUrl = getProductImageUrl(item);
                  const fullImageUrl = constructImageUrl(imageUrl);

                  return (
                    <div
                      key={item.id}
                      className="flex gap-3 p-3 border rounded-lg hover:shadow-sm"
                    >
                      <Link
                        href={`/product/${item.slug || item.id}`}
                        onClick={onClose}
                      >
                        <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0 relative">
                          <Image
                            src={fullImageUrl}
                            alt={item.title || "Product image"}
                            fill
                            sizes="64px"
                            className="object-cover"
                            onError={(e) => {
                              // Fallback if image fails to load
                              e.target.onerror = null;
                              e.target.src = "/placeholder.jpg";
                            }}
                          />
                        </div>
                      </Link>

                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/product/${item.slug || item.id}`}
                          onClick={onClose}
                        >
                          <h3 className="font-medium text-sm line-clamp-2 hover:text-brand">
                            {item.title || "Untitled Product"}
                          </h3>
                        </Link>

                        <div className="mt-1">
                          <ShopCurrency
                            currency={item.shops?.shop_currency || "INR"}
                            price={item.sale_price || item.price || 0}
                            className="font-semibold text-brand text-sm"
                          />
                        </div>

                        <div className="flex gap-2 mt-2">
                          {item.listing_type === "physical" && (
                            <button
                              onClick={() => handleAddToCart(item)}
                              className="flex-1 bg-brand text-white py-1 px-3 rounded text-xs hover:bg-brand-600 flex items-center justify-center gap-1"
                            >
                              <ShoppingCart className="w-3 h-3" />
                              Add to Cart
                            </button>
                          )}
                          {item.listing_type === "digital" && (
                            <Link
                              href={`/product/${item.slug || item.id}`}
                              onClick={onClose}
                              className="flex-1 bg-blue-600 text-white py-1 px-3 rounded text-xs hover:bg-blue-700 flex items-center justify-center gap-1"
                            >
                              <Download className="w-3 h-3" />
                              Buy Now
                            </Link>
                          )}
                          {item.listing_type === "service" && (
                            <Link
                              href={`/product/${item.slug || item.id}`}
                              onClick={onClose}
                              className="flex-1 bg-green-600 text-white py-1 px-3 rounded text-xs hover:bg-green-700 flex items-center justify-center gap-1"
                            >
                              <Calendar className="w-3 h-3" />
                              Book Now
                            </Link>
                          )}
                          <button
                            onClick={() => handleRemoveFromWishlist(item.id)}
                            className="p-1 text-gray-400 hover:text-red-500"
                            aria-label="Remove from wishlist"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          {wishlistItems.length > 0 && (
            <div className="border-t p-4 space-y-2">
              <Link
                href="/wishlist"
                onClick={onClose}
                className="w-full bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 text-center block font-medium"
              >
                View All Wishlist Items
              </Link>
              <div className="flex gap-2">
                <Link
                  href="/cart"
                  onClick={onClose}
                  className="flex-1 bg-pink-50 text-pink-600 py-2 px-3 rounded-lg hover:bg-pink-100 text-center text-sm font-medium flex items-center justify-center gap-1"
                >
                  <ShoppingCart className="w-4 h-4" />
                  Cart
                </Link>
                <Link
                  href="/"
                  onClick={onClose}
                  className="flex-1 bg-brand-50 text-brand py-2 px-3 rounded-lg hover:bg-brand-100 text-center text-sm font-medium"
                >
                  Continue Shopping
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}