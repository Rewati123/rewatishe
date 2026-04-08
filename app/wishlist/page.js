"use client";

import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingCart, Trash2, ArrowLeft } from "lucide-react";
import useWishlistStore from "@/stores/wishlistStore";
import { useCartStore } from "@/stores/orders/cartStore";
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";

export default function WishlistPage() {
  const {
    items: wishlistItems,
    removeItem,
    clearWishlist,
  } = useWishlistStore();
  const { addToCart } = useCartStore();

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
    if (!imageUrl) return "/placeholder.jpg";
    
    // If it's already a full URL (starts with http), return as is
    if (imageUrl.startsWith("http")) {
      return imageUrl;
    }
    
    // Otherwise, construct the Supabase URL
    return `https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/listing-images/${imageUrl}`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="w-full px-4 py-8">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/" className="p-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center gap-3">
            <Heart className="w-8 h-8 text-red-500" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">My Wishlist</h1>
              <p className="text-gray-600">
                {wishlistItems.length} items saved
              </p>
            </div>
          </div>
        </div>

        {wishlistItems.length === 0 ? (
          <div className="text-center py-16">
            <Heart className="w-24 h-24 text-gray-300 mx-auto mb-6" />
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">
              Your wishlist is empty
            </h2>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              Explore our products and services to find items you love and save
              them for later.
            </p>
            <Link
              href="/"
              className="bg-brand text-white px-8 py-3 rounded-lg hover:bg-brand-600 inline-flex items-center gap-2"
            >
              <ShoppingCart className="w-5 h-5" />
              Start Shopping
            </Link>
          </div>
        ) : (
          <>
            <div className="flex justify-between items-center mb-6">
              <p className="text-gray-600">
                {wishlistItems.length}{" "}
                {wishlistItems.length === 1 ? "item" : "items"} in your wishlist
              </p>
              {wishlistItems.length > 0 && (
                <button
                  onClick={clearWishlist}
                  className="text-red-600 hover:text-red-700 text-sm font-medium"
                >
                  Clear All
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {wishlistItems.map((item) => {
                // Get image URL using helper function
                const imageUrl = getProductImageUrl(item);
                const fullImageUrl = constructImageUrl(imageUrl);

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-lg border hover:shadow-lg transition-all duration-300 group"
                  >
                    <Link href={`/product/${item.slug || item.id}`}>
                      <div className="relative aspect-square overflow-hidden rounded-t-lg cursor-pointer">
                        <Image
                          src={fullImageUrl}
                          alt={item.title || "Product image"}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            // Fallback if image fails to load
                            e.target.onerror = null;
                            e.target.src = "/placeholder.jpg";
                          }}
                        />

                        {item.listing_type && (
                          <div className="absolute top-2 right-2 bg-brand text-white px-2 py-1 rounded text-xs capitalize">
                            {item.listing_type}
                          </div>
                        )}

                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleRemoveFromWishlist(item.id);
                          }}
                          className="absolute top-2 left-2 w-8 h-8 bg-white/90 hover:bg-white rounded-full flex items-center justify-center transition-colors group"
                          aria-label="Remove from wishlist"
                        >
                          <Heart className="w-4 h-4 text-red-500 fill-current" />
                        </button>
                      </div>
                    </Link>

                    <div className="p-4">
                      <Link href={`/product/${item.slug || item.id}`}>
                        <h3 className="font-medium text-sm line-clamp-2 mb-2 hover:text-brand transition-colors cursor-pointer">
                          {item.title || "Untitled Product"}
                        </h3>
                      </Link>

                      <div className="mb-3">
                        <ShopCurrency
                          currency={item.shops?.shop_currency || "INR"}
                          price={item.sale_price || item.price || 0}
                          className="font-bold text-brand"
                        />
                        {item.sale_price && item.price && (
                          <ShopCurrency
                            currency={item.shops?.shop_currency || "INR"}
                            price={item.price}
                            className="text-xs text-gray-500 line-through ml-1"
                          />
                        )}
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAddToCart(item)}
                          className="flex-1 bg-brand text-white py-2 px-3 rounded-lg text-xs font-semibold hover:bg-brand-600 transition-colors flex items-center justify-center gap-1.5"
                        >
                          <ShoppingCart className="w-3 h-3" />
                          Add to Cart
                        </button>
                        <button
                          onClick={() => handleRemoveFromWishlist(item.id)}
                          className="p-2 text-gray-400 hover:text-red-500 border border-gray-200 rounded-lg hover:border-red-200 transition-colors"
                          aria-label="Remove from wishlist"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}