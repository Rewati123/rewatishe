'use client';

import { Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function InfiniteScrollStatus({ 
  loading = false, 
  hasMore = true, 
  error = null, 
  totalLoaded = 0,
  itemType = 'products'
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-6">
        <div className="flex items-center space-x-2">
          <Loader2 className="w-4 h-4 animate-spin text-brand" />
          <span className="text-sm text-gray-600">Loading more {itemType}...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-6">
        <div className="flex items-center space-x-2 text-red-500">
          <AlertCircle className="w-4 h-4" />
          <span className="text-sm">Failed to load more {itemType}</span>
        </div>
      </div>
    );
  }

  if (!hasMore && totalLoaded > 0) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="flex flex-col items-center space-y-2">
          <div className="flex items-center space-x-2 text-green-600">
            <CheckCircle className="w-5 h-5" />
            <span className="text-sm font-medium">All {itemType} loaded!</span>
          </div>
          <Badge variant="secondary" className="text-xs">
            {totalLoaded} {itemType} total
          </Badge>
        </div>
      </div>
    );
  }

  if (!hasMore && totalLoaded === 0) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-3 bg-gray-100 rounded-full flex items-center justify-center">
            <AlertCircle className="w-6 h-6 text-gray-400" />
          </div>
          <p className="text-sm text-gray-500">No {itemType} found</p>
        </div>
      </div>
    );
  }

  return null;
}
