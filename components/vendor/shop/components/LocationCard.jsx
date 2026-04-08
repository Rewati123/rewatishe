import { MapPin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function LocationCard({ shop }) {
  if (!shop.address) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center text-lg">
          <MapPin className="w-5 h-5 mr-2 text-red-600" />
          Location
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="p-4 bg-gray-50 rounded-lg space-y-1">
          <p className="font-medium text-gray-900">{shop.address.line1}</p>
          {shop.address.line2 && (
            <p className="text-gray-700">{shop.address.line2}</p>
          )}
          <p className="text-gray-700">
            {shop.address.city}, {shop.address.state} {shop.address.postalCode}
          </p>
          <p className="text-gray-600 font-medium">{shop.address.country}</p>
        </div>
      </CardContent>
    </Card>
  );
}
