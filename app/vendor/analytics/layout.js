/**
 * Vendor Sales Layout
 * Layout wrapper for vendor sales pages
 */

export const metadata = {
  title: "Sales Analytics - Vendor Dashboard",
  description: "Comprehensive sales analytics and insights for your shop",
};

export default function VendorSalesLayout({ children }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">{children}</div>
    </div>
  );
}
