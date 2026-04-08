"use client";

import React from "react";
import { formatCurrency } from "@/lib/utils/orders";

/**
 * VendorOrderInvoice component renders a detailed invoice for vendor orders.
 * It includes order details, customer information, shipping address,
 * order items, and a summary of the total amount.
 */

/**
 * VendorOrderInvoice component displays an invoice for vendor orders
 * @param {Object} props
 * @param {Order} props.order - The order data
 * @param {string} [props.shopName] - Optional shop name override
 * @returns {React.ReactElement}
 */

const VendorOrderInvoice = ({ order, shopName: propShopName }) => {
  const shopName = useShopName(order, propShopName);
  const { formattedDate, orderNumber } = useOrderMetadata(order);
  const shippingAddress = useShippingAddress(order);
  const { orderItems, totalAmount } = useOrderItems(order);

  // Extract all amount types
  const subtotal = order?.orders?.subtotal_amount || 0;
  const discount = order?.orders?.discount_amount || 0;
  const shipping = order?.orders?.shipping_amount || 0;
  const tax = order?.orders?.tax_amount || 0;
  const total = order?.orders?.total_amount || order?.orders?.total_price || 0;
  const currency = order?.orders?.currency;

  return (
    <InvoiceContainer>
      <InvoiceHeader
        shopName={shopName}
        formattedDate={formattedDate}
        orderNumber={orderNumber}
      />
      <CustomerInformationSection
        order={order}
        shippingAddress={shippingAddress}
      />
      <OrderItemsTable items={orderItems} currency={currency} />
      <OrderAmountsSummary
        subtotal={subtotal}
        discount={discount}
        shipping={shipping}
        tax={tax}
        total={total}
        currency={currency}
      />
      <InvoiceFooter />
    </InvoiceContainer>
  );
};

export default React.memo(VendorOrderInvoice);

// ============== Subcomponents ==============

/**
 * Container component for the invoice with print styles
 */
const InvoiceContainer = ({ children }) => (
  <div className="p-4 bg-white print:p-0 print:pt-4 print-invoice">
    {children}
    <InvoicePrintStyles />
  </div>
);

/**
 * Header section with shop name and order metadata
 */
const InvoiceHeader = React.memo(({ shopName, formattedDate, orderNumber }) => (
  <div className="flex justify-between items-start mb-6 print:mb-4">
    <div>
      <h1 className="text-2xl font-bold text-gray-800 print:text-xl">
        {shopName}
      </h1>
      <p className="text-sm text-pink-700 print:text-xs">
        SHEconomy Vendor Copy
      </p>
    </div>
    <div className="text-right">
      <p className="text-sm text-gray-500 print:text-xs">Order Date:</p>
      <p className="font-medium print:text-sm">{formattedDate}</p>
      <p className="text-sm text-gray-500 print:text-xs">Order #</p>
      <p className="font-medium print:text-sm">{orderNumber}</p>
    </div>
  </div>
));

/**
 * Customer information and shipping address sections
 */
const CustomerInformationSection = React.memo(({ order, shippingAddress }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 print:grid-cols-2 print:gap-4 print:mb-6">
    <CustomerDetails order={order} />
    <ShippingAddress address={shippingAddress} />
  </div>
));

/**
 * Customer details component
 */
const CustomerDetails = React.memo(({ order }) => (
  <div className="border p-4 rounded-lg print:p-3 print:border-gray-300 print:rounded-none">
    <h2 className="text-lg font-semibold mb-3 border-b pb-2 print:text-base print:mb-2 print:pb-1">
      Customer Details
    </h2>
    <div className="space-y-2 print:space-y-1">
      <CustomerDetail
        label="Name"
        value={order.orders?.profiles?.full_name || "Anonymous"}
      />
      <CustomerDetail
        label="Email"
        value={order.orders?.profiles?.email || "N/A"}
      />
      <CustomerDetail
        label="Phone"
        value={order.orders?.profiles?.phone || "N/A"}
      />
    </div>
  </div>
));

/**
 * Reusable customer detail row
 */
const CustomerDetail = ({ label, value }) => (
  <p className="print:text-sm">
    <span className="font-medium">{label}:</span> {value}
  </p>
);

/**
 * Shipping address component
 */
const ShippingAddress = React.memo(({ address }) => (
  <div className="border p-4 rounded-lg print:p-3 print:border-gray-300 print:rounded-none">
    <h2 className="text-lg font-semibold mb-3 border-b pb-2 print:text-base print:mb-2 print:pb-1">
      Shipping Address
    </h2>
    <div className="text-sm print:text-xs">
      {address.split(", ").map((line, index) => (
        <p key={index}>{line}</p>
      ))}
    </div>
  </div>
));

/**
 * Order items table component
 */
const OrderItemsTable = React.memo(({ items, currency }) => (
  <div className="mb-6 print:mb-4">
    <h2 className="text-lg font-semibold border-b pb-2 mb-4 print:text-base print:pb-1 print:mb-2">
      Order Items
    </h2>
    <table className="w-full border-collapse print:text-xs">
      <TableHeader />
      <tbody>
        {items.map((item, idx) => (
          <OrderItemRow key={item.id || idx} item={item} currency={currency} />
        ))}
      </tbody>
    </table>
  </div>
));

const TableHeader = React.memo(() => (
  <thead>
    <tr className="bg-gray-100 print:bg-gray-100">
      <TableHeaderCell>Product</TableHeaderCell>
      <TableHeaderCell>SKU</TableHeaderCell>
      <TableHeaderCell>Variation</TableHeaderCell>
      <TableHeaderCell align="right">Unit Price</TableHeaderCell>
      <TableHeaderCell align="right">Qty</TableHeaderCell>
      <TableHeaderCell align="right">Total</TableHeaderCell>
    </tr>
  </thead>
));

const TableHeaderCell = ({ children, align = "left" }) => (
  <th className={`text-${align} p-2 border print:p-1 print:border-gray-300`}>
    {children}
  </th>
);

/**
 * Individual order item row
 */
const OrderItemRow = React.memo(({ item, currency }) => {
  const variationText = useVariationText(item.variation_details);

  return (
    <tr className="border-b print:border-gray-300">
      <TableCell>
        {item.listing?.title || item.product_title || "Product"}
      </TableCell>
      <TableCell>{item.product_sku || "-"}</TableCell>
      <TableCell>{variationText}</TableCell>
      <TableCell align="right">
        {formatCurrency(item.unit_price || 0, currency)}
      </TableCell>
      <TableCell align="right">{item.quantity || 1}</TableCell>
      <TableCell align="right">
        {formatCurrency(item.total_price || 0, currency)}
      </TableCell>
    </tr>
  );
});

const TableCell = ({ children, align = "left" }) => (
  <td className={`p-2 border print:p-1 print:border-gray-300 text-${align}`}>
    {children}
  </td>
);

/**
 * Order amounts summary section (shows all amount types)
 */
const OrderAmountsSummary = React.memo(
  ({ subtotal, discount, shipping, tax, total, currency }) => (
    <div className="flex justify-end print:mt-4">
      <div className="w-64 print:w-56 border rounded-lg p-4 print:p-2 bg-gray-50 print:bg-white">
        <SummaryRow label="Subtotal" value={subtotal} currency={currency} />
        <SummaryRow
          label="Discount"
          value={-discount}
          currency={currency}
          isNegative={discount > 0}
        />
        <SummaryRow label="Shipping" value={shipping} currency={currency} />
        <SummaryRow label="Tax" value={tax} currency={currency} />
        <div className="border-t mt-2 pt-2 print:border-gray-300">
          <SummaryRow label="Total" value={total} currency={currency} isBold />
        </div>
      </div>
    </div>
  )
);

const SummaryRow = ({
  label,
  value,
  currency,
  isBold = false,
  isNegative = false,
}) => (
  <div className={`flex justify-between py-2 ${!isBold ? "" : ""}`}>
    <span className={`${isBold ? "font-bold" : "font-medium"} print:text-sm`}>
      {label}:
    </span>
    <span
      className={
        `${isBold ? "font-bold" : ""} print:text-sm ` +
        (isNegative ? "text-red-600" : "")
      }
    >
      {formatCurrency(value, currency)}
    </span>
  </div>
);

/**
 * Invoice footer
 */
const InvoiceFooter = React.memo(() => (
  <div className="mt-8 pt-4 border-t text-center text-xs text-gray-500 print:mt-6 print:pt-2 print:border-gray-300 print:break-before-avoid">
    <p>Thank you for your business!</p>
    <p>SHEconomy | sheconomy.com | {new Date().toLocaleDateString()}</p>
  </div>
));

/**
 * Print styles component
 */
const InvoicePrintStyles = () => (
  <style jsx global>{`
    @media print {
      @page {
        size: A4;
        margin: 10mm;
      }

      body {
        margin: 0;
        padding: 0;
        background: white;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }

      body * {
        visibility: hidden;
      }

      .print-invoice,
      .print-invoice * {
        visibility: visible;
      }

      .print-invoice {
        position: relative;
        width: 100%;
        margin: 0;
        padding: 0;
        background: white;
        page-break-after: avoid;
        page-break-inside: avoid;
      }

      .print-invoice table {
        width: 100%;
        border-collapse: collapse;
        page-break-inside: avoid;
      }

      .print-invoice th,
      .print-invoice td {
        border: 1px solid #ddd !important;
        padding: 4px !important;
      }

      .print-invoice .bg-gray-100 {
        background-color: #f3f4f6 !important;
      }

      .print-invoice h1,
      .print-invoice h2 {
        page-break-after: avoid;
      }

      .print-invoice tr {
        page-break-inside: avoid;
        page-break-after: auto;
      }
    }

    @media screen {
      .print-invoice {
        max-width: 800px;
        margin: 0 auto;
        box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
      }
    }
  `}</style>
);

// ============== Custom Hooks ==============

/**
 * Hook to get the shop name with fallbacks
 */
const useShopName = (order, propShopName) => {
  return React.useMemo(
    () => propShopName || order.shop_name || "Unknown Shop",
    [propShopName, order.shop_name]
  );
};

/**
 * Hook to format order metadata
 */
const useOrderMetadata = (order) => {
  return React.useMemo(
    () => ({
      formattedDate: formatOrderDate(order.created_at),
      orderNumber: order.orders?.order_number || "N/A",
    }),
    [order.created_at, order.orders?.order_number]
  );
};

/**
 * Hook to extract shipping address
 */
const useShippingAddress = (order) => {
  return React.useMemo(() => {
    const addr =
      order.shipping_address ||
      // order_delivery is an array; take the first delivery record if present
      order.order_delivery?.[0]?.delivery_address ||
      order.orders?.shipping_address ||
      order.orders?.addresses ||
      order.orders?.shipping_address_id ||
      null;

    if (!addr) return "N/A";
    if (typeof addr === "string") return addr;

    if (typeof addr === "object" && addr !== null) {
      const fields = [
        addr.name,
        addr.address_line_1 || addr.line1 || addr.address1 || addr.street,
        addr.address_line_2 || addr.line2 || addr.address2,
        addr.city,
        addr.state,
        addr.postal_code || addr.zip,
        addr.country,
      ].filter(Boolean);

      return fields.length > 0
        ? fields.join(", ")
        : Object.values(addr).filter(Boolean).join(", ");
    }

    return "N/A";
  }, [order]);
};

/**
 * Hook to process order items
 */
const useOrderItems = (order) => {
  return React.useMemo(
    () => ({
      orderItems:
        order.order_items && order.order_items.length > 0
          ? order.order_items
          : [order],
      totalAmount: order.total_amount || order.total_price,
    }),
    [order]
  );
};

/**
 * Hook to format variation text
 */
const useVariationText = (variationDetails) => {
  return React.useMemo(() => {
    if (Array.isArray(variationDetails)) {
      return variationDetails
        .map((v) =>
          typeof v === "object"
            ? Object.entries(v)
                .map(([k, val]) => `${k}: ${val}`)
                .join(", ")
            : v
        )
        .join(", ");
    }

    if (typeof variationDetails === "object" && variationDetails !== null) {
      return Object.entries(variationDetails)
        .map(([k, val]) => `${k}: ${val}`)
        .join(", ");
    }

    return variationDetails || "-";
  }, [variationDetails]);
};

// ============== Utility Functions ==============

/**
 * Formats a date string for display
 * @param {string} dateString - ISO date string
 * @returns {string} Formatted date
 */
function formatOrderDate(dateString) {
  if (!dateString) return "N/A";

  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
