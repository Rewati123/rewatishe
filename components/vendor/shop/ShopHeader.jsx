import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Shield, Clock, Activity } from "lucide-react";

export default function ShopHeader({ shop }) {
  return (
    <Card className="overflow-hidden">
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 border-b border-gray-200">
        <div className="flex items-start space-x-6">
          <Avatar className="w-24 h-24 border-4 border-white shadow-md">
            <AvatarImage src={shop.logoUrl} alt={shop.name} />
            <AvatarFallback className="text-xl font-bold bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
              {shop.name.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 space-y-3 min-w-0">
            <div className="flex items-center flex-wrap gap-3">
              <h1 className="text-3xl font-semibold text-gray-900 truncate">
                {shop.name}
              </h1>

              <div className="flex items-center gap-3 flex-wrap">
                <Badge
                  variant={shop.verified ? "default" : "secondary"}
                  className="flex items-center gap-1"
                >
                  {shop.verified ? (
                    <>
                      <Shield className="w-4 h-4" />
                      Verified
                    </>
                  ) : (
                    <>
                      <Clock className="w-4 h-4" />
                      Pending
                    </>
                  )}
                </Badge>

                <Badge
                  variant={shop.isActive ? "default" : "destructive"}
                  className="flex items-center gap-1"
                >
                  <Activity className="w-4 h-4" />
                  {shop.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
            </div>

            {shop.description && (
              <p className="text-gray-700 leading-relaxed max-w-3xl whitespace-pre-line break-words">
                {shop.description}
              </p>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
