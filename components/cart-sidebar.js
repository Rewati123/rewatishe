/*
 * @deprecated Use components/cart/CartSidebar.jsx instead
 */

"use client";

import { X, Plus, Minus, Trash2, ShoppingBag, Heart } from "lucide-react";
import Link from "next/link";
import { useCartStore, useCartItemCount } from "@/stores/orders/cartStore";
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";

export default function CartSidebar({ isOpen, onClose }) {
  const { cartItems, updateItemQuantity, removeItem } = useCartStore();
  const totalItems = useCartItemCount();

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

  const subtotal = cartItems.reduce(
    (sum, item) => sum + (item.unit_price || 0) * item.quantity,
    0
  );
  const shipping = 0;
  // Tax removed intentionally — totals show subtotal + shipping
  const total = subtotal + shipping;

  if (!isOpen) return null;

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
          {cartItems.length === 0 ? (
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
            <div className="space-y-4">
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg"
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
                    className="w-16 h-16 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900 text-sm">
                      {item.title || "Product"}
                    </h3>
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
                        onClick={() => handleDecrement(item.id, item.quantity)}
                        className="p-1 border border-gray-300 rounded hover:bg-gray-50"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-sm">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => handleIncrement(item.id, item.quantity)}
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
            </div>
          )}
        </div>

        {/* Footer */}
        {cartItems.length > 0 && (
          <div className="border-t border-gray-200 p-4 space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Subtotal</span>
                <span className="text-gray-900">
                  <ShopCurrency
                    currency={cartItems[0]?.shops?.shop_currency || "INR"}
                    price={subtotal}
                    className="text-gray-900"
                  />
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Shipping</span>
                <span className="text-green-600">FREE</span>
              </div>

              <div className="border-t border-gray-200 pt-2">
                <div className="flex justify-between font-semibold">
                  <span className="text-gray-900">Total</span>
                  <span className="text-gray-900">
                    <ShopCurrency
                      currency={cartItems[0]?.shops?.shop_currency || "INR"}
                      price={total}
                      className="text-gray-900"
                    />
                  </span>
                </div>
              </div>
            </div>

            <Link
              href="/checkout"
              onClick={onClose}
              className="w-full bg-brand text-white py-3 rounded-lg hover:bg-brand-600 font-medium text-center block"
            >
              Checkout Now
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
