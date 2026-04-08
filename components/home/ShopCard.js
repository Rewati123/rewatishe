/*
@depricated Use shop/slug/_components/ShopCard.js instead
*/

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Star, UserPlus, UserCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function ShopCard({ shop }) {
  const [isFollowing, setIsFollowing] = useState(false);

  const handleFollow = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      if (isFollowing) {
        await supabase
          .from("shop_follows")
          .delete()
          .eq("shop_id", shop.id)
          .eq("user_id", "current_user_id");
      } else {
        await supabase
          .from("shop_follows")
          .insert({ shop_id: shop.id, user_id: "current_user_id" });
      }
      setIsFollowing(!isFollowing);
    } catch (error) {
      console.error("Follow error:", error);
    }
  };

  return (
    <div className="bg-white rounded-lg border hover:shadow-md transition-all duration-300 group">
      <Link href={`/shops/${shop.id}`}>
        <div className="relative aspect-square overflow-hidden rounded-t-lg cursor-pointer">
          <Image
            src={
              shop.logo_url
                ? `https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/shop-logos/${shop.logo_url}`
                : "/placeholder.jpg"
            }
            alt={shop.shop_name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      </Link>
      <div className="p-2">
        <div className="flex items-start justify-between mb-1">
          <Link href={`/shops/${shop.id}`}>
            <h3 className="font-medium text-xs hover:text-brand transition-colors cursor-pointer line-clamp-1">
              {require("@/lib/utils/text-case").toTitleCaseStrict(
                shop.shop_name || ""
              )}
            </h3>
          </Link>
          <button
            onClick={handleFollow}
            className={`flex items-center px-1.5 py-0.5 rounded text-xs font-medium transition-colors ${
              isFollowing
                ? "bg-gray-100 text-gray-700 hover:bg-gray-200"
                : "bg-brand text-white hover:bg-brand-600"
            }`}
          >
            {isFollowing ? (
              <UserCheck className="w-2.5 h-2.5" />
            ) : (
              <UserPlus className="w-2.5 h-2.5" />
            )}
          </button>
        </div>
        <p className="text-gray-600 text-xs mb-1 line-clamp-1">
          {shop.shop_description}
        </p>
        <div className="flex items-center">
          <Star className="w-2.5 h-2.5 text-yellow-400 fill-current" />
          {shop.average_rating && shop.average_rating > 0 && (
            <span className="text-xs text-gray-600 ml-1">
              {shop.average_rating.toFixed(1)}
            </span>
          )}
          {shop.total_reviews && shop.total_reviews > 0 && (
            <span className="text-xs text-gray-500 ml-1">
              ({shop.total_reviews}{" "}
              {shop.total_reviews === 1 ? "review" : "reviews"})
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
