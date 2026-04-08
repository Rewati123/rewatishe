'use client';

import { Button } from '@/components/ui/button';
import { Heart, ShoppingCart, Calendar } from 'lucide-react';

const MobileActionBar = ({
  type,
  price,
  originalPrice,
  isWishlisted = false,
  onWishlistToggle,
  onAddToCart,
  onBuyNow,
  onBook,
  disabled = false
}) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 shadow-lg md:hidden">
      <div className="flex items-center p-4 gap-3">
        {/* Price Section */}
        <div className="flex-1">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-gray-900">{price}</span>
            {originalPrice && (
              <span className="text-sm text-gray-500 line-through">{originalPrice}</span>
            )}
          </div>
          {type === 'service' && (
            <p className="text-xs text-gray-600">Service fee</p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {/* Wishlist */}
          <Button
            variant="outline"
            size="sm"
            className="p-2 border-gray-300"
            onClick={onWishlistToggle}
            disabled={disabled}
          >
            <Heart
              className={`w-5 h-5 ${isWishlisted ? 'fill-red-500 text-red-500' : 'text-gray-600'}`}
            />
          </Button>

          {type === 'product' ? (
            <>
              {/* Add to Cart */}
              <Button
                variant="outline"
                size="sm"
                className="px-4 border-orange-500 text-orange-500 hover:bg-orange-50"
                onClick={onAddToCart}
                disabled={disabled}
              >
                <ShoppingCart className="w-4 h-4 mr-1" />
                Cart
              </Button>

              {/* Buy Now */}
              <Button
                size="sm"
                className="px-6 bg-orange-500 hover:bg-orange-600 text-white"
                onClick={onBuyNow}
                disabled={disabled}
              >
                Buy Now
              </Button>
            </>
          ) : (
            <>
              {/* Book Now */}
              <Button
                size="sm"
                className="px-6 bg-blue-500 hover:bg-blue-600 text-white"
                onClick={onBook}
                disabled={disabled}
              >
                <Calendar className="w-4 h-4 mr-1" />
                Book Now
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default MobileActionBar;
