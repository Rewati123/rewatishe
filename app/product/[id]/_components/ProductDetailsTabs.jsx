import { useState } from "react";
import { Star, Truck, RotateCcw } from "lucide-react";
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";
import { formatLabel } from "@/lib/utils/case-converter";

export default function ProductDetailsTabs({
  product,
  reviews,
  shippingPolicies,
  returnPolicies,
  variations,
}) {
  const [activeTab, setActiveTab] = useState("description");

  const tabs = [
    "description",
    ...(product?.listing_type === "physical" ||
    product?.listing_type === "digital"
      ? ["specifications"]
      : []),
    "reviews",
    ...(product?.listing_type === "physical" ? ["shipping"] : []),
  ];

  const formatDimensions = (dimensions) => {
    if (!dimensions || typeof dimensions !== "object") return null;

    const { unit = "cm", width, height, length } = dimensions;
    const parts = [];

    if (width && height && length) {
      parts.push(`${length} × ${width} × ${height} ${unit}`);
    } else if (width && height) {
      parts.push(`${width} × ${height} ${unit}`);
    } else {
      const validDims = [];
      if (width) validDims.push(`W: ${width}${unit}`);
      if (height) validDims.push(`H: ${height}${unit}`);
      if (length) validDims.push(`L: ${length}${unit}`);
      if (validDims.length > 0) parts.push(validDims.join(", "));
    }

    return parts.length > 0 ? parts.join(" | ") : null;
  };

  const parseShippingDimensions = (dimensions) => {
    if (!dimensions || typeof dimensions !== "object") return null;

    const { shipping_dimensions } = dimensions;
    if (!shipping_dimensions || typeof shipping_dimensions !== "string")
      return null;

    if (shipping_dimensions.startsWith("a:")) {
      try {
        const boxLength =
          shipping_dimensions.match(/"box_length";i:(\d+)/)?.[1];
        const boxWidth = shipping_dimensions.match(/"box_width";i:(\d+)/)?.[1];
        const boxHeight =
          shipping_dimensions.match(/"box_height";i:(\d+)/)?.[1];
        const minItems = shipping_dimensions.match(
          /"min_items_in_box";i:(\d+)/
        )?.[1];
        const maxItems = shipping_dimensions.match(
          /"max_items_in_box";i:(\d+)/
        )?.[1];

        if (
          boxLength &&
          boxWidth &&
          boxHeight &&
          (boxLength !== "0" || boxWidth !== "0" || boxHeight !== "0")
        ) {
          return {
            boxDimensions: `${boxLength} × ${boxWidth} × ${boxHeight} cm`,
            itemsPerBox:
              minItems === maxItems
                ? `${minItems} items`
                : `${minItems}-${maxItems} items`,
          };
        }
      } catch (error) {
        console.error("Error parsing shipping dimensions:", error);
      }
    }

    return null;
  };

  const getDisplayableMetadata = (metadata) => {
    if (!metadata) return [];

    const displayData = [];

    if (metadata.source_api === "cscart" && metadata.api_responses?.product) {
      const product = metadata.api_responses.product;
      if (product.company_name) {
        displayData.push({
          key: "Brand/Manufacturer",
          value: product.company_name,
        });
      }
      if (product.product_type) {
        displayData.push({
          key: "Product Type",
          value:
            product.product_type === "P"
              ? "Physical Product"
              : product.product_type,
        });
      }
    }

    return displayData;
  };

  return (
    <div className="mt-8 bg-white rounded-lg">
      <div className="border-b border-gray-200">
        <nav className="flex overflow-x-auto scrollbar-hide">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3 px-3 sm:py-4 sm:px-6 font-medium capitalize whitespace-nowrap text-sm sm:text-base flex-shrink-0 ${
                activeTab === tab
                  ? "border-b-2 border-brand text-brand"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab === "description"
                ? formatLabel("Description")
                : tab === "specifications"
                ? "Specifications"
                : tab === "reviews"
                ? `Reviews (${reviews?.length || 0})`
                : "Shipping & Returns"}
            </button>
          ))}
        </nav>
      </div>

      <div className="p-4 sm:p-6">
        {activeTab === "description" && (
          <div className="prose max-w-none break-words word-wrap overflow-wrap">
            <div
              className="break-words word-wrap overflow-wrap"
              dangerouslySetInnerHTML={{
                __html: product?.description || "No description available.",
              }}
            />
          </div>
        )}

        {activeTab === "specifications" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">
                Product Specifications
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-gray-700 mb-2">
                    Basic Information
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Product Type:</span>
                      <span className="font-medium capitalize">
                        {product?.listing_type}
                      </span>
                    </div>
                    {product?.sku && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">SKU:</span>
                        <span className="font-mono">{product.sku}</span>
                      </div>
                    )}
                    {product?.weight && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Weight:</span>
                        <span>{product.weight} kg</span>
                      </div>
                    )}
                    {product?.dimensions && (
                      <div>
                        {formatDimensions(product.dimensions) ? (
                          <div className="flex justify-between">
                            <span className="text-gray-600">Dimensions:</span>
                            <span>{formatDimensions(product.dimensions)}</span>
                          </div>
                        ) : (
                          <div className="flex justify-between">
                            <span className="text-gray-600">Dimensions:</span>
                            <span className="text-gray-500 italic">
                              Not specified
                            </span>
                          </div>
                        )}
                        {parseShippingDimensions(product.dimensions) && (
                          <>
                            <div className="flex justify-between mt-1">
                              <span className="text-gray-600">
                                Shipping Box:
                              </span>
                              <span>
                                {
                                  parseShippingDimensions(product.dimensions)
                                    .boxDimensions
                                }
                              </span>
                            </div>
                            {parseShippingDimensions(product.dimensions)
                              .itemsPerBox !== "0 items" && (
                              <div className="flex justify-between mt-1">
                                <span className="text-gray-600">
                                  Items per Box:
                                </span>
                                <span>
                                  {
                                    parseShippingDimensions(product.dimensions)
                                      .itemsPerBox
                                  }
                                </span>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {variations && variations.length > 0 && (
                  <div>
                    <h4 className="font-medium text-gray-700 mb-2">
                      Available Variations
                    </h4>
                    <div className="space-y-2 text-sm">
                      {variations.map((variation, index) => (
                        <div key={index} className="flex justify-between">
                          <span className="text-gray-600">
                            {variation.variation_name}:
                          </span>
                          <span>{variation.variation_value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {product?.listing_type === "digital" && (
                  <div>
                    <h4 className="font-medium text-gray-700 mb-2">
                      Digital Product Details
                    </h4>
                    <div className="space-y-2 text-sm">
                      {product?.digital_file_type && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">File Type:</span>
                          <span className="uppercase">
                            {product.digital_file_type}
                          </span>
                        </div>
                      )}
                      {product?.digital_file_size && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">File Size:</span>
                          <span>
                            {(product.digital_file_size / 1024 / 1024).toFixed(
                              2
                            )}{" "}
                            MB
                          </span>
                        </div>
                      )}
                      {product?.download_limit && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Download Limit:</span>
                          <span>{product.download_limit} times</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {product?.listing_type === "physical" && (
                  <div>
                    <h4 className="font-medium text-gray-700 mb-2">
                      Physical Product Details
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">
                          Shipping Required:
                        </span>
                        <span>
                          {product?.shipping_required ? "Yes" : "No"}
                        </span>
                      </div>
                      {product?.stock && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">
                            Stock Available:
                          </span>
                          <span>{product.stock} units</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* {product?.listing_metadata &&
              Object.keys(product.listing_metadata).length > 0 && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-700 mb-2">
                    Additional Information
                  </h4>

                  {(() => {
                    const displayableData = getDisplayableMetadata(
                      product.listing_metadata
                    );

                    if (displayableData.length > 0) {
                      return (
                        <div className="space-y-2 text-sm">
                          {displayableData.map((item, index) => (
                            <div key={index} className="flex justify-between">
                              <span className="text-gray-600">{item.key}:</span>
                              <span
                                className="font-medium text-right max-w-xs truncate"
                                title={item.value}
                              >
                                {item.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    } else {
                      return (
                        <details className="text-sm text-gray-600">
                          <summary className="cursor-pointer hover:text-gray-800 mb-2">
                            View Raw Metadata
                          </summary>
                          <pre className="whitespace-pre-wrap text-xs bg-white p-2 rounded border max-h-60 overflow-y-auto">
                            {JSON.stringify(product.listing_metadata, null, 2)}
                          </pre>
                        </details>
                      );
                    }
                  })()}
                </div>
              )} */}
          </div>
        )}

        {activeTab === "reviews" && (
          <div className="space-y-6">
            {product?.average_rating > 0 && (
              <div className="bg-gray-50 rounded-lg p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="text-center">
                    <div className="text-4xl font-bold text-gray-900 mb-1">
                      {product.average_rating.toFixed(1)}
                    </div>
                    <div className="flex justify-center mb-2">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-5 h-5 ${
                            i < Math.floor(product.average_rating)
                              ? "text-yellow-400 fill-current"
                              : "text-gray-300"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-gray-600">
                      Based on {reviews?.length || 0}{" "}
                      {reviews?.length === 1 ? "review" : "reviews"}
                    </p>
                  </div>

                  <div className="space-y-2">
                    {reviews && reviews.length > 0 && (
                      <>
                        {reviews.some((r) => r.quality_rating) && (
                          <div className="flex items-center gap-3">
                            <span className="text-sm text-gray-600 w-16">
                              Quality
                            </span>
                            <div className="flex-1 bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-yellow-400 h-2 rounded-full"
                                style={{
                                  width: `${
                                    (reviews.reduce(
                                      (sum, r) => sum + (r.quality_rating || 0),
                                      0
                                    ) /
                                      reviews.filter((r) => r.quality_rating)
                                        .length /
                                      5) *
                                    100
                                  }%`,
                                }}
                              ></div>
                            </div>
                            <span className="text-sm text-gray-600 w-8">
                              {(
                                reviews.reduce(
                                  (sum, r) => sum + (r.quality_rating || 0),
                                  0
                                ) /
                                reviews.filter((r) => r.quality_rating).length
                              ).toFixed(1)}
                            </span>
                          </div>
                        )}

                        {reviews.some((r) => r.value_rating) && (
                          <div className="flex items-center gap-3">
                            <span className="text-sm text-gray-600 w-16">
                              Value
                            </span>
                            <div className="flex-1 bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-yellow-400 h-2 rounded-full"
                                style={{
                                  width: `${
                                    (reviews.reduce(
                                      (sum, r) => sum + (r.value_rating || 0),
                                      0
                                    ) /
                                      reviews.filter((r) => r.value_rating)
                                        .length /
                                      5) *
                                    100
                                  }%`,
                                }}
                              ></div>
                            </div>
                            <span className="text-sm text-gray-600 w-8">
                              {(
                                reviews.reduce(
                                  (sum, r) => sum + (r.value_rating || 0),
                                  0
                                ) / reviews.filter((r) => r.value_rating).length
                              ).toFixed(1)}
                            </span>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {reviews && reviews.length > 0 ? (
              <div className="space-y-6">
                {reviews.map((review) => (
                  <div
                    key={review.id}
                    className="border-b border-gray-100 pb-6"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium">
                          {review.profiles?.full_name?.[0] || "U"}
                        </span>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-medium">
                            {review.profiles?.full_name || "Anonymous"}
                          </span>
                          <div className="flex">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3 h-3 ${
                                  i < review.rating
                                    ? "text-yellow-400 fill-current"
                                    : "text-gray-300"
                                }`}
                              />
                            ))}
                          </div>
                          {review.is_verified_purchase && (
                            <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                              Verified Purchase
                            </span>
                          )}
                          <span className="text-sm text-gray-500">
                            {new Date(review.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        {review.title && (
                          <h4 className="font-medium text-gray-900 mb-1">
                            {review.title}
                          </h4>
                        )}
                        <p className="text-gray-700 mb-3">
                          {review.review_text}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Star className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No reviews yet
                </h3>
                <p className="text-gray-500">
                  Be the first to share your experience with this{" "}
                  {product?.listing_type || "product"}!
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === "shipping" && (
          <div className="space-y-6">
            <div>
              <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3 sm:mb-4">
                Shipping Information
              </h3>

              {shippingPolicies && shippingPolicies.length > 0 ? (
                <div className="space-y-4">
                  {shippingPolicies.map((policy, index) => (
                    <div
                      key={policy.id || index}
                      className="bg-gray-50 rounded-lg p-3 sm:p-4"
                    >
                      <h4 className="font-medium text-gray-700 mb-2 sm:mb-3 text-sm sm:text-base">
                        {policy.profile_name}
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-sm">
                        <div className="space-y-1">
                          <span className="text-gray-600 text-xs sm:text-sm">
                            Processing Time:
                          </span>
                          <p className="font-medium text-sm">
                            {policy.processing_time_min} -{" "}
                            {policy.processing_time_max} business days
                          </p>
                        </div>

                        {policy.free_shipping_threshold && (
                          <div className="space-y-1">
                            <span className="text-gray-600 text-xs sm:text-sm">
                              Free Shipping Above:
                            </span>
                            <p className="font-medium text-sm">
                              <ShopCurrency
                                currency={product?.shop_currency || "INR"}
                                price={policy.free_shipping_threshold}
                              />
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Truck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <h4 className="font-medium text-gray-500 mb-1">
                    No Shipping Policies
                  </h4>
                  <p className="text-sm text-gray-400">
                    Please contact the seller for shipping information.
                  </p>
                </div>
              )}
            </div>

            <div>
              <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3 sm:mb-4">
                Return Policy
              </h3>

              {returnPolicies && returnPolicies.length > 0 ? (
                <div className="space-y-4">
                  {returnPolicies.map((policy, index) => (
                    <div
                      key={policy.id || index}
                      className="bg-gray-50 rounded-lg p-3 sm:p-4"
                    >
                      <h4 className="font-medium text-gray-700 mb-2 sm:mb-3 text-sm sm:text-base">
                        {policy.policy_name}
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-sm">
                        <div className="space-y-1">
                          <span className="text-gray-600 text-xs sm:text-sm">
                            Return Window:
                          </span>
                          <p className="font-medium text-sm">
                            {policy.return_window_days} days
                          </p>
                        </div>

                        <div className="space-y-1">
                          <span className="text-gray-600 text-xs sm:text-sm">
                            Return Shipping:
                          </span>
                          <p className="font-medium capitalize text-sm">
                            Paid by {policy.return_shipping_paid_by}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <RotateCcw className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <h4 className="font-medium text-gray-500 mb-1">
                    No Return Policy
                  </h4>
                  <p className="text-sm text-gray-400">
                    Please contact the seller for return information.
                  </p>
                </div>
              )}
            </div>

            {product?.free_shipping &&
              (!shippingPolicies || shippingPolicies.length === 0) && (
                <div className="text-center py-6 bg-green-50 rounded-lg">
                  <Truck className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <h3 className="font-medium mb-1">Free Shipping</h3>
                  <p className="text-sm text-gray-600">On this product</p>
                </div>
              )}
          </div>
        )}
      </div>
    </div>
  );
}