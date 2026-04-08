"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Minus, Plus, Trash2, ShoppingBag, Store, X, Tag } from "lucide-react";
import {
  useCartStore,
  useCartPageState,
  useCartActions,
} from "@/stores/orders/cartStore";
import useAuthStore from "@/stores/authStore";
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";
import { getCurrencyConverter } from "@/lib/utils/currency-converter";
import { getUserCurrency } from "@/lib/utils/location-detector";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";

export default function CartPage() {
  const { cartItems, isLoading, cart } = useCartPageState();
  const appliedDiscount = useCartStore((state) => state.appliedDiscount);
  const { updateItemQuantity, removeItem, initializeCart, refreshCart } =
    useCartActions();

  // State for user's currency and converted cart total
  const [userCurrency, setUserCurrency] = useState("INR");
  const [convertedCartTotal, setConvertedCartTotal] = useState(0);

  // Group cart items by shop
  const groupedByShop = useMemo(() => {
    const groups = {};

    cartItems.forEach((item) => {
      const shopId = item.shop_id || "unknown";
      const shopName = item.shop_name || "Unknown Shop";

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
      groups[shopId].subtotal += (item.unit_price || 0) * item.quantity;
    });

    return Object.values(groups);
  }, [cartItems]);

  // Detect user's currency and calculate total with conversion
  useEffect(() => {
    const calculateConvertedTotal = async () => {
      const detectedCurrency = await getUserCurrency();
      setUserCurrency(detectedCurrency);

      const converter = getCurrencyConverter();
      let total = 0;

      cartItems.forEach((item) => {
        const itemPrice = (item.unit_price || 0) * (item.quantity || 0);
        const itemCurrency = item.currency || "INR";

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

  // Initialize/refresh cart on page mount
  useEffect(() => {
    const loadCart = async () => {
      console.log("🛒 CartPage: Initializing cart on mount...");

      const authState = useAuthStore.getState();
      const userId = authState.user?.id || null;

      // Always initialize cart on page load to ensure fresh data
      await initializeCart(userId);
    };
    loadCart();
  }, [initializeCart]);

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
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6 sm:py-8 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between sm:mb-8 gap-4">
          <h1 className="text-2xl sm:text-3xl font-bold">Shopping Cart</h1>
          <div className="flex items-center gap-2 sm:ml-auto">
            <Badge variant="secondary" className="hidden sm:inline-flex">
              {cartItems.length} {cartItems.length === 1 ? "item" : "items"}
            </Badge>
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="sm:hidden">
                  <ShoppingBag className="w-4 h-4 mr-2" />
                  Cart ({cartItems.length})
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[400px] sm:w-[500px]">
                <SheetHeader>
                  <SheetTitle>Shopping Cart</SheetTitle>
                  <SheetDescription>
                    Review your items before checkout
                  </SheetDescription>
                </SheetHeader>
                {/* Mobile cart content will go here */}
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {isLoading && cartItems.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            Loading cart...
          </div>
        ) : cartItems.length === 0 ? (
          <Card className="max-w-md mx-auto">
            <CardContent className="flex flex-col items-center py-12 text-center">
              <ShoppingBag className="w-16 h-16 text-muted-foreground mb-4" />
              <CardTitle className="text-xl mb-2">Your cart is empty</CardTitle>
              <p className="text-muted-foreground mb-6">
                Add some products to get started
              </p>
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href="/">Continue Shopping</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3 lg:lg:gap-8">
            {/* Cart Items - Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {groupedByShop.map((shopGroup) => (
                <Card key={shopGroup.shopId}>
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-2">
                      <Store className="w-5 h-5 text-primary" />
                      <CardTitle className="text-lg leading-tight">
                        {shopGroup.shopName}
                      </CardTitle>
                      <Badge variant="outline" className="ml-auto">
                        {shopGroup.items.length}{" "}
                        {shopGroup.items.length === 1 ? "item" : "items"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4 pb-6">
                    {shopGroup.items.map((item, index) => (
                      <div
                        key={item.id}
                        className="flex gap-4 p-4 rounded-lg border hover:bg-accent"
                      >
                        <div className="flex-shrink-0">
                          <Link href={`/product/${item.listing_id || item.id}`}>
                            <img
                              src={(() => {
                                const imageUrl = item.image_url;
                                if (!imageUrl) return "/placeholder.svg";
                                return imageUrl.startsWith("http")
                                  ? imageUrl
                                  : `https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/listing-images/${imageUrl}`;
                              })()}
                              alt={item.title || "Product"}
                              className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-lg hover:opacity-80 transition-opacity cursor-pointer"
                            />
                          </Link>
                        </div>
                        <div className="flex-1 min-w-0">
                          <Link
                            href={`/product/${item.listing_id || item.id}`}
                            className="hover:text-primary transition-colors"
                          >
                            <h4 className="font-semibold text-sm sm:text-base leading-tight line-clamp-2 mb-1 hover:underline">
                              {item.title || "Product"}
                            </h4>
                          </Link>
                          {item.variant_name && item.variant_value && (
                            <p className="text-xs text-muted-foreground mb-2">
                              {item.variant_name}: {item.variant_value}
                            </p>
                          )}
                          <div className="flex items-center justify-between mb-2">
                            <ShopCurrency
                              currency={item.currency || "INR"}
                              price={item.unit_price || 0}
                              className="text-sm font-semibold"
                            />
                            <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                              In Stock
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  handleDecrement(item.id, item.quantity)
                                }
                                className="h-8 w-8 p-0"
                              >
                                <Minus className="w-3 h-3" />
                              </Button>
                              <span className="font-semibold min-w-[2.5rem] text-center">
                                {item.quantity}
                              </span>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  handleIncrement(item.id, item.quantity)
                                }
                                className="h-8 w-8 p-0"
                              >
                                <Plus className="w-3 h-3" />
                              </Button>
                            </div>
                            <ShopCurrency
                              currency={item.currency || "INR"}
                              price={(item.unit_price || 0) * item.quantity}
                              className="font-semibold text-base"
                            />
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemove(item.id)}
                          className="flex-shrink-0 h-10 w-10 p-0 -mr-2"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </CardContent>
                  <Separator />
                  <CardContent className="pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Subtotal ({shopGroup.items.length}{" "}
                        {shopGroup.items.length === 1 ? "item" : "items"})
                      </p>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-primary">
                          <ShopCurrency
                            currency={shopGroup.currency}
                            price={shopGroup.subtotal}
                          />
                        </span>
                      </div>
                    </div>
                    <Button asChild className="w-full sm:w-auto">
                      <Link href={`/checkout?shop=${shopGroup.shopId}`}>
                        Checkout {shopGroup.shopName}
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Cart Summary - Sidebar */}
            <Card className="lg:sticky lg:top-6 lg:h-fit">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {groupedByShop.length > 1 && (
                  <>
                    <div className="space-y-3">
                      {groupedByShop.map((shopGroup) => (
                        <div
                          key={shopGroup.shopId}
                          className="flex justify-between"
                        >
                          <span className="text-sm">{shopGroup.shopName}</span>
                          <ShopCurrency
                            currency={shopGroup.currency}
                            price={shopGroup.subtotal}
                            className="font-medium"
                          />
                        </div>
                      ))}
                    </div>
                    <Separator />
                  </>
                )}

                {/* Applied Discount Display */}
                {appliedDiscount && (
                  <>
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Tag className="w-4 h-4 text-green-600" />
                        <span className="text-sm font-medium text-green-800">
                          {appliedDiscount.discount_name || "Discount Applied"}
                        </span>
                      </div>
                      {appliedDiscount.discount_code && (
                        <code className="text-xs bg-green-100 px-2 py-0.5 rounded text-green-700">
                          {appliedDiscount.discount_code}
                        </code>
                      )}
                      <div className="flex justify-between mt-2 text-sm text-green-700">
                        <span>You save</span>
                        <span className="font-semibold">
                          -
                          <ShopCurrency
                            currency={userCurrency}
                            price={
                              appliedDiscount.calculated_discount_amount ||
                              appliedDiscount.calculated_amount ||
                              cart?.discount_amount ||
                              0
                            }
                            className="inline text-green-700"
                          />
                        </span>
                      </div>
                    </div>
                    <Separator />
                  </>
                )}

                <div className="space-y-2">
                  {appliedDiscount && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal</span>
                      <ShopCurrency
                        currency={userCurrency}
                        price={convertedCartTotal}
                        className="font-medium"
                      />
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <ShopCurrency
                      currency={userCurrency}
                      price={
                        convertedCartTotal -
                        (appliedDiscount?.calculated_discount_amount ||
                          appliedDiscount?.calculated_amount ||
                          cart?.discount_amount ||
                          0)
                      }
                      className="text-2xl"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Items from {groupedByShop.length} shop
                    {groupedByShop.length !== 1 ? "s" : ""}. Checkout
                    separately.
                  </p>
                </div>
                <Button asChild className="w-full">
                  <Link
                    href={
                      groupedByShop.length === 1
                        ? `/checkout?shop=${groupedByShop[0].shopId}`
                        : "#"
                    }
                  >
                    {groupedByShop.length === 1
                      ? `Checkout All (₹${convertedCartTotal.toLocaleString()})`
                      : "Review All Orders"}
                  </Link>
                </Button>
                <Button variant="outline" asChild className="w-full">
                  <Link href="/">Continue Shopping</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
