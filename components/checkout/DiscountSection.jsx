"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { Tag, X, AlertCircle, Check, Percent, Gift, TrendingUp, Award, ChevronDown } from "lucide-react";
import useDiscountStore from "@/stores/orders/discountStore";
import {
  calculateCartDiscount,
  isDiscountValid,
  checkMinimumOrder,
  formatDiscountDisplay,
} from "@/lib/utils/orders/discountUtils";
import { DISCOUNT_TYPES } from "@/lib/schemas/discounts-schema";
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";
import { getCurrencySymbol } from "@/lib/utils/shop-utils";
import { useListingsStore } from "@/stores/listingsStore";
import { createProductUrl } from "@/lib/utils/seo-urls";

export default function DiscountSection({
  cartItems = [],
  cartTotal = 0,
  appliedDiscount = null,
  onApplyDiscount,
  onRemoveDiscount,
  className = "",
}) {
  const [discountCode, setDiscountCode] = useState("");
  const [availableDiscounts, setAvailableDiscounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showAvailable, setShowAvailable] = useState(true);
  const [autoAppliedId, setAutoAppliedId] = useState(null);
  const [showSwitchPanel, setShowSwitchPanel] = useState(false);
  const [appliedBogoDetailsOpen, setAppliedBogoDetailsOpen] = useState(false);
  const [openBogoDetails, setOpenBogoDetails] = useState({});
  const [bogoItemNameMap, setBogoItemNameMap] = useState({});
  // Prevent re-auto-applying after the user has explicitly removed or switched a discount
  const userRemovedRef = useRef(false);
  const autoApplyDoneRef = useRef(false);

  const {
    validateDiscountCode,
    getCartEligibleDiscounts,
    isValidatingCode,
  } = useDiscountStore();

  // Use listings store to fetch BOGO item names
  const { fetchListingsByIds } = useListingsStore();

  // Get unique shop IDs from cart items
  const shopIds = useMemo(() => {
    const ids = new Set();
    cartItems.forEach((item) => {
      if (item.shop_id || item.shops?.id) {
        ids.add(item.shop_id || item.shops.id);
      }
    });
    return Array.from(ids);
  }, [cartItems]);

  // Get listing IDs from cart items
  const listingIds = useMemo(() => {
    return cartItems.map((item) => item.listing_id || item.id).filter(Boolean);
  }, [cartItems]);

  // Get currency from first item (cart items have currency directly)
  const currency = cartItems[0]?.currency || cartItems[0]?.shops?.shop_currency || "INR";

  // Fetch available discounts for all shops in cart
  useEffect(() => {
    const fetchAvailableDiscounts = async () => {
      if (shopIds.length === 0) return;

      setLoading(true);
      const allDiscounts = [];

      try {
        // Fetch cart-eligible discounts (order-level + item-level linked to cart items)
        for (const shopId of shopIds) {
          const result = await getCartEligibleDiscounts(shopId, listingIds);

          if (result.success && result.data) {
              console.log(
                `🏷️ DiscountSection - discounts from shop ${shopId}:`,
                result.data.map((d) => ({
                  id: d.id,
                  name: d.discount_name,
                  type: d.discount_type,
                  applies_to: d.applies_to,
                  bogo_rule: d.bogo_rule,
                })),
              );
              allDiscounts.push(...result.data);
            }
        }

        // Process and validate discounts
        const processedDiscounts = allDiscounts.map((discount) => {
          const validation = isDiscountValid(discount);

          let canApply = validation.valid;
          let ineligibilityReason = null;

          if (!validation.valid) {
            canApply = false;
            ineligibilityReason = validation.reason;
          } else {
            // Check minimum order amount
            if (discount.min_order_amount) {
              const minCheck = checkMinimumOrder(cartTotal, discount.min_order_amount);
              if (!minCheck.met) {
                canApply = false;
                ineligibilityReason = `Add ${getCurrencySymbol(discount.discount_currency || currency)}${minCheck.shortfall.toFixed(0)} more to unlock this discount`;
              }
            }

            // For BOGO: check if the customer's cart contains the required "buy" items
            if (canApply && discount.discount_type === DISCOUNT_TYPES.BOGO && discount.bogo_rule) {
              console.log("🎁 DiscountSection - BOGO eligibility check:", {
                discount_name: discount.discount_name,
                bogo_rule: discount.bogo_rule,
                cart_listing_ids: normalizedCartItems.map((i) => i.listing_id),
              });
              const bogoResult = calculateCartDiscount(discount, normalizedCartItems, cartTotal);
              if (!bogoResult.is_bogo_eligible) {
                canApply = false;
                ineligibilityReason = "Add the required product(s) to your cart to unlock this offer";
              }
            }
          }

          return {
            ...discount,
            canApply,
            ineligibilityReason,
          };
        });

        // Sort: applicable first, then by discount value
        processedDiscounts.sort((a, b) => {
          // First, sort by applicability
          if (a.canApply && !b.canApply) return -1;
          if (!a.canApply && b.canApply) return 1;
          
          // Then by discount value
          const amountA = calculateDiscountPreview(a);
          const amountB = calculateDiscountPreview(b);
          return amountB - amountA;
        });

        setAvailableDiscounts(processedDiscounts);
        console.log(
          "🏷️ DiscountSection - processed discounts:",
          processedDiscounts.map((d) => ({
            name: d.discount_name,
            type: d.discount_type,
            canApply: d.canApply,
            ineligibilityReason: d.ineligibilityReason,
            bogo_rule: d.bogo_rule,
          })),
        );
      } catch (err) {
        console.error("Error fetching discounts:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAvailableDiscounts();
  }, [shopIds, listingIds, cartTotal, getCartEligibleDiscounts]);

  // Auto-apply the best eligible discount once discounts are fetched.
  // Priority: event discounts first → then highest-value eligible discount.
  // Skips if a discount is already applied or the user has manually removed/switched.
  useEffect(() => {
    if (
      availableDiscounts.length === 0 ||
      appliedDiscount ||
      userRemovedRef.current ||
      autoApplyDoneRef.current
    ) return;

    const bestDiscount =
      availableDiscounts.find((d) => d.canApply && d.source === "event") ||
      availableDiscounts.find((d) => d.canApply);

    if (bestDiscount) {
      const discountResult = calculateCartDiscount(bestDiscount, normalizedCartItems, cartTotal);
      autoApplyDoneRef.current = true;
      setAutoAppliedId(bestDiscount.id);
      onApplyDiscount({
        ...bestDiscount,
        calculated_amount: discountResult.total_discount,
        item_breakdown: discountResult.item_breakdown,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableDiscounts, appliedDiscount]);

  // Transform cart items to have the 'price' field that calculateCartDiscount expects
  const normalizedCartItems = useMemo(() => {
    return cartItems.map((item) => ({
      ...item,
      price: item.unit_price || item.price || 0,
      listing_id: item.listing_id || item.id,
    }));
  }, [cartItems]);

  // Calculate discount preview amount
  const calculateDiscountPreview = (discount) => {
    if (!discount) return 0;

    const result = calculateCartDiscount(discount, normalizedCartItems, cartTotal);
    return result.total_discount || 0;
  };

  // Resolve BOGO get-item listing IDs to human-readable listing titles and slugs.
  useEffect(() => {
    const hydrateBogoItemNames = async () => {
      const getIds = new Set();
      availableDiscounts.forEach((discount) => {
        if (discount.discount_type === DISCOUNT_TYPES.BOGO && discount.bogo_rule) {
          (discount.bogo_rule.get_listing_ids || []).forEach((id) => getIds.add(id));
        }
      });

      if (getIds.size === 0) {
        setBogoItemNameMap({});
        return;
      }

      const allGetIds = Array.from(getIds).map((id) => String(id));

      // Use listings store to fetch listing names and slugs
      const result = await fetchListingsByIds(allGetIds, { fields: "id, title, slug" });

      if (result.success) {
        // Store both title and slug for each listing
        const mappedNames = (result.listings || []).reduce((acc, listing) => {
          acc[String(listing.id)] = {
            title: listing.title,
            slug: listing.slug,
            id: listing.id,
          };
          return acc;
        }, {});

        console.log("🎁 DiscountSection - BOGO item names fetched:", {
          resolved: Object.keys(mappedNames).length,
          requested: allGetIds.length,
          mappedNames,
        });
        setBogoItemNameMap(mappedNames);
      } else {
        console.error("🎁 DiscountSection - Failed to fetch BOGO item names:", result.error);
        setBogoItemNameMap({});
      }
    };

    hydrateBogoItemNames();
  }, [availableDiscounts, fetchListingsByIds]);

  const getItemDisplayName = (item) => {
    return (
      item?.title ||
      item?.listing_title ||
      item?.name ||
      item?.product_name ||
      item?.listings?.title ||
      item?.listings?.name ||
      "Free item"
    );
  };

  const getBogoFreeItems = (discount) => {
    const getListingIds = discount?.bogo_rule?.get_listing_ids || [];
    if (!getListingIds.length) return [];

    const normalizedGetIds = new Set(getListingIds.map((id) => String(id)));
    const cartFreeItems = cartItems.filter((item) =>
      normalizedGetIds.has(String(item.listing_id || item.id)),
    );

    if (cartFreeItems.length > 0) {
      const uniqueByListing = new Map();
      cartFreeItems.forEach((item) => {
        const key = String(item.listing_id || item.id);
        if (!uniqueByListing.has(key)) {
          const itemData = bogoItemNameMap[key];
          uniqueByListing.set(key, {
            id: key,
            name: getItemDisplayName(item),
            productUrl: itemData ? createProductUrl({ id: key, slug: itemData.slug, title: itemData.title }) : null,
            inCart: true,
          });
        }
      });
      return Array.from(uniqueByListing.values());
    }

    return getListingIds.map((id) => {
      const idStr = String(id);
      const itemData = bogoItemNameMap[idStr];
      return {
        id: idStr,
        name: itemData?.title || "Free item",
        productUrl: itemData ? createProductUrl({ id: idStr, slug: itemData.slug, title: itemData.title }) : null,
        inCart: false,
      };
    });
  };

  const toggleBogoDetails = (discountId) => {
    setOpenBogoDetails((prev) => ({
      ...prev,
      [discountId]: !prev[discountId],
    }
  ));};
  // Other applicable discounts the user can switch to when one is already applied
  const otherApplicableDiscounts = useMemo(() => {
    if (!appliedDiscount) return [];
    return availableDiscounts.filter((d) => d.canApply && d.id !== appliedDiscount.id);
  }, [availableDiscounts, appliedDiscount]);

  // Handle manual code entry
  const handleApplyCode = async () => {
    if (!discountCode.trim()) {
      setError("Please enter a discount code");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const result = await validateDiscountCode(discountCode.trim().toUpperCase(), {
        order_total: cartTotal,
        listing_ids: cartItems.map((item) => item.listing_id || item.id),
      });

      if (result.success && result.data) {
        const discount = result.data;

        // Calculate actual discount amount using normalized items
        const discountResult = calculateCartDiscount(discount, normalizedCartItems, cartTotal);

        onApplyDiscount({
          ...discount,
          calculated_amount: discountResult.total_discount,
          item_breakdown: discountResult.item_breakdown,
        });

        setDiscountCode("");
        setError("");
      } else {
        setError(result.error || "Invalid discount code");
      }
    } catch (err) {
      setError("Failed to validate discount code");
      console.error("Discount validation error:", err);
    } finally {
      setLoading(false);
    }
  };

  // Handle applying an available discount (manual pick or switch)
  const handleApplyAvailable = (discount) => {
    if (!discount.canApply) return;

    // User is making an explicit choice — prevent future auto-apply
    userRemovedRef.current = true;
    setAutoAppliedId(null);
    setShowSwitchPanel(false);

    const discountResult = calculateCartDiscount(discount, normalizedCartItems, cartTotal);
    onApplyDiscount({
      ...discount,
      calculated_amount: discountResult.total_discount,
      item_breakdown: discountResult.item_breakdown,
    });
    setError("");
  };

  // Handle removing applied discount
  const handleRemove = () => {
    // Mark as user-intentional removal — don't auto-apply again
    userRemovedRef.current = true;
    autoApplyDoneRef.current = false;
    setAutoAppliedId(null);
    setShowSwitchPanel(false);
    onRemoveDiscount();
    setError("");
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Applied Discount */}
      {appliedDiscount && (
        <div className="space-y-2">
          <div className={`border rounded-lg p-4 ${
            appliedDiscount.discount_type === DISCOUNT_TYPES.BOGO
              ? 'bg-purple-50 border-purple-200'
              : 'bg-green-50 border-green-200'
          }`}>
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3 flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                  appliedDiscount.discount_type === DISCOUNT_TYPES.BOGO ? 'bg-purple-100' : 'bg-green-100'
                }`}>
                  {appliedDiscount.discount_type === DISCOUNT_TYPES.BOGO ? (
                    <Gift className="w-5 h-5 text-purple-600" />
                  ) : (
                    <Check className="w-5 h-5 text-green-600" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h4 className={`text-sm font-semibold ${
                      appliedDiscount.discount_type === DISCOUNT_TYPES.BOGO ? 'text-purple-900' : 'text-green-900'
                    }`}>
                      Discount Applied!
                    </h4>
                    {autoAppliedId === appliedDiscount.id && (
                      <span className="inline-flex items-center gap-1 text-xs bg-blue-100 text-blue-700 border border-blue-200 rounded-full px-2 py-0.5 font-medium">
                        ✨ Best deal auto-applied
                      </span>
                    )}
                    {appliedDiscount.discount_type === DISCOUNT_TYPES.BOGO && (
                      <span className="inline-flex items-center gap-1 text-xs bg-purple-100 text-purple-700 border border-purple-200 rounded-full px-2 py-0.5 font-medium">
                        <Gift className="w-3 h-3" />
                        BOGO Offer
                      </span>
                    )}
                    {appliedDiscount.source === 'event' && (
                      <span className="inline-flex items-center gap-1 text-xs bg-amber-100 text-amber-800 border border-amber-200 rounded-full px-2 py-0.5 font-medium">
                        <Award className="w-3 h-3" />
                        Event Offer
                      </span>
                    )}
                  </div>
                  <p className={`text-sm font-medium ${
                    appliedDiscount.discount_type === DISCOUNT_TYPES.BOGO ? 'text-purple-700' : 'text-green-700'
                  }`}>
                    {appliedDiscount.discount_name}
                  </p>
                  {appliedDiscount.discount_type === DISCOUNT_TYPES.BOGO && appliedDiscount.bogo_rule && (
                    <p className="text-xs text-purple-600 mt-0.5 font-medium">
                      {formatDiscountDisplay(appliedDiscount).display_value}
                    </p>
                  )}
                  {appliedDiscount.discount_type === DISCOUNT_TYPES.BOGO && appliedDiscount.bogo_rule && (
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={() => setAppliedBogoDetailsOpen((prev) => !prev)}
                        className="text-xs text-purple-700 hover:text-purple-900 underline underline-offset-2"
                      >
                        {appliedBogoDetailsOpen ? "Hide free items" : "View free items"}
                      </button>
                      {appliedBogoDetailsOpen && (
                        <div className="mt-1.5 rounded-md border border-purple-200 bg-white/70 px-2 py-2">
                          <p className="text-[11px] font-semibold text-purple-800 mb-1">
                            Free items in this offer
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {getBogoFreeItems(appliedDiscount).map((item) => {
                              const ItemTag = item.productUrl ? Link : "span";
                              const itemProps = item.productUrl
                                ? { href: item.productUrl, className: "inline-flex items-center rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[11px] text-purple-800 hover:bg-purple-100 hover:border-purple-300 transition-colors cursor-pointer" }
                                : { className: "inline-flex items-center rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[11px] text-purple-800" };

                              return (
                                <ItemTag
                                  key={`${appliedDiscount.id}-free-${item.id}`}
                                  {...itemProps}
                                >
                                  {item.name}
                                  {item.inCart ? " (in cart)" : ""}
                                </ItemTag>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  {appliedDiscount.source === 'event' && appliedDiscount.event_offers?.sale_events && (
                    <p className="text-xs text-amber-700 mt-0.5 flex items-center gap-1">
                      <Award className="w-3 h-3" />
                      {appliedDiscount.event_offers.sale_events.event_name}
                    </p>
                  )}
                  {appliedDiscount.discount_code && (
                    <code className={`text-xs px-2 py-1 rounded mt-1 inline-block ${
                      appliedDiscount.discount_type === DISCOUNT_TYPES.BOGO ? 'bg-purple-100' : 'bg-green-100'
                    }`}>
                      {appliedDiscount.discount_code}
                    </code>
                  )}
                  {appliedDiscount.description && (
                    <p className={`text-xs mt-1 ${
                      appliedDiscount.discount_type === DISCOUNT_TYPES.BOGO ? 'text-purple-600' : 'text-green-600'
                    }`}>
                      {appliedDiscount.description}
                    </p>
                  )}
                  <div className="mt-2 flex items-center gap-2">
                    <span className={`text-lg font-bold ${
                      appliedDiscount.discount_type === DISCOUNT_TYPES.BOGO ? 'text-purple-700' : 'text-green-700'
                    }`}>
                      <ShopCurrency
                        currency={currency}
                        price={appliedDiscount.calculated_amount || 0}
                        className={appliedDiscount.discount_type === DISCOUNT_TYPES.BOGO ? 'text-purple-700' : 'text-green-700'}
                      />
                    </span>
                    <span className={`text-xs ${
                      appliedDiscount.discount_type === DISCOUNT_TYPES.BOGO ? 'text-purple-600' : 'text-green-600'
                    }`}>saved</span>
                  </div>
                </div>
              </div>
              <button
                onClick={handleRemove}
                className={`p-1 ${
                  appliedDiscount.discount_type === DISCOUNT_TYPES.BOGO
                    ? 'text-purple-600 hover:text-purple-800'
                    : 'text-green-600 hover:text-green-800'
                }`}
                aria-label="Remove discount"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Switch to another deal */}
          {otherApplicableDiscounts.length > 0 && (
            <div>
              <button
                onClick={() => setShowSwitchPanel(!showSwitchPanel)}
                className="flex items-center gap-1 text-xs text-green-700 hover:text-green-900 pl-1"
              >
                <ChevronDown
                  className={`w-3 h-3 transition-transform ${showSwitchPanel ? 'rotate-180' : ''}`}
                />
                {showSwitchPanel
                  ? 'Hide other deals'
                  : `${otherApplicableDiscounts.length} other offer${otherApplicableDiscounts.length > 1 ? 's' : ''} available — switch?`}
              </button>
              {showSwitchPanel && (
                <div className="mt-2 space-y-1.5 max-h-48 overflow-y-auto">
                  {otherApplicableDiscounts.map((d) => {
                    const preview = calculateDiscountPreview(d);
                    const isEvent = d.source === 'event';
                    const isBogo = d.discount_type === DISCOUNT_TYPES.BOGO;
                    return (
                      <div
                        key={d.id}
                        onClick={() => handleApplyAvailable(d)}
                        className={`border rounded-lg p-2.5 cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                          isBogo
                            ? 'border-purple-200 bg-purple-50/30 hover:border-purple-400'
                            : isEvent
                              ? 'border-amber-200 bg-amber-50 hover:border-amber-400'
                              : 'border-gray-200 bg-white hover:border-brand'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {isBogo ? (
                            <Gift className="w-3.5 h-3.5 text-purple-600 flex-shrink-0" />
                          ) : isEvent ? (
                            <Award className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                          ) : (
                            <Percent className="w-3.5 h-3.5 text-brand flex-shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-gray-900 truncate">{d.discount_name}</p>
                            {isBogo && d.bogo_rule && (
                              <>
                                <p className="text-xs text-purple-600 truncate">{formatDiscountDisplay(d).display_value}</p>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleBogoDetails(d.id);
                                  }}
                                  className="text-[11px] text-purple-700 hover:text-purple-900 underline underline-offset-2"
                                >
                                  {openBogoDetails[d.id] ? "Hide free items" : "View free items"}
                                </button>
                                {openBogoDetails[d.id] && (
                                  <div className="mt-1 flex flex-wrap gap-1">
                                    {getBogoFreeItems(d).map((item) => {
                                      const ItemTag = item.productUrl ? Link : "span";
                                      const itemProps = item.productUrl
                                        ? { href: item.productUrl, className: "inline-flex items-center rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[10px] text-purple-800 hover:bg-purple-100 hover:border-purple-300 transition-colors cursor-pointer" }
                                        : { className: "inline-flex items-center rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[10px] text-purple-800" };

                                      return (
                                        <ItemTag
                                          key={`${d.id}-switch-free-${item.id}`}
                                          {...itemProps}
                                        >
                                          {item.name}
                                        </ItemTag>
                                      );
                                    })}
                                  </div>
                                )}
                              </>
                            )}
                            {isEvent && d.event_offers?.sale_events && (
                              <p className="text-xs text-amber-700 truncate">{d.event_offers.sale_events.event_name}</p>
                            )}
                          </div>
                        </div>
                        {preview > 0 && (
                          <span className="text-xs font-semibold text-green-600 flex-shrink-0 whitespace-nowrap">
                            Save{' '}
                            <ShopCurrency
                              currency={currency}
                              price={preview}
                              className="inline text-green-600"
                            />
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Manual Code Entry */}
      {!appliedDiscount && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <Tag className="w-4 h-4 text-gray-600" />
            <h3 className="text-sm font-semibold text-gray-900">
              Have a discount code?
            </h3>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={discountCode}
              onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
              onKeyPress={(e) => e.key === "Enter" && handleApplyCode()}
              placeholder="Enter code"
              className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent uppercase"
              disabled={loading || isValidatingCode}
            />
            <button
              onClick={handleApplyCode}
              disabled={loading || isValidatingCode || !discountCode.trim()}
              className="px-4 py-2 text-sm bg-brand text-white rounded-lg hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading || isValidatingCode ? "Checking..." : "Apply"}
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2 text-xs text-red-600 bg-red-50 p-2 rounded">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>
      )}

      {/* Available Discounts */}
      {!appliedDiscount && availableDiscounts.length > 0 && (
        <div className="space-y-3">
          <button
            onClick={() => setShowAvailable(!showAvailable)}
            className="flex items-center justify-between w-full text-left"
          >
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4 text-brand" />
              <h3 className="text-sm font-semibold text-gray-900">
                Available Discounts ({availableDiscounts.length})
              </h3>
            </div>
            <TrendingUp
              className={`w-4 h-4 text-gray-400 transition-transform ${
                showAvailable ? "rotate-180" : ""
              }`}
            />
          </button>

          {showAvailable && (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {availableDiscounts.map((discount) => {
                const discountCurrency = discount.discount_currency || currency;
                const displayInfo = formatDiscountDisplay(discount, 0, getCurrencySymbol(discountCurrency));
                const previewAmount = calculateDiscountPreview(discount);
                const isApplicable = discount.canApply;
                const isEventDiscount = discount.source === 'event';
                const isBogoDiscount = discount.discount_type === DISCOUNT_TYPES.BOGO;
                const saleEvent = discount.event_offers?.sale_events;

                return (
                  <div
                    key={discount.id}
                    className={`border rounded-lg p-3 transition-colors ${
                      isBogoDiscount
                        ? isApplicable
                          ? 'border-purple-200 bg-purple-50/30 hover:border-purple-400 cursor-pointer'
                          : 'border-purple-200 bg-purple-50/10 opacity-75'
                        : isEventDiscount
                          ? isApplicable
                            ? 'border-amber-200 bg-amber-50/40 hover:border-amber-400 cursor-pointer'
                            : 'border-amber-200 bg-amber-50/20 opacity-75'
                          : isApplicable
                            ? "border-gray-200 hover:border-brand cursor-pointer"
                            : "border-gray-200 bg-gray-50 opacity-75"
                    }`}
                    onClick={() => isApplicable && handleApplyAvailable(discount)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 flex-1">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                            isBogoDiscount
                              ? isApplicable ? 'bg-purple-100' : 'bg-gray-200'
                              : isEventDiscount ? 'bg-amber-100' : isApplicable ? "bg-brand-50" : "bg-gray-200"
                          }`}
                        >
                          {isBogoDiscount ? (
                            <Gift className={`w-4 h-4 ${isApplicable ? "text-purple-600" : "text-gray-400"}`} />
                          ) : isEventDiscount ? (
                            <Award className={`w-4 h-4 ${isApplicable ? 'text-amber-600' : 'text-amber-400'}`} />
                          ) : (
                            <Percent
                              className={`w-4 h-4 ${
                                isApplicable ? "text-brand" : "text-gray-400"
                              }`}
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <h4 className="text-sm font-medium text-gray-900">
                              {discount.discount_name}
                            </h4>
                            {isBogoDiscount && (
                              <span className="inline-flex items-center gap-1 text-xs bg-purple-100 text-purple-700 border border-purple-200 rounded-full px-1.5 py-0.5 font-medium">
                                <Gift className="w-3 h-3" />
                                BOGO
                              </span>
                            )}
                            {isEventDiscount && (
                              <span className="inline-flex items-center gap-1 text-xs bg-amber-100 text-amber-800 border border-amber-200 rounded-full px-1.5 py-0.5 font-medium">
                                <Award className="w-3 h-3" />
                                Event
                              </span>
                            )}
                          </div>
                          {isEventDiscount && saleEvent && (
                            <p className="text-xs text-amber-700 mb-1 flex items-center gap-1">
                              <Award className="w-3 h-3" />
                              {saleEvent.event_name}
                            </p>
                          )}
                          {discount.discount_code && (
                            <code className="text-xs bg-gray-100 px-2 py-0.5 rounded">
                              {discount.discount_code}
                            </code>
                          )}
                          {discount.description && (
                            <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                              {discount.description}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            <span className={`text-xs font-semibold ${isBogoDiscount ? 'text-purple-700' : 'text-brand'}`}>
                              {displayInfo.display_value}
                            </span>
                            {isApplicable && previewAmount > 0 && (
                              <span className="text-xs text-gray-500">
                                • Save{" "}
                                <ShopCurrency
                                  currency={currency}
                                  price={previewAmount}
                                  className="inline font-medium text-green-600"
                                />
                              </span>
                            )}
                          </div>
                          {isBogoDiscount && discount.bogo_rule && (
                            <div className="mt-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleBogoDetails(discount.id);
                                }}
                                className="text-xs text-purple-700 hover:text-purple-900 underline underline-offset-2"
                              >
                                {openBogoDetails[discount.id] ? "Hide free items" : "View free items"}
                              </button>
                              {openBogoDetails[discount.id] && (
                                <div className="mt-1 flex flex-wrap gap-1.5">
                                  {getBogoFreeItems(discount).map((item) => {
                                    const ItemTag = item.productUrl ? Link : "span";
                                    const itemProps = item.productUrl
                                      ? { href: item.productUrl, className: "inline-flex items-center rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[11px] text-purple-800 hover:bg-purple-100 hover:border-purple-300 transition-colors cursor-pointer" }
                                      : { className: "inline-flex items-center rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[11px] text-purple-800" };

                                    return (
                                      <ItemTag
                                        key={`${discount.id}-free-${item.id}`}
                                        {...itemProps}
                                      >
                                        {item.name}
                                        {item.inCart ? " (in cart)" : ""}
                                      </ItemTag>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                          {discount.min_order_amount && (
                            <p className="text-xs text-gray-500 mt-1">
                              Min. order: {getCurrencySymbol(discount.discount_currency || currency)}{discount.min_order_amount}
                            </p>
                          )}
                          {/* Show ineligibility reason */}
                          {!isApplicable && discount.ineligibilityReason && (
                            <div className="flex items-start gap-1 mt-2 text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded">
                              <AlertCircle className="w-3 h-3 flex-shrink-0 mt-0.5" />
                              <span>{discount.ineligibilityReason}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        className={`text-xs px-3 py-1 rounded whitespace-nowrap ${
                          isApplicable
                            ? isBogoDiscount
                              ? "bg-purple-600 text-white hover:bg-purple-700"
                              : isEventDiscount
                                ? "bg-amber-600 text-white hover:bg-amber-700"
                                : "bg-brand text-white hover:bg-brand-600"
                            : "bg-gray-300 text-gray-500 cursor-not-allowed"
                        }`}
                        disabled={!isApplicable}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isApplicable) {
                            handleApplyAvailable(discount);
                          }
                        }}
                      >
                        {isApplicable ? "Apply" : "Locked"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* No discounts available message */}
      {!appliedDiscount &&
        !loading &&
        availableDiscounts.length === 0 &&
        shopIds.length > 0 && (
          <div className="text-center py-4 text-sm text-gray-500">
            <Tag className="w-8 h-8 mx-auto mb-2 text-gray-300" />
            <p>No discounts available for your cart at the moment</p>
          </div>
        )}
    </div>
  );
}
