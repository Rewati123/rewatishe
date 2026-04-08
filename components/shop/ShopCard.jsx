// "use client";

// import { useState } from 'react';
// import Link from 'next/link';
// import Image from 'next/image';
// import { Star, Shield, Store, Package, Users, MapPin, Award, ExternalLink } from 'lucide-react';
// import { Card, CardContent } from '@/components/ui/card';
// import { Badge } from '@/components/ui/badge';
// import { Button } from '@/components/ui/button';
// import { ShopRating, ShopCurrency } from './ShopInfoComponents';
// import ShopReviewStats from './ShopReviewStats';
// import { createShopUrl } from '@/lib/utils/seo-urls';

// /**
//  * Shop Card Component - For showcasing shops in grid/list view
//  * Similar to Etsy's shop preview cards
//  */
// export default function ShopCard({ shop, showProducts = true, variant = 'default', className = "" }) {
//   const [imageError, setImageError] = useState(false);

//   if (!shop) return null;

//   const shopUrl = createShopUrl(shop);
  
//   // Sample products for preview (you can pass this as props or fetch from shop)
//   const sampleProducts = shop.sample_products || shop.listings?.slice(0, 3) || [];

//   return (
//     <Card className={`group hover:shadow-lg transition-all duration-300 overflow-hidden bg-white ${className}`}>
//       {/* Shop Header */}
//       <div className="relative">
//         {/* Cover Image */}
//         <div className="relative h-32 bg-gradient-to-r from-brand-100 to-brand-200 overflow-hidden">
//           {shop.cover_image && !imageError ? (
//             <Image
//               src={shop.cover_image}
//               alt={`${shop.shop_name} cover`}
//               fill
//               className="object-cover group-hover:scale-105 transition-transform duration-300"
//               onError={() => setImageError(true)}
//             />
//           ) : (
//             <div className="absolute inset-0 bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center">
//               <Store className="w-8 h-8 text-white opacity-50" />
//             </div>
//           )}
          
//           {/* Shop Logo */}
//           <div className="absolute -bottom-6 left-4">
//             {shop.logo_url ? (
//               <img
//                 src={shop.logo_url}
//                 alt={shop.shop_name}
//                 className="w-12 h-12 rounded-full border-4 border-white object-cover shadow-md"
//               />
//             ) : (
//               <div className="w-12 h-12 rounded-full border-4 border-white bg-brand-100 flex items-center justify-center shadow-md">
//                 <span className="text-brand font-bold text-lg">
//                   {shop.shop_name?.[0]?.toUpperCase()}
//                 </span>
//               </div>
//             )}
//           </div>

//           {/* Verified Badge */}
//           {shop.verified && (
//             <div className="absolute top-3 right-3">
//               <Badge className="bg-white text-brand border-brand">
//                 <Shield className="w-3 h-3 mr-1" />
//                 Verified
//               </Badge>
//             </div>
//           )}
//         </div>
//       </div>

//       <CardContent className="pt-8 p-4">
//         {/* Shop Info */}
//         <div className="mb-4">
//           <Link href={shopUrl}>
//             <h3 className="font-semibold text-lg text-gray-900 hover:text-brand transition-colors mb-1 line-clamp-1">
//               {shop.shop_name}
//             </h3>
//           </Link>
          
//           {shop.shop_description && (
//             <p className="text-sm text-gray-600 line-clamp-2 mb-2">
//               {shop.shop_description}
//             </p>
//           )}

//           {/* Rating & Stats */}
//           <div className="flex items-center justify-between text-sm">
//             <div className="flex items-center gap-3">
//               <ShopReviewStats
//                 shopId={shop.id}
//                 size="sm"
//                 showCount={true}
//                 showRating={true}
//               />
//             </div>
            
//             <div className="flex items-center gap-3 text-gray-600">
//               {shop.stats?.activeListings && (
//                 <div className="flex items-center gap-1">
//                   <Package className="w-3 h-3" />
//                   <span>{shop.stats.activeListings}</span>
//                 </div>
//               )}
//               {shop.stats?.totalOrders && (
//                 <div className="flex items-center gap-1">
//                   <Users className="w-3 h-3" />
//                   <span>{shop.stats.totalOrders}</span>
//                 </div>
//               )}
//             </div>
//           </div>
//         </div>

//         {/* Categories */}
//         {shop.shop_categories && shop.shop_categories.length > 0 && (
//           <div className="flex flex-wrap gap-1 mb-4">
//             {shop.shop_categories.slice(0, 3).map((category, index) => (
//               <Badge 
//                 key={index}
//                 variant="outline" 
//                 className="text-xs"
//               >
//                 {category}
//               </Badge>
//             ))}
//             {shop.shop_categories.length > 3 && (
//               <Badge variant="outline" className="text-xs">
//                 +{shop.shop_categories.length - 3}
//               </Badge>
//             )}
//           </div>
//         )}

//         {/* Sample Products Preview */}
//         {showProducts && sampleProducts.length > 0 && (
//           <div className="mb-4">
//             <h4 className="text-sm font-medium text-gray-900 mb-2">Featured items</h4>
//             <div className="grid grid-cols-3 gap-2">
//               {sampleProducts.map((product, index) => {
//                 const primaryImage = product.listing_images?.find(img => img.is_primary) || product.listing_images?.[0];
//                 return (
//                   <Link 
//                     key={product.id || index}
//                     href={`/product/${product.slug || product.id}`}
//                     className="group/product"
//                   >
//                     <div className="relative aspect-square rounded-lg overflow-hidden bg-gray-100">
//                       <Image
//                         src={primaryImage?.image_url ? 
//                           `https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/listing-images/${primaryImage.image_url}` :
//                           '/placeholder.jpg'
//                         }
//                         alt={product.title}
//                         fill
//                         className="object-cover group-hover/product:scale-105 transition-transform duration-200"
//                         onError={(e) => {
//                           if (primaryImage?.image_url) {
//                             e.target.src = '/placeholder.jpg';
//                           }
//                         }}
//                       />
                      
//                       {/* Price overlay */}
//                       <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2">
//                         <ShopCurrency
//                           currency={shop.shop_currency || 'INR'}
//                           price={product.price}
//                           className="text-white text-xs font-semibold"
//                         />
//                       </div>
//                     </div>
//                   </Link>
//                 );
//               })}
//             </div>
//           </div>
//         )}

//         {/* Location */}
//         {shop.addresses?.[0] && (
//           <div className="flex items-center gap-1 text-sm text-gray-600 mb-4">
//             <MapPin className="w-3 h-3" />
//             <span>{shop.addresses[0].city}, {shop.addresses[0].state}</span>
//           </div>
//         )}

//         {/* Action Buttons */}
//         <div className="flex gap-2">
//           <Button asChild className="flex-1">
//             <Link href={shopUrl}>
//               <Store className="w-4 h-4 mr-2" />
//               Visit Shop
//             </Link>
//           </Button>
          
//           {shop.website_url && (
//             <Button asChild variant="outline" size="sm">
//               <a 
//                 href={shop.website_url} 
//                 target="_blank" 
//                 rel="noopener noreferrer"
//                 className="px-3"
//               >
//                 <ExternalLink className="w-4 h-4" />
//               </a>
//             </Button>
//           )}
//         </div>

//         {/* Shop Member Since */}
//         {shop.created_at && (
//           <div className="text-xs text-gray-500 mt-3 text-center">
//             Shop member since {new Date(shop.created_at).getFullYear()}
//           </div>
//         )}
//       </CardContent>
//     </Card>
//   );
// }

// /**
//  * Compact Shop Card - For smaller spaces or sidebar
//  */
// export function CompactShopCard({ shop, className = "" }) {
//   if (!shop) return null;

//   return (
//     <Card className={`hover:shadow-md transition-all duration-200 ${className}`}>
//       <CardContent className="p-3">
//         <div className="flex items-center gap-3">
//           {/* Shop Logo */}
//           <Link href={`/shops/${shop.id}`} className="flex-shrink-0">
//             {shop.logo_url ? (
//               <img
//                 src={shop.logo_url}
//                 alt={shop.shop_name}
//                 className="w-10 h-10 rounded-full object-cover"
//               />
//             ) : (
//               <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center">
//                 <span className="text-brand font-bold text-sm">
//                   {shop.shop_name?.[0]?.toUpperCase()}
//                 </span>
//               </div>
//             )}
//           </Link>

//           {/* Shop Info */}
//           <div className="flex-1 min-w-0">
//             <Link href={`/shops/${shop.id}`}>
//               <h4 className="font-medium text-gray-900 truncate hover:text-brand transition-colors">
//                 {shop.shop_name}
//               </h4>
//             </Link>

//             <div className="flex items-center gap-2 mt-1">
//               {shop.verified && (
//                 <Shield className="w-3 h-3 text-blue-500" />
//               )}

//               <ShopReviewStats
//                 shopId={shop.id}
//                 size="xs"
//                 showCount={false}
//                 showRating={true}
//                 className="text-xs"
//               />

//               {shop.stats?.activeListings && (
//                 <span className="text-xs text-gray-500">
//                   {shop.stats.activeListings} items
//                 </span>
//               )}
//             </div>
//           </div>
//         </div>
//       </CardContent>
//     </Card>
//   );
// }
