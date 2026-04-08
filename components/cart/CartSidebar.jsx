"use client";

import { useEffect, useMemo, useState } from "react";
import { X, Plus, Minus, Trash2, ShoppingBag, Store, Tag } from "lucide-react";
import Link from "next/link";
import {
  useCartStore,
  useCartStateForSidebar,
  useCartItemCount,
  useCartActions,
} from "@/stores/orders/cartStore";
import useAuthStore from "@/stores/authStore";
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";
import { getCurrencyConverter } from "@/lib/utils/currency-converter";
import { getUserCurrency } from "@/lib/utils/location-detector";

export default function CartSidebar({ isOpen, onClose }) {
  const { cartItems, isLoading } = useCartStateForSidebar();
  const totalItems = useCartItemCount();
  const appliedDiscount = useCartStore((state) => state.appliedDiscount);
  const cart = useCartStore((state) => state.cart);
  const { updateItemQuantity, removeItem, initializeCart, refreshCart } = useCartActions();
  
  // State for user's currency and converted cart total
  const [userCurrency, setUserCurrency] = useState("INR"); // Default fallback
  const [convertedCartTotal, setConvertedCartTotal] = useState(0);

  // Group cart items by shop
  const groupedByShop = useMemo(() => {
    const groups = {};
    
    cartItems.forEach((item) => {
      const shopId = item.shop_id || "unknown";
      const shopName = item.shop_name || "Unknown Shop";
      const itemTotal = (item.unit_price || 0) * (item.quantity || 0);
      
      if (!groups[shopId]) {
        groups[shopId] = {
          shopId,
          shopName,
          items: [],
          subtotal: 0,
          currency: item.currency || "INR",
        };
      }
      
      groups[shopId].items.push(item);
      groups[shopId].subtotal += itemTotal;
    });
    
    return Object.values(groups);
  }, [cartItems]);

  // Detect user's currency and calculate total with conversion
  useEffect(() => {
    const calculateConvertedTotal = async () => {
      // Detect user's currency
      const detectedCurrency = await getUserCurrency();
      setUserCurrency(detectedCurrency);
      
      const converter = getCurrencyConverter();
      let total = 0;

      cartItems.forEach((item) => {
        const itemPrice = (item.unit_price || 0) * (item.quantity || 0);
        const itemCurrency = item.currency || "INR";
        
        // Convert to user's currency if different
        if (itemCurrency !== detectedCurrency) {
          total += converter.convert(itemPrice, itemCurrency, detectedCurrency);
        } else {
          total += itemPrice;
        }
      });

      setConvertedCartTotal(total);
    };

    calculateConvertedTotal();
  }, [cartItems]);

  // Initialize/refresh cart when sidebar opens
 // Remove the entire useEffect and replace with:
useEffect(() => {
  let mounted = true;
  
  if (isOpen && mounted) {
    const authState = useAuthStore.getState();
    const userId = authState.user?.id || null;
    
    if (!cart || isLoading) {
      initializeCart(userId).catch(console.error);
    } else {
      refreshCart().catch(console.error);
    }
  }
  
  return () => {
    mounted = false;
  };
}, [isOpen]); // Only depend on isOpen - functions are stable from Zustand


  // Debug logging
  console.log("🛒 CartSidebar: Render state", {
    isOpen,
    cartItems: cartItems?.length || 0,
    totalItems,
    isLoading,
    convertedCartTotal,
    hasCartItems: Array.isArray(cartItems) && cartItems.length > 0,
    cartId: cart?.id,
    cartUserId: cart?.user_id,
  });

  if (!isOpen) return null;

  const handleIncrement = (cartItemId, currentQuantity) => {
    updateItemQuantity(cartItemId, currentQuantity + 1);
  };

  const handleDecrement = (cartItemId, currentQuantity) => {
    if (currentQuantity <= 1) {
      removeItem(cartItemId);
    } else {
      updateItemQuantity(cartItemId, currentQuantity - 1);
    }
  };

  const handleRemove = (cartItemId) => {
    removeItem(cartItemId);
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-50"
        onClick={onClose}
      />

      {/* Sidebar */}
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 shadow-xl transform transition-transform duration-300 ease-in-out flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            Shopping Cart ({totalItems})
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Cart Items - Scrollable */}
        <div className="flex-1 overflow-y-auto p-4">
          {isLoading && cartItems.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              Loading cart...
            </div>
          ) : cartItems.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <div className="text-gray-400 mb-4">Your cart is empty</div>
              <button
                onClick={onClose}
                className="bg-brand text-white px-6 py-2 rounded-lg hover:bg-brand-600"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {groupedByShop.map((shopGroup) => (
                <div key={shopGroup.shopId} className="space-y-3">
                  {/* Shop Header */}
                  <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
                    <Store className="w-4 h-4 text-brand" />
                    <span className="font-medium text-sm text-gray-700">
                      {shopGroup.shopName}
                    </span>
                    <span className="text-xs text-gray-500">
                      ({shopGroup.items.length})
                    </span>
                  </div>

                  {/* Shop Items */}
                  {shopGroup.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg"
                    >
                      <Link
                        href={`/product/${item.listing_id || item.id}`}
                        onClick={onClose}
                        className="flex-shrink-0"
                      >
                        <img
                          src={(() => {
                            const imageUrl = item.image_url;
                            if (!imageUrl) return "/placeholder.svg";
                            return imageUrl.startsWith("http")
                              ? imageUrl
                              : `https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/listing-images/${imageUrl}`;
                          })()}
                          alt={item.title || "Product"}
                          className="w-16 h-16 object-cover rounded-lg hover:opacity-80 transition-opacity"
                        />
                      </Link>
                      <div className="flex-1">
                        <Link
                          href={`/product/${item.listing_id || item.id}`}
                          onClick={onClose}
                          className="hover:text-brand transition-colors"
                        >
                          <h3 className="font-medium text-gray-900 text-sm hover:underline">
                            {item.title || "Product"}
                          </h3>
                        </Link>
                        {item.variant_name && item.variant_value && (
                          <p className="text-xs text-gray-500">
                            {item.variant_name}: {item.variant_value}
                          </p>
                        )}
                        <ShopCurrency
                          currency={item.currency || "INR"}
                          price={item.unit_price || 0}
                          className="text-gray-600 text-sm"
                        />
                        <div className="flex items-center space-x-2 mt-2">
                          <button
                            onClick={() =>
                              handleDecrement(item.id, item.quantity)
                            }
                            className="p-1 border border-gray-300 rounded hover:bg-gray-50"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-8 text-center text-sm">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() =>
                              handleIncrement(item.id, item.quantity)
                            }
                            className="p-1 border border-gray-300 rounded hover:bg-gray-50"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleRemove(item.id)}
                            className="p-1 text-red-600 hover:bg-red-50 rounded ml-2"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <div className="text-right">
                        <ShopCurrency
                          currency={item.currency || "INR"}
                          price={(item.unit_price || 0) * item.quantity}
                          className="font-medium text-gray-900"
                        />
                      </div>
                    </div>
                  ))}

                  {/* Shop Subtotal & Checkout */}
                  <div className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                    <div className="text-sm">
                      <span className="text-gray-600">Subtotal: </span>
                      <ShopCurrency
                        currency={shopGroup.currency}
                        price={shopGroup.subtotal}
                        className="font-medium text-gray-900"
                      />
                    </div>
                    <Link
                      href={`/checkout?shop=${shopGroup.shopId}`}
                      onClick={onClose}
                      className="bg-brand text-white px-4 py-2 rounded-lg hover:bg-brand-600 text-sm font-medium"
                    >
                      Checkout
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {cartItems.length > 0 && (
          <div className="border-t border-gray-200 p-4 space-y-4">
            <div className="space-y-2">
              {/* Applied Discount Display */}
              {appliedDiscount && (
                <div className="bg-green-50 border border-green-100 rounded-lg p-2 mb-2">
                  <div className="flex items-center gap-2">
                    <Tag className="w-3 h-3 text-green-600" />
                    <span className="text-xs font-medium text-green-800">
                      {appliedDiscount.discount_name || "Discount"}
                    </span>
                  </div>
                  <div className="flex justify-between mt-1 text-xs text-green-700">
                    <span>You save</span>
                    <span className="font-semibold">
                      -<ShopCurrency
                        currency={userCurrency}
                        price={appliedDiscount.calculated_discount_amount || appliedDiscount.calculated_amount || cart?.discount_amount || 0}
                        className="inline text-green-700"
                        convertToUserCurrency={false}
                      />
                    </span>
                  </div>
                </div>
              )}
              
              <div className="flex justify-between font-semibold">
                <span className="text-gray-900">Cart Total</span>
                <span className="text-gray-900">
                  <ShopCurrency
                    currency={userCurrency}
                    price={convertedCartTotal - (appliedDiscount?.calculated_discount_amount || appliedDiscount?.calculated_amount || cart?.discount_amount || 0)}
                    convertToUserCurrency={false}
                    className="text-gray-900"
                  />
                </span>
              </div>
              {groupedByShop.length > 1 && (
                <p className="text-xs text-gray-500">
                  Items from {groupedByShop.length} shops - checkout separately
                </p>
              )}
            </div>

            <Link
              href="/cart"
              onClick={onClose}
              className="w-full bg-brand text-white py-3 rounded-lg hover:bg-brand-600 font-medium text-center block"
            >
              View Cart
            </Link>
            <button
              onClick={onClose}
              className="w-full border border-gray-300 text-gray-700 py-2 px-3 rounded-lg hover:bg-gray-50 text-sm font-medium"
            >
              Continue Shopping
            </button>
          </div>
        )}
      </div>
    </>
  );
}
