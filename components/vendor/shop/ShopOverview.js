"use client";

/**
 * Shop Overview Component
 * Displays shop overview information in vendor dashboard
 */

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Store,
  Eye,
  Package,
  TrendingUp,
  Users,
  MapPin,
  Globe,
  Mail,
  Phone,
  Edit3,
  ExternalLink,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import useShopStore from "@/stores/shopStore";
import { useAuth } from "@/hooks/useAuth";
import {
  formatShopForDisplay,
  getCurrencySymbol,
} from "@/lib/utils/shop-utils";

export default function ShopOverview() {
  const { currentShop, getMyShop, isLoadingShop, error } = useShopStore();
  const { user } = useAuth();

  const [displayShop, setDisplayShop] = useState(null);

  useEffect(() => {
    if (user?.id && !isLoadingShop && !currentShop) {
      getMyShop(user.id);
    }
  }, [user?.id, isLoadingShop, currentShop]);

  useEffect(() => {
    if (currentShop) {
      setDisplayShop(formatShopForDisplay(currentShop));
    }
  }, [currentShop]);

  if (isLoadingShop) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Store className="w-5 h-5" />
            <CardTitle>My Shop</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Store className="w-5 h-5" />
            <CardTitle>My Shop</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <div className="text-red-600 mb-2">Error loading shop</div>
            <p className="text-sm text-gray-600">{error}</p>
            <Button
              onClick={() => getMyShop(user?.id)}
              variant="outline"
              size="sm"
              className="mt-3"
            >
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!displayShop) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Store className="w-5 h-5" />
            <CardTitle>My Shop</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <Store className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 mb-4">No shop found</p>
            <Link href="/basic-shop">
              <Button>Create Shop</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  const currencySymbol = getCurrencySymbol(displayShop.currency);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Store className="w-5 h-5" />
            <CardTitle>My Shop</CardTitle>
          </div>
          <Link href="/vendor/shop">
            <Button variant="outline" size="sm">
              <Edit3 className="w-4 h-4 mr-1" />
              Manage
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Shop Header */}
        <div className="flex items-start space-x-3">
          <Avatar className="w-12 h-12">
            <AvatarImage src={displayShop.logoUrl} alt={displayShop.name} />
            <AvatarFallback>
              {displayShop.name.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2">
              <h3 className="font-semibold text-lg truncate">
                {displayShop.name}
              </h3>
              <Badge variant={displayShop.verified ? "default" : "secondary"}>
                {displayShop.verified ? "Verified" : "Pending"}
              </Badge>
            </div>
            {displayShop.description && (
              <p className="text-sm text-gray-600 line-clamp-2 mt-1">
                {displayShop.description}
              </p>
            )}
          </div>
        </div>


        {/* Categories */}
        {displayShop.categories && displayShop.categories.length > 0 && (
          <div>
            <div className="flex flex-wrap gap-1">
              {displayShop.categories.slice(0, 3).map((category, index) => (
                <Badge key={index} variant="outline" className="text-xs">
                  {category}
                </Badge>
              ))}
              {displayShop.categories.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{displayShop.categories.length - 3} more
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Contact Info */}
        <div className="space-y-2 text-sm">
          {displayShop.email && (
            <div className="flex items-center space-x-2 text-gray-600">
              <Mail className="w-4 h-4" />
              <span className="truncate">{displayShop.email}</span>
            </div>
          )}
          {displayShop.phoneNumber && (
            <div className="flex items-center space-x-2 text-gray-600">
              <Phone className="w-4 h-4" />
              <span>{displayShop.phoneNumber}</span>
            </div>
          )}
          {displayShop.websiteUrl && (
            <div className="flex items-center space-x-2 text-gray-600">
              <Globe className="w-4 h-4" />
              <a
                href={displayShop.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline flex items-center"
              >
                Visit Website
                <ExternalLink className="w-3 h-3 ml-1" />
              </a>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="pt-2 border-t">
          <Link href="/vendor/shop">
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-between"
            >
              <span>View Full Shop Details</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
