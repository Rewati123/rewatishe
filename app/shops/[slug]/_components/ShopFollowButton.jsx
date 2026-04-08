"use client";

import { useState, useEffect } from 'react';
import { Heart, Plus, Check, Loader2, Users } from 'lucide-react';
import useShopFollowStore from '@/stores/shop-follow-store';
import useAuthStore from '@/stores/authStore';
import { Button } from '@/components/ui/button';

/**
 * Shop Follow Button Component - Like Etsy's follow shop functionality
 */
export function ShopFollowButton({
  shop,
  size = 'default',
  variant = 'outline',
  showFollowerCount = false,
  className = ''
}) {
  const { user, setShowLoginModal } = useAuthStore();
  const {
    isFollowingShop,
    checkIsFollowingShop,
    followShop,
    unfollowShop,
    getShopFollowerCount,
    fetchShopFollowerCounts,
    isLoading
  } = useShopFollowStore();

  const [localLoading, setLocalLoading] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followStatusLoading, setFollowStatusLoading] = useState(true);

  // Check follow status and fetch follower count on mount
  useEffect(() => {
    if (shop.id && user) {
      // Check if following
      setFollowStatusLoading(true);
      checkIsFollowingShop(shop.id, user.id).then(following => {
        setIsFollowing(following);
        setFollowStatusLoading(false);
      });

      // Get follower count
      const count = getShopFollowerCount(shop.id);
      setFollowerCount(count);

      // Fetch from server if not cached
      if (count === 0) {
        fetchShopFollowerCounts([shop.id]).then(result => {
          if (result.success && result.data[shop.id]) {
            setFollowerCount(result.data[shop.id]);
          }
        });
      }
    } else if (!user) {
      setIsFollowing(false);
      setFollowStatusLoading(false);
    }
  }, [shop.id, user, checkIsFollowingShop, getShopFollowerCount, fetchShopFollowerCounts]);

  const handleFollow = async () => {
    if (!user) {
      setShowLoginModal(true);
      return;
    }

    setLocalLoading(true);

    try {
      let result;
      if (isFollowing) {
        result = await unfollowShop(shop.id, user.id);
        if (result.success) {
          setIsFollowing(false);
          setFollowerCount(prev => Math.max(prev - 1, 0));
        }
      } else {
        result = await followShop(shop.id, user.id);
        if (result.success) {
          setIsFollowing(true);
          setFollowerCount(prev => prev + 1);
        }
      }

      if (!result.success) {
        if (result.error === "You cannot follow your own shop") {
          return;
        } else if (result.error === "Already following this shop") {
          setIsFollowing(true);
        } else {
          console.error('Follow action failed:', result.error);
        }
      }
    } catch (error) {
      console.error('Error in follow action:', error);
    } finally {
      setLocalLoading(false);
    }
  };

  const getButtonText = () => {
    if (localLoading || isLoading || followStatusLoading) return '';
    if (isFollowing) return 'Following';
    return 'Follow Shop';
  };

  const getIcon = () => {
    if (localLoading || isLoading || followStatusLoading) {
      return <Loader2 className="w-4 h-4 animate-spin" />;
    }
    if (isFollowing) {
      return <Check className="w-4 h-4" />;
    }
    return <Plus className="w-4 h-4" />;
  };

  const getVariant = () => {
    if (isFollowing) {
      return 'outline';
    }
    return variant === 'primary' ? 'default' : variant;
  };

  const getButtonClasses = () => {
    const baseClasses = className;
    
    if (isFollowing) {
      return `${baseClasses} border-brand text-brand hover:bg-brand hover:text-white transition-all duration-200`;
    }
    
    if (variant === 'primary') {
      return `${baseClasses} bg-brand text-white hover:bg-brand-600`;
    }
    
    return `${baseClasses} border-brand text-brand hover:bg-brand hover:text-white transition-all duration-200`;
  };

  if (!user) {
    return (
      <Button
        size={size}
        variant="outline"
        className={`${className} border-brand text-brand hover:bg-brand hover:text-white transition-all duration-200`}
        onClick={handleFollow}
      >
        <Heart className="w-4 h-4 mr-2" />
        Follow Shop
        {showFollowerCount && followerCount > 0 && (
          <span className="ml-2 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
            {followerCount.toLocaleString()}
          </span>
        )}
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        size={size}
        variant={getVariant()}
        className={getButtonClasses()}
        onClick={handleFollow}
        disabled={localLoading || isLoading || followStatusLoading}
      >
        {getIcon()}
        <span className="ml-2">{getButtonText()}</span>
      </Button>
      
      {showFollowerCount && followerCount > 0 && (
        <div className="flex items-center text-sm text-gray-600">
          <Users className="w-4 h-4 mr-1" />
          <span>{followerCount.toLocaleString()} followers</span>
        </div>
      )}
    </div>
  );
}

/**
 * Compact Shop Follow Button - For smaller spaces
 */
export function CompactShopFollowButton({
  shop,
  className = ''
}) {
  const { user, setShowLoginModal } = useAuthStore();
  const {
    isFollowingShop,
    checkIsFollowingShop,
    followShop,
    unfollowShop,
    isLoading
  } = useShopFollowStore();

  const [localLoading, setLocalLoading] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followStatusLoading, setFollowStatusLoading] = useState(true);

  // Check follow status on mount
  useEffect(() => {
    if (shop.id && user) {
      setFollowStatusLoading(true);
      checkIsFollowingShop(shop.id, user.id).then(following => {
        setIsFollowing(following);
        setFollowStatusLoading(false);
      });
    } else if (!user) {
      setIsFollowing(false);
      setFollowStatusLoading(false);
    }
  }, [shop.id, user, checkIsFollowingShop]);

  const handleFollow = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      setShowLoginModal(true);
      return;
    }

    setLocalLoading(true);

    try {
      let result;
      if (isFollowing) {
        result = await unfollowShop(shop.id, user.id);
        if (result.success) {
          setIsFollowing(false);
        }
      } else {
        result = await followShop(shop.id, user.id);
        if (result.success) {
          setIsFollowing(true);
        }
      }

      if (!result.success) {
        if (result.error === "You cannot follow your own shop") {
          return;
        } else if (result.error === "Already following this shop") {
          setIsFollowing(true);
        } else {
          console.error('Follow action failed:', result.error);
        }
      }
    } catch (error) {
      console.error('Error in follow action:', error);
    } finally {
      setLocalLoading(false);
    }
  };

  if (!user) {
    return (
      <button
        onClick={handleFollow}
        className={`p-2 border border-brand text-brand hover:bg-brand hover:text-white rounded-lg transition-colors ${className}`}
      >
        <Heart className="w-4 h-4" />
      </button>
    );
  }

  return (
    <button
      onClick={handleFollow}
      disabled={localLoading || isLoading || followStatusLoading}
      className={`p-2 border transition-colors rounded-lg ${
        isFollowing
          ? 'border-brand text-brand bg-brand bg-opacity-10'
          : 'border-brand text-brand hover:bg-brand hover:text-white'
      } ${className}`}
    >
      {localLoading || isLoading || followStatusLoading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : isFollowing ? (
        <Check className="w-4 h-4 fill-current" />
      ) : (
        <Plus className="w-4 h-4" />
      )}
    </button>
  );
}

export default ShopFollowButton;
