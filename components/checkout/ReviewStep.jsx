import { CreditCard, MapPin, Lock } from "lucide-react";
import VendorPaymentMethods from "@/components/checkout/VendorPaymentMethods";
import useCustomerOrderStore from "@/stores/orders/customerOrderStore";
import { useState, useEffect } from "react";
import { getUserCurrency, getUserCountry } from "@/lib/utils/location-detector";
import { convertCurrency } from "@/lib/utils/currency-converter";

export default function ReviewStep({
  items,
  selectedAddress,
  formData,
  loading,
  appliedDiscount = null,
  shippingInfo = null,
  onBack,
  onPlaceOrder,
}) {
  const createOrder = useCustomerOrderStore((s) => s.createOrder);
  const creating = useCustomerOrderStore((s) => s.loading.creating);

  const [customerCurrency, setCustomerCurrency] = useState(null);
  const [customerCountry, setCustomerCountry] = useState(null);
  const [detectingLocation, setDetectingLocation] = useState(true);

  useEffect(() => {
    const detectCustomerLocation = async () => {
      try {
        const [currency, country] = await Promise.all([
          getUserCurrency(),
          getUserCountry()
        ]);
        setCustomerCurrency(currency);
        setCustomerCountry(country);
      } catch (error) {
        console.error("Error detecting customer location:", error);
        setCustomerCurrency("INR");
        setCustomerCountry("IN");
      } finally {
        setDetectingLocation(false);
      }
    };
    detectCustomerLocation();
  }, []);

  const handlePlaceOrder = async () => {
    const shopCurrency = items[0]?.currency || items[0]?.shops?.shop_currency || "INR";
    const custCurrency = customerCurrency || "INR";
    const needsConversion = shopCurrency !== custCurrency;

    const itemsPayload = items.map((item) => {
      const listingId = item.listing_id || item.id;
      const originalUnitPrice = parseFloat(item.unit_price ?? item.sale_price ?? item.price ?? 0);

      const variationDetails = {};
      if (item.variant_name && item.variant_value) {
        variationDetails[item.variant_name] = item.variant_value;
        if (item.variant_sku) {
          variationDetails.sku = item.variant_sku;
        }
      }

      let itemDiscountAmount = 0;
      let listingDiscounts = [];

      if (appliedDiscount && Array.isArray(appliedDiscount.item_breakdown)) {
        const breakdown = appliedDiscount.item_breakdown.find(
          (b) => b.listing_id === listingId
        );

        if (breakdown && breakdown.discount_amount > 0) {
          itemDiscountAmount = parseFloat(breakdown.discount_amount);

          listingDiscounts = [
            {
              discount_profile_id: appliedDiscount.id || appliedDiscount.discount_profile_id || null,
              discount_amount: itemDiscountAmount,
              discount_type: appliedDiscount.discount_type,
              discount_name: appliedDiscount.discount_name,
              discount_code: appliedDiscount.discount_code || appliedDiscount.code,
            },
          ];
        }
      }

      return {
        listing_id: listingId,
        quantity: item.quantity || 1,
        unit_price: originalUnitPrice,
        item_discount_amount: itemDiscountAmount,
        variation_details: variationDetails,
        listing_discounts: listingDiscounts,
      };
    });

    // Calculate shop currency amounts (vendor sees these)
    const shopSubtotal = itemsPayload.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);
    const shopDiscount = itemsPayload.reduce((sum, item) => sum + (item.item_discount_amount || 0), 0);
    const shopShipping = shippingInfo?.shippingAmount || 0;
    const shopTax = 0;
    const shopTotal = shopSubtotal + shopShipping - shopDiscount + shopTax;

    // Calculate customer currency amounts (customer sees these after conversion)
    let customerSubtotal = shopSubtotal;
    let customerDiscount = shopDiscount;
    let customerShipping = shopShipping;
    let customerTax = shopTax;
    let customerTotal = shopTotal;

    if (needsConversion) {
      customerSubtotal = convertCurrency(shopSubtotal, shopCurrency, custCurrency);
      customerDiscount = convertCurrency(shopDiscount, shopCurrency, custCurrency);
      customerShipping = convertCurrency(shopShipping, shopCurrency, custCurrency);
      customerTax = convertCurrency(shopTax, shopCurrency, custCurrency);
      customerTotal = convertCurrency(shopTotal, shopCurrency, custCurrency);
    }

    // Calculate estimated delivery date
    const estimatedDeliveryDate = new Date();
    const processingDays = shippingInfo?.estimatedDays || 7;
    estimatedDeliveryDate.setDate(estimatedDeliveryDate.getDate() + processingDays);

    const orderPayload = {
      cart_items: itemsPayload,
      shipping_address_id: selectedAddress?.id,
      billing_address_id: selectedAddress?.id,
      payment_mode: 'cod',
      customer_notes: formData?.notes || '',
      special_instructions: formData?.instructions || '',
      discount_codes: appliedDiscount ? [appliedDiscount.code || appliedDiscount.discount_code] : [],
      currency: shopCurrency,
      customer_currency: custCurrency,
      customer_country: customerCountry || "IN",
      // Shop currency amounts
      subtotal_amount: shopSubtotal,
      shipping_amount: shopShipping,
      tax_amount: shopTax,
      discount_amount: shopDiscount,
      total_amount: shopTotal,
      // Customer currency amounts
      customer_subtotal_amount: customerSubtotal,
      customer_shipping_amount: customerShipping,
      customer_tax_amount: customerTax,
      customer_discount_amount: customerDiscount,
      customer_total_amount: customerTotal,
      estimated_delivery_date: estimatedDeliveryDate.toISOString().split('T')[0],
      order_metadata: {
        currency_info: {
          shop_currency: shopCurrency,
          customer_currency: custCurrency,
          customer_country: customerCountry || "IN",
          currency_conversion_applied: needsConversion,
          detected_at: new Date().toISOString()
        },
        shipping_info: {
          delivery_profile_id: shippingInfo?.deliveryProfile?.id || null,
          delivery_profile_name: shippingInfo?.deliveryProfile?.profile_name || null,
          shipping_amount: shippingInfo?.shippingAmount || 0,
          is_free_shipping: shippingInfo?.isFreeShipping || false,
          processing_time_max: shippingInfo?.estimatedDays || 7,
          estimated_delivery_date: estimatedDeliveryDate.toISOString().split('T')[0]
        }
      }
    };

    try {
      if (typeof createOrder !== "function") {
        console.error("createOrder is not a function");
        alert("Error: Order creation function not available. Please refresh and try again.");
        return;
      }

      const result = await createOrder(orderPayload);

      if (result && result.success) {
        if (typeof onPlaceOrder === "function") {
          await onPlaceOrder(result);
        }
      } else {
        console.error("Failed to create order:", result?.error || result);
        alert(`Order creation failed: ${result?.error || "Unknown error"}`);
      }
    } catch (err) {
      console.error("Error creating order:", err);
      alert(`Unexpected error: ${err?.message || "Unknown error"}`);
    }
  };

  if (detectingLocation) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand mx-auto mb-3"></div>
          <p className="text-sm text-gray-600">Preparing your order...</p>
        </div>
      </div>
    );
  }
  
  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Review Your Order</h2>
      
      {customerCurrency && customerCurrency !== items[0]?.shops?.shop_currency && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start gap-2">
            <div className="text-blue-600 mt-0.5">💱</div>
            <div className="flex-1">
              <p className="text-sm text-blue-900 font-medium">Currency Conversion Applied</p>
              <p className="text-xs text-blue-700 mt-1">
                Prices have been converted from {items[0]?.shops?.shop_currency || "shop currency"} to your local currency ({customerCurrency}) for your convenience.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="mb-6">
        <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
          <CreditCard className="w-5 h-5" />
          Payment Methods by Vendor
        </h3>
        <VendorPaymentMethods cartItems={items} />
      </div>

      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <h3 className="font-medium mb-2 flex items-center gap-2">
          <MapPin className="w-4 h-4" />
          Shipping Address
        </h3>
        {selectedAddress ? (
          <div className="text-sm text-gray-600">
            <p className="font-medium">{formData.fullName}</p>
            <p>{selectedAddress.address_line_1}</p>
            {selectedAddress.address_line_2 && (
              <p>{selectedAddress.address_line_2}</p>
            )}
            <p>
              {selectedAddress.city}, {selectedAddress.state}{" "}
              {selectedAddress.postal_code}
            </p>
            <p>{selectedAddress.country}</p>
            <p className="mt-2">
              Email: {formData.email}
              <br />
              Phone: {formData.phone}
            </p>
          </div>
        ) : (
          <p className="text-sm text-red-600">No address selected</p>
        )}
      </div>

      <div className="flex justify-between mt-6">
        <button
          onClick={onBack}
          className="border border-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-50"
        >
          Back
        </button>
        <button
          onClick={(e) => {
            e.preventDefault();
            handlePlaceOrder().catch(err => {
              console.error("handlePlaceOrder promise rejected:", err);
            });
          }}
          disabled={creating || loading}
          className="bg-brand text-white px-6 py-2 rounded-lg hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {creating || loading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              Processing...
            </>
          ) : (
            <>
              <Lock className="w-4 h-4" />
              Place Order
            </>
          )}
        </button>
      </div>
    </div>
  );
}
