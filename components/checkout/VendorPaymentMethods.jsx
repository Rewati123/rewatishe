/**
 * Vendor Payment Methods Component
 * Displays available payment methods for each vendor in a multi-vendor checkout
 * Groups cart items by shop and shows payment providers configured by each vendor
 */

"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  CreditCard,
  Store,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Shield,
  TrendingUp,
} from "lucide-react";
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";
import usePaymentStore from "@/stores/paymentStore";
import useShopStore from "@/stores/shopStore";
import {
  PAYMENT_PROVIDERS_CONFIG,
  getProviderDisplayInfo,
} from "@/lib/utils/payment-utils";
import { groupItemsByShop } from "@/lib/utils/cart-utils";
import {
  formatLabel,
  formatHeading,
} from "@/lib/utils/case-converter";

/**
 * Individual vendor payment section
 */
const VendorPaymentSection = ({ vendorData, isExpanded, onToggle, onPaymentStatusUpdate }) => {
  const { shopId, shopInfo, items, totalAmount, currency } = vendorData;
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [paymentSettings, setPaymentSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [shopDetails, setShopDetails] = useState(shopInfo);

  const {
    loadPaymentAccounts,
    loadPaymentSettings,
    paymentAccounts,
    connectedProviders,
  } = usePaymentStore();

  // Get shop store actions
  const { getShopById, isLoadingShop } = useShopStore();

  // Fetch shop details if not available in cart item
  useEffect(() => {
    const fetchShopDetails = async () => {
      if (!shopInfo || !shopInfo.shop_name) {
        try {
          const result = await getShopById(shopId);
          if (result.success && result.data) {
            setShopDetails(result.data);
          }
        } catch (err) {
          console.error("Error fetching shop details:", err);
        }
      }
    };

    if (shopId) {
      fetchShopDetails();
    }
  }, [shopId, shopInfo, getShopById]);

  // Fetch payment methods for this vendor
  useEffect(() => {
    const fetchPaymentMethods = async () => {
      if (!shopId) return;

      setLoading(true);
      setError(null);

      try {
        // Fetch payment accounts and settings in parallel
        const [accountsResult, settingsResult] = await Promise.all([
          loadPaymentAccounts(shopId),
          loadPaymentSettings(shopId),
        ]);

        if (accountsResult.success) {
          const accounts = Array.isArray(accountsResult.data)
            ? accountsResult.data
            : [accountsResult.data].filter(Boolean);
          
          setPaymentMethods(
            accounts.filter((acc) => acc.status === "connected")
          );
        }

        if (settingsResult.success) {
          setPaymentSettings(settingsResult.data);
        }
      } catch (err) {
        console.error("Error fetching payment methods:", err);
        setError("Failed to load payment methods");
      } finally {
        setLoading(false);
      }
    };

    fetchPaymentMethods();
  }, [shopId, loadPaymentAccounts, loadPaymentSettings]);

  const displayShopName = shopDetails?.shop_name || shopInfo?.shop_name || "Unknown Shop";
  const displayShopLogo = shopDetails?.logo_url || shopInfo?.logo_url;

  // Report payment status to parent
  useEffect(() => {
    if (!loading && onPaymentStatusUpdate) {
      onPaymentStatusUpdate(shopId, {
        shopName: displayShopName,
        hasPaymentMethods: paymentMethods.length > 0,
        paymentMethodsCount: paymentMethods.length,
        isLoading: loading,
        hasError: !!error
      });
    }
  }, [loading, paymentMethods.length, shopId, error, displayShopName]);
  
  // Get item names for display (truncate if needed)
  const getItemsPreview = () => {
    if (items.length === 0) return "";
    if (items.length === 1) {
      const itemName = items[0].title || "Item";
      return itemName.length > 30 ? `${itemName.substring(0, 30)}...` : itemName;
    }
    if (items.length === 2) {
      return items.map(item => {
        const name = item.title || "Item";
        return name.length > 20 ? `${name.substring(0, 20)}...` : name;
      }).join(", ");
    }
    const firstItem = items[0].title || "Item";
    const truncatedName = firstItem.length > 20 ? `${firstItem.substring(0, 20)}...` : firstItem;
    return `${truncatedName} +${items.length - 1} more`;
  };

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden bg-white">
      {/* Vendor Header */}
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3 flex-1">
          {/* Shop Logo */}
          <div className="flex-shrink-0">
            {displayShopLogo ? (
              <img
                src={displayShopLogo}
                alt={displayShopName}
                className="w-10 h-10 rounded-full object-cover border-2 border-gray-200"
              />
            ) : (
              <div className="w-10 h-10 bg-brand-100 rounded-full flex items-center justify-center border-2 border-brand-200">
                <Store className="w-5 h-5 text-brand" />
              </div>
            )}
          </div>

          {/* Shop Info */}
          <div className="flex-1 text-left">
            <h3 className="font-semibold text-gray-900">{displayShopName}</h3>
            <p className="text-sm text-gray-600 mb-1">
              {items.length} {items.length === 1 ? "item" : "items"} •{" "}
              <ShopCurrency
                currency={currency}
                price={totalAmount}
                className="inline"
              />
            </p>
            <p className="text-xs text-gray-500 truncate max-w-xs">
              {getItemsPreview()}
            </p>
          </div>

          {/* Status Indicator */}
          {!loading && (
            <div className="flex items-center gap-2">
              {paymentMethods.length > 0 ? (
                <div className="flex items-center gap-1 text-green-600 text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {paymentMethods.length} method
                    {paymentMethods.length !== 1 ? "s" : ""}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1 text-amber-600 text-sm">
                  <AlertCircle className="w-4 h-4" />
                  <span className="hidden sm:inline">No methods</span>
                </div>
              )}
            </div>
          )}

          {/* Expand/Collapse Icon */}
          {isExpanded ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </div>
      </button>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="border-t border-gray-200 p-4 bg-gray-50">
          {(loading || isLoadingShop) ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand"></div>
              <span className="ml-3 text-gray-600">
                {isLoadingShop ? "Loading shop details..." : "Loading payment methods..."}
              </span>
            </div>
          ) : error ? (
            <div className="flex items-center gap-2 text-red-600 bg-red-50 p-4 rounded-lg">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          ) : paymentMethods.length === 0 ? (
            <div className="text-center py-8">
              <CreditCard className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-600 mb-2">No payment methods available</p>
              <p className="text-sm text-gray-500">
                This vendor hasn't configured payment methods yet so your order
                can be processed as COD.
              </p>
            </div>
          ) : (
            <>
              {/* Payment Methods Grid */}
              <div className="mb-4">
                <h4 className="text-sm font-medium text-gray-700 mb-3">
                  Available Payment Methods
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {paymentMethods.map((method) => {
                    const providerInfo = getProviderDisplayInfo(method.provider);
                    const providerConfig = PAYMENT_PROVIDERS_CONFIG.find(
                      (p) => p.id === method.provider
                    );

                    return (
                      <div
                        key={method.id}
                        className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg bg-white hover:border-brand transition-colors"
                      >
                        {/* Provider Icon/Logo */}
                        <div
                          className={`w-10 h-10 ${
                            providerConfig?.bgColor || "bg-gray-100"
                          } rounded-lg flex items-center justify-center`}
                        >
                          {providerConfig?.logo ? (
                            <img
                              src={providerConfig.logo}
                              alt={providerInfo.name}
                              className="w-6 h-6 object-contain"
                              onError={(e) => {
                                e.target.style.display = "none";
                                e.target.nextSibling.style.display = "flex";
                              }}
                            />
                          ) : null}
                          <CreditCard
                            className={`w-5 h-5 ${
                              providerConfig?.textColor || "text-gray-600"
                            } ${providerConfig?.logo ? "hidden" : ""}`}
                          />
                        </div>

                        {/* Provider Details */}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-gray-900 truncate">
                            {providerInfo.name}
                          </p>
                          <div className="flex items-center gap-1">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <span className="text-xs text-gray-500">Active</span>
                          </div>
                        </div>

                        {/* Verification Badge */}
                        {method.status === "connected" && (
                          <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Payment Settings Info */}
              {paymentSettings && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <div className="flex items-start gap-2">
                    <Shield className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 text-sm">
                      <p className="text-blue-900 font-medium mb-1">
                        Payment Security
                      </p>
                      <ul className="text-blue-700 space-y-1 text-xs">
                        <li>
                          • Settlement:{" "}
                          {paymentSettings.settlement_schedule
                            ? formatLabel(paymentSettings.settlement_schedule)
                            : "Daily"}
                        </li>
                        <li>
                          • Currency: {paymentSettings.settlement_currency || currency}
                        </li>
                        {paymentSettings.accepts_international && (
                          <li>• International payments accepted</li>
                        )}
                        <li>
                          • Mode:{" "}
                          {paymentSettings.is_live_mode ? "Live" : "Test"}
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Items Summary */}
              <div className="mt-4 pt-4 border-t border-gray-200">
                <h4 className="text-sm font-medium text-gray-700 mb-3">
                  Items from this vendor
                </h4>
                <div className="space-y-2">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="text-gray-600 truncate flex-1 mr-2">
                        {item.title} × {item.quantity}
                      </span>
                      <ShopCurrency
                        currency={currency}
                        price={(item.sale_price || item.price) * item.quantity}
                        className="text-gray-900 font-medium"
                      />
                    </div>
                  ))}
                  <div className="flex items-center justify-between text-sm font-semibold pt-2 border-t border-gray-200">
                    <span className="text-gray-900">Vendor Total</span>
                    <ShopCurrency
                      currency={currency}
                      price={totalAmount}
                      className="text-brand"
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

/**
 * Main VendorPaymentMethods Component
 */
export default function VendorPaymentMethods({ cartItems, className = "", onPaymentStatusChange }) {
  const [expandedVendors, setExpandedVendors] = useState(new Set());
  const [vendorPaymentData, setVendorPaymentData] = useState({});

  // Group cart items by vendor
  const vendorGroups = useMemo(() => {
    return groupItemsByShop(cartItems || []);
  }, [cartItems]);

  const vendorCount = Object.keys(vendorGroups).length;

  // Auto-expand first vendor on mount
  useEffect(() => {
    const firstVendorId = Object.keys(vendorGroups)[0];
    if (firstVendorId && expandedVendors.size === 0) {
      setExpandedVendors(new Set([firstVendorId]));
    }
  }, [vendorGroups]);

  // Notify parent about payment status changes
  useEffect(() => {
    if (onPaymentStatusChange && Object.keys(vendorPaymentData).length > 0) {
      onPaymentStatusChange(vendorPaymentData);
    }
  }, [vendorPaymentData, onPaymentStatusChange]);

  // Handle payment status update from child components
  const handlePaymentStatusUpdate = useCallback((shopId, status) => {
    setVendorPaymentData(prev => {
      // Only update if status has actually changed
      const prevStatus = prev[shopId];
      if (prevStatus && 
          prevStatus.hasPaymentMethods === status.hasPaymentMethods &&
          prevStatus.isLoading === status.isLoading &&
          prevStatus.hasError === status.hasError) {
        return prev; // No change, return same object to prevent re-render
      }
      
      return {
        ...prev,
        [shopId]: status
      };
    });
  }, []);

  const toggleVendor = (shopId) => {
    setExpandedVendors((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(shopId)) {
        newSet.delete(shopId);
      } else {
        newSet.add(shopId);
      }
      return newSet;
    });
  };

  const expandAll = () => {
    setExpandedVendors(new Set(Object.keys(vendorGroups)));
  };

  const collapseAll = () => {
    setExpandedVendors(new Set());
  };

  if (vendorCount === 0) {
    return (
      <div className={`bg-white rounded-lg border border-gray-200 p-6 ${className}`}>
        <div className="text-center text-gray-500">
          <CreditCard className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>No items in cart</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            {formatHeading("Vendor Payment Methods")}
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            {vendorCount} {vendorCount === 1 ? "vendor" : "vendors"} in your order
          </p>
        </div>

        {/* Expand/Collapse All */}
        {vendorCount > 1 && (
          <div className="flex gap-2">
            <button
              onClick={expandAll}
              className="text-sm text-brand hover:text-brand-600 underline"
            >
              Expand All
            </button>
            <span className="text-gray-300">|</span>
            <button
              onClick={collapseAll}
              className="text-sm text-brand hover:text-brand-600 underline"
            >
              Collapse All
            </button>
          </div>
        )}
      </div>

      {/* Multi-Vendor Notice */}
      {vendorCount > 1 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <TrendingUp className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-blue-900 mb-1">
                Multi-Vendor Order
              </p>
              <p className="text-sm text-blue-700">
                Your order contains items from {vendorCount} different vendors. Each
                vendor has their own payment methods and settlement process. You'll be
                charged separately for each vendor's items.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Vendor Payment Sections */}
      <div className="space-y-3">
        {Object.entries(vendorGroups).map(([shopId, vendorData]) => (
          <VendorPaymentSection
            key={shopId}
            vendorData={vendorData}
            isExpanded={expandedVendors.has(shopId)}
            onToggle={() => toggleVendor(shopId)}
            onPaymentStatusUpdate={handlePaymentStatusUpdate}
          />
        ))}
      </div>

      {/* Security Notice */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mt-4">
        <div className="flex items-start gap-2">
          <Shield className="w-5 h-5 text-gray-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-gray-700">
            <p className="font-medium mb-1">Secure Payment Processing</p>
            <p className="text-gray-600">
              All payments are processed securely through verified payment providers.
              Your payment information is never stored on our servers.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
