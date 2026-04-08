import { useState } from "react";
import { ShoppingCart, Download, Calendar, Plus, Minus } from "lucide-react";
import { useCartActions, useProductCartItem } from "@/stores/orders/cartStore";
import BookingModal from "@/components/booking/BookingModal";
import { formatButtonText } from "@/lib/utils/case-converter";

/**
 * Reusable Cart Button Component
 * Handles add to cart, buy now, and booking functionality for all listing types
 *
 * @param {Object} props
 * @param {Object} props.product - Product/listing data
 * @param {string} props.product.id - Listing ID
 * @param {string} props.product.listing_type - Type: 'physical', 'digital', or 'service'
 * @param {string} props.product.title - Product title
 * @param {number} props.product.price - Base product price
 * @param {Object} props.product.shops - Shop information
 * @param {Object} props.selectedVariant - Currently selected variant (optional)
 * @param {number} props.currentPrice - Calculated price with variant adjustments
 * @param {Object} props.primaryImage - Primary product image
 * @param {string} props.size - Button size: 'sm', 'md', 'lg' (default: 'md')
 * @param {string} props.className - Additional CSS classes
 * @param {Function} props.onSuccess - Callback after successful cart operation
 */
export default function CartButton({
  product,
  selectedVariant = null,
  currentPrice = null,
  primaryImage = null,
  size = "md",
  className = "",
  onSuccess = null,
}) {
  // OPTIMIZED: Only get actions (prevents re-renders from cart state changes)
  const { addToCart, updateItemQuantity, removeItem } = useCartActions();

  // OPTIMIZED: Only subscribe to THIS product's cart item
  const cartItem = useProductCartItem(product.id, selectedVariant?.id);

  const [showBookingModal, setShowBookingModal] = useState(false);

  const quantity = cartItem?.quantity || 0;

  // Calculate final price
  const finalPrice = currentPrice || parseFloat(product.price);

  // Size classes
  const sizeClasses = {
    sm: "py-1.5 px-2 text-xs",
    md: "py-2 px-3 text-xs",
    lg: "py-3 px-4 text-sm",
  };

  const iconSizes = {
    sm: "w-3 h-3",
    md: "w-3 h-3",
    lg: "w-4 h-4",
  };

  // Handle add to cart
  const handleAddToCart = async () => {
    console.log("🔵 CartButton: Add to Cart clicked", {
      productId: product.id,
      productTitle: product.title,
      listingType: product.listing_type,
      variantId: selectedVariant?.id || null,
      variantName: selectedVariant?.variation_name,
      variantValue: selectedVariant?.variation_value,
      finalPrice,
      shopId: product.shops?.id,
      shopName: product.shops?.shop_name,
      timestamp: new Date().toISOString(),
    });

    console.log(
      "🔵 CartButton: Calling addToCart from store for product:",
      product.id
    );

    await addToCart(product.id, selectedVariant?.id || null, 1, {
      price: finalPrice,
      title: product.title,
      image_url: primaryImage?.image_url,
      shop_name: product.shops?.shop_name,
      shop_id: product.shops?.id,
      variant_name: selectedVariant?.variation_name,
      variant_value: selectedVariant?.variation_value,
    });

    console.log("🔵 CartButton: addToCart completed");

    if (onSuccess) {
      console.log("🔵 CartButton: Calling onSuccess callback");
      onSuccess({ action: "add", product, variant: selectedVariant });
    }
  };

  // Handle buy now (for digital products)
  const handleBuyNow = async () => {
    console.log("🔵 CartButton: Buy Now clicked (Digital Product)", {
      productId: product.id,
      productTitle: product.title,
      finalPrice,
      timestamp: new Date().toISOString(),
    });

    console.log("🔵 CartButton: Calling addToCart from store...");

    await addToCart(product.id, selectedVariant?.id || null, 1, {
      price: finalPrice,
      title: product.title,
      image_url: primaryImage?.image_url,
      shop_name: product.shops?.shop_name,
      shop_id: product.shops?.id,
      variant_name: selectedVariant?.variation_name,
      variant_value: selectedVariant?.variation_value,
    });

    console.log("🔵 CartButton: Buy Now completed");

    if (onSuccess) {
      console.log("🔵 CartButton: Calling onSuccess callback");
      onSuccess({ action: "buy_now", product, variant: selectedVariant });
    }
  };

  // Handle booking (for services)
  const handleBookNow = () => {
    console.log("🔵 CartButton: Book Now clicked (Service)", {
      productId: product.id,
      productTitle: product.title,
      isOnline: product.is_online,
      timestamp: new Date().toISOString(),
    });
    setShowBookingModal(true);
  };

  const handleBookingConfirm = async (bookingDetails) => {
    console.log("🔵 CartButton: Booking confirmed", {
      productId: product.id,
      bookingDetails,
      timestamp: new Date().toISOString(),
    });

    console.log(
      "🔵 CartButton: Calling addToCart from store with booking details..."
    );

    await addToCart(product.id, selectedVariant?.id || null, 1, {
      price: finalPrice,
      title: product.title,
      image_url: primaryImage?.image_url,
      shop_name: product.shops?.shop_name,
      shop_id: product.shops?.id,
      variant_name: selectedVariant?.variation_name,
      variant_value: selectedVariant?.variation_value,
      bookingDetails,
    });

    console.log("🔵 CartButton: Booking added to cart successfully");
    setShowBookingModal(false);

    if (onSuccess) {
      console.log("🔵 CartButton: Calling onSuccess callback");
      onSuccess({
        action: "book",
        product,
        variant: selectedVariant,
        bookingDetails,
      });
    }
  };

  // Handle quantity increment
  const handleIncrement = async () => {
    console.log("🔵 CartButton: Increment clicked", {
      cartItemId: cartItem?.id,
      currentQuantity: quantity,
      newQuantity: quantity + 1,
      productId: product.id,
      timestamp: new Date().toISOString(),
    });

    if (cartItem) {
      console.log("🔵 CartButton: Calling updateItemQuantity from store...");
      await updateItemQuantity(cartItem.id, quantity + 1);
      console.log("🔵 CartButton: Quantity updated successfully");

      if (onSuccess) {
        console.log("🔵 CartButton: Calling onSuccess callback");
        onSuccess({ action: "increment", product, variant: selectedVariant });
      }
    } else {
      console.warn("⚠️ CartButton: No cart item found for increment");
    }
  };

  // Handle quantity decrement
  const handleDecrement = async () => {
    console.log("🔵 CartButton: Decrement clicked", {
      cartItemId: cartItem?.id,
      currentQuantity: quantity,
      willRemove: quantity <= 1,
      productId: product.id,
      timestamp: new Date().toISOString(),
    });

    if (cartItem) {
      if (quantity <= 1) {
        console.log("🔵 CartButton: Quantity is 1, removing item from cart...");
        await removeItem(cartItem.id);
        console.log("🔵 CartButton: Item removed successfully");

        if (onSuccess) {
          console.log("🔵 CartButton: Calling onSuccess callback (remove)");
          onSuccess({ action: "remove", product, variant: selectedVariant });
        }
      } else {
        console.log("🔵 CartButton: Calling updateItemQuantity from store...");
        await updateItemQuantity(cartItem.id, quantity - 1);
        console.log("🔵 CartButton: Quantity decreased successfully");

        if (onSuccess) {
          console.log("🔵 CartButton: Calling onSuccess callback (decrement)");
          onSuccess({ action: "decrement", product, variant: selectedVariant });
        }
      }
    } else {
      console.warn("⚠️ CartButton: No cart item found for decrement");
    }
  };

  // Physical Product Button
  if (product.listing_type === "physical") {
    if (quantity > 0) {
      return (
        <div
          className={`w-full flex items-center bg-gradient-to-r from-brand to-brand-600 rounded-lg overflow-hidden shadow-md ${className}`}
        >
          <button
            onClick={handleDecrement}
            className={`flex-1 text-white hover:bg-brand-700 transition-colors flex items-center justify-center ${sizeClasses[size]}`}
          >
            <Minus className={iconSizes[size]} />
          </button>
          <div
            className={`bg-white text-brand font-semibold min-w-[40px] text-center ${sizeClasses[size]}`}
          >
            {quantity}
          </div>
          <button
            onClick={handleIncrement}
            className={`flex-1 text-white hover:bg-brand-700 transition-colors flex items-center justify-center ${sizeClasses[size]}`}
          >
            <Plus className={iconSizes[size]} />
          </button>
        </div>
      );
    }

    return (
      <button
        onClick={handleAddToCart}
        className={`w-full bg-gradient-to-r from-brand to-brand-600 text-white rounded-lg font-semibold hover:from-brand-600 hover:to-brand-700 transform hover:scale-105 transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-1.5 ${sizeClasses[size]} ${className}`}
      >
        <ShoppingCart className={iconSizes[size]} />
        {formatButtonText("Add to Cart")}
      </button>
    );
  }

  // Digital Product Button
  if (product.listing_type === "digital") {
    return (
      <button
        onClick={quantity > 0 ? undefined : handleBuyNow}
        disabled={quantity > 0}
        className={`w-full rounded-lg font-semibold flex items-center justify-center gap-1.5 ${
          quantity > 0
            ? "bg-gray-400 text-white cursor-not-allowed"
            : "bg-gradient-to-r from-pink-600 to-pink-700 text-white hover:from-pink-700 hover:to-pink-800 transform hover:scale-105 transition-all duration-200 shadow-md hover:shadow-lg"
        } ${sizeClasses[size]} ${className}`}
      >
        <Download className={iconSizes[size]} />
        {quantity > 0
          ? formatButtonText("In Cart")
          : formatButtonText("Buy Now")}
      </button>
    );
  }

  // Service Booking Button
  if (product.listing_type === "service") {
    return (
      <>
        <button
          onClick={quantity > 0 ? undefined : handleBookNow}
          className={`w-full rounded-lg font-semibold transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-1.5 ${
            quantity > 0
              ? "bg-green-500 text-white cursor-default"
              : "bg-gradient-to-r from-green-600 to-green-700 text-white hover:from-green-700 hover:to-green-800 transform hover:scale-105"
          } ${sizeClasses[size]} ${className}`}
        >
          <Calendar className={iconSizes[size]} />
          {quantity > 0
            ? formatButtonText("Booked")
            : formatButtonText("Book Now")}
        </button>

        <BookingModal
          product={product}
          isOpen={showBookingModal}
          onClose={() => setShowBookingModal(false)}
          onBook={handleBookingConfirm}
        />
      </>
    );
  }

  // Default fallback
  return null;
}
