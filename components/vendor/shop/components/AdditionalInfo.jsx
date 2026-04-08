import { Hash } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdditionalInfo({ shop }) {
  if (!shop.metadata || Object.keys(shop.metadata).length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center text-lg">
          <Hash className="w-5 h-5 mr-2 text-gray-600" />
          Additional Information
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {Object.entries(shop.metadata).map(([key, value]) => (
            <div
              key={key}
              className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
            >
              <span className="text-sm font-medium text-gray-600 capitalize">
                {key.replace(/_/g, " ")}
              </span>
              <span
                className="text-sm font-medium text-gray-900 max-w-32 truncate"
                title={String(value)}
              >
                {typeof value === "string" ? value : JSON.stringify(value)}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
