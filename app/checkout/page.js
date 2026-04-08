"use client";

import { useState, useEffect, useMemo } from "react";
import { Lock, Store, AlertTriangle } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  useCartStore,
  useCartSubtotal,
  useCartActions,
} from "@/stores/orders/cartStore";
import { useCheckoutProtection } from "@/hooks/useRouteProtection";
import useProfileStore from "@/stores/profilesStore";
import { useAddresses, useAddressActions } from "@/stores/addressStore";
import { useBusinessMarketplaceStore } from "@/stores/listingProfileStore";
import { useToast } from "@/hooks/use-toast";
import ShippingStep from "@/components/checkout/ShippingStep";
import PaymentStep from "@/components/checkout/PaymentStep";
import ReviewStep from "@/components/checkout/ReviewStep";
import OrderSummary from "@/components/checkout/OrderSummary";
import CheckoutProgress from "@/components/checkout/CheckoutProgress";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export default function CheckoutPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const shopId = searchParams.get("shop");

  const {
    cartItems: allCartItems,
    clearCart,
    appliedDiscount: storeAppliedDiscount,
    cart,
  } = useCartStore();
  const {
    applyDiscount: applyCartDiscount,
    removeDiscount: removeCartDiscount,
  } = useCartActions();
  const cartSubtotal = useCartSubtotal();
  const { isAuthorized, isChecking, user, profile } = useCheckoutProtection();
  const profileStore = useProfileStore((state) => state.profile);
  const addresses = useAddresses();
  const { fetchAddresses } = useAddressActions();
  const { toast } = useToast();

  // Fetch delivery profiles for shipping calculation
  const {
    fetchDeliveryProfiles,
    deliveryProfiles,
    isLoading: deliveryProfilesLoading,
  } = useBusinessMarketplaceStore();

  // Filter cart items by shop ID if provided
  const cartItems = useMemo(() => {
    if (!shopId) {
      return allCartItems;
    }
    return allCartItems.filter((item) => item.shop_id === shopId);
  }, [allCartItems, shopId]);

  // Get shop name for display
  const shopName = useMemo(() => {
    if (!shopId || cartItems.length === 0) return null;
    return cartItems[0]?.shop_name || "Shop";
  }, [shopId, cartItems]);

  // Calculate subtotal for filtered items only
  const filteredSubtotal = useMemo(() => {
    return cartItems.reduce(
      (sum, item) => sum + (item.unit_price || 0) * item.quantity,
      0
    );
  }, [cartItems]);

  // Detect unique shops in cart (for multi-shop checkout blocking)
  const uniqueShops = useMemo(() => {
    const shops = {};
    allCartItems.forEach((item) => {
      const shopId = item.shop_id || "unknown";
      if (!shops[shopId]) {
        shops[shopId] = {
          shopId,
          shopName: item.shop_name || "Unknown Shop",
          itemCount: 0,
        };
      }
      shops[shopId].itemCount += 1;
    });
    return Object.values(shops);
  }, [allCartItems]);

  // Check if user is trying to checkout with multiple shops without selecting one
  const hasMultipleShops = uniqueShops.length > 1;
  const isMultiShopCheckout = !shopId && hasMultipleShops;

  // State for multi-shop alert dialog
  const [showMultiShopDialog, setShowMultiShopDialog] = useState(false);

  // Show multi-shop dialog when user tries to proceed without selecting a shop
  useEffect(() => {
    if (isMultiShopCheckout && allCartItems.length > 0) {
      setShowMultiShopDialog(true);
    }
  }, [isMultiShopCheckout, allCartItems.length]);

  const [step, setStep] = useState(1);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showAddressManager, setShowAddressManager] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
  });
  const [validationErrors, setValidationErrors] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
  });
  const [touchedFields, setTouchedFields] = useState({
    fullName: false,
    email: false,
    phone: false,
  });
  const [loading, setLoading] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  // Use cart store for appliedCoupon - local state for UI feedback during apply
  const [localAppliedCoupon, setLocalAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState("");

  // Sync local discount state with cart store discount
  const appliedCoupon = localAppliedCoupon || storeAppliedDiscount;
  const [vendorPaymentStatus, setVendorPaymentStatus] = useState({});
  const [showPaymentTooltip, setShowPaymentTooltip] = useState(false);
  const [hasVerifiedPhone, setHasVerifiedPhone] = useState(false);
  const [hasVerifiedEmail, setHasVerifiedEmail] = useState(false);
  const [verifiedPhoneValue, setVerifiedPhoneValue] = useState("");
  const [verifiedEmailValue, setVerifiedEmailValue] = useState("");
  const [shippingInfo, setShippingInfo] = useState({
    shippingAmount: 0,
    deliveryProfile: null,
    estimatedDays: 7,
    isFreeShipping: true,
  });

  // Redirect to cart if no items
  useEffect(() => {
    if (cartItems.length === 0) router.push("/cart");
  }, [cartItems, router]);

  // Fetch delivery profiles for the shop
  useEffect(() => {
    if (shopId) {
      fetchDeliveryProfiles(shopId);
    }
  }, [shopId, fetchDeliveryProfiles]);

  // Sync discount from cart store to local state
  useEffect(() => {
    if (storeAppliedDiscount && !localAppliedCoupon) {
      setLocalAppliedCoupon(storeAppliedDiscount);
    }
  }, [storeAppliedDiscount, localAppliedCoupon]);

  // Fetch addresses and populate user data when authenticated
  useEffect(() => {
    if (isAuthorized && user) {
      fetchAddresses();
      if (profile || profileStore) {
        const userData = profile || profileStore;
        const userEmail = userData.email || user.email || "";
        const userPhone = userData.phone_number || userData.phone || "";

        setFormData((prev) => ({
          ...prev,
          fullName: userData.full_name || userData.name || "",
          email: userEmail,
          phone: userPhone,
        }));

        // Set verification status - if user has email/phone, treat as verified
        // Store the verified values separately so they don't change when the user edits the form
        setHasVerifiedPhone(!!userPhone);
        setHasVerifiedEmail(!!userEmail);
        setVerifiedPhoneValue(userPhone || "");
        setVerifiedEmailValue(userEmail || "");
      }
    }
  }, [isAuthorized, user, profile, profileStore, fetchAddresses]);

  // Auto-select default shipping address
  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const defaultAddress = addresses.find(
        (addr) => addr.is_default && addr.address_type === "shipping"
      );
      if (defaultAddress) {
        setSelectedAddressId(defaultAddress.id);
      } else {
        const shippingAddress = addresses.find(
          (addr) => addr.address_type === "shipping"
        );
        setSelectedAddressId(
          shippingAddress ? shippingAddress.id : addresses[0].id
        );
      }
    }
  }, [addresses, selectedAddressId]);

  // Removed auto-apply hardcoded coupons - now handled by DiscountSection

  const handlePlaceOrder = async (orderResult) => {
    console.log("🔔 Checkout page handlePlaceOrder called with:", orderResult);

    if (!orderResult || !orderResult.success) {
      console.error("❌ Order creation failed, not proceeding to success page");
      setLoading(false);
      return;
    }

    console.log(
      "✅ Order created successfully, clearing cart items for this shop..."
    );
    setLoading(true);

    // Clear only the cart items from the specific shop being checked out
    if (shopId) {
      // Remove items from this specific shop
      const itemsToRemove = cartItems.map((item) => item.id);
      console.log("🗑️ Removing items from shop:", {
        shopId,
        itemCount: itemsToRemove.length,
      });

      // Remove each item individually
      for (const itemId of itemsToRemove) {
        try {
          await useCartActions.getState().removeItem(itemId);
        } catch (error) {
          console.error("Failed to remove cart item:", itemId, error);
        }
      }
    } else {
      // If no shopId (shouldn't happen), clear all cart
      clearCart();
    }

    // Redirect to order details page instead of success page
    router.push(`/orders/${orderResult.data?.order_id || ""}?success=true`);
  };

  const handleContinueToPayment = () => {
    // Block if multi-shop checkout without shop selection
    if (isMultiShopCheckout) {
      setShowMultiShopDialog(true);
      return;
    }

    if (validateContactAndAddress()) {
      setStep(2);
    }
  };

  const handleReviewOrder = (confirm = false) => {
    if (paymentValidation.canProceed || confirm) {
      setStep(3);
    } else {
      toast({
        title: "Payment configuration required",
        description: paymentValidation.message,
        variant: "destructive",
      });
      setShowPaymentTooltip(true);
      setTimeout(() => setShowPaymentTooltip(false), 4000);
    }
  };

  const validateContactAndAddress = () => {
    const errors = validateAllFields();
    const hasErrors = Object.values(errors).some((error) => error !== "");

    if (hasErrors) {
      setTouchedFields({
        fullName: true,
        email: true,
        phone: true,
      });

      const firstErrorField = Object.keys(errors).find((key) => errors[key]);
      if (firstErrorField) {
        let message = "";
        switch (firstErrorField) {
          case "fullName":
            message = "Please enter your full name";
            break;
          case "email":
            message = "Please enter a valid email address";
            break;
          case "phone":
            message = "Please enter a valid phone number";
            break;
          case "address":
            message = "Please select a shipping address";
            break;
          default:
            message = "Please check your information and try again";
        }

        toast({
          title: "Missing information",
          description: message,
          variant: "destructive",
        });
      }
      return false;
    }
    return true;
  };

  const validateField = (field, value) => {
    switch (field) {
      case "fullName":
        if (!value.trim()) return "Full name is required";
        if (value.trim().length < 2)
          return "Full name must be at least 2 characters";
        return "";
      case "email":
        if (!value.trim()) return "Email is required";
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value))
          return "Please enter a valid email address";
        return "";
      case "phone":
        if (!value.trim()) return "Phone number is required";
        const phoneRegex = /^\+[1-9]\d{6,14}$/;
        if (!phoneRegex.test(value.trim()))
          return "Please enter a valid phone number (e.g. +91 98765 43210)";
        return "";
      default:
        return "";
    }
  };

  const validateAllFields = () => {
    const errors = {
      fullName: validateField("fullName", formData.fullName),
      email: validateField("email", formData.email),
      phone: validateField("phone", formData.phone),
      address: !selectedAddressId ? "Please select a shipping address" : "",
    };
    setValidationErrors(errors);
    return errors;
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (touchedFields[field]) {
      setValidationErrors((prev) => ({
        ...prev,
        [field]: validateField(field, value),
      }));
    }
  };

  const handleInputBlur = (field) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }));
    setValidationErrors((prev) => ({
      ...prev,
      [field]: validateField(field, formData[field]),
    }));
  };

  const handleAddressSelect = (addressId) => {
    setSelectedAddressId(addressId);
    setValidationErrors((prev) => ({
      ...prev,
      address: "",
    }));
  };

  const getPaymentValidation = () => {
    const vendorIds = Object.keys(vendorPaymentStatus);
    if (vendorIds.length === 0) {
      return {
        canProceed: false,
        message: "Loading payment information...",
      };
    }

    const vendorsWithoutPayment = vendorIds.filter(
      (id) => !vendorPaymentStatus[id]?.hasPaymentMethods
    );

    if (vendorsWithoutPayment.length > 0) {
      const vendorNames = vendorsWithoutPayment
        .map((id) => vendorPaymentStatus[id]?.shopName || "Unknown Vendor")
        .join(", ");

      return {
        canProceed: false,
        message: `Payment methods not configured for: ${vendorNames}.`,
      };
    }

    return {
      canProceed: true,
      message: "All vendors have payment methods configured",
    };
  };

  const paymentValidation = getPaymentValidation();

  useEffect(() => {
    if (paymentValidation.canProceed) setShowPaymentTooltip(false);
  }, [paymentValidation.canProceed]);

  // Show loading while checking authentication
  if (isChecking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading checkout...</p>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="bg-amber-100 rounded-full p-3 mx-auto mb-4 w-fit">
            <Lock className="w-8 h-8 text-amber-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Login Required
          </h2>
          <p className="text-gray-600 mb-4">
            Please log in to proceed with checkout
          </p>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Multi-Shop Checkout Alert Dialog */}
      <AlertDialog
        open={showMultiShopDialog}
        onOpenChange={setShowMultiShopDialog}
      >
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="bg-amber-100 rounded-full p-2">
                <AlertTriangle className="w-6 h-6 text-amber-600" />
              </div>
              <AlertDialogTitle className="text-xl">
                Multiple Shops in Cart
              </AlertDialogTitle>
            </div>
            <AlertDialogDescription className="text-base text-gray-600">
              Your cart contains items from{" "}
              <strong>{uniqueShops.length} different shops</strong>. Each shop
              must be checked out separately for proper order processing and
              delivery.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {/* List of shops */}
          <div className="my-4 space-y-2">
            <p className="text-sm font-medium text-gray-700">
              Shops in your cart:
            </p>
            <div className="bg-gray-50 rounded-lg p-3 space-y-2">
              {uniqueShops.map((shop) => (
                <div
                  key={shop.shopId}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <Store className="w-4 h-4 text-brand" />
                    <span className="font-medium">{shop.shopName}</span>
                  </div>
                  <span className="text-sm text-gray-500">
                    {shop.itemCount} {shop.itemCount === 1 ? "item" : "items"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel asChild>
              <Button variant="outline" className="w-full sm:w-auto" asChild>
                <Link href="/cart">Go to Cart</Link>
              </Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button
                className="w-full sm:w-auto"
                onClick={() => {
                  // Redirect to checkout with first shop
                  if (uniqueShops.length > 0) {
                    router.push(`/checkout?shop=${uniqueShops[0].shopId}`);
                  }
                  setShowMultiShopDialog(false);
                }}
              >
                Checkout {uniqueShops[0]?.shopName || "First Shop"}
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="w-full px-4 py-8">
        {/* Shop-specific checkout header */}
        {shopName && (
          <div className="max-w-6xl mx-auto mb-6">
            <div className="bg-brand-50 border border-brand-200 rounded-lg px-4 py-3 flex items-center gap-2">
              <Store className="w-5 h-5 text-brand" />
              <span className="text-brand-800 font-medium">
                Checking out from: <strong>{shopName}</strong>
              </span>
              <span className="text-sm text-brand-600">
                ({cartItems.length} {cartItems.length === 1 ? "item" : "items"})
              </span>
            </div>
          </div>
        )}

        <CheckoutProgress step={step} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg p-6">
              {step === 1 && (
                <ShippingStep
                  formData={formData}
                  validationErrors={validationErrors}
                  touchedFields={touchedFields}
                  selectedAddressId={selectedAddressId}
                  showAddressManager={showAddressManager}
                  addresses={addresses}
                  hasVerifiedPhone={hasVerifiedPhone}
                  hasVerifiedEmail={hasVerifiedEmail}
                  verifiedPhoneValue={verifiedPhoneValue}
                  verifiedEmailValue={verifiedEmailValue}
                  onInputChange={handleInputChange}
                  onInputBlur={handleInputBlur}
                  onAddressSelect={handleAddressSelect}
                  onAddressManagerToggle={() =>
                    setShowAddressManager(!showAddressManager)
                  }
                  onContinue={handleContinueToPayment}
                  onPhoneVerified={() => {
                    setHasVerifiedPhone(true);
                    setVerifiedPhoneValue(formData.phone || "");
                  }}
                  onEmailVerified={() => {
                    setHasVerifiedEmail(true);
                    setVerifiedEmailValue(formData.email || "");
                  }}
                />
              )}

              {step === 2 && (
                <PaymentStep
                  items={cartItems}
                  vendorPaymentStatus={vendorPaymentStatus}
                  onPaymentStatusChange={setVendorPaymentStatus}
                  paymentValidation={paymentValidation}
                  showPaymentTooltip={showPaymentTooltip}
                  onShowPaymentTooltipChange={setShowPaymentTooltip}
                  onBack={() => setStep(1)}
                  onReviewOrder={handleReviewOrder}
                />
              )}

              {step === 3 && (
                <ReviewStep
                  items={cartItems}
                  selectedAddress={addresses.find(
                    (addr) => addr.id === selectedAddressId
                  )}
                  formData={formData}
                  loading={loading}
                  appliedDiscount={appliedCoupon}
                  shippingInfo={shippingInfo}
                  onBack={() => setStep(2)}
                  onPlaceOrder={handlePlaceOrder}
                />
              )}
            </div>
          </div>

          <div className="lg:col-span-1">
            <OrderSummary
              items={cartItems}
              couponCode={couponCode}
              appliedCoupon={appliedCoupon}
              couponError={couponError}
              onCouponCodeChange={setCouponCode}
              onApplyCoupon={async (discount) => {
                // Update local state immediately for UI feedback
                setLocalAppliedCoupon(discount);
                setCouponError("");

                // Persist to cart store and database
                if (cart?.id && discount?.id) {
                  try {
                    // Pass the full discount details including item_breakdown
                    await applyCartDiscount(
                      discount.id,
                      discount.calculated_amount,
                      discount
                    );
                    toast({
                      title: "Discount Applied",
                      description: `${discount.discount_name} has been applied to your cart`,
                    });
                  } catch (error) {
                    console.error("Failed to persist discount:", error);
                  }
                }
              }}
              onRemoveCoupon={async () => {
                // Update local state immediately
                setLocalAppliedCoupon(null);
                setCouponError("");

                // Remove from cart store and database
                if (cart?.id) {
                  try {
                    await removeCartDiscount();
                    toast({
                      title: "Discount Removed",
                      description:
                        "The discount has been removed from your cart",
                    });
                  } catch (error) {
                    console.error("Failed to remove discount:", error);
                  }
                }
                deliveryProfiles = { deliveryProfiles };
                onShippingCalculated = { setShippingInfo };
              }}
              getTotalPrice={() => filteredSubtotal}
              deliveryProfiles={deliveryProfiles}
              onShippingCalculated={(info) => setShippingInfo(info)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
