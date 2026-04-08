"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { 
  MoreHorizontal, 
  Edit, 
  Eye, 
  Clock, 
  Package, 
  Star,
  TrendingUp,
  AlertTriangle,
  Download,
  Calendar
} from "lucide-react";
import { LISTING_TYPE_OPTIONS } from "@/lib/utils/listing-utils";
import { getCurrentShopUtils } from "@/lib/utils/currentShopUtils";

/**
 * Listing Card Component
 * Displays individual listing information in a card format
 */
export default function ListingCard({ 
  listing, 
  shopUtils, 
  onEdit, 
  onDelete, 
  onToggleStatus,
  onViewDetails 
}) {
  const [isLoading, setIsLoading] = useState(false);

  // Get type info for styling
  const typeInfo = LISTING_TYPE_OPTIONS.find(option => option.value === listing.listing_type) || {};
  
  // Get primary image
  const primaryImage = listing.listing_images?.find(img => img.is_primary) || listing.listing_images?.[0];

  // Handle action with loading state
  const handleAction = async (action) => {
    setIsLoading(true);
    try {
      await action();
    } finally {
      setIsLoading(false);
    }
  };

  // Get status info
  const getStatusInfo = (status) => {
    switch (status) {
      case 'active':
        return { color: 'green', label: 'Active', icon: TrendingUp };
      case 'paused':
        return { color: 'yellow', label: 'Paused', icon: Clock };
      case 'draft':
        return { color: 'gray', label: 'Draft', icon: Edit };
      case 'sold_out':
        return { color: 'red', label: 'Sold Out', icon: AlertTriangle };
      default:
        return { color: 'gray', label: status, icon: Package };
    }
  };

  const statusInfo = getStatusInfo(listing.listing_status);
  const StatusIcon = statusInfo.icon;

  // Get stock info for physical products
  const getStockInfo = () => {
    if (listing.listing_type !== 'physical') return null;
    
    const stock = listing.stock || listing.quantity || 0;
    if (stock === 0) {
      return { level: 'out', color: 'red', text: 'Out of Stock' };
    } else if (stock < 5) {
      return { level: 'low', color: 'orange', text: `${stock} left` };
    } else if (stock < 20) {
      return { level: 'medium', color: 'yellow', text: `${stock} in stock` };
    } else {
      return { level: 'good', color: 'green', text: `${stock} in stock` };
    }
  };

  const stockInfo = getStockInfo();

  return (
    <Card className="hover:shadow-md transition-all duration-200 group">
      <CardContent className="p-4">
        <div className="flex items-start space-x-4">
          {/* Product Image */}
          <div className="relative flex-shrink-0">
            <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100">
              {primaryImage?.image_url ? (
                <img 
                  src={primaryImage.image_url} 
                  alt={listing.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  <span className="text-2xl">{typeInfo.icon || "📦"}</span>
                </div>
              )}
            </div>
            
            {/* Type Badge */}
            <Badge 
              className={`absolute -top-2 -right-2 ${typeInfo.bgColor} ${typeInfo.textColor} border-0 text-xs px-1 py-0`}
            >
              {typeInfo.icon}
            </Badge>
          </div>

          {/* Product Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                {/* Title and Price */}
                <h4 className="font-semibold text-gray-900 truncate group-hover:text-blue-600 transition-colors">
                  {listing.title}
                </h4>
                <p className="text-lg font-bold text-gray-900 mt-1">
                  {shopUtils?.formatAmount(listing.price) || `$${listing.price}`}
                </p>

                {/* Badges */}
                <div className="flex items-center space-x-2 mt-2 flex-wrap gap-y-1">
                  <Badge 
                    variant="secondary"
                    className={`bg-${statusInfo.color}-100 text-${statusInfo.color}-800 border-0`}
                  >
                    <StatusIcon className="w-3 h-3 mr-1" />
                    {statusInfo.label}
                  </Badge>

                  {listing.is_featured && (
                    <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 border-0">
                      <Star className="w-3 h-3 mr-1" />
                      Featured
                    </Badge>
                  )}

                  {stockInfo && (
                    <Badge 
                      variant="secondary"
                      className={`bg-${stockInfo.color}-100 text-${stockInfo.color}-800 border-0`}
                    >
                      {stockInfo.text}
                    </Badge>
                  )}
                </div>

                {/* Additional Info */}
                <div className="mt-2 text-sm text-gray-500 space-y-1">
                  {listing.listing_type === 'service' && listing.booking_duration_minutes && (
                    <div className="flex items-center space-x-1">
                      <Clock className="w-4 h-4" />
                      <span>{listing.booking_duration_minutes} minutes</span>
                    </div>
                  )}
                  
                  {listing.listing_type === 'digital' && listing.digital_file_size && (
                    <div className="flex items-center space-x-1">
                      <Download className="w-4 h-4" />
                      <span>{(listing.digital_file_size / (1024 * 1024)).toFixed(1)} MB</span>
                    </div>
                  )}

                  {listing.created_at && (
                    <div className="flex items-center space-x-1">
                      <Calendar className="w-4 h-4" />
                      <span>Created {new Date(listing.created_at).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                    disabled={isLoading}
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {onViewDetails && (
                    <DropdownMenuItem onClick={() => onViewDetails(listing)}>
                      <Eye className="w-4 h-4 mr-2" />
                      View Details
                    </DropdownMenuItem>
                  )}
                  
                  {onEdit && (
                    <DropdownMenuItem onClick={() => handleAction(() => onEdit(listing))}>
                      <Edit className="w-4 h-4 mr-2" />
                      Edit
                    </DropdownMenuItem>
                  )}
                  
                  {onToggleStatus && (
                    <DropdownMenuItem onClick={() => handleAction(() => onToggleStatus(listing))}>
                      {listing.listing_status === 'active' ? (
                        <>
                          <Clock className="w-4 h-4 mr-2" />
                          Pause
                        </>
                      ) : (
                        <>
                          <TrendingUp className="w-4 h-4 mr-2" />
                          Activate
                        </>
                      )}
                    </DropdownMenuItem>
                  )}
                  
                  {onDelete && (
                    <DropdownMenuItem 
                      onClick={() => handleAction(() => onDelete(listing))}
                      className="text-red-600 focus:text-red-600"
                    >
                      <Package className="w-4 h-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Performance Metrics (placeholder - would come from analytics) */}
        {listing.listing_status === 'active' && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-xs text-gray-500">Views</p>
                <p className="text-sm font-semibold text-gray-900">-</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Orders</p>
                <p className="text-sm font-semibold text-gray-900">-</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Revenue</p>
                <p className="text-sm font-semibold text-gray-900">-</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
