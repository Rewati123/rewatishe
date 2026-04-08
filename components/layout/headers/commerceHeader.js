// "use client";

// import { useState, useEffect, useCallback } from "react";
// import { Button } from "@/components/ui/button";
// import {
//   Search,
//   Filter,
//   ScanLine,
//   Heart,
//   ShoppingCart,
//   MapPin,
//   Bell,
//   ChevronDown,
// } from "lucide-react";
// import { Badge } from "@/components/ui/badge";
// import GlobalSearchBar from "@/components/search/GlobalSearchBar";
// import CartSidebar from "@/components/cart/CartSidebar";
// import WishlistSidebar from "@/components/wishlist-sidebar";
// import NotificationSidebar from "@/components/notification-sidebar";
// import LoginModal from "@/components/login-modal";
// import UserMenu from "@/components/user-menu";
// import { useAuth } from "@/hooks/useAuth";
// import { useUnreadCounts } from "@/stores/realtime-store-provider";
// import { useInAppNotifications } from "@/hooks/useInAppNotifications";
// import { useCartStore, useCartItemCount } from "@/stores/orders/cartStore";
// import useAuthStore from "@/stores/authStore";

// const CommerceHeader = ({
//   searchQuery = "",
//   onSearch,
//   onFilterOpen,
//   onLocationSelect,
//   onScanQR,
//   selectedLocation = "Select Location",
// }) => {
//   const [localSearchQuery, setLocalSearchQuery] = useState(searchQuery);
//   const [isSearchFocused, setIsSearchFocused] = useState(false);
//   const [showLoginModal, setShowLoginModal] = useState(false);
//   const [showCartSidebar, setShowCartSidebar] = useState(false);
//   const [showWishlistSidebar, setShowWishlistSidebar] = useState(false);
//   const [showNotificationSidebar, setShowNotificationSidebar] = useState(false);
//   const [showAccountDropdown, setShowAccountDropdown] = useState(false);

//   // CRITICAL FIX: State to track hydration
//   const [isHydrated, setIsHydrated] = useState(false);

//   const { isAuthenticated, isLoading } = useAuth();
//   const unreadCounts = useUnreadCounts();
//   const { unreadCount: inAppNotificationCount } = useInAppNotifications();

//   // FIXED: Use the selector hook that's already optimized in your store
//   const cartItemCount = useCartItemCount();

//   // Get only what we need from the store
//   const cart = useCartStore((state) => state.cart);
//   const cartIsLoading = useCartStore((state) => state.isLoading);
//   const initializeCart = useCartStore((state) => state.initializeCart);
//   const refreshCart = useCartStore((state) => state.refreshCart);

//   // Wishlist - using 0 as placeholder
//   const wishlistItemCount = 0; // TODO: wire from wishlist store

//   // Notification count
//   const notificationCount =
//     inAppNotificationCount !== undefined
//       ? inAppNotificationCount
//       : unreadCounts.notifications || 0;

//   // CRITICAL FIX: Handle hydration for Zustand persist
//   useEffect(() => {
//     setIsHydrated(true);
//   }, []);

//   // Debug logging
//   useEffect(() => {
//     if (isHydrated) {
//       console.log("🔍 CommerceHeader counts (after hydration):", {
//         cartItemCount,
//         cartId: cart?.id,
//         cartItemsLength: cart?.items?.length,
//         notificationCount,
//         wishlistItemCount,
//         isHydrated,
//       });
//     }
//   }, [
//     cartItemCount,
//     cart?.id,
//     cart?.items?.length,
//     notificationCount,
//     wishlistItemCount,
//     isHydrated,
//   ]);

//   // Initialize cart on mount
//   useEffect(() => {
//     if (!isHydrated) return; // Wait for hydration

//     const loadCart = async () => {
//       const userId = useAuthStore.getState().user?.id || null;

//       console.log("🛒 CommerceHeader: Initializing cart on mount...", {
//         hasCart: !!cart,
//         cartIsLoading,
//         isAuthenticated,
//         userId,
//         currentCartItemCount: cartItemCount,
//       });

//       if (!cart && !cartIsLoading) {
//         console.log("🛒 CommerceHeader: No cart found, initializing...", {
//           userId,
//         });
//         await initializeCart(userId);
//       } else if (cart && !cartIsLoading) {
//         console.log("🛒 CommerceHeader: Cart exists, refreshing...");
//         await refreshCart();
//       }
//     };

//     const timer = setTimeout(loadCart, 150);
//     return () => clearTimeout(timer);
//   }, [isAuthenticated, isHydrated]); // Add isHydrated to dependencies

//   // Memoized callbacks
//   const handleCloseLoginModal = useCallback(() => setShowLoginModal(false), []);
//   const handleCloseCartSidebar = useCallback(
//     () => setShowCartSidebar(false),
//     []
//   );
//   const handleCloseNotificationSidebar = useCallback(
//     () => setShowNotificationSidebar(false),
//     []
//   );
//   const handleCloseWishlistSidebar = useCallback(
//     () => setShowWishlistSidebar(false),
//     []
//   );

//   const handleSearchSubmit = () => {
//     if (localSearchQuery.trim()) {
//       onSearch?.(localSearchQuery.trim());
//     }
//   };

//   const handleKeyDown = (e) => {
//     if (e.key === "Enter") {
//       handleSearchSubmit();
//     }
//   };

//   // CRITICAL FIX: Don't render counts until hydrated to avoid hydration mismatch
//   const displayCartCount = isHydrated ? cartItemCount : 0;
//   const displayNotificationCount = isHydrated ? notificationCount : 0;
//   const displayWishlistCount = isHydrated ? wishlistItemCount : 0;

//   return (
//     <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
//       {/* Top Row - Location and Actions */}
//       <div className="flex items-center justify-between h-12 px-4 border-b border-gray-100">
//         <div className="flex items-center gap-2 flex-1">
//           <Button
//             variant="ghost"
//             size="sm"
//             onClick={onLocationSelect}
//             className="flex items-center gap-1 text-sm font-medium max-w-48 justify-start p-2"
//           >
//             <MapPin className="w-4 h-4 text-blue-600" />
//             <span className="truncate">{selectedLocation}</span>
//           </Button>
//         </div>

//         <div className="flex items-center gap-1">
//           {/* QR Scanner */}
//           <Button
//             variant="ghost"
//             size="sm"
//             onClick={onScanQR}
//             className="p-2 hover:bg-gray-100"
//           >
//             <ScanLine className="w-5 h-5" />
//           </Button>

//           {/* Wishlist */}
//           <Button
//             variant="ghost"
//             size="sm"
//             onClick={() => setShowWishlistSidebar(true)}
//             className="p-2 hover:bg-gray-100 relative"
//           >
//             <Heart className="w-5 h-5" />
//             {displayWishlistCount > 0 && (
//               <Badge
//                 variant="destructive"
//                 className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
//               >
//                 {displayWishlistCount > 99 ? "99+" : displayWishlistCount}
//               </Badge>
//             )}
//           </Button>

//           {/* Cart */}
//           <Button
//             variant="ghost"
//             size="sm"
//             onClick={() => setShowCartSidebar(true)}
//             className="p-2 hover:bg-gray-100 relative"
//           >
//             <ShoppingCart className="w-5 h-5" />
//             {displayCartCount > 0 && (
//               <Badge
//                 variant="destructive"
//                 className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
//               >
//                 {displayCartCount > 99 ? "99+" : displayCartCount}
//               </Badge>
//             )}
//           </Button>

//           {/* Notifications */}
//           <Button
//             variant="ghost"
//             size="sm"
//             onClick={() => setShowNotificationSidebar(true)}
//             className="p-2 hover:bg-gray-100 relative"
//           >
//             <Bell className="w-5 h-5" />
//             {displayNotificationCount > 0 && (
//               <Badge
//                 variant="destructive"
//                 className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
//               >
//                 {displayNotificationCount > 99
//                   ? "99+"
//                   : displayNotificationCount}
//               </Badge>
//             )}
//           </Button>

//           {/* Auth Section */}
//           {!isAuthenticated ? (
//             <div className="relative">
//               <button
//                 onClick={() => setShowAccountDropdown(!showAccountDropdown)}
//                 className="text-sm hover:bg-muted/50 flex flex-col items-start leading-tight p-2 rounded-lg transition-all duration-200 min-w-0"
//                 disabled={isLoading}
//               >
//                 <span className="text-xs text-muted-foreground">
//                   Hello, sign in
//                 </span>
//                 <div className="flex items-center gap-1">
//                   <span className="font-semibold text-foreground text-xs truncate">
//                     Account
//                   </span>
//                   <ChevronDown
//                     className={`h-3 w-3 transition-transform duration-200 ${
//                       showAccountDropdown ? "rotate-180" : ""
//                     }`}
//                   />
//                 </div>
//               </button>

//               {showAccountDropdown && (
//                 <>
//                   <div
//                     className="fixed inset-0 z-40"
//                     onClick={() => setShowAccountDropdown(false)}
//                   />
//                   <div className="absolute right-0 top-full mt-2 w-80 bg-white border rounded-lg shadow-xl z-50 overflow-hidden">
//                     <div className="p-6">
//                       <div className="text-center mb-6">
//                         <h3 className="text-lg font-semibold mb-1 text-gray-900">
//                           Welcome To SHEconomy
//                         </h3>
//                         <p className="text-sm text-gray-600">
//                           Sign In To Access Your Account
//                         </p>
//                       </div>
//                       <div className="space-y-4">
//                         <button
//                           onClick={() => {
//                             setShowAccountDropdown(false);
//                             setShowLoginModal(true);
//                           }}
//                           className="w-full h-12 bg-gradient-to-r from-[#D21361] to-[#B8114E] hover:from-[#B8114E] hover:to-[#9E0F42] text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
//                         >
//                           Sign In
//                         </button>
//                         <div className="text-center">
//                           <p className="text-sm text-gray-600 mb-3">
//                             New To SHEconomy?
//                           </p>
//                           <button
//                             onClick={() => {
//                               setShowAccountDropdown(false);
//                               setShowLoginModal(true);
//                             }}
//                             className="w-full h-12 border-2 border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold rounded-lg transition-all duration-200"
//                           >
//                             Create Account
//                           </button>
//                         </div>
//                       </div>
//                     </div>
//                   </div>
//                 </>
//               )}
//             </div>
//           ) : (
//             <UserMenu />
//           )}
//         </div>
//       </div>

//       {/* Bottom Row - Search and Filter */}
//       <div className="flex items-center gap-3 h-12 px-4 pb-4 md:pb-0">
//         <div className="flex-1 relative">
//           <div className="relative">
//             <div className="pointer-events-auto">
//               <GlobalSearchBar
//                 compact
//                 placeholder="Search products, services, shops..."
//                 showDropdownOnEmpty={false}
//               />
//             </div>
//           </div>
//         </div>

//         <Button
//           variant="outline"
//           size="sm"
//           onClick={onFilterOpen}
//           className="flex items-center gap-2 px-3 h-9"
//         >
//           <Filter className="w-4 h-4" />
//           <span className="hidden sm:inline">Filter</span>
//         </Button>
//       </div>

//       {/* Modals and Sidebars */}
//       <LoginModal isOpen={showLoginModal} onClose={handleCloseLoginModal} />
//       <CartSidebar isOpen={showCartSidebar} onClose={handleCloseCartSidebar} />
//       <WishlistSidebar
//         isOpen={showWishlistSidebar}
//         onClose={handleCloseWishlistSidebar}
//       />
//       <NotificationSidebar
//         isOpen={showNotificationSidebar}
//         onClose={handleCloseNotificationSidebar}
//       />
//     </header>
//   );
// };

// export default CommerceHeader;
