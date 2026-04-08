import { Building } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrencySymbol } from "@/lib/utils/shop-utils";

export default function BusinessDetails({ shop }) {
  const currencySymbol = getCurrencySymbol(shop.currency);

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center text-lg">
          <Building className="w-5 h-5 mr-2 text-indigo-600" />
          Business Details
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-sm font-medium text-gray-600">Currency</span>
            <span className="text-sm font-bold text-gray-900">
              {currencySymbol} ({shop.currency})
            </span>
          </div>

          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-sm font-medium text-gray-600">Shop ID</span>
            <code className="text-sm font-mono bg-white px-2 py-1 rounded border">
              {shop.id}
            </code>
          </div>

          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-sm font-medium text-gray-600">Created</span>
            <span className="text-sm font-medium text-gray-900">
              {new Date(shop.createdAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>

          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-sm font-medium text-gray-600">
              Last Updated
            </span>
            <span className="text-sm font-medium text-gray-900">
              {new Date(shop.updatedAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
