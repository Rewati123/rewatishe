import { Store } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function CategoriesCard({ shop }) {
  if (!shop.categories || shop.categories.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center text-lg">
          <Store className="w-5 h-5 mr-2 text-purple-600" />
          Categories
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-2">
          {shop.categories.map((category, index) => (
            <Badge
              key={index}
              variant="outline"
              className="justify-center py-2 px-3 text-sm hover:bg-purple-50 hover:border-purple-200 transition-colors"
            >
              {category}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
