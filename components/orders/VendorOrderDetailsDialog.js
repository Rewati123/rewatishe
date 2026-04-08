/**
 * Vendor Order Details Dialog Component
 * Comprehensive order details with actions for vendors
 * Shows shop currency with customer currency info
 */

import React, { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import VendorOrderPrint from "./VendorOrderPrint";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import useShopStore from "@/stores/shopStore";
import {
  Package,
  User,
  Mail,
  Phone,
  MapPin,
  DollarSign,
  Calendar,
  CheckCircle2,
  Download,
  Printer,
  MessageSquare,
  Globe,
} from "lucide-react";
import {
  ORDER_STATUS,
  formatCurrency,
  getStatusDisplay,
} from "@/lib/utils/orders";

export const VendorOrderDetailsDialog = ({
  order,
  open,
  onOpenChange,
  onStatusUpdate,
}) => {
  const [isUpdating, setIsUpdating] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const invoiceRef = useRef(null);
  const { currentShop } = useShopStore();

  if (!order) return null;

  // Get shop currency (the currency vendor receives payment in)
  const shopCurrency =
    order?.orders?.currency || currentShop?.currency || "EUR";

  // Get customer's original currency
  const customerCurrency = order?.orders?.customer_currency;
  const customerCountry = order?.orders?.customer_country;

  console.log("🏪 Shop Currency:", shopCurrency);
  console.log("👤 Customer Currency:", customerCurrency);
  console.log("🌍 Customer Country:", customerCountry);

  const formatOrderDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const orderStatusInfo = getStatusDisplay(
    order.order_status || order.item_status,
    "order"
  );

  const formatAddress = (address) => {
    if (!address) return "N/A";
    if (typeof address === "string") return address;
    if (typeof address === "object" && address !== null) {
      const fields = [
        address.name,
        address.address_line_1 ||
          address.line1 ||
          address.address1 ||
          address.street,
        address.address_line_2 || address.line2 || address.address2,
        address.city,
        address.state,
        address.postal_code || address.zip,
        address.country,
      ].filter(Boolean);
      if (fields.length > 0) return fields.join(", ");
      return Object.values(address).filter(Boolean).join(", ");
    }
    return String(address);
  };

  // Centralized resolvers
  const resolveImageUrl = (item, fallbackOrder) => {
    const source = item || fallbackOrder;
    if (!source) return null;

    if (source.listing?.main_image_url) return source.listing.main_image_url;
    if (source.listings?.main_image_url) return source.listings.main_image_url;

    if (
      Array.isArray(source.listing?.listing_images) &&
      source.listing.listing_images.length > 0
    ) {
      return source.listing.listing_images[0]?.image_url || null;
    }

    if (
      Array.isArray(source.listings?.listing_images) &&
      source.listings.listing_images.length > 0
    ) {
      return source.listings.listing_images[0]?.image_url || null;
    }

    if (
      Array.isArray(source.listing_images) &&
      source.listing_images.length > 0
    ) {
      return source.listing_images[0]?.image_url || null;
    }

    return null;
  };

  const resolveTitle = (item, fallbackOrder) =>
    item?.listing?.title ||
    item?.listings?.title ||
    item?.product_title ||
    fallbackOrder?.listings?.title ||
    fallbackOrder?.listing?.title ||
    fallbackOrder?.product_title ||
    "Product";

  const handleDownloadPDF = async () => {
    if (!invoiceRef.current) return;

    setIsGeneratingPDF(true);
    try {
      const tempContainer = document.createElement("div");
      tempContainer.style.position = "absolute";
      tempContainer.style.left = "-9999px";
      tempContainer.style.width = "800px";
      document.body.appendChild(tempContainer);

      const clonedNode = invoiceRef.current.cloneNode(true);
      tempContainer.appendChild(clonedNode);

      await new Promise((resolve) => setTimeout(resolve, 500));

      const canvas = await html2canvas(clonedNode, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        scrollX: 0,
        scrollY: 0,
      });

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
      });

      const imgData = canvas.toDataURL("image/png");
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`order_${order.orders?.order_number || order.id}.pdf`);
      document.body.removeChild(tempContainer);
    } catch (error) {
      console.error("Error generating PDF:", error);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Order #{order.orders?.order_number || "N/A"}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="h-[75vh] overflow-y-auto px-1">
          <div className="space-y-6 pr-4">
            {/* Currency Info Banner */}
            {customerCurrency && customerCurrency !== shopCurrency && (
              <Card className="border-blue-200 bg-blue-50">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Globe className="h-4 w-4 text-blue-600" />
                    <span className="text-blue-900">
                      Customer from <strong>{customerCountry}</strong> ordered
                      in <strong>{customerCurrency}</strong>, converted to{" "}
                      <strong>{shopCurrency}</strong> for your shop
                    </span>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Top row: Status cards + Customer info */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Left column - Status cards */}
              <div className="lg:col-span-1 space-y-4">
                {/* Status Card */}
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="text-sm text-gray-600 mb-1">Status</p>
                        <Badge
                          variant={orderStatusInfo.variant}
                          className="text-xs"
                        >
                          <div className="flex items-center gap-1">
                            {React.createElement(
                              require("lucide-react")[orderStatusInfo.icon],
                              { className: "h-3 w-3" }
                            )}
                            {orderStatusInfo.label}
                          </div>
                        </Badge>
                        {orderStatusInfo.description && (
                          <p className="text-xs text-gray-500 mt-2">
                            {orderStatusInfo.description}
                          </p>
                        )}
                      </div>
                      <div
                        className={`h-10 w-10 rounded-full bg-${orderStatusInfo.color}-100 flex items-center justify-center`}
                      >
                        {React.createElement(
                          require("lucide-react")[orderStatusInfo.icon],
                          {
                            className: `h-5 w-5 text-${orderStatusInfo.color}-500`,
                          }
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Total Amount Card */}
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">
                          Total Amount
                        </p>
                        <p className="text-2xl font-bold text-green-600">
                          {formatCurrency(
                            order?.orders?.total_amount ||
                              order?.orders?.total_price ||
                              0,
                            shopCurrency
                          )}
                        </p>
                        {customerCurrency &&
                          customerCurrency !== shopCurrency && (
                            <p className="text-xs text-gray-500 mt-1">
                              In {shopCurrency}
                            </p>
                          )}
                      </div>
                      <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                        <DollarSign className="h-5 w-5 text-green-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Order Date Card */}
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Order Date</p>
                        <p className="text-sm font-medium">
                          {formatOrderDate(order.created_at)}
                        </p>
                      </div>
                      <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center">
                        <Calendar className="h-5 w-5 text-purple-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right column - Customer Information */}
              <div className="lg:col-span-2">
                <Card className="h-full">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <User className="h-5 w-5" />
                      Customer Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Customer Profile */}
                    <div className="flex items-center gap-4">
                      <Avatar className="h-14 w-14">
                        <AvatarImage
                          src={order.orders?.profiles?.avatar || ""}
                        />
                        <AvatarFallback className="bg-blue-100 text-blue-600">
                          <User className="h-6 w-6" />
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <h4 className="font-semibold text-lg">
                          {order.orders?.profiles?.full_name || "Anonymous"}
                        </h4>
                        <div className="flex flex-col gap-1.5 mt-1">
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Mail className="h-4 w-4" />
                            <span>
                              {order.orders?.profiles?.email || "N/A"}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Phone className="h-4 w-4" />
                            <span>
                              {order.orders?.profiles?.phone || "N/A"}
                            </span>
                          </div>
                          {customerCountry && (
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Globe className="h-4 w-4" />
                              <span>{customerCountry}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Shipping Address */}
                    {(order.shipping_address ||
                      order.order_delivery?.[0]?.delivery_address ||
                      order.orders?.shipping_address) && (
                      <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                          <MapPin className="h-4 w-4 text-blue-600" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-gray-900 mb-1">
                            Shipping Address
                          </p>
                          <p className="text-sm text-gray-700 leading-relaxed">
                            {formatAddress(
                              order.shipping_address ||
                                order.order_delivery?.[0]?.delivery_address ||
                                order.orders?.shipping_address
                            )}
                          </p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Order Summary Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Order Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal</span>
                    <span className="font-medium">
                      {formatCurrency(
                        order.orders?.subtotal_amount || 0,
                        shopCurrency
                      )}
                    </span>
                  </div>
                  {order.orders?.discount_amount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Discount</span>
                      <span className="font-medium text-green-600">
                        -{" "}
                        {formatCurrency(
                          order?.orders?.discount_amount || 0,
                          shopCurrency
                        )}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Shipping</span>
                    <span className="font-medium">
                      {formatCurrency(
                        order?.orders?.shipping_amount || 0,
                        shopCurrency
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Tax</span>
                    <span className="font-medium">
                      {formatCurrency(
                        order?.orders?.tax_amount || 0,
                        shopCurrency
                      )}
                    </span>
                  </div>
                  <div className="border-t pt-3 mt-3">
                    <div className="flex justify-between">
                      <span className="text-base font-semibold text-gray-900">
                        Total
                      </span>
                      <span className="text-lg font-bold text-green-600">
                        {formatCurrency(
                          order?.orders?.total_amount ||
                            order?.orders?.total_price ||
                            0,
                          shopCurrency
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Order Items */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Package className="h-5 w-5" />
                  Order Items
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {order.order_items && order.order_items.length > 0 ? (
                    order.order_items.map((item) => {
                      const imageUrl = resolveImageUrl(item, order);
                      const title = resolveTitle(item, order);

                      return (
                        <div
                          key={item.id}
                          className="flex items-center gap-4 p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <div className="flex-shrink-0">
                            {imageUrl ? (
                              <img
                                src={imageUrl}
                                alt={title}
                                className="w-20 h-20 object-cover rounded-lg"
                              />
                            ) : (
                              <div className="w-20 h-20 bg-gray-200 rounded-lg flex items-center justify-center">
                                <Package className="h-8 w-8 text-gray-400" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-gray-900 truncate">
                              {title}
                            </h4>
                            <p className="text-sm text-gray-600 mt-1">
                              Qty: {item.quantity || 1} ×{" "}
                              {formatCurrency(
                                item.unit_price || 0,
                                shopCurrency
                              )}
                            </p>
                            {item.product_sku && (
                              <p className="text-xs text-gray-500 mt-1">
                                SKU: {item.product_sku}
                              </p>
                            )}
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="font-semibold text-gray-900">
                              {formatCurrency(
                                item.total_price || 0,
                                shopCurrency
                              )}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="flex items-center gap-4 p-4 border rounded-lg">
                      <div className="flex-shrink-0">
                        {(() => {
                          const imageUrl = resolveImageUrl(null, order);
                          const title = resolveTitle(null, order);
                          return imageUrl ? (
                            <img
                              src={imageUrl}
                              alt={title}
                              className="w-20 h-20 object-cover rounded-lg"
                            />
                          ) : (
                            <div className="w-20 h-20 bg-gray-200 rounded-lg flex items-center justify-center">
                              <Package className="h-8 w-8 text-gray-400" />
                            </div>
                          );
                        })()}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">
                          {resolveTitle(null, order)}
                        </h4>
                        <p className="text-sm text-gray-600 mt-1">
                          Qty: {order.quantity || 1} ×{" "}
                          {formatCurrency(order.unit_price || 0, shopCurrency)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">
                          {formatCurrency(order.total_price || 0, shopCurrency)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Product & Order Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Package className="h-5 w-5" />
                  Additional Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm font-medium text-gray-700">
                      SKU:
                    </span>
                    <p className="text-sm text-gray-900 mt-1">
                      {order.product_sku || "N/A"}
                    </p>
                  </div>

                  <div>
                    <span className="text-sm font-medium text-gray-700">
                      Unit Price:
                    </span>
                    <p className="text-sm text-gray-900 mt-1">
                      {formatCurrency(order.unit_price || 0, shopCurrency)}
                    </p>
                  </div>

                  <div>
                    <span className="text-sm font-medium text-gray-700">
                      Quantity:
                    </span>
                    <p className="text-sm text-gray-900 mt-1">
                      {order.quantity || 1}
                    </p>
                  </div>

                  <div>
                    <span className="text-sm font-medium text-gray-700">
                      Variation:
                    </span>
                    <p className="text-sm text-gray-900 mt-1">
                      {(() => {
                        const v = order.variation_details;
                        if (
                          !v ||
                          (typeof v === "object" && Object.keys(v).length === 0)
                        )
                          return "N/A";
                        if (typeof v === "string") return v;
                        if (Array.isArray(v)) return v.join(", ");
                        if (typeof v === "object") {
                          const entries = Object.entries(v).filter(
                            ([, val]) =>
                              val !== undefined && val !== null && val !== ""
                          );
                          return entries
                            .map(([key, val]) => `${key}: ${val}`)
                            .join(", ");
                        }
                        return String(v);
                      })()}
                    </p>
                  </div>

                  {order.customer_notes && (
                    <div className="md:col-span-2">
                      <span className="text-sm font-medium text-gray-700">
                        Customer Notes:
                      </span>
                      <p className="text-sm text-gray-900 mt-1 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        {order.customer_notes}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-2">
                  {order.order_status === ORDER_STATUS.PENDING && (
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() =>
                        onStatusUpdate(
                          order.id,
                          ORDER_STATUS.PROCESSING,
                          "Order confirmed and processing started"
                        )
                      }
                      disabled={isUpdating}
                      className="w-full"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Confirm Order
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadPDF}
                    disabled={isGeneratingPDF}
                    className="w-full"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    {isGeneratingPDF ? "Generating..." : "Download PDF"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const subject = `Order Update - ${
                        order.order_number || order.orders?.order_number || ""
                      }`;
                      const body = `Hi ${
                        order.orders?.profiles?.full_name || "Customer"
                      },\n\nRegarding your order ${
                        order.order_number || order.orders?.order_number || ""
                      }...\n\nBest regards,\n${currentShop?.shop_name || ""}`;
                      const mailtoUrl = `mailto:${
                        order.customer_email ||
                        order.orders?.profiles?.email ||
                        ""
                      }?subject=${encodeURIComponent(
                        subject
                      )}&body=${encodeURIComponent(body)}`;

                      window.location.href = mailtoUrl;
                    }}
                    className="w-full"
                  >
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Contact
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </ScrollArea>
      </DialogContent>

      {/* Hidden Invoice for PDF generation */}
      <div style={{ position: "absolute", left: "-9999px" }}>
        <div ref={invoiceRef}>
          <VendorOrderPrint order={order} shopName={currentShop?.shop_name} />
        </div>
      </div>
    </Dialog>
  );
};
