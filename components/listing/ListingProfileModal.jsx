"use client";

import { useState, useEffect } from "react";
import { useBusinessMarketplaceStore } from "@/stores/listingProfileStore";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { X, Plus, Trash2, Check, Truck, RotateCcw } from "lucide-react";
import { toast } from "sonner";

export default function ListingProfileModal({ 
  listing, 
  type, // 'delivery' or 'return'
  onClose 
}) {
  const [isLoading, setIsLoading] = useState(false);
  
  const {
    deliveryProfiles,
    returnPolicies,
    listingDeliveryProfiles,
    listingReturnPolicies,
    fetchDeliveryProfiles,
    fetchReturnPolicies,
    fetchListingDeliveryProfiles,
    fetchListingReturnPolicies,
    assignDeliveryProfileToListing,
    assignReturnPolicyToListing,
    removeDeliveryProfileFromListing,
    removeReturnPolicyFromListing,
    error,
    clearError
  } = useBusinessMarketplaceStore();

  const isDeliveryType = type === 'delivery';
  const profiles = isDeliveryType ? deliveryProfiles : returnPolicies;

  // `listingDeliveryProfiles` and `listingReturnPolicies` in the store
  // may be either an array (legacy) or a map keyed by listingId -> array.
  // Normalize to an array for this listing here to avoid runtime errors
  const assignedProfilesMapOrArray = isDeliveryType
    ? listingDeliveryProfiles
    : listingReturnPolicies;

  const assignedProfiles = (() => {
    if (!assignedProfilesMapOrArray) return [];
    // If it's an array, assume it's the list of assigned profiles
    if (Array.isArray(assignedProfilesMapOrArray)) return assignedProfilesMapOrArray;
    // If it's an object/map, pick the array for this listing id
    if (typeof assignedProfilesMapOrArray === 'object') {
      return assignedProfilesMapOrArray[listing?.id] || [];
    }
    return [];
  })();

  useEffect(() => {
    if (listing?.shop_id) {
      setIsLoading(true);
      
      Promise.all([
        // Fetch shop profiles
        isDeliveryType 
          ? fetchDeliveryProfiles(listing.shop_id)
          : fetchReturnPolicies(listing.shop_id),
        // Fetch assigned profiles for this listing
        isDeliveryType
          ? fetchListingDeliveryProfiles(listing.id)
          : fetchListingReturnPolicies(listing.id)
      ]).finally(() => {
        setIsLoading(false);
      });
    }
  }, [listing, type, isDeliveryType, fetchDeliveryProfiles, fetchReturnPolicies, fetchListingDeliveryProfiles, fetchListingReturnPolicies]);

  const handleAssign = async (profileId) => {
    // Check if already assigned (client-side check first)
    if (isAssigned(profileId)) {
      toast.error(`This ${isDeliveryType ? 'delivery profile' : 'return policy'} is already assigned to this listing. Try a different ${isDeliveryType ? 'profile' : 'policy'}.`);
      return;
    }

    setIsLoading(true);
    try {
      const result = isDeliveryType
        ? await assignDeliveryProfileToListing(listing.id, profileId)
        : await assignReturnPolicyToListing(listing.id, profileId);

      if (result.success) {
        toast.success(`${isDeliveryType ? 'Delivery profile' : 'Return policy'} assigned successfully`);
        // Refresh assigned profiles immediately
        const refreshResult = isDeliveryType
          ? await fetchListingDeliveryProfiles(listing.id)
          : await fetchListingReturnPolicies(listing.id);
        
        console.log('Refresh result after assignment:', refreshResult);
      } else {
        // Handle specific error codes
        if (result.error_code === 'ALREADY_ASSIGNED') {
          toast.error(`This ${isDeliveryType ? 'delivery profile' : 'return policy'} is already assigned to this listing. Try a different ${isDeliveryType ? 'profile' : 'policy'}.`);
        } else {
          toast.error(result.error || 'Failed to assign profile');
        }
      }
    } catch (error) {
      console.error('Error assigning profile:', error);
      toast.error('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemove = async (profileId) => {
    setIsLoading(true);
    try {
      const result = isDeliveryType
        ? await removeDeliveryProfileFromListing(listing.id, profileId)
        : await removeReturnPolicyFromListing(listing.id, profileId);

      if (result.success) {
        toast.success(`${isDeliveryType ? 'Delivery profile' : 'Return policy'} removed successfully`);
        // Refresh assigned profiles
        isDeliveryType
          ? fetchListingDeliveryProfiles(listing.id)
          : fetchListingReturnPolicies(listing.id);
      } else {
        toast.error(result.error || 'Failed to remove profile');
      }
    } catch (error) {
      toast.error('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const isAssigned = (profileId) => {
    console.log('Checking assignment for profileId:', profileId);
    console.log('Assigned profiles (normalized):', assignedProfiles);

    // The service returns assigned profiles with their actual profile/policy data
    // We just need to check if the profile ID exists in the assigned profiles list
    const isAssignedByProfileId = Array.isArray(assignedProfiles)
      ? assignedProfiles.some((ap) => ap?.id === profileId)
      : false;

    console.log('Assignment check:', {
      profileId,
      isAssigned: isAssignedByProfileId,
      assignedProfileIds: Array.isArray(assignedProfiles)
        ? assignedProfiles.map((ap) => ap?.id)
        : [],
    });

    return isAssignedByProfileId;
  };

  const getProfileName = (profile) => {
    return isDeliveryType ? profile.profile_name : profile.policy_name;
  };

  const getProfileDetails = (profile) => {
    if (isDeliveryType) {
      return `${profile.processing_time_min}-${profile.processing_time_max} days processing`;
    } else {
      return `${profile.return_window_days} days return window`;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-2">
            {isDeliveryType ? (
              <Truck className="h-5 w-5 text-blue-600" />
            ) : (
              <RotateCcw className="h-5 w-5 text-green-600" />
            )}
            <h2 className="text-lg font-semibold">
              Manage {isDeliveryType ? 'Delivery Profiles' : 'Return Policies'}
            </h2>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Listing Info */}
        <div className="p-4 bg-gray-50 border-b">
          <h3 className="font-medium text-gray-900">{listing.title}</h3>
          <p className="text-sm text-gray-600">
            Managing {isDeliveryType ? 'delivery profiles' : 'return policies'} for this listing
          </p>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-96">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-600">{error}</p>
              <Button variant="ghost" size="sm" onClick={clearError} className="mt-1">
                Dismiss
              </Button>
            </div>
          )}

          {isLoading && profiles.length === 0 ? (
            <div className="flex justify-center py-8">
              <Spinner size="lg" />
            </div>
          ) : profiles.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">
                No {isDeliveryType ? 'delivery profiles' : 'return policies'} found.
              </p>
              <p className="text-sm text-gray-400 mt-1">
                Create some profiles first in the shop settings.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {profiles.map((profile) => {
                const assigned = isAssigned(profile.id);
                
                return (
                  <div
                    key={profile.id}
                    className={`p-4 border rounded-lg ${
                      assigned ? 'border-green-200 bg-green-50' : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium text-gray-900">
                            {getProfileName(profile)}
                          </h4>
                          {assigned && (
                            <Check className="h-4 w-4 text-green-600" />
                          )}
                        </div>
                        <p className="text-sm text-gray-600">
                          {getProfileDetails(profile)}
                        </p>
                        {profile.is_default && (
                          <span className="inline-block mt-1 px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                            Default
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {assigned ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRemove(profile.id)}
                            disabled={isLoading}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            Remove
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAssign(profile.id)}
                            disabled={isLoading}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Assign
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t bg-gray-50">
          <div className="flex justify-between items-center">
            <p className="text-sm text-gray-600">
              {assignedProfiles.length} {isDeliveryType ? 'delivery profile(s)' : 'return policy(ies)'} assigned
            </p>
            <Button onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
