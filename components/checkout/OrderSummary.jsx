import { ShopCurrency } from "@/components/shop/ShopInfoComponents";
import DiscountSection from "./DiscountSection";
import { useMemo, useEffect } from "react";
import Link from "next/link";
import { calculateShippingCharge } from "@/lib/utils/shipping-calculator";

export default function OrderSummary({
  items,
  couponCode,
  appliedCoupon,
  couponError,
  onCouponCodeChange,
  onApplyCoupon,
  onRemoveCoupon,
  getTotalPrice,
  deliveryProfiles = [],
  onShippingCalculated,
}) {
  const parsePrice = (val) => {
    if (val === undefined || val === null) return 0;
    if (typeof val === "number") return val;
    const cleaned = String(val).replace(/[^0-9.-]+/g, "");
    const parsed = parseFloat(cleaned);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  // Calculate item-level discount breakdown
  const itemDiscountBreakdown = useMemo(() => {
    if (!appliedCoupon?.item_breakdown) return {};
    
    const breakdown = {};
    appliedCoupon.item_breakdown.forEach((itemDiscount) => {
      if (itemDiscount.listing_id) {
        breakdown[itemDiscount.listing_id] = itemDiscount.discount_amount || 0;
      }
    });
    return breakdown;
  }, [appliedCoupon]);

  // Helper to get image URL from cart item
  const getItemImageUrl = (item) => {
    // Cart items store image_url directly
    if (item.image_url) {
      return item.image_url.startsWith("http")
        ? item.image_url
        : `https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/listing-images/${item.image_url}`;
    }
    // Fallback for listing format
    if (item.listing_images?.[0]?.image_url) {
      return item.listing_images[0].image_url;
    }
    return "/placeholder.svg";
  };

  // Helper to get item price
  const getItemPrice = (item) => {
    // Cart items use unit_price
    if (item.unit_price !== undefined) {
      return parsePrice(item.unit_price);
    }
    // Fallback for listing format
    return parsePrice(item.effectivePrice ?? item.sale_price ?? item.price) || 0;
  };

  // Helper to get currency
  const getItemCurrency = (item) => {
    // Cart items have currency directly (enriched from shop)
    return item.currency || item.shops?.shop_currency || "INR";
  };

  // Get item-level discount for a specific item
  const getItemDiscount = (item) => {
    const listingId = item.listing_id || item.id;
    return itemDiscountBreakdown[listingId] || 0;
  };

  const calculateDiscount = () => {
    if (!appliedCoupon) return 0;
    const subtotal = getTotalPrice();
    
    // Handle various discount amount formats
    // Priority: calculated_amount > calculated_discount_amount > calculate from type
    if (appliedCoupon.calculated_amount !== undefined && appliedCoupon.calculated_amount !== null) {
      return parsePrice(appliedCoupon.calculated_amount);
    }
    if (appliedCoupon.calculated_discount_amount !== undefined && appliedCoupon.calculated_discount_amount !== null) {
      return parsePrice(appliedCoupon.calculated_discount_amount);
    }
    
    // Calculate based on discount type
    const discountValue = parsePrice(appliedCoupon.discount_value || appliedCoupon.discount || 0);
    const discountType = appliedCoupon.discount_type || appliedCoupon.type;
    
    if (discountType === "percentage") {
      let amount = (subtotal * discountValue) / 100;
      // Apply max discount cap if exists
      if (appliedCoupon.max_discount_amount) {
        amount = Math.min(amount, parsePrice(appliedCoupon.max_discount_amount));
      }
      return amount;
    }
    
    // Fixed discount
    return Math.min(discountValue, subtotal);
  };

  const subtotal = getTotalPrice();
  const discountAmount = calculateDiscount();
  const subtotalAfterDiscount = subtotal - discountAmount;
  
  // Calculate shipping charges based on delivery profiles and subtotal after discount
  const shippingInfo = useMemo(() => {
    const defaultCurrency = items[0] ? getItemCurrency(items[0]) : "INR";
    return calculateShippingCharge(deliveryProfiles, subtotalAfterDiscount, defaultCurrency);
  }, [deliveryProfiles, subtotalAfterDiscount, items]);

  const shippingAmount = shippingInfo.shippingAmount;
  const finalAmount = subtotalAfterDiscount + shippingAmount;

  // Notify parent component when shipping is calculated (use useEffect to avoid setState-in-render)
  useEffect(() => {
    if (onShippingCalculated) {
      onShippingCalculated(shippingInfo);
    }
  }, [shippingInfo, onShippingCalculated]);

  // Get default currency from first item
  const defaultCurrency = items[0] ? getItemCurrency(items[0]) : "INR";

  return (
    <div className="bg-white rounded-lg p-6 sticky top-6">
      <h3 className="text-lg font-semibold mb-4">Order Summary</h3>

      <div className="space-y-3 mb-4">
        {items.map((item) => {
          const itemTotal = getItemPrice(item) * (Number(item.quantity) || 1);
          const itemDiscount = getItemDiscount(item);
          const itemFinal = itemTotal - itemDiscount;
          
          return (
            <div key={item.id} className="flex gap-3">
              <Link 
                href={`/product/${item.listing_id || item.id}`}
                className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0 hover:opacity-80 transition-opacity"
              >
                <img
                  src={getItemImageUrl(item)}
                  alt={item.title || "Product"}
                  className="w-full h-full object-cover"
                />
              </Link>
              <div className="flex-1 min-w-0">
                <Link 
                  href={`/product/${item.listing_id || item.id}`}
                  className="hover:text-brand transition-colors"
                >
                  <h4 className="text-sm font-medium line-clamp-1 hover:underline">
                    {item.title || "Product"}
                  </h4>
                </Link>
                {item.variant_name && item.variant_value && (
                  <p className="text-xs text-gray-400">
                    {item.variant_name}: {item.variant_value}
                  </p>
                )}
                <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                <div className="flex items-center gap-2">
                  {itemDiscount > 0 ? (
                    <>
                      <ShopCurrency
                        currency={getItemCurrency(item)}
                        price={itemFinal}
                        className="text-sm font-medium text-brand"
                      />
                      <ShopCurrency
                        currency={getItemCurrency(item)}
                        price={itemTotal}
                        className="text-xs text-gray-400 line-through"
                      />
                      <span className="text-xs text-green-600 font-medium">
                        -<ShopCurrency
                          currency={getItemCurrency(item)}
                          price={itemDiscount}
                          className="inline text-green-600"
                        />
                      </span>
                    </>
                  ) : (
                    <ShopCurrency
                      currency={getItemCurrency(item)}
                      price={itemTotal}
                      className="text-sm font-medium text-brand"
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t pt-4 mb-4">
        <DiscountSection
          cartItems={items}
          cartTotal={subtotal}
          appliedDiscount={appliedCoupon}
          onApplyDiscount={onApplyCoupon}
          onRemoveDiscount={onRemoveCoupon}
        />
      </div>

      <div className="border-t pt-4 space-y-2">
        <div className="flex justify-between text-sm">
          <span>Subtotal</span>
          <ShopCurrency
            currency={defaultCurrency}
            price={subtotal}
            className="font-medium"
          />
        </div>

        {discountAmount > 0 && (
          <div className="flex justify-between text-sm text-green-600">
            <span>
              Discount 
              {appliedCoupon?.discount_code && ` (${appliedCoupon.discount_code})`}
              {appliedCoupon?.code && ` (${appliedCoupon.code})`}
            </span>
            <div className="flex items-center gap-1">
              <span>-</span>
              <ShopCurrency
                currency={defaultCurrency}
                price={discountAmount}
                className="font-medium text-green-600"
              />
            </div>
          </div>
        )}

        <div className="flex justify-between text-sm">
          <span>Shipping</span>
          {shippingInfo.isFreeShipping ? (
            <span className="text-green-600">Free</span>
          ) : (
            <ShopCurrency
              currency={defaultCurrency}
              price={shippingAmount}
              className="font-medium"
            />
          )}
        </div>
        
        {/* Show free shipping threshold info if applicable */}
        {!shippingInfo.isFreeShipping && shippingInfo.freeShippingThreshold && (
          <div className="text-xs text-gray-500">
            Add <ShopCurrency
              currency={defaultCurrency}
              price={shippingInfo.freeShippingThreshold - subtotalAfterDiscount}
              className="text-brand font-medium inline"
            /> more for free shipping
          </div>
        )}

        <div className="border-t pt-2 flex justify-between font-semibold">
          <span>Total</span>
          <ShopCurrency
            currency={defaultCurrency}
            price={finalAmount}
            className="font-medium"
          />
        </div>
      </div>
    </div>
  );
}
